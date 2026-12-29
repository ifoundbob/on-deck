// The band of a soccer match: the whole pitch from the stand. The two elevens stand up the
// field as far as they press; shots go from their real place to where they ended. Claude shows the cards and has tea at half-time.
import { NEAR, R, SKIN, at, awayShirt, capOf, crew, filling, isRivalOf, lastName, lit, little, moment, n1, party, patch, picture, referee, ring, trail, winners, speak } from './bandkit'
import { pitchSays } from './calls'
import { untilText } from './board'
import { lift } from './field'
import { isShot, minuteNow } from './soccer'
import type { Call, Man, Spot } from './bandkit'
import type { GameView, PitchStep, PitchView, Side, Team } from '../types'

const LONG = 52.5 // metres from the centre spot to a goal line
const WIDE = 34 // to a touch line
const upOf = (side: Side): 1 | -1 => (side === 'home' ? 1 : -1)
const other = (side: Side): Side => (side === 'home' ? 'away' : 'home')
/** Metres from the centre spot, as a place in the picture. */
const spotOf = (a: { x: number; y: number }): Spot => [Math.max(-1, Math.min(1, a.x / LONG)), Math.max(0.03, Math.min(0.98, 0.5 - a.y / (2 * WIDE)))]

const player = (id: string, shirt: string, shorts: string, skin: string): string =>
  `<g id="${id}">${R(-2.6, -3.4, 1.7, 2.8, skin)}${R(0.9, -3.4, 1.7, 2.8, skin)}${R(-2.8, -1.8, 2, 1.3, shirt)}${R(0.8, -1.8, 2, 1.3, shirt)}${R(-2.8, -0.7, 2.300, 0.8, '#15181f')}${R(0.7, -0.7, 2.300, 0.8, '#15181f')}${R(-2.8, -5.4, 5.6, 2.4, shorts, 'rx=".500"')}${R(-3, -9, 6, 4, shirt, 'rx="1.100" stroke="#0b1710" stroke-width=".400"')}${R(1.8, -8, 2.400, 1.200, skin)}<circle cy="-11" r="2.200" fill="${skin}"/><path d="M-2.200-11.300a2.200 2.200 0 0 1 4.400 0l-1.200-.600h-2z" fill="#2b1712"/></g>`
const BALL = '<circle r="3.700" fill="#fff" stroke="#15181f" stroke-width=".900"/><path d="M-1.300-.900L0-1.900 1.300-.900.800.700H-.800z" fill="#15181f"/>'

function grass(): string {
  let o = R(0, 40.5, 1000, 60, '#1a5a2b')
  for (let i = 0; i < 14; i++) o += patch(-1 + i / 7, -1 + (i + 1) / 7, 0, 1, `fill="${i % 2 === 0 ? '#2a8a40' : '#247b38'}"`)
  const line = 'fill="none" stroke="#fff" stroke-width="1.400" stroke-opacity=".92"'
  o += trail([[0, 0], [0, 1]], line) + ring(0, 0.5, 9.15 / LONG, 9.15 / (2 * WIDE), line) + ring(0, 0.5, 0.005, 0.03, 'fill="#fff"')
  for (const s of [-1, 1]) {
    const box = (deep: number, half: number): string => patch(s, s * (1 - deep / LONG), 0.5 - half / (2 * WIDE), 0.5 + half / (2 * WIDE), line)
    const bow: Spot[] = Array.from({ length: 9 }, (_, i) => { const t = -0.93 + (1.86 * i) / 8; return [s * (1 - (11 + Math.cos(t) * 9.15) / LONG), 0.5 + (Math.sin(t) * 9.15) / (2 * WIDE)] })
    o += box(16.5, 20.2) + box(5.5, 9.2) + trail(bow, line) + ring(s * (1 - 11 / LONG), 0.5, 0.004, 0.024, 'fill="#fff"')
  }
  o += patch(-1, 1, 0, 1, line)
  return o + [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([u, v]) => { const [x, y] = at(u!, v!); return `<path d="M${x} ${y}v-11" stroke="#fff" stroke-width="1"/><path d="M${x} ${y - 11}l${-u! * 7} 2.300 ${u! * 7} 2.300z" fill="#ffd23c"/>` }).join('')
}
/** A goal, a little wider than it is, so a shot can be told from a miss. */
const GOAL = 0.1
const goal = (s: 1 | -1, isLit = false): string => {
  const [x, y] = at(s, 0.5 + GOAL)
  const [x0, y0] = at(s, 0.5 - GOAL)
  const back = n1(x + s * 12)
  const back0 = n1(x0 + s * 11)
  return `<path d="M${x0} ${y0}V${y0 - 15}H${back0}L${back} ${y - 11}V${y}H${x}Z" fill="${isLit ? '#ffd23c' : '#fff'}" fill-opacity=".28"/><path d="M${x0} ${y0 - 15}L${back0} ${y0 - 12}L${back} ${y - 11}V${y}M${x} ${y - 10}H${back}M${x} ${y - 5}H${back}M${n1(x + s * 4)} ${y - 15}V${y}M${n1(x + s * 8)} ${y - 13}V${y}" fill="none" stroke="#fff" stroke-width=".700" stroke-opacity=".7"/><path d="M${x0} ${y0}V${y0 - 15}L${x} ${y - 16}V${y}" fill="none" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/>`
}

