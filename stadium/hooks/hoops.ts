// Basketball: reads the NBA feed into plain plays, and a game as it stood at any one of them. The shared parts (teams, the
// chooser's list) are feed.ts. Shots carry a place: x 0 to 50 feet across, y feet out from the rim.
import { LEAGUES, periodName, playedAt } from './leagues'
import { gameHead, num, str } from './feed'
import { courtWhistle } from './calls'
import type { GameHead } from './feed'
import type { GameView, HoopKind, HoopStep, HoopTeam, HoopView, KeyPlay, Side, Sport } from '../types'

export type HoopGame = GameHead & { sport: Sport; steps: HoopStep[] }

function kindOf(type: string, isShot: boolean): HoopKind {
  if (/free ?throw/i.test(type)) return 'free'
  if (isShot) return 'shot'
  if (/turnover/i.test(type)) return 'turnover'
  if (/foul/i.test(type)) return 'foul'
  if (/time ?out/i.test(type)) return 'timeout'
  if (/^end/i.test(type)) return 'end'
  return 'other'
}
/** The shooter's name: the words before "makes" or "misses", or whose shot was blocked. */
const shooterOf = (text: string): string => (/^(.+?) (?:makes|misses)\b/.exec(text)?.[1] ?? /\bblocks (.+?)(?:'s|’s|') /.exec(text)?.[1] ?? '').trim()
/** "Jayson Tatum" as TATUM; "Jaime Jaquez Jr." as JAQUEZ JR. */
export const surname = (name: string): string => name.split(' ').slice(1).join(' ').toUpperCase() || name.toUpperCase()

export function parseHoops(d: any, sport: Sport = 'nba'): HoopGame | undefined {
  const base = gameHead(d)
  if (base === undefined) return undefined
  const wins = new Map<string, number>((d.winprobability ?? []).map((w: any) => [str(w?.playId), num(w?.homeWinPercentage, 0.5)]))
  const steps: HoopStep[] = []
  const seen = new Set<string>()
  let home = 0
  let away = 0
  let wall = 0
  let win: number | null = null
  for (const p of d.plays ?? []) {
    const id = str(p?.id)
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    const type = str(p?.type?.text).replace(/\s+/g, ' ')
    const text = str(p?.text).replace(/\s+/g, ' ').trim()
    const team = str(p?.team?.id)
    const side: Side | null = team === base.home.id ? 'home' : team === base.away.id ? 'away' : null
    // a missed heave at the buzzer is not counted against the shooter (the league's rule since 2025)
    const isHeave = /heave/i.test(type) && p?.scoringPlay !== true
    const kind = isHeave ? 'other' : kindOf(type, p?.shootingPlay === true)
    const x = num(p?.coordinate?.x, -999)
    const y = num(p?.coordinate?.y, -999)
    home = num(p?.homeScore, home)
    away = num(p?.awayScore, away)
    // the list runs by the game clock; a time of day can slip behind (a substitution written up late), so it never goes back
    wall = Math.max(wall, Date.parse(str(p?.wallclock)) || 0)
    win = wins.get(id) ?? win
    const isMade = p?.scoringPlay === true
    steps.push({
      id, kind, type, text, side, home, away, wall, win, isMade,
      points: isMade ? num(p?.scoreValue) : 0,
      isThree: kind === 'shot' && (num(p?.pointsAttempted) === 3 || (isMade && num(p?.scoreValue) === 3)),
      isDunk: /dunk/i.test(type), who: kind === 'shot' || kind === 'free' ? shooterOf(text) : '',
      at: kind === 'shot' && x >= 0 && x <= 50 && y >= -6 && y <= 90 ? { x, y } : null,
      period: num(p?.period?.number, 1), clock: str(p?.clock?.displayValue),
      isQuiet: kind === 'other' || isHeave,
    })
  }
  return { ...base, sport, steps }
}

const RUN = 8
const secsLeft = (clock: string): number => (clock.includes(':') ? clock.split(':').reduce((n, x) => n * 60 + (Number(x) || 0), 0) : Number(clock) || 0)
/** The game's swings: each run of RUN points or more (and the basket that ended it), and lead changes in the last five
 * minutes. head: lead changes, ties and the biggest lead of each side. */
export function hoopKeys(sport: Sport, past: readonly HoopStep[], abbr: Record<Side, string>): { keys: KeyPlay[]; head: string } {
  const keys: KeyPlay[] = []
  const when = (s: HoopStep): string => `${periodName(sport, s.period)} ${s.clock}`
  const score = (h: number, a: number): string => `${a}–${h}`
  const baskets = past.filter(s => s.points > 0 && s.side !== null)
  let run: { side: Side; points: number; from: HoopStep; at: HoopStep; home: number; away: number } | null = null
  let lead = 0
  let changes = 0
  let ties = 0
  const most = { home: 0, away: 0 }
  const endRun = (by: HoopStep | null): void => {
    if (run === null || run.points < RUN) return
    const ended = by === null ? 'Still going.' : `Ended by ${by.who === '' ? abbr[by.side!] : surname(by.who)}${by.points === 3 ? ' from three' : by.points === 1 ? ' at the line' : ''}.`
    keys.push({ side: run.side, label: `${run.points}–0 run`, note: `${score(run.home, run.away)} to ${score(run.at.home, run.at.away)}, ${when(run.from)} to ${run.from.period === run.at.period ? run.at.clock : when(run.at)}. ${ended}`, home: run.at.home, away: run.at.away, period: run.at.period, clock: run.at.clock, isScore: false, when: when(run.at), tone: 'score', right: score(run.at.home, run.at.away) })
  }
  for (const s of baskets) {
    const side = s.side!
    if (run === null || run.side !== side) {
      endRun(s)
      run = { side, points: 0, from: s, at: s, home: s.home - (side === 'home' ? s.points : 0), away: s.away - (side === 'away' ? s.points : 0) }
    }
    run.points += s.points
    run.at = s
    const now = Math.sign(s.home - s.away)
    if (now === 0) ties += 1
    else if (lead !== 0 && now !== lead) {
      changes += 1
      const isLate = s.period >= LEAGUES[sport].periods && secsLeft(s.clock) <= 300
      if (isLate) keys.push({ side, label: 'Takes the lead', note: `${s.who === '' ? abbr[side] : surname(s.who)}, ${s.points === 3 ? 'a three' : s.points === 1 ? 'a free throw' : 'two'}.`, home: s.home, away: s.away, period: s.period, clock: s.clock, isScore: true, when: when(s), tone: 'score', right: score(s.home, s.away) })
    }
    if (now !== 0) lead = now
    most.home = Math.max(most.home, s.home - s.away)
    most.away = Math.max(most.away, s.away - s.home)
  }
  endRun(null)
  const big = (['away', 'home'] as const).filter(x => most[x] > 0).map(x => `${abbr[x]} ${most[x]}`).join(', ')
  return { keys, head: baskets.length === 0 ? '' : `Lead changes ${changes} · Ties ${ties}${big === '' ? '' : ` · Biggest lead ${big}`}` }
}

