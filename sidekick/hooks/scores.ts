// The next game of each of your teams, slimmed down, from ESPN's public feed: one small page for each team. Those run minutes
// behind, so a game that is on is read from its own page. A game that ended stays for two hours. One file is shared by every
// open thread; the feed is asked again only when that file is older than it should be, and it is left alone for as long
// again when it does not answer.
import type { EngineInterface } from 'claude-code'
import type { GameSide, ScoreGame, Scores } from '../types'

const BASE = 'https://site.api.espn.com/apis/site/v2/sports/'
const CLIENT = { 'User-Agent': 'sidekick-mod/1.0' }
// By Stadium's words for them. Rugby has no page for a team, so it is not here. Soccer's teams go by numbers there, so the
// league's board is read instead.
const LEAGUES: Record<string, { path: string; label: string; hasBoard?: true }> = {
  nfl: { path: 'football/nfl', label: 'NFL' }, ncaaf: { path: 'football/college-football', label: 'CFB' },
  nba: { path: 'basketball/nba', label: 'NBA' }, wnba: { path: 'basketball/wnba', label: 'WNBA' },
  ncaam: { path: 'basketball/mens-college-basketball', label: 'CBB' }, ncaaw: { path: 'basketball/womens-college-basketball', label: 'WCBB' },
  nhl: { path: 'hockey/nhl', label: 'NHL' }, soccer: { path: 'soccer/eng.1', label: 'EPL', hasBoard: true },
}
const HOUR = 3_600_000

export type Fan = { sport: string; team: string }
/** Your teams, as Stadium keeps them, less those whose league has no page here. */
export const fansOf = (mine: Record<string, string> | undefined): Fan[] =>
  Object.entries(mine ?? {}).flatMap(([sport, team]) => (LEAGUES[sport] !== undefined && /^[a-z0-9&]{1,8}$/i.test(team) ? [{ sport, team: team.toUpperCase() }] : []))

const text = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '')
const pointsOf = (score: any): string => text(typeof score === 'object' && score !== null ? score.displayValue : score) || '0'
const stateOf = (v: unknown): ScoreGame['state'] => (v === 'in' || v === 'post' ? v : 'pre')
/** One game out of the feed, with your side marked; undefined for anything else. */
export const gameOf = (event: any, { sport, team }: Fan): ScoreGame | undefined => {
  const one = event?.competitions?.[0]
  const league = LEAGUES[sport]
  if (league === undefined || !Array.isArray(one?.competitors)) return undefined
  const side = (which: 'home' | 'away'): GameSide | undefined => {
    const c = one.competitors.find((x: any) => x?.homeAway === which)
    const abbr = text(c?.team?.abbreviation)
    return c === undefined ? undefined : { abbr, score: pointsOf(c.score), isMine: abbr.toUpperCase() === team, key: `${sport}/${text(c.team?.id)}` }
  }
  const [home, away] = [side('home'), side('away')]
  if (home === undefined || away === undefined || !(home.isMine || away.isMine)) return undefined

  return { id: text(event.id), sport, league: league.label, state: stateOf(one.status?.type?.state), kickoff: Date.parse(text(event.date)) || 0, detail: text(one.status?.type?.shortDetail), note: '', home, away }
}
/** The same game from its own page, which is up to the second; as it was where that page does not answer. */
export const liveOf = (game: ScoreGame, page: any, now: number): ScoreGame => {
  const one = page?.competitions?.[0]
  if (!Array.isArray(one?.competitors)) return game
  const state = stateOf(one.status?.type?.state)
  const side = (which: 'home' | 'away'): GameSide => {
    const c = one.competitors.find((x: any) => x?.homeAway === which)
    return c === undefined ? game[which] : { ...game[which], score: pointsOf(c.score), hasBall: state === 'in' && one.situation?.possession !== undefined && text(one.situation.possession) === text(c.team?.id ?? c.id) }
  }

  return { ...game, state, detail: text(one.status?.type?.shortDetail), note: text(one.situation?.shortDownDistanceText), home: side('home'), away: side('away'), ...(state === 'post' && game.ended === undefined ? { ended: now } : {}) }
}
/** The new games, with those of before that their team's page has moved on from: one that was on is kept until two hours after its end. */
export const merged = (before: readonly ScoreGame[], found: readonly ScoreGame[], now: number): ScoreGame[] => {
  const known = new Set(found.map(g => g.id))
  const kept = before.filter(g => !known.has(g.id) && g.kickoff < now && now - (g.ended ?? now) < 2 * HOUR && now - g.kickoff < 8 * HOUR)
  const ends = new Map(before.map(g => [g.id, g.ended]))

  return [...found, ...kept].map(g => (g.ended === undefined && ends.get(g.id) !== undefined ? { ...g, ended: ends.get(g.id) } : g)) as ScoreGame[]
}