/** Tries so far: a full dot was on target, a ring was not. */
const marks = (k: PitchView, inks: Record<Side, string>, skip: number): string => k.shots.slice(0, k.shots.length - skip).slice(-18).map(t => {
  const [x, y] = at(...spotOf(t))
  return t.kind === 'goal' ? `<circle cx="${x}" cy="${y}" r="3.200" fill="${inks[t.side]}" stroke="#ffd23c" stroke-width="1.500"/>` : t.kind === 'save' ? `<circle cx="${x}" cy="${y}" r="2.300" fill="${inks[t.side]}" stroke="#fff" stroke-width=".600" opacity=".7"/>` : `<circle cx="${x}" cy="${y}" r="2.200" fill="none" stroke="${inks[t.side]}" stroke-width="1.300" opacity=".75"/>`
}).join('')

// a back four, three in the middle, three up front: [how far up, 0 own goal to 1 theirs; across]
const SHAPE: Spot[] = [[0.18, 0.14], [0.13, 0.38], [0.13, 0.64], [0.18, 0.88], [0.42, 0.26], [0.36, 0.5], [0.42, 0.76], [0.7, 0.16], [0.76, 0.5], [0.7, 0.86]]
/** Who has pressed in the last ten minutes, -1 the away side to 1 the home side. */
const pressing = (k: PitchView): number => {
  const m = k.last.secs / 60
  const sum = (side: Side): number => k.push.filter(p => p.side === side && p.m > m - 10).reduce((n, p) => n + p.w, 0)
  const [h, a] = [sum('home'), sum('away')]
  return h + a < 1 ? 0 : (h - a) / (h + a + 1)
}
/** The two elevens around the ball; lean: which way the match leans. ready: a penalty, everybody behind the box. */
function elevens(spot: Spot, lean: number, has: Side | null, gone: Record<Side, number>, ready: 'play' | 'penalty' | 'corner' | 'kickoff' | 'shootout'): Man[] {
  const men: Man[] = []
  for (const side of ['home', 'away'] as const) {
    const up = upOf(side)
    const push = Math.max(-0.45, Math.min(0.45, (lean * 0.28 + spot[0] * 0.34) * up))
    const id = side === 'home' ? 'hp' : 'vp'
    const [gx, gy] = at(-up * 0.975, 0.55)
    men.push({ x: gx, y: gy, id: side === 'home' ? 'hk' : 'vk', look: up, isFixed: true })
    SHAPE.slice(0, 10 - Math.min(4, gone[side])).forEach(([deep, v], i) => {
      let u = (deep * 1.55 - 0.86 + push) * up
      let w = v + (spot[1] - v) * 0.12
      if (ready === 'kickoff') u = Math.min(-0.03, deep * 1.05 - 0.9) * up
      if (ready === 'shootout') { u = (side === 'home' ? -0.05 : 0.05); w = 0.06 + i * 0.095 }
      if (ready === 'penalty' && has !== null) { const s = upOf(has); u = s * (0.655 - (i % 5) * 0.035 - (side === has ? 0 : 0.018)); w = 0.08 + i * 0.09 }
      if (ready === 'corner' && has !== null) { const s = upOf(has); if (side !== has || i > 3) { u = s * (0.86 - (i % 4) * 0.045 - (side === has ? 0.02 : 0)); w = 0.26 + ((i * 3) % 7) * 0.08 } }
      const [x, y] = at(Math.max(-0.95, Math.min(0.95, u)), Math.max(0.08, Math.min(0.97, w)))
      men.push({ x, y, id: `${id}${i % 3}`, look: up })
    })
  }
  if (has !== null) {
    // the nearest of that side has the ball
    const [x, y] = at(...spot)
    const own = men.filter(m => m.id.startsWith(has === 'home' ? 'hp' : 'vp')).sort((p, q) => Math.hypot(p.x - x, (p.y - y) * 2) - Math.hypot(q.x - x, (q.y - y) * 2))[0]
    if (own !== undefined) Object.assign(own, { x: x - upOf(has) * 7, y: Math.min(NEAR - 1, y + 1.5), isFixed: true })
  }
  return men
}

