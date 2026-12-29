// Rugby union: the feed tells the tries, kicks, cards and changes with their minute, and never where on the field. So the reader
// keeps a list of those, and what the drawing acts out is the kind of play, not its place.
//
// The sport has no one address: each competition has its own, and a match is asked for under the one it belongs to. A match's
// id here is therefore "competition.match".
import { gameHead, num, str, kits } from './feed'
import type { GameHead } from './feed'
import type { GameView, RugbyKind, RugbyStep, RugbyTeam, Side, Sport, Team } from '../types'

export type RugbyGame = GameHead & { sport: Sport; steps: RugbyStep[]; isPartial: boolean; clock: string }
const BASE = 'https://site.api.espn.com/apis/site/v2/sports/rugby'
// Where national sides meet: test matches, Nations Championship, Rugby Championship, World Cup, Six Nations.
export const TESTS = ['289234', '17567', '244293', '164205', '180659']
export const rugbyBoardUrl = (competition: string, year: number): string => `${BASE}/${competition}/scoreboard?dates=${year}&limit=200`
export function rugbySummaryUrl(id: string): string {
  const [competition = '', match = ''] = id.split('.')
  return `${BASE}/${encodeURIComponent(competition)}/summary?event=${encodeURIComponent(match)}`
}

/** Every competition's matches as one board, by date. */
export function mergeBoards(boards: readonly { competition: string; board: any }[]): { events: any[] } {
  const seen = new Set<string>()
  const events = boards.flatMap(({ competition, board }) => (board?.events ?? []).flatMap((e: any) => {
    const id = str(e?.id)
    if (id === '' || seen.has(id)) return []
    seen.add(id)
    const [c = {}] = e.competitions ?? []
    return [{ ...e, id: `${competition}.${id}`, competitions: [{ ...c, status: c.status ?? e.status }] }]
  }))
  return { events: events.sort((a, b) => (Date.parse(str(a.date)) || 0) - (Date.parse(str(b.date)) || 0)) }
}

// The feed has one dull green for South Africa and no second colour.
const dress = (t: Team): Team => (t.abbr === 'SOU' ? { ...t, color: '#007a4d', alt: '#ffb81c' } : t)

function kindOf(type: string): RugbyKind {
  if (/miss/i.test(type)) return 'missed'
  if (/try/i.test(type)) return 'try'
  if (/conversion/i.test(type)) return 'conversion'
  if (/drop/i.test(type)) return 'drop'
  if (/penalty goal/i.test(type)) return 'penalty'
  if (/yellow/i.test(type)) return 'yellow'
  if (/red/i.test(type)) return 'red'
  if (/substitut/i.test(type)) return 'sub'
  if (/^end/i.test(type)) return 'half'
  return 'other'
}
const SAY: Record<RugbyKind, string> = { try: 'Try', conversion: 'Conversion', penalty: 'Penalty goal', drop: 'Drop goal', missed: 'Missed kick', yellow: 'Yellow card', red: 'Red card', sub: 'Change', half: '', end: '', other: '' }