type Kept = Scores & { triedAt: number; fans: string }
const NONE: Kept = { at: 0, triedAt: 0, fans: '', games: [], colors: {} }
/** The games of these teams: the shared file while it is fresh, else the feed. */
export async function readScores($: EngineInterface, fans: readonly Fan[], freshMs: number): Promise<Scores> {
  const get = async (path: string): Promise<any> => {
    try {
      const got = await $.http.fetch(BASE + path, { timeoutMs: 8_000, headers: CLIENT })
      return got.ok ? JSON.parse(got.text) : undefined
    } catch {
      return undefined
    }
  }
  const file = `${(await $.env.get('HOME').catch(() => undefined)) ?? ''}/.claude/deck-cache/sidekick-scores.json`
  const who = fans.map(f => `${f.sport}:${f.team}`).join()
  let old = NONE
  try {
    const kept = JSON.parse(await $.fs.read(file)) as Kept
    if (kept.fans === who && Array.isArray(kept.games)) old = { ...NONE, ...kept }
  } catch { /* none yet, or it is being written */ }
  const now = Date.now()
  if (now - Math.max(old.at, old.triedAt) < freshMs) return old
  const keep = async (next: Kept): Promise<Scores> => {
    await $.fs.write(file, JSON.stringify(next)).catch(() => undefined)
    return next
  }

  const colors = { ...old.colors }
  const colorOf = (sport: string, team: any): void => {
    if (team?.color !== undefined) colors[`${sport}/${text(team.id)}`] = [text(team.color), text(team.alternateColor)]
  }
  const pages = await Promise.all(fans.map(async fan => {
    const league = LEAGUES[fan.sport]
    return league === undefined ? undefined : league.hasBoard === true ? get(`${league.path}/scoreboard`) : get(`${league.path}/teams/${encodeURIComponent(fan.team.toLowerCase())}`)
  }))
  if (fans.length > 0 && pages.every(page => page === undefined)) return keep({ ...old, triedAt: now, fans: who })
  const found = fans.flatMap((fan, i): ScoreGame[] => {
    const page = pages[i]
    if (page === undefined) return old.games.filter(g => g.sport === fan.sport)
    colorOf(fan.sport, page.team)
    const events: any[] = page.events ?? page.team?.nextEvent ?? []
    for (const event of page.events ?? []) for (const c of event?.competitions?.[0]?.competitors ?? []) colorOf(fan.sport, c?.team)
    const game = events.map(event => gameOf(event, fan)).find(g => g !== undefined)
    return game === undefined ? [] : [game]
  })
  const games = await Promise.all(merged(old.games, found, now).map(async g =>
    g.kickoff - 5 * 60_000 < now && now < g.kickoff + 8 * HOUR ? liveOf(g, await get(`${LEAGUES[g.sport]?.path}/scoreboard/${encodeURIComponent(g.id)}`), now) : g))
  // the other side's colors, a few at a time
  const unknown = games.flatMap(g => [g.home, g.away].filter(s => colors[s.key] === undefined && Math.abs(g.kickoff - now) < 24 * HOUR).map(s => ({ sport: g.sport, id: s.key.split('/')[1] ?? '' }))).slice(0, 6)
  await Promise.all(unknown.map(async u => colorOf(u.sport, (await get(`${LEAGUES[u.sport]?.path}/teams/${encodeURIComponent(u.id)}`))?.team)))

  return keep({ at: Date.now(), triedAt: 0, fans: who, games, colors })
}