/** The last thing that happened, in a few words. */
function told(s: PitchStep, t: Team | null): string {
  const who = lastName(s.who)
  if (s.kind === 'goal') return s.isOwn ? who : `${who}${s.isShootout ? '' : s.isPenalty ? ', a penalty' : s.with === '' ? '' : `, from ${lastName(s.with)}`}`
  if (s.kind === 'save') return `${who}${s.isPenalty ? "'s penalty is saved" : "'s shot is saved"}`
  if (s.kind === 'miss') return s.isPenalty ? `${who} misses the penalty` : /too high/i.test(s.text) ? `${who} shoots over` : `${who} shoots wide`
  if (s.kind === 'block') return `${who}'s shot is blocked`
  if (s.kind === 'post') return `${who} hits the woodwork`
  if (s.kind === 'corner') return `Corner, ${t?.abbr ?? ''}`.replace(/, $/, '')
  if (s.kind === 'offside') return `Offside${who === '' ? '' : `, ${who}`}`
  if (s.kind === 'card') return who
  if (s.kind === 'foul') return `Foul${who === '' ? '' : ` by ${who}`}`
  if (s.kind === 'sub') return `${who} on${s.with === '' ? '' : `, ${lastName(s.with)} off`}`
  return /added time/i.test(s.text) ? s.text.replace(/^.*?(\d+) minutes?.*$/i, '$1 minutes added').replace(/^1 minutes/, '1 minute') : /VAR/i.test(`${s.type} ${s.text}`) ? s.text.replace(/^VAR Decision:\s*/i, '').replace(/\.$/, '') : ''
}
const labelOf = (s: PitchStep): string => {
  if (s.kind === 'goal') return s.isOwn ? 'Own goal' : 'Goal'
  if (s.kind === 'card') return s.isRed ? 'Red card' : 'Yellow card'
  if (s.isPenalty && isShot(s.kind)) return s.kind === 'save' ? 'Penalty saved' : 'Penalty missed'
  if (s.kind === 'note' && /VAR|cancelled|overturned/i.test(`${s.type} ${s.text}`)) return /no goal|cancelled/i.test(`${s.type} ${s.text}`) ? 'Goal ruled out' : 'Video check'
  return ''
}

