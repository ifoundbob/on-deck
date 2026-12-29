// Soccer: reads the match feed (its minute-by-minute commentary) into plain steps, and a match as it stood at any one of them.
// Places are metres from the centre spot, x -52.5 to 52.5, y -34 to 34. The feed gives each from the acting side's own end;
// here they are turned so the home side always attacks to the right.
import { gameHead, num, str, kits } from './feed'
import { pitchWhistle } from './calls'
import type { GameHead } from './feed'
import type { GameView, KeyPlay, PitchKind, PitchStep, PitchTeam, Side, Sport } from '../types'

export type PitchGame = GameHead & { sport: Sport; steps: PitchStep[]; possession: { home: number; away: number } | null; clock: string }

function kindOf(type: string, text: string): PitchKind {
  if (/cancelled|deleted|overturned/i.test(type) || /^VAR Decision: No Goal/i.test(text)) return 'note'
  if (/^(goal|own goal)|penalty - scored/i.test(type)) return 'goal'
  if (/on target|penalty - saved/i.test(type)) return 'save'
  if (/off target|penalty - missed/i.test(type)) return 'miss'
  if (/shot blocked/i.test(type)) return 'block'
  if (/woodwork/i.test(type)) return 'post'
  if (/^(foul|handball)/i.test(type)) return 'foul'
  if (/^corner/i.test(type)) return 'corner'
  if (/^offside/i.test(type)) return 'offside'
  if (/(yellow|red) card/i.test(type)) return 'card'
  if (/^substitution/i.test(type)) return 'sub'
  if (/^match ends|^full time/i.test(text)) return 'end'
  if (/half ends|^extra time.*ends|^penalty shootout ends/i.test(text)) return 'half'
  if (/half begins|added time|^penalty shootout begins/i.test(text)) return 'note'
  return 'other'
}
const other = (side: Side): Side => (side === 'home' ? 'away' : 'home')
const isShot = (kind: PitchKind): boolean => kind === 'goal' || kind === 'save' || kind === 'miss' || kind === 'block' || kind === 'post'

