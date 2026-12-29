// Reads ESPN's public (unofficial) game feed into a plain list of plays. Anything missing is tolerated: the feed is not ours.
import { LEAGUES } from './leagues'
import type { GameView, KeyPlay, PlayKind, Score, Side, SlateGame, SlateTeam, Sport, Step, Team } from '../types'

const base = (sport: Sport): string => `https://site.api.espn.com/apis/site/v2/sports/${LEAGUES[sport].path}`
export const scoreboardUrl = (sport: Sport): string => `${base(sport)}/scoreboard${LEAGUES[sport].query}`
export const summaryUrl = (sport: Sport, id: string): string => `${base(sport)}/summary?event=${encodeURIComponent(id)}`
export const scheduleUrl = (sport: Sport, abbr: string): string => `${base(sport)}/teams/${encodeURIComponent(abbr.toLowerCase())}/schedule`

export type GameHead = { id: string; state: 'pre' | 'in' | 'post'; detail: string; kickoff: number; tv: string; home: Team; away: Team }
export type FootballGame = GameHead & { sport: Sport; steps: Step[] }

export const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
export const num = (v: unknown, or = 0): number => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : or)
const hex = (v: unknown, or: string): string => (/^[0-9a-f]{6}$/i.test(str(v)) ? `#${str(v)}` : or)

function kindOf(type: string): PlayKind {
  if (/timeout|two-minute|end (of|period)|end of/i.test(type)) return 'pause'
  if (/incomplet/i.test(type)) return 'incomplete'
  if (/sack/i.test(type)) return 'sack'
  if (/kick|punt|field goal/i.test(type)) return 'kick'
  if (/pass|intercept/i.test(type)) return 'pass'
  if (/penalty/i.test(type)) return 'penalty'
  return /rush|fumble|safety|two.point/i.test(type) ? 'rush' : 'pause'
}

export const laneOf = (text: string): number => (/\b(left)\b/i.test(text) ? -1 : /\b(right)\b/i.test(text) ? 1 : 0)

function teamOf(c: any): Team {
  const t = c?.team ?? {}
  const rec = (c?.record ?? c?.records ?? [])[0]
  return {
    id: str(c?.id ?? t.id), abbr: str(t.abbreviation), city: str(t.location), name: str(t.name ?? t.nickname),
    color: hex(t.color, '#3a5f8a'), alt: hex(t.alternateColor, '#d0d6dc'), record: str(rec?.summary ?? rec?.displayValue),
  }
}

/** The event to follow for a team on the scoreboard, or undefined. */
export function findGame(board: any, abbr: string): string | undefined {
  const hit = (board?.events ?? []).find((e: any) => (e?.competitions?.[0]?.competitors ?? []).some((c: any) => c?.team?.abbreviation === abbr))
  return hit === undefined ? undefined : str(hit.id)
}

/** The last finished game in a team's schedule. */
export function lastFinal(schedule: any): string | undefined {
  const done = byDate(schedule?.events).filter((e: any) => e?.competitions?.[0]?.status?.type?.completed === true)
  return done.length === 0 ? undefined : str(done[done.length - 1].id)
}
// Soccer's schedule runs backwards, the others' forwards.
const byDate = (events: any[] | undefined): any[] => [...(events ?? [])].sort((a, b) => (Date.parse(str(a?.date)) || 0) - (Date.parse(str(b?.date)) || 0))

/** Who is playing, when and where it stands: the part every sport shares. */
const rgb = (hex: string): number[] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) || 0)
const apart = (a: string, b: string): number => Math.hypot(...rgb(a).map((n, i) => n - rgb(b)[i]!))
/** Two teams in nearly one colour (Detroit and Washington are both red): one wears its second, if white words still show on it. */
export function tellApart(home: Team, away: Team): [Team, Team] {
  if (apart(home.color, away.color) >= 70) return [home, away]
  const isUsable = (t: Team, or: Team): boolean => apart(t.alt, or.color) >= 90 && Math.max(...rgb(t.alt)) + Math.min(...rgb(t.alt)) < 330
  if (isUsable(away, home)) return [home, { ...away, color: away.alt, alt: away.color }]
  return isUsable(home, away) ? [{ ...home, color: home.alt, alt: home.color }, away] : [home, away]
}