export function parseRugby(d: any, sport: Sport = 'rugby'): RugbyGame | undefined {
  const got = gameHead(d)
  if (got === undefined) return undefined
  const [inHome, inAway] = kits(dress(got.home), dress(got.away))
  const base = { ...got, home: inHome, away: inAway }
  const c = d.header.competitions[0]
  const official = (where: Side): number => num((c.competitors ?? []).find((x: any) => x?.homeAway === where)?.score)
  const steps: RugbyStep[] = []
  const used = new Map<string, number>()
  let home = 0
  let away = 0
  let period = 1
  let secs = 0
  for (const p of c.details ?? []) {
    const type = str(p?.type?.text)
    const kind = kindOf(type)
    const team = str(p?.team?.id)
    const side: Side | null = team === base.home.id ? 'home' : team === base.away.id ? 'away' : null
    home = num(p?.homeScore, home)
    away = num(p?.awayScore, away)
    secs = Math.max(secs, num(p?.clock?.value))
    period = Math.max(period, num(p?.period?.number))
    const who = str(p?.participants?.[0]?.athlete?.displayName)
    const before = steps[steps.length - 1]
    // one change comes as two entries, the one off and then the one on
    if (/substitute on/i.test(type) && before?.kind === 'sub' && before.with === '' && before.side === side && before.secs === secs) {
      before.with = before.who
      before.who = who
      before.text = `Change for ${side === null ? 'a side' : base[side].city}: ${who} on, ${before.with} off.`
      continue
    }
    const key = `${type}-${secs}-${team}-${who}`
    used.set(key, (used.get(key) ?? 0) + 1)
    const minute = `${Math.max(1, Math.ceil(secs / 60))}’`
    const name = type === '' ? '' : type[0]!.toUpperCase() + type.slice(1)
    const isPoints = kind === 'try' || kind === 'conversion' || kind === 'penalty' || kind === 'drop'
    steps.push({
      id: `${key}-${used.get(key)}`, kind, type, side, who, with: '', home, away, period, secs, minute, wall: 0,
      text: side === null || kind === 'half' || kind === 'other' ? `${name}.` : `${kind === 'missed' ? name : SAY[kind]}, ${base[side].city}${who === '' ? '' : `: ${who}`}.${isPoints ? ` ${base.home.city} ${home}, ${base.away.city} ${away}.` : ''}`,
      isQuiet: kind === 'other',
    })
  }
  const score = { home: official('home'), away: official('away') }
  // some matches are told only in part, and some not at all: the official score says so
  const isPartial = base.state === 'post' && (steps.length === 0 || home !== score.home || away !== score.away)
  const blank = { type: '', side: null, who: '', with: '', period, secs, minute: '', wall: 0, isQuiet: false, ...(steps.length === 0 || base.state === 'post' ? score : { home, away }) }
  if (base.state === 'in' && steps.length === 0) steps.push({ ...blank, id: 'kickoff', kind: 'other', text: 'The match is on.' })
  if (base.state === 'post') steps.push({ ...blank, id: 'end', kind: 'end', text: 'Full time.' })
  return { ...base, sport, steps, isPartial, clock: str(c.status?.displayClock) }
}

const SIN_BIN = 600
export function rugbyViewAt(g: RugbyGame, at: number, isFresh: boolean, isReplay: boolean): GameView {
  const past = g.steps.slice(0, at + 1)
  const last = past[past.length - 1] ?? null
  const base: GameView = {
    id: g.id, sport: g.sport, home: g.home, away: g.away, kickoff: g.kickoff, tv: g.tv, note: '', isReplay, isFresh: false,
    phase: 'pre', last: null, before: 50, beforeLane: 0, drive: [], wins: [], scores: [], hoops: null, rink: null, pitch: null, rugby: null,
  }
  if (last === null) return base
  const isEnd = at >= g.steps.length - 1
  const tally = (side: Side): RugbyTeam => {
    const count = (kind: RugbyKind): number => past.filter(s => s.side === side && s.kind === kind).length
    const first = past.filter(s => s.period <= 1).slice(-1)[0]?.[side] ?? 0
    return {
      tries: count('try'), conversions: count('conversion'), penalties: count('penalty'), drops: count('drop'), yellows: count('yellow'), reds: count('red'),
      halves: last.period > 1 ? [first, last[side] - first] : [first],
    }
  }
  const isFinal = last.kind === 'end'
  // the feed's own clock while the match is on and this is the latest of it, else the last entry's minute
  const running = !isReplay && isEnd && g.state === 'in' && /^\d/.test(g.clock) ? g.clock.replace(/'/g, '’') : last.minute
  const flow: [number, number][] = [[0, 0]]
  for (const s of past) if (s.home - s.away !== flow[flow.length - 1]![1]) flow.push([s.secs, s.home - s.away])
  return {
    ...base,
    phase: isFinal ? 'final' : last.kind === 'half' ? 'half' : 'live',
    isFresh,
    rugby: {
      last, score: { home: last.home, away: last.away }, period: last.period, minute: running, secs: last.secs, home: tally('home'), away: tally('away'), flow,
      isPartial: isFinal && g.isPartial,
      events: past.flatMap(s => (s.side !== null && s.kind !== 'sub' && s.kind !== 'other' && s.kind !== 'half' && s.kind !== 'end' ? [{ side: s.side, kind: s.kind, who: s.who, minute: s.minute, secs: s.secs, home: s.home, away: s.away }] : [])),
      // a yellow card is ten minutes off the field
      off: isFinal ? [] : past.flatMap(s => (s.side !== null && (s.kind === 'red' || (s.kind === 'yellow' && last.secs < s.secs + SIN_BIN)) ? [{ side: s.side, who: s.who, isRed: s.kind === 'red' }] : [])),
    },
  }
}
export { SAY }
