// Hockey: reads the NHL feed into plain plays, and a game as it stood at any one of them. Places are feet from centre ice,
// x -100 to 100, y -42 to 42. The teams change ends every period; here they are turned so the home side always shoots right.
// The feed's clock counts up.
import { gameHead, num, str } from './feed'
import { surname } from './hoops'
import { rinkWhistle } from './calls'
import type { GameHead } from './feed'
import type { GameView, KeyPlay, RinkKind, RinkStep, RinkTeam, RinkView, Side, Sport } from '../types'

export type RinkGame = GameHead & { sport: Sport; isPlayoff: boolean; steps: RinkStep[] }
const PERIOD = 1200
const other = (side: Side): Side => (side === 'home' ? 'away' : 'home')

/** 1ST, 2ND, 3RD, OT, then SO in the season and 2OT in the playoffs. */
export const rinkPeriod = (n: number, isPlayoff: boolean): string => ['1ST', '2ND', '3RD', 'OT'][n - 1] ?? (isPlayoff ? `${n - 3}OT` : 'SO')
export const clockText = (s: number): string => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.round(s)) % 60).padStart(2, '0')}`

function kindOf(type: string, minutes: number): RinkKind {
  if (minutes > 0) return 'penalty'
  if (/^goal/i.test(type)) return 'goal'
  if (/^shot$/i.test(type)) return 'save'
  if (/^missed|failed shot/i.test(type)) return 'miss'
  if (/^blocked/i.test(type)) return 'block'
  if (/^hit/i.test(type)) return 'hit'
  if (/^takeaway/i.test(type)) return 'take'
  if (/^giveaway/i.test(type)) return 'give'
  if (/^face ?off/i.test(type)) return 'face'
  if (/end\b|^end/i.test(type)) return 'end'
  return 'other'
}

export function parseRink(d: any, sport: Sport = 'nhl'): RinkGame | undefined {
  const base = gameHead(d)
  if (base === undefined) return undefined
  const isPlayoff = num(d?.header?.season?.type) === 3
  const steps: RinkStep[] = []
  const seen = new Set<string>()
  let home = 0
  let away = 0
  let soHome = 0
  let soAway = 0
  let wall = 0
  // which way the home side shoots in the first period, voted by every attempt so far
  let vote = 0
  for (const p of d.plays ?? []) {
    const id = str(p?.id)
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    const type = str(p?.type?.text)
    const minutes = num(p?.type?.penaltyMinutes)
    const kind = kindOf(type, minutes)
    const team = str(p?.team?.id)
    const named: Side | null = team === base.home.id ? 'home' : team === base.away.id ? 'away' : null
    // a block is put down to the side that blocked; here a try belongs to the shooter
    const side = named !== null && kind === 'block' ? other(named) : named
    const period = num(p?.period?.number, 1)
    const isShootout = period > 4 && !isPlayoff
    const [m = 0, s = 0] = str(p?.clock?.displayValue).split(':').map(Number)
    if (isShootout) {
      // the feed starts the score again for the shootout; the game's own goes up by one when it is won
      soHome = num(p?.homeScore, soHome)
      soAway = num(p?.awayScore, soAway)
    } else {
      home = num(p?.homeScore, home)
      away = num(p?.awayScore, away)
    }
    const isOver = isShootout && kind === 'end' && soHome !== soAway
    wall = Math.max(wall, Date.parse(str(p?.wallclock)) || 0)
    const people: string[] = (p?.participants ?? []).map((q: any) => str(q?.athlete?.displayName))
    const x = num(p?.coordinate?.x, -999)
    const y = num(p?.coordinate?.y, -999)
    const at = Math.abs(x) <= 100 && Math.abs(y) <= 43 ? { x, y } : null
    const isTry = kind === 'goal' || kind === 'save' || kind === 'miss' || kind === 'block'
    if (isTry && at !== null && side !== null) vote += Math.sign(at.x) * (side === 'home' ? 1 : -1) * (period % 2 === 1 ? 1 : -1)
    const strength = str(p?.strength?.text)
    steps.push({
      id, kind, type, text: str(p?.text).replace(/\s+/g, ' ').trim(), side, wall, at, period, minutes, isShootout,
      home: home + (isOver && soHome > soAway ? 1 : 0), away: away + (isOver && soAway > soHome ? 1 : 0), soHome, soAway,
      who: people[0] ?? '', goalie: kind === 'save' || kind === 'miss' ? people[1] ?? '' : '',
      secs: num(m) * 60 + num(s), isPower: /power/i.test(strength), isShort: /short/i.test(strength),
      isMajor: /major|match/i.test(str(p?.type?.penaltyType)),
      isBenched: /misconduct/i.test(`${type} ${str(p?.type?.penaltyType)}`) || minutes >= 10,
      isQuiet: kind === 'face' || kind === 'give' || kind === 'other',
    })
  }
  const first = vote >= 0 ? 1 : -1
  for (const s of steps) {
    const turn = first * (s.period % 2 === 1 ? 1 : -1)
    if (s.at !== null) s.at = { x: s.at.x * turn || 0, y: s.at.y * turn || 0 }
  }
  return { ...base, sport, isPlayoff, steps }
}

export const rinkTime = (s: { period: number; secs: number }): number => (s.period - 1) * PERIOD + s.secs

type Box = { side: Side; who: string; from: number; to: number; isMajor: boolean }
/** Who has the extra skaters and for how long, worked out from the penalties and the goals that end them. */
export function powerAt(steps: readonly RinkStep[], now: number): RinkView['power'] {
  let boxes: Box[] = []
  const live = (side: Side, t: number): Box[] => boxes.filter(b => b.side === side && b.from <= t && b.to > t)
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i]!
    const t = rinkTime(s)
    if (s.isShootout) return null
    if (s.kind === 'goal' && s.side !== null) {
      const down = other(s.side)
      const at = live(down, t)
      // a goal against the short side lets out its minor that has the least left; of a double minor, the half being served
      const free = at.length > live(s.side, t).length ? at.filter(b => !b.isMajor).sort((a, b) => a.to - b.to)[0] : undefined
      if (free !== undefined) boxes = boxes.flatMap(b => (b !== free ? [b] : b.to - t > 120 ? [{ ...b, from: t, to: t + 120 }] : []))
    }
    if (s.kind !== 'penalty') continue
    // all the penalties of one whistle together: equal ones on both sides cancel out
    const group: RinkStep[] = []
    let j = i
    for (; j < steps.length && rinkTime(steps[j]!) === t; j++) if (steps[j]!.kind === 'penalty' && steps[j]!.side !== null && !steps[j]!.isBenched) group.push(steps[j]!)
    const left = [...group]
    for (const one of group) {
      if (one.side !== 'home') continue
      const match = left.findIndex(q => q.side === 'away' && q.minutes === one.minutes)
      if (match >= 0 && left.includes(one)) {
        left.splice(match, 1)
        left.splice(left.indexOf(one), 1)
      }
    }
    for (const q of left) {
      const before = boxes.filter(b => b.side === q.side && b.to > t)
      // the same player serves one after the other; a third man in the box waits for the first to leave
      const own = before.filter(b => b.who === q.who && q.who !== '').map(b => b.to)
      const ends = before.map(b => b.to).sort((a, b) => a - b)
      const from = Math.max(t, ...own, ends.length >= 2 ? ends[ends.length - 2]! : t)
      boxes.push({ side: q.side!, who: q.who, from, to: from + q.minutes * 60, isMajor: q.isMajor })
    }
    i = j - 1
  }
  const h = live('home', now).length
  const a = live('away', now).length
  if (h === a) return null
  const down: Side = h > a ? 'home' : 'away'
  const isTwo = Math.abs(h - a) > 1
  // until the sides are level again, or a two-man advantage is down to one
  const ends = [...new Set(boxes.map(b => b.to).filter(n => n > now))].sort((x, y) => x - y)
  const level = ends.find(t => live(down, t).length - live(other(down), t).length <= (isTwo ? 1 : 0)) ?? now
  return { side: other(down), left: level - now, isTwo }
}

/** The game's key plays: goals (power play, short-handed, empty net), penalties that are not matched by the other side's
 * at the same whistle, and the goalie pulled. head: shots on goal by period. */
export function rinkKeys(inPlay: readonly RinkStep[], isPlayoff: boolean, abbr: Record<Side, string>): { keys: KeyPlay[]; head: string } {
  const when = (s: RinkStep): string => `${rinkPeriod(s.period, isPlayoff)} ${clockText(s.secs)}`
  // equal penalties on both sides at one whistle cancel out, and give no power play
  const evened = new Set<RinkStep>()
  for (const s of inPlay) {
    if (s.kind !== 'penalty' || s.side !== 'home' || evened.has(s)) continue
    const match = inPlay.find(q => q.kind === 'penalty' && q.side === 'away' && !evened.has(q) && q.minutes === s.minutes && rinkTime(q) === rinkTime(s))
    if (match !== undefined) evened.add(s).add(match)
  }
  const keys = inPlay.flatMap((s): KeyPlay[] => {
    if (s.side === null) return []
    const at = { side: s.side, home: s.home, away: s.away, period: s.period, clock: clockText(s.secs), when: when(s) }
    if (s.kind === 'goal') {
      const label = s.isPower ? 'Power-play goal' : s.isShort ? 'Short-handed goal' : /empty net/i.test(s.text) ? 'Empty-net goal' : 'Goal'
      return [{ ...at, label, note: s.text, isScore: true, tone: 'score', right: `${s.away}–${s.home}` }]
    }
    if (s.kind === 'penalty' && !evened.has(s)) {
      const label = s.isBenched ? 'Misconduct' : s.isMajor ? `Major, ${s.minutes} min` : `Penalty, ${s.minutes} min`
      return [{ ...at, label, note: s.text, isScore: false, tone: s.isBenched ? 'plain' : 'bad' }]
    }
    if (/goalie.*pulled|pulled.*goalie|empty net.*(on|in)\b/i.test(`${s.type} ${s.text}`)) return [{ ...at, label: 'Goalie pulled', note: s.text, isScore: false, tone: 'plain' }]
    return []
  })
  // shots on goal: saves and goals, but not an own goal
  const by = (side: Side): number[] => {
    const n: number[] = []
    for (const s of inPlay) if (s.side === side && (s.kind === 'save' || (s.kind === 'goal' && !/ Goal \(\d+\),/.test(s.text)))) n[s.period - 1] = (n[s.period - 1] ?? 0) + 1
    return Array.from({ length: Math.max(0, ...inPlay.map(s => s.period)) }, (_, i) => n[i] ?? 0)
  }
  const line = (side: Side): string => { const n = by(side); return `${abbr[side]} shots on goal by period: ${n.join(' · ')} = ${n.reduce((a, b) => a + b, 0)}` }
  return { keys, head: inPlay.length === 0 ? '' : `${line('away')}\n${line('home')}` }
}

export function rinkViewAt(g: RinkGame, at: number, isFresh: boolean, isReplay: boolean): GameView {
  const past = g.steps.slice(0, at + 1)
  const shown = past.map((s, i) => (s.isQuiet ? -1 : i)).filter(i => i >= 0)
  // "start of the period" and the opening face-off still mean the game is on
  const lastAt = shown[shown.length - 1] ?? past.length - 1
  const last = past[lastAt] ?? null
  const base: GameView = {
    id: g.id, sport: g.sport, home: g.home, away: g.away, kickoff: g.kickoff, tv: g.tv, note: '', isReplay, isFresh: false,
    phase: 'pre', last: null, before: 50, beforeLane: 0, drive: [], wins: [], scores: [], hoops: null, rink: null,
  }
  const newest = past[past.length - 1]
  if (last === null || newest === undefined) return base
  const inPlay = past.filter(s => !s.isShootout)
  const tally = (side: Side): RinkTeam => {
    const mine = inPlay.filter(s => s.side === side)
    const count = (kind: RinkKind): number => mine.filter(s => s.kind === kind).length
    const periods: number[] = []
    for (const s of inPlay) periods[s.period - 1] = s[side]
    return {
      // an own goal is written without a kind of shot, and is not counted as one
      shots: count('save') + mine.filter(s => s.kind === 'goal' && !/ Goal \(\d+\),/.test(s.text)).length, hits: count('hit'), faceoffs: count('face'), powerGoals: mine.filter(s => s.kind === 'goal' && s.isPower).length,
      pim: mine.reduce((n, s) => n + s.minutes, 0), periods: periods.map((n, i) => n - (periods[i - 1] ?? 0)),
    }
  }
  const isOver = /^end of game|^game end/i.test(newest.type) || (g.state === 'post' && at >= g.steps.length - 1)
  const isBreak = newest.kind === 'end' && !newest.isShootout
  const now = rinkTime(newest)
  const length = newest.period > 3 && !g.isPlayoff ? 300 : PERIOD
  const plays = rinkKeys(inPlay, g.isPlayoff, { home: g.home.abbr, away: g.away.abbr })
  return {
    ...base, keys: plays.keys, keysHead: plays.head,
    phase: isOver ? 'final' : isBreak ? 'half' : 'live',
    isFresh: isFresh && lastAt === at,
    rink: {
      whistle: past.slice(lastAt + 1).reduce<string | null>((w, s) => rinkWhistle(s.text, s.kind) ?? w, null),
      last, home: tally('home'), away: tally('away'), now, period: newest.period, clock: newest.isShootout ? '' : clockText(length - newest.secs), isPlayoff: g.isPlayoff,
      score: { home: newest.home, away: newest.away }, shootout: newest.isShootout ? { home: newest.soHome, away: newest.soAway } : null,
      power: isOver || newest.isShootout ? null : powerAt(past, now),
      goals: inPlay.filter(s => s.kind === 'goal' && s.side !== null).map(s => ({ side: s.side!, who: surname(s.who), period: s.period, clock: clockText(s.secs), isPower: s.isPower, isShort: s.isShort, home: s.home, away: s.away })),
      tries: inPlay.flatMap(s => ((s.kind === 'goal' || s.kind === 'save' || s.kind === 'miss' || s.kind === 'block') && s.at !== null && s.side !== null ? [{ side: s.side, x: s.at.x, y: s.at.y, kind: s.kind, t: rinkTime(s) }] : [])),
    },
  }
}