const bright = (hex: string): number => { const [r = 0, g = 0, b = 0] = rgb(hex); return (0.3 * r + 0.59 * g + 0.11 * b) / 255 }
/** A white or yellow side would lose its white name: it wears its second colour, or a darker shade of its first. */
const shade = (hex: string): string => `#${rgb(hex).map(n => Math.round(n * 0.55).toString(16).padStart(2, '0')).join('')}`
function wearable(t: Team): Team {
  if (bright(t.color) < 0.6) return t
  return { ...t, color: bright(t.alt) < 0.45 ? t.alt : shade(t.color), alt: t.color }
}
/** What the two sides wear. Both in red: the away side changes, as it would on the day. */
export function kits(atHome: Team, atAway: Team): [Team, Team] {
  const [home, away] = tellApart(wearable(atHome), wearable(atAway))
  if (apart(home.color, away.color) >= 70) return [home, away]
  const change = [shade(away.alt), '#5b6b7a', '#1d3b6b', '#8a3a3a'].find(c => apart(c, home.color) >= 70) ?? away.color
  return [home, { ...away, color: change, alt: away.color }]
}

export function gameHead(d: any): GameHead | undefined {
  const c = d?.header?.competitions?.[0]
  const h = (c?.competitors ?? []).find((x: any) => x?.homeAway === 'home')
  const a = (c?.competitors ?? []).find((x: any) => x?.homeAway === 'away')
  if (h === undefined || a === undefined) return undefined
  let home = teamOf(h)
  let away = teamOf(a)
  // two teams of one city (Rangers and Islanders, Giants and Jets): their own names
  if (home.city === away.city && home.name !== '' && away.name !== '') {
    home = { ...home, city: home.name }
    away = { ...away, city: away.name }
  }
  ;[home, away] = tellApart(home, away)
  const state = str(c?.status?.type?.state)
  const tv = (c?.broadcasts ?? []).map((b: any) => str(b?.media?.shortName)).filter(Boolean)
  return {
    id: str(d.header?.id ?? c.id), state: state === 'in' || state === 'post' ? state : 'pre', detail: str(c?.status?.type?.shortDetail),
    kickoff: Date.parse(str(c?.date)) || 0, tv: [...new Set<string>(tv)].slice(0, 2).join(' · '), home, away,
  }
}

export function parseGame(d: any, sport: Sport = 'nfl'): FootballGame | undefined {
  const top = gameHead(d)
  if (top === undefined) return undefined
  const { home, away } = top
  const sideOf = (id: unknown, or: Side): Side => (str(id) === home.id ? 'home' : str(id) === away.id ? 'away' : or)
  const wins = new Map<string, number>((d.winprobability ?? []).map((w: any) => [str(w?.playId), num(w?.homeWinPercentage, 0.5)]))
  const drives: any[] = [...(d.drives?.previous ?? []), ...(d.drives?.current ? [d.drives.current] : [])]

  const steps: Step[] = []
  const seen = new Set<string>()
  let score = { home: 0, away: 0 }
  let poss: Side = 'home'
  let wall = 0
  let win: number | null = null
  drives.forEach(drive => {
    for (const p of drive?.plays ?? []) {
      const id = str(p?.id)
      if (id === '' || seen.has(id)) continue
      seen.add(id)
      const type = str(p?.type?.text)
      const text = str(p?.text).replace(/\s+/g, ' ').trim()
      const off = sideOf(p?.start?.team?.id, sideOf(drive?.team?.id, poss))
      const next = { home: num(p?.homeScore, score.home), away: num(p?.awayScore, score.away) }
      const scored: Side | null = p?.scoringPlay !== true ? null : next.home > score.home ? 'home' : next.away > score.away ? 'away' : null
      score = next
      poss = sideOf(p?.end?.team?.id, off)
      wall = Date.parse(str(p?.wallclock)) || wall
      win = wins.get(id) ?? win
      const isTouchdown = scored !== null && /touchdown/i.test(`${type} ${str(p?.scoringType?.displayName)}`)
      const kind = kindOf(type)
      const from = num(p?.start?.yardLine, 50)
      const spot = num(p?.end?.yardLine, from)
      const isGood = scored !== null && /field goal/i.test(type)
      const isEnded = scored !== null || /^end (of|period)/i.test(type)
      steps.push({
        id, kind, type, text, from, lane: laneOf(text), off, poss, spot,
        to: isTouchdown ? (scored === 'home' ? 104 : -4) : isGood ? (scored === 'home' ? 110 : -10) : kind === 'pause' ? from : spot,
        down: isEnded ? 0 : num(p?.end?.down), dist: num(p?.end?.distance),
        where: isEnded ? '' : str(p?.end?.possessionText),
        ...score, period: num(p?.period?.number, 1), clock: str(p?.clock?.displayValue), wall,
        scored, isTouchdown, isTurnover: p?.isTurnover === true, drive: drives.indexOf(drive), win,
      })
    }
  })
  // a stop on downs is no play type of its own: the drive says so, and its last play is the one
  drives.forEach((drive, n) => {
    if (!/downs/i.test(str(drive?.displayResult ?? drive?.result))) return
    const lastOne = steps.filter(x => x.drive === n && x.kind !== 'pause').pop()
    // only once the ball has gone over: a drive still going can carry the word early
    if (lastOne !== undefined && lastOne.poss !== lastOne.off) lastOne.isDowns = true
  })
  return { ...top, sport, steps }
}

