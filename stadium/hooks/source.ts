// Where each sport's lists come from. Most leagues have a board of the week and a schedule for each team, under one address.
// Soccer's board is one day, so a month is read, and a team's schedule spans every competition. Rugby has a board for each
// competition and no schedules, so a team's matches are picked out of those.
import type { EngineInterface } from 'claude-code'
import { scheduleUrl, scoreboardUrl, str, summaryUrl } from './feed'
import { TESTS, mergeBoards, rugbyBoardUrl, rugbySummaryUrl } from './rugby'
import type { Shelf, Sport } from '../types'

// ESPN answers 403 to the runtime's default name (Bun), so the mod gives its own.
const CLIENT = { 'User-Agent': 'stadium-mod/1.0' }
export async function getJson($: EngineInterface, url: string): Promise<any> {
  const got = await $.http.fetch(url, { timeoutMs: 15_000, headers: CLIENT })
  if (!got.ok) throw new Error(`the game feed answered ${got.status}`)
  return JSON.parse(got.text)
}
/**
 * The page of the game being followed. Every open thread follows it, so the first to need it asks the feed and the others read
 * that answer while it is fresh. Any trouble with the file: ask.
 */
export async function sharedJson($: EngineInterface, url: string, freshMs: number): Promise<any> {
  const file = `${(await $.env.get('HOME').catch(() => undefined)) ?? ''}/.claude/deck-cache/game-feed.json`
  try {
    const { mtimeMs } = await $.fs.stat(file)
    if (Math.abs(Date.now() - mtimeMs) < freshMs) {
      const kept = JSON.parse(await $.fs.read(file))
      if (kept.url === url) return kept.page
    }
  } catch { /* none yet, or it is being written */ }
  const page = await getJson($, url)
  await $.fs.write(file, JSON.stringify({ url, page })).catch(() => undefined)
  return page
}
const SOCCER = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
const DAY = 86_400_000
const when = (e: any): number => Date.parse(str(e?.date)) || 0
const isLive = (e: any): boolean => e?.status?.type?.state === 'in'
/** What the chooser can use: the matches on now, those ahead, and the ones of the last `back` days. */
const around = (events: any[], now: number, back: number): any[] => events.filter(e => isLive(e) || when(e) > now - back * DAY)

// Rugby's boards are large and change on match days only.
let tests: { events: any[] } | undefined
let testsAt = 0
async function rugbyMatches($: EngineInterface): Promise<{ events: any[] }> {
  const now = Date.now()
  const isNear = tests?.events.some(e => isLive(e) || Math.abs(when(e) - now) < 4 * 3_600_000) === true
  if (tests !== undefined && now - testsAt < (isNear ? 60_000 : 6 * 3_600_000)) return tests
  const year = new Date(now).getFullYear()
  const asks = TESTS.flatMap(competition => [year, year + 1].map(y => ({ competition, url: rugbyBoardUrl(competition, y) })))
  let wrong: unknown
  const boards = await Promise.all(asks.map(async one => {
    try { return { competition: one.competition, board: await getJson($, one.url) } } catch (error) { wrong = error; return undefined }
  }))
  const got = boards.filter(b => b !== undefined)
  if (got.length === 0) throw wrong
  tests = mergeBoards(got)
  // a competition that could not be read is asked for again soon
  testsAt = got.length === asks.length ? now : now - 6 * 3_600_000 + 5 * 60_000
  return tests
}

/** The games the chooser lists for a league. */
export async function boardOf($: EngineInterface, sport: Sport): Promise<any> {
  const now = Date.now()
  if (sport === 'rugby') return { events: around((await rugbyMatches($)).events, now, 21) }
  if (sport !== 'soccer') return getJson($, scoreboardUrl(sport))
  const month = (n: number): string => {
    const d = new Date(now)
    const at = new Date(d.getFullYear(), d.getMonth() + n, 1)
    return `${at.getFullYear()}${String(at.getMonth() + 1).padStart(2, '0')}`
  }
  const read = async (n: number): Promise<any[]> => (await getJson($, `${scoreboardUrl(sport)}?dates=${month(n)}&limit=200`))?.events ?? []
  let events = around(await read(0), now, 1)
  if (events.length < 12) events = [...events, ...around(await read(1), now, 1)]
  return { events }
}
/** How long the open list waits before it is read again. */
export const slateEvery = (shelf: Shelf): number => (shelf === 'soccer' ? 60_000 : 30_000)

const CLUBS = new Map<string, string>()
/** A club's number in the feed: the Premier League's clubs, then the Championship's. */
async function clubId($: EngineInterface, abbr: string): Promise<string> {
  for (const league of ['eng.1', 'eng.2']) {
    if (CLUBS.has(abbr)) break
    const d = await getJson($, `${SOCCER}/${league}/teams`)
    for (const t of d?.sports?.[0]?.leagues?.[0]?.teams ?? []) {
      const name = str(t?.team?.abbreviation)
      if (!CLUBS.has(name)) CLUBS.set(name, str(t?.team?.id))
    }
  }
  const id = CLUBS.get(abbr)
  if (id === undefined) throw new Error(`${abbr} is not in the Premier League or the Championship`)
  return id
}

/** A team's games, done and to come. */
export async function scheduleOf($: EngineInterface, sport: Sport, team: string): Promise<any> {
  if (sport === 'rugby') {
    const { events } = await rugbyMatches($)
    return { events: events.filter(e => (e.competitions?.[0]?.competitors ?? []).some((c: any) => c?.team?.abbreviation === team)) }
  }
  if (sport !== 'soccer') return getJson($, scheduleUrl(sport, team))
  const id = await clubId($, team)
  const [done, ahead] = await Promise.all([getJson($, `${SOCCER}/all/teams/${id}/schedule`), getJson($, `${SOCCER}/all/teams/${id}/schedule?fixture=true`)])
  const seen = new Set<string>()
  return { team: ahead?.team ?? done?.team, events: [...(ahead?.events ?? []), ...(done?.events ?? [])].filter(e => !seen.has(str(e?.id)) && seen.add(str(e?.id))) }
}
/** An earlier part of the schedule, where the league splits it up. */
export async function earlierOf($: EngineInterface, sport: Sport, team: string, part: string): Promise<any> {
  return sport === 'soccer' || sport === 'rugby' ? undefined : getJson($, `${scheduleUrl(sport, team)}${part}`)
}

export const summaryOf = (sport: Sport, id: string): string =>
  (sport === 'rugby' ? rugbySummaryUrl(id) : sport === 'soccer' ? `${SOCCER}/all/summary?event=${encodeURIComponent(id)}` : summaryUrl(sport, id))