export function parseSoccer(d: any, sport: Sport = 'soccer'): PitchGame | undefined {
  const got = gameHead(d)
  if (got === undefined) return undefined
  const [inHome, inAway] = kits(got.home, got.away)
  const base = { ...got, home: inHome, away: inAway }
  const c = d.header.competitions[0]
  const named = (where: Side): any => (c.competitors ?? []).find((x: any) => x?.homeAway === where)
  const names: Record<string, Side> = {}
  for (const side of ['home', 'away'] as const) names[str(named(side)?.team?.displayName)] = side
  const told: any[] = [...(d.commentary ?? [])].sort((a, b) => num(a?.sequence) - num(b?.sequence))
  const steps: PitchStep[] = []
  const place = new Map<string, number>()
  let home = 0
  let away = 0
  let soHome = 0
  let soAway = 0
  let period = 1
  let secs = 0
  for (const t of told) {
    const p = t?.play
    const text = str(t?.text).replace(/\s+/g, ' ').trim()
    const id = str(p?.id) || `t-${text}`
    if (text === '' || /^lineups are/i.test(text)) continue
    const had = place.get(id)
    if (had !== undefined) {
      // a foul is told twice, by who gave it and by who won it
      if (/wins a free kick/i.test(steps[had]!.text)) steps[had]!.text = text
      continue
    }
    const type = str(p?.type?.text)
    const kind = kindOf(type, text)
    const side = names[str(p?.team?.displayName)] ?? null
    period = Math.max(period, num(p?.period?.number, /^second half begins/i.test(text) ? 2 : period))
    const isShootout = period > 4
    const clock = str(p?.clock?.displayValue ?? t?.time?.displayValue)
    const [, m = '', more = ''] = /^(\d+)'(?:\+(\d+))?/.exec(clock) ?? []
    if (m !== '') secs = Math.max(secs, num(p?.clock?.value ?? t?.time?.value))
    // the score is in the words: "Goal! Leeds 1, Fulham 0.", the home side first
    const said = kind === 'goal' ? /^(?:goal!|own goal by [^.]*\.)\s*.+? (\d+), .+? (\d+)\./i.exec(text) : /^VAR Decision: No Goal .*?(\d+)-(\d+)/i.exec(text)
    if (isShootout) {
      if (kind === 'goal') side === 'home' ? (soHome += 1) : (soAway += 1)
    } else if (said !== null) {
      home = Number(said[1])
      away = Number(said[2])
    } else if (kind === 'goal') side === 'home' ? (home += 1) : (away += 1)
    const spot = (x: unknown, y: unknown): { x: number; y: number } | null => {
      if (typeof x !== 'number' || typeof y !== 'number' || side === null) return null
      const way = side === 'home' ? 1 : -1
      return { x: Math.round(way * (x - 50) * 10.5) / 10 || 0, y: Math.round(way * (y - 50) * 6.8) / 10 || 0 }
    }
    const at = spot(p?.fieldPositionX, p?.fieldPositionY)
    const people: string[] = (p?.participants ?? []).map((q: any) => str(q?.athlete?.displayName))
    place.set(id, steps.length)
    steps.push({
      id, kind, type, text, side, home, away, soHome, soAway, period, secs, who: people[0] ?? '', with: people[1] ?? '', at,
      to: spot(p?.fieldPosition2X, p?.fieldPosition2Y) ?? (kind === 'goal' && side !== null ? spot(100, 50) : null),
      minute: m === '' ? '' : `${m}${more === '' ? '' : `+${more}`}’`, wall: Date.parse(str(p?.wallclock)) || 0,
      isRed: /red card/i.test(type), isPenalty: /^penalty/i.test(type), isOwn: /^own goal/i.test(type), isShootout,
      isQuiet: kind === 'other',
    })
  }
  // words without a time of their own ("Second Half begins") go with what comes after them, and at the end with what came before
  let wall = 0
  for (let i = steps.length - 1; i >= 0; i--) steps[i]!.wall > 0 ? (wall = steps[i]!.wall) : (steps[i]!.wall = wall)
  for (const s of steps) wall = s.wall = Math.max(s.wall, wall === 0 || s === steps[0] ? 0 : wall)
  const score = { home: num(named('home')?.score), away: num(named('away')?.score) }
  const blank = { id: 'kickoff', kind: 'note' as PitchKind, type: '', text: 'The match is on.', side: null, ...score, soHome, soAway, period, secs, who: '', with: '', at: null, to: null, minute: '', wall, isRed: false, isPenalty: false, isOwn: false, isShootout: false, isQuiet: false }
  // told nothing but the score: the feed's own clock says how far in it is
  if (base.state === 'in' && steps.length === 0) steps.push({ ...blank, minute: str(d.header?.competitions?.[0]?.status?.displayClock).replace(/'/g, '’').replace(/^0’$/, '') })
  if (base.state === 'post') {
    if (steps[steps.length - 1]?.kind !== 'end') steps.push({ ...blank, id: 'end', kind: 'end', text: 'Full time.' })
    // the official score has the last word
    Object.assign(steps[steps.length - 1]!, score)
  }
  const share = (side: Side): number => num((d.boxscore?.teams ?? []).find((t: any) => str(t?.team?.id) === base[side].id)?.statistics?.find((x: any) => x?.name === 'possessionPct')?.displayValue)
  const possession = { home: share('home'), away: share('away') }
  return { ...base, sport, steps, possession: possession.home + possession.away > 50 ? possession : null, clock: str(c.status?.displayClock) }
}

/** The minute now: the last step's, and the time gone by since. Stoppage time is 45+ or 90+. */
export function minuteNow(s: PitchStep, now: number): string {
  const top = [45, 90, 105, 120][s.period - 1] ?? 120
  const m = s.wall > 0 && now > s.wall ? Math.floor((s.secs + (now - s.wall) / 1000) / 60) + 1 : 0
  return s.minute.includes('+') ? s.minute : m > top ? `${top}+’` : m > 0 ? `${m}’` : s.minute
}

/** The match's key plays: goals, penalties won, saved or missed, goals taken back by VAR, the woodwork and cards. head: shots
 * on target. The score is written home first. */
export function pitchKeys(inPlay: readonly PitchStep[], abbr: Record<Side, string>): { keys: KeyPlay[]; head: string } {
  const keys: KeyPlay[] = []
  let wonAt = -1
  for (const s of inPlay) {
    if (s.side === null) continue
    const at = { side: s.side, home: s.home, away: s.away, period: s.period, clock: s.minute, when: s.minute }
    // the commentary's own words, less the score it starts a goal with
    const note = s.text.replace(/^(goal!|own goal by [^.]*\.)\s*[^.]*\d+, [^.]*\d+\.\s*/i, '').replace(/^VAR Decision:\s*/i, '')
    if (s.kind === 'goal') keys.push({ ...at, label: s.isOwn ? 'Own goal' : s.isPenalty ? 'Penalty goal' : 'Goal', note, isScore: true, tone: 'score', right: `${s.home}–${s.away}` })
    else if (s.isPenalty && (s.kind === 'save' || s.kind === 'miss')) keys.push({ ...at, label: s.kind === 'save' ? 'Penalty saved' : 'Penalty missed', note, isScore: false, tone: 'bad' })
    else if (/draws a foul in the penalty area|^penalty (?!conceded)[A-Z]/i.test(s.text) && s.secs !== wonAt) {
      wonAt = s.secs
      keys.push({ ...at, label: 'Penalty won', note, isScore: false, tone: 'plain' })
    } else if (s.kind === 'note' && /VAR|cancelled|overturned/i.test(`${s.type} ${s.text}`)) keys.push({ ...at, label: /no goal|cancelled/i.test(`${s.type} ${s.text}`) ? 'Goal ruled out' : 'VAR', note, isScore: false, tone: 'bad', right: `${s.home}–${s.away}` })
    else if (s.kind === 'post') keys.push({ ...at, label: 'Hits the woodwork', note, isScore: false, tone: 'plain' })
    else if (s.kind === 'card') keys.push({ ...at, label: s.isRed ? 'Red card' : 'Yellow card', note: s.who, isScore: false, tone: s.isRed ? 'bad' : 'plain' })
  }
  const shots = (side: Side): string => {
    const mine = inPlay.filter(s => s.side === side && !s.isOwn)
    return `${abbr[side]} ${mine.filter(s => s.kind === 'goal' || s.kind === 'save').length} of ${mine.filter(s => isShot(s.kind)).length}`
  }
  return { keys, head: inPlay.length === 0 ? '' : `Shots on target: ${shots('home')}, ${shots('away')}` }
}

export function pitchViewAt(g: PitchGame, at: number, isFresh: boolean, isReplay: boolean): GameView {
  const past = g.steps.slice(0, at + 1)
  const shown = past.map((s, i) => (s.isQuiet ? -1 : i)).filter(i => i >= 0)
  const lastAt = shown[shown.length - 1] ?? past.length - 1
  const last = past[lastAt] ?? null
  const base: GameView = {
    id: g.id, sport: g.sport, home: g.home, away: g.away, kickoff: g.kickoff, tv: g.tv, note: '', isReplay, isFresh: false,
    phase: 'pre', last: null, before: 50, beforeLane: 0, drive: [], wins: [], scores: [], hoops: null, rink: null, pitch: null, rugby: null,
  }
  if (last === null) return base
  const inPlay = past.filter(s => !s.isShootout)
  const isEnd = at >= g.steps.length - 1
  const tally = (side: Side): PitchTeam => {
    const count = (test: (s: PitchStep) => boolean): number => inPlay.filter(s => s.side === side && test(s)).length
    return {
      // an own goal is nobody's shot
      shots: count(s => isShot(s.kind) && !s.isOwn), onTarget: count(s => (s.kind === 'goal' || s.kind === 'save') && !s.isOwn),
      corners: count(s => s.kind === 'corner'), fouls: count(s => s.kind === 'foul'), offsides: count(s => s.kind === 'offside'),
      yellows: count(s => s.kind === 'card' && !s.isRed), reds: count(s => s.kind === 'card' && s.isRed),
      // the feed gives possession for the match so far, not for an earlier moment
      possession: isEnd && g.possession !== null ? g.possession[side] : null,
    }
  }
  // goals taken back by the video referee are left out: the score went down again after them
  const stood = inPlay.filter((s, i) => s.kind === 'goal' && s.side !== null && !inPlay.slice(i + 1).some(q => q.side === s.side && q.kind === 'note' && q[s.side!] < s[s.side!]))
  const weight = { goal: 1.5, save: 1, post: 1, miss: 0.7, block: 0.6, corner: 0.5 } as Partial<Record<PitchKind, number>>
  const plays = pitchKeys(inPlay, { home: g.home.abbr, away: g.away.abbr })
  return {
    ...base, keys: plays.keys, keysHead: plays.head,
    phase: last.kind === 'end' || (g.state === 'post' && isEnd) ? 'final' : last.kind === 'half' ? 'half' : 'live',
    isFresh: isFresh && lastAt === at,
    pitch: {
      whistle: past.slice(lastAt + 1).reduce<string | null>((w, s) => pitchWhistle(s.type, s.text) ?? w, null),
      last, home: tally('home'), away: tally('away'), score: { home: last.home, away: last.away }, period: last.period,
      shootout: last.isShootout || last.soHome + last.soAway > 0 ? { home: last.soHome, away: last.soAway } : null,
      goals: stood.map(s => ({ side: s.side!, who: s.who, minute: s.minute, isPenalty: s.isPenalty, isOwn: s.isOwn, home: s.home, away: s.away })),
      cards: inPlay.flatMap(s => (s.kind === 'card' && s.side !== null ? [{ side: s.side, who: s.who, minute: s.minute, isRed: s.isRed }] : [])),
      shots: inPlay.flatMap(s => (isShot(s.kind) && s.at !== null && s.side !== null ? [{ side: s.side, x: s.at.x, y: s.at.y, kind: s.kind }] : [])),
      push: inPlay.flatMap(s => (weight[s.kind] !== undefined && s.side !== null ? [{ side: s.side, m: s.secs / 60, w: weight[s.kind]! }] : [])),
    },
  }
}
export { isShot, other }