/** Half-time: a table, an urn and four little Claudes with a cup of tea. */
const tea = (home: Team, away: Team): string => {
  const cup = `<path d="M20.500 8.500h5v4a1.500 1.500 0 0 1-1.500 1.500h-2a1.500 1.500 0 0 1-1.500-1.500z" fill="#fff" stroke="#8fa3b0" stroke-width=".400"/><path d="M25.500 9.500h1.600v2.200H25.500" fill="none" stroke="#fff" stroke-width=".700"/>${R(21, 8.5, 4, 1, '#a5673a')}<path class="steam" d="M22 7q1.500-1.500 0-3t0-3" fill="none" stroke="#fff" stroke-width=".800"/>${R(20, 11.4, 1.8, 1.8, '#d97757')}${R(6.2, 11.6, 1.8, 3, '#d97757')}`
  const one = (x: number, y: number, t: Team, look: 1 | -1, i: number): string => `<g class="step" style="animation-delay:-${(i % 2) * 0.35}s">${little(x, y, { hat: capOf(t.color), shirt: t.color, gear: cup, isGlad: true, look, size: 1.35 })}</g>`
  const steam = [0, 1, 2].map(i => `<path class="steam" style="animation-delay:-${i * 0.8}s" d="M${497 + i * 5} 50q3-3 0-6t0-6" fill="none" stroke="#fff" stroke-width="1.200"/>`).join('')
  const urn = `${R(491, 53, 22, 21, '#c9ced6', 'rx="4"')}${R(494, 56, 4, 15, '#f1f4f7', 'rx="2"')}${R(496, 50, 12, 3, '#9aa5b1', 'rx="1.500"')}<path d="M513 68h5v3" fill="none" stroke="#6b7682" stroke-width="2"/><circle cx="502" cy="62" r="2" fill="#ff5a4f"/>`
  const plates = [452, 468, 534, 550].map((x, i) => `<ellipse cx="${x}" cy="73.500" rx="7" ry="1.800" fill="#fff"/>${i % 2 === 0 ? `<path d="M${x - 4} 72.500a4 4 0 0 1 8 0z" fill="#ff9d2f"/>` : `${R(x - 4, 70, 8, 2.6, '#d9a441', 'rx="1"')}`}`).join('')
  return one(330, 84, home, 1, 0) + one(388, 92, home, 1, 1) + R(434, 74, 134, 4, '#8a5a34', 'rx="1"') + R(434, 77, 134, 8, home.color) + R(434, 83, 134, 2, '#fff') + R(440, 85, 4, 9, '#5e3a1f') + R(558, 85, 4, 9, '#5e3a1f') + plates + urn + steam + one(614, 92, away, -1, 1) + one(672, 84, away, -1, 0)
}

const MOVES = '.steam{animation:steam 3s linear infinite}@keyframes steam{0%{opacity:0;transform:translateY(2px)}30%{opacity:.9}100%{opacity:0;transform:translateY(-6px)}}.wave{animation:wave .5s ease-in-out 12 alternate;transform-box:fill-box;transform-origin:0 100%}@keyframes wave{to{transform:rotate(16deg)}}'