const EMPTY_TEAM: HoopTeam = { made: 0, tried: 0, threes: 0, threesTried: 0, fouls: 0, top: '', topPoints: 0, quarters: [] }

export function hoopViewAt(g: HoopGame, at: number, isFresh: boolean, isReplay: boolean): GameView {
  const past = g.steps.slice(0, at + 1)
  let lastAt = -1
  past.forEach((s, i) => { if (!s.isQuiet) lastAt = i })
  const last = past[lastAt] ?? null
  const base: GameView = {
    id: g.id, sport: g.sport, home: g.home, away: g.away, kickoff: g.kickoff, tv: g.tv, note: '', isReplay, isFresh: false,
    phase: 'pre', last: null, before: 50, beforeLane: 0, drive: [], wins: [], scores: [], hoops: null,
  }
  if (last === null) return base

  const tally = (side: Side): HoopTeam => {
    const mine = past.filter(s => s.side === side)
    const shots = mine.filter(s => s.kind === 'shot')
    const points = new Map<string, number>()
    for (const s of mine) if (s.points > 0 && s.who !== '') points.set(s.who, (points.get(s.who) ?? 0) + s.points)
    const [top, topPoints] = [...points].sort((a, b) => b[1] - a[1])[0] ?? ['', 0]
    const quarters: number[] = []
    for (const s of past) quarters[s.period - 1] = s[side]
    return {
      ...EMPTY_TEAM, made: shots.filter(s => s.isMade).length, tried: shots.length,
      threes: shots.filter(s => s.isThree && s.isMade).length, threesTried: shots.filter(s => s.isThree).length,
      // an offensive foul does not count towards the bonus
      fouls: mine.filter(s => s.kind === 'foul' && s.period === last.period && !/offensive|technical/i.test(s.type)).length,
      top: surname(top), topPoints, quarters: quarters.map((n, i) => n - (quarters[i - 1] ?? 0)),
    }
  }
  // the run: points in a row by one side, up to now
  let run: HoopView['run'] = null
  for (let i = lastAt; i >= 0; i--) {
    const s = past[i]!
    if (s.points === 0 || s.side === null) continue
    if (run === null) run = { side: s.side, points: 0 }
    else if (run.side !== s.side) break
    run.points += s.points
  }
  const flow: [number, number][] = [[0, 0]]
  for (const s of past) if (s.points > 0) flow.push([Math.round(playedAt(g.sport, s)), s.home - s.away])
  const all = past.flatMap(s => (s.win === null ? [] : [s.win]))
  const skip = Math.max(1, Math.ceil(all.length / 90))
  const isOver = /^end (of )?game/i.test(last.type) || (g.state === 'post' && at >= g.steps.length - 1)
  const prior = past.slice(0, lastAt).reverse().find(s => s.points > 0)
  const lead = (s: { home: number; away: number } | undefined): number => (s === undefined ? 0 : Math.sign(s.home - s.away))
  const swings = hoopKeys(g.sport, past, { home: g.home.abbr, away: g.away.abbr })
  return {
    ...base, keys: swings.keys, keysHead: swings.head,
    phase: isOver ? 'final' : last.kind === 'end' && last.period === LEAGUES[g.sport].periods / 2 ? 'half' : 'live',
    isFresh: isFresh && lastAt === at,
    wins: all.filter((_, i) => i % skip === 0 || i === all.length - 1),
    hoops: {
      whistle: past.slice(lastAt + 1).reduce<string | null>((w, s) => courtWhistle(s.type) ?? w, null),
      isAndOne: last.kind === 'foul' && past.slice(Math.max(0, lastAt - 6), lastAt).some(s => s.kind === 'shot' && s.isMade && s.side !== last.side && s.period === last.period && s.clock === last.clock),
      last, home: tally('home'), away: tally('away'), run, flow, played: Math.round(playedAt(g.sport, last)),
      shots: past.flatMap(s => (s.at === null || s.side === null ? [] : [{ side: s.side, x: s.at.x, y: s.at.y, isMade: s.isMade, isThree: s.isThree }])),
      baskets: past.filter(s => s.kind === 'shot' && s.isMade && s.side !== null).slice(-24).map(s => ({ side: s.side!, who: surname(s.who), points: s.points })),
      isLeadChange: last.points > 0 && lead(last) !== 0 && lead(last) !== lead(prior) && prior !== undefined,
    },
  }
}