export const scoresOf = (steps: Step[]): Score[] =>
  steps.flatMap(s => (s.scored === null ? [] : [{ side: s.scored, text: s.isTouchdown ? 'Touchdown' : /field goal/i.test(s.type) ? 'Field goal' : /safety/i.test(s.type) ? 'Safety' : s.type, home: s.home, away: s.away, period: s.period, clock: s.clock }]))

/** A play's words cut to what a list needs: no formation, no holder, no tacklers, last names only. */
export function shortPlay(text: string): string {
  return text
    .replace(/^(\s*\([^)]*\)\s*)+/, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\b[A-Z][a-z]?\.(?=[A-Z][a-z])/g, '')
    .replace(/,?\s*(Center|Holder)-[A-Za-z'-]+/g, '')
    .replace(/\s*\S+ extra point is GOOD\.?/gi, '')
    .replace(/\s*Penalty on [^.]*declined\./gi, '')
    .replace(/\b([A-Z]{2,3})-(?=[A-Z][a-z])/g, '$1 ')
    .replace(/\b(TOUCHDOWN|FUMBLES|RECOVERED|INTERCEPTED|MUFFS|BLOCKED|SAFETY)\b/g, w => w.toLowerCase())
    .replace(/\s+([,.])/g, '$1').replace(/([,.])[,.]+/g, '$1').replace(/\s+/g, ' ')
    .replace(/(^|\. )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()).trim()
}

/** What made a play a key one, or '' when it was not. */
export function keyLabel(s: Step): string {
  const t = s.type
  if (s.scored !== null) {
    if (s.isTurnover || /interception return/i.test(t)) return /intercept/i.test(t) ? 'Pick six' : 'Return TD'
    return s.isTouchdown ? 'Touchdown' : /field goal/i.test(t) ? 'Field goal' : /safety/i.test(t) ? 'Safety' : t
  }
  if (/blocked field goal/i.test(t)) return 'Blocked FG'
  if (/blocked punt/i.test(t)) return 'Blocked punt'
  if (s.isTurnover) return /intercept/i.test(t) ? 'Interception' : /fumble|muff/i.test(t) ? 'Fumble' : 'Turnover'
  if (/field goal missed|missed field goal/i.test(t)) return 'Missed FG'
  return s.isDowns === true ? 'Turnover on downs' : ''
}

/** The key plays: scores, turnovers, missed and blocked kicks, stops on downs. */
export const keysOf = (steps: Step[]): KeyPlay[] =>
  steps.flatMap(s => {
    const label = keyLabel(s)
    return label === '' ? [] : [{ side: s.scored ?? s.off, label, note: shortPlay(s.text), home: s.home, away: s.away, period: s.period, clock: s.clock, isScore: s.scored !== null }]
  })

/** The last play that had happened by `at`, or -1. */
export function reached(steps: readonly { wall: number }[], at: number): number {
  let n = -1
  steps.forEach((s, i) => { if (s.wall <= at) n = i })
  return n
}

/** The game as it stood at play `at`. */
export function viewAt(g: FootballGame, at: number, isFresh: boolean, isReplay: boolean): GameView {
  const base = { id: g.id, home: g.home, away: g.away, kickoff: g.kickoff, tv: g.tv, note: '', isReplay, sport: g.sport, hoops: null }
  const last = g.steps[at]
  if (last === undefined) return { ...base, phase: 'pre', last: null, before: 50, beforeLane: 0, drive: [], wins: [], scores: [], isFresh: false }
  const past = g.steps.slice(0, at + 1)
  // where the ball lay across the field before this play: the side the drive's last play with ground in it ended on
  const drive = past.filter(s => s.drive === last.drive).slice(-18)
  const moved = drive.slice(0, -1).filter(s => s.kind !== 'pause' && s.kind !== 'incomplete')
  const prior = moved[moved.length - 1]
  const beforeLane = prior === undefined ? 0 : prior.lane * (prior.off === 'home' ? 1 : -1) * (prior.kind === 'rush' ? 130 : 330)
  const all = past.flatMap(s => (s.win === null ? [] : [s.win]))
  const skip = Math.max(1, Math.ceil(all.length / 90))
  const wins = all.filter((_, i) => i % skip === 0 || i === all.length - 1)
  const isOver = /^end of game/i.test(last.type) || (g.state === 'post' && at === g.steps.length - 1)
  const phase = isOver ? 'final' : /^end of half/i.test(last.type) && last.period === 2 ? 'half' : 'live'
  return { ...base, phase, last, before: past[at - 1]?.spot ?? last.from, beforeLane, drive, wins, scores: scoresOf(past), keys: keysOf(past), isFresh }
}

/** The week's games: those being played first, then those to come, then the finished ones. */
export function parseSlate(board: any, sport: Sport = 'nfl'): SlateGame[] {
  const rank = { in: 0, pre: 1, post: 2 }
  const rankOf = (n: number): number => (n >= 1 && n <= 25 ? n : 0)
  const team = (c: any): SlateTeam => ({ abbr: str(c?.team?.abbreviation), rank: rankOf(num(c?.curatedRank?.current)), color: hex(c?.team?.color, '#3a5f8a'), score: str(c?.score), record: str((c?.records ?? [])[0]?.summary) })
  const isRanked = (g: SlateGame): number => (g.home.rank + g.away.rank > 0 ? 1 : 0)
  return (board?.events ?? [])
    .flatMap((e: any): SlateGame[] => {
      const c = e?.competitions?.[0]
      const home = (c?.competitors ?? []).find((x: any) => x?.homeAway === 'home')
      const away = (c?.competitors ?? []).find((x: any) => x?.homeAway === 'away')
      if (home === undefined || away === undefined) return []
      const state = str(e?.status?.type?.state)
      return [{ id: str(e.id), sport, state: state === 'in' || state === 'post' ? state : 'pre', kickoff: Date.parse(str(e.date)) || 0, detail: str(e?.status?.type?.shortDetail), home: team(home), away: team(away), isNeutral: c?.neutralSite === true }]
    })
    .sort((a: SlateGame, b: SlateGame) => rank[a.state] - rank[b.state] || (sport === 'ncaam' || sport === 'ncaaw' ? isRanked(b) - isRanked(a) : 0) || a.kickoff - b.kickoff)
}

const nextEvent = (schedule: any): any => byDate(schedule?.events).find((e: any) => e?.competitions?.[0]?.status?.type?.completed !== true && !/postpon|cancel|abandon/i.test(str(e?.competitions?.[0]?.status?.type?.name)))
/** The next game in a team's schedule, or the one being played. */
export function nextGame(schedule: any): string | undefined {
  const open = nextEvent(schedule)
  return open === undefined ? undefined : str(open.id)
}
/** The same game as a row for the chooser. A schedule carries no colours but the team's own. */
export function nextSlate(schedule: any, sport: Sport): SlateGame | undefined {
  const e = nextEvent(schedule)
  const c = e?.competitions?.[0]
  const own = str(schedule?.team?.id)
  const side = (where: Side): SlateTeam => {
    const t = (c?.competitors ?? []).find((x: any) => x?.homeAway === where)
    const n = num(t?.curatedRank?.current)
    const tint = str(t?.team?.color) || (str(t?.team?.id) === own ? str(schedule?.team?.color) : '')
    return { abbr: str(t?.team?.abbreviation), rank: n >= 1 && n <= 25 ? n : 0, color: tint === '' ? '#7d8a92' : `#${tint.replace('#', '')}`, score: str(t?.score?.displayValue ?? t?.score) || '0', record: '' }
  }
  if (c === undefined) return undefined
  const state = str(c.status?.type?.state)
  return { id: str(e.id), sport, state: state === 'in' ? 'in' : 'pre', kickoff: Date.parse(str(e.date)) || 0, detail: str(c.status?.type?.shortDetail), home: side('home'), away: side('away'), isNeutral: c.neutralSite === true }
}

/** The feed now and then sends a live game without its plays, and the next time with them again. */
export const isThin = (had: readonly unknown[], got: readonly unknown[]): boolean => had.length >= 2 && got.length < had.length / 2
/** Where we were, in a newer copy of the game: by the play itself, as one behind us can be added or dropped. */
export function placeIn(had: readonly { id: string }[], at: number, got: readonly { id: string; wall: number }[], now: number): number {
  const id = had[at]?.id
  const found = id === undefined ? -1 : got.findIndex(s => s.id === id)
  if (found >= 0) return found
  // until now there was only "The match is on": a first play is shown as it comes, a whole list is joined at its end
  if (id === 'kickoff') return got.length <= 2 ? -1 : reached(got, now)
  return Math.min(at, got.length - 1)
}