/** The band for one moment of a soccer match. */
export function pitchBand(v: GameView, fan: string, now: number): { svg: string; alt: string } | undefined {
  const { home, away } = v
  if (home === null || away === null || v.phase === 'none') return undefined
  const k = v.pitch ?? null
  const s = k?.last ?? null
  const isLive = v.phase === 'live' && k !== null && s !== null
  const [h, a] = [k?.score.home ?? 0, k?.score.away ?? 0]
  const shoot = k?.shootout ?? null
  const gap = h - a || (shoot === null ? 0 : shoot.home - shoot.away)
  const won: Side | null = v.phase !== 'final' || gap === 0 ? null : gap > 0 ? 'home' : 'away'
  const teamOf = (side: Side): Team => (side === 'home' ? home : away)
  const worn = awayShirt(home, away)
  const inks = { home: lift(home.color, 0.3), away: worn === '#f4f6f8' ? worn : lift(worn, 0.3) }
  let play = goal(-1) + goal(1)
  let big = ''
  let css = ''
  let isBig = false
  let isRival = false
  const lean = k === null ? 0 : pressing(k)
  if (isLive && k !== null && s !== null) {
    const side = s.side ?? 'home'
    const up = upOf(side)
    const isTry = isShot(s.kind) && s.side !== null
    const isPenalty = s.isPenalty && isTry
    const spot: Spot = s.isShootout && isTry ? [(1 - 11 / LONG) * up, 0.5] : isPenalty ? [up * (1 - 11 / LONG), 0.5] : s.kind === 'corner' ? [up * 0.995, s.at !== null && s.at.y > 0 ? 0.03 : 0.97] : s.at !== null ? spotOf(s.at) : isTry ? [up * 0.78, 0.5] : [Math.max(-0.5, Math.min(0.5, lean * 0.5)), 0.5]
    const [x, y] = at(...spot)
    const isActed = v.isFresh && isTry
    const gone = { home: k.home.reds, away: k.away.reds }
    // a goal is followed by a kick-off only when the next thing happens
    const ready = s.isShootout ? 'shootout' : isPenalty ? 'penalty' : s.kind === 'corner' ? 'corner' : s.kind === 'note' && /begins/i.test(s.text) ? 'kickoff' : 'play'
    const isPlaced = isTry || s.kind === 'corner' || (s.at !== null && ['foul', 'offside'].includes(s.kind))
    // the free kick is the other side's
    const has = !isPlaced || s.side === null ? null : s.kind === 'foul' ? other(s.side) : s.side
    const men = elevens(ready === 'kickoff' ? [0, 0.5] : spot, lean, has, gone, ready)
    let shot = ''
    let end: Spot = [x + up * 2, y - 1]
    let after = ''
    if (isTry) {
      // how far across the goal it went: the goal is drawn wider than it is
      const across = s.to === null ? 0 : (s.to.y / 3.66) * GOAL
      const [gx, gy] = at(up, 0.5 - Math.max(-0.42, Math.min(0.42, across)))
      const target: Spot = s.kind === 'goal' ? [n1(gx + up * 6), n1(gy - 4)] : s.kind === 'save' ? [n1(gx - up * 11), n1(gy - 5)] : s.kind === 'post' ? [gx, n1(gy - 8)] : s.kind === 'miss' ? [n1(Math.max(6, Math.min(994, gx + up * 5))), n1(gy - (Math.abs(across) < GOAL ? 22 : 3))] : [n1(x + (gx - x) * 0.4), n1(y + (gy - y) * 0.4)]
      const far = Math.abs(target[0] - x)
      const high = n1(Math.min(y, target[1]) - Math.min(20, 5 + far * 0.08))
      const mid = n1((x + target[0]) / 2)
      const path = `M${x} ${y - 2}Q${mid} ${high} ${target[0]} ${target[1]}`
      const ink = s.kind === 'goal' ? '#ffd23c' : '#ffffff'
      shot = `<path${isActed ? ' class="draw" pathLength="1"' : ''} d="${path}" fill="none" stroke="#06120b" stroke-width="5" stroke-opacity=".35" stroke-linecap="round"/><path${isActed ? ' class="draw" pathLength="1"' : s.kind === 'goal' ? '' : ' stroke-dasharray="6 4"'} d="${path}" fill="none" stroke="${ink}" stroke-width="2.800" stroke-linecap="round"/>`
      if (isActed) css = `@keyframes fly{from{transform:translate(${x}px,${y - 2}px)}50%{transform:translate(${mid}px,${n1((y - 2 + target[1]) / 4 + high / 2)}px)}}`
      end = target
    } else if (s.kind === 'offside' && s.at !== null) after = trail([[spot[0], 0], [spot[0], 1]], 'stroke="#ffd23c" stroke-width="1.800" stroke-dasharray="5 4"')
    const says = k.whistle ? { words: k.whistle } : pitchSays(s)
    const call: Call = k.whistle ? 'stand' : s.kind === 'card' ? (s.isRed ? 'red' : 'yellow') : s.kind === 'sub' ? 'board' : s.kind === 'offside' ? 'flag' : s.kind === 'foul' ? 'arm' : s.kind === 'goal' ? 'good' : s.kind === 'corner' ? 'first' : s.kind === 'note' && labelOf(s) === 'Goal ruled out' ? 'nope' : 'stand'
    const isShown = !k.whistle && (s.kind === 'card' || s.kind === 'sub')
    const refAt = isShown ? 500 : at(Math.max(-0.8, Math.min(0.8, spot[0] - up * 0.2)), 0.9)[0]
    play = `${marks(k, inks, isTry && s.at !== null ? 1 : 0)}${goal(-1)}${goal(1)}${crew(men, 1)}${shot}<g${isActed ? ' class="ball"' : ''} transform="translate(${n1(end[0])} ${n1(end[1])})">${BALL}</g>${after}`
    isBig = v.isFresh && s.kind === 'goal' && s.side !== null && !s.isShootout
    if (isBig) {
      const t = teamOf(side)
      isRival = isRivalOf(fan, t, home, away)
      big = moment('GOAL', t, isRival, party(t, 80))
    }
    play += `<g${isBig ? ' class="late"' : ''}>${referee(refAt, 94, call, isShown ? 1 : up, isShown ? 1.9 : 1.2)}${isShown ? speak(refAt + 14, 86, 1, says.words, says.paper, says.ink) : speak(refAt, 94, up === 1 ? -1 : 1, says.words, says.paper, says.ink, isActed && !isBig ? 0.95 : 0)}</g>`
  } else if (v.phase === 'half') play += tea(home, away)
  else if (won !== null) play += winners(teamOf(won), !isRivalOf(fan, teamOf(won), home, away), 'Full time!')
  else {
    const [x, y] = at(0, 0.5)
    play += crew(elevens([0, 0.5], 0, null, { home: 0, away: 0 }, 'kickoff'), 1) + `<g transform="translate(${x} ${y})">${BALL}</g>${referee(x - 34, 94, 'stand', 1, 1.2)}${speak(x - 34, 94, -1, v.phase === 'final' ? 'Full time!' : v.kickoff - now < 900_000 ? 'Captains, please!' : '')}`
  }
  const isIn = k !== null && s !== null && v.phase !== 'pre'
  const shots = k === null ? 0 : k.home.shots + k.away.shots
  const share = won !== null ? (won === 'home' ? 0.94 : 0.06) : k === null ? 0.5 : (k.home.shots + 3) / (shots + 6)
  const key = isLive ? labelOf(s!) : ''
  const press = Math.abs(lean) >= 0.4 ? `${lean > 0 ? home.abbr : away.abbr} pressing` : ''
  const tally = k === null ? '' : `Shots ${k.home.shots}–${k.away.shots}`
  const minute = s === null ? '' : v.isReplay ? s.minute : minuteNow(s, now)
  const scorers = k === null ? '' : (['home', 'away'] as const).map(side => k.goals.filter(g => g.side === side).map(g => `${lastName(g.who)} ${g.minute}`).join(', ')).filter(Boolean).join('  ·  ')
  const board = lit(home, away, {
    score: isIn ? { home: h, away: a } : null, won, isLoud: isBig,
    left: !isIn ? '' : shoot !== null ? `Penalties ${shoot.home}–${shoot.away}` : key !== '' ? key : isLive && press !== '' ? press : tally,
    ink: key === 'Red card' || /ruled out|missed|saved/.test(key) ? '#ff8a7a' : key !== '' ? '#ffd23c' : '#ffc45e',
    mid: !isIn ? untilText(v.kickoff, now, 'Kick-off') : v.phase === 'final' ? 'FULL TIME' : v.phase === 'half' ? (s!.period > 1 ? 'BREAK' : 'HALF-TIME') : s!.isShootout ? 'SHOOTOUT' : minute === '' ? 'LIVE' : minute,
    right: !isIn ? v.tv : isLive ? told(s!, s!.side === null ? null : teamOf(s!.side)) : scorers === '' ? tally : scorers,
  })
  const kits = [0, 1, 2].map(i => player(`hp${i}`, home.color, '#f4f6f8', SKIN[[0, 2, 4][i]!]!) + player(`vp${i}`, worn, worn === '#f4f6f8' ? away.color : '#15181f', SKIN[[2, 1, 0][i]!]!)).join('') + player('hk', '#ffb52e', '#15181f', SKIN[0]!) + player('vk', '#43d1c0', '#15181f', SKIN[2]!)
  return {
    svg: picture(home, away, { css: MOVES + css, defs: kits, share, full: isIn ? 1 : filling(v.kickoff, now), isUp: (isBig && !isRival) || won !== null, ground: grass(), play: play + big, board }),
    alt: !isIn ? `${home.city} v ${away.city}, ${untilText(v.kickoff, now, 'kick-off')}` : `${home.city} ${h}, ${away.city} ${a}. ${v.phase === 'final' ? 'Full time' : v.phase === 'half' ? 'Half-time' : `${minute}${minute === '' ? '' : '. '}${s!.text}`}`,
  }
}
