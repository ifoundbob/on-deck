// The band of a basketball game: the floor from the stands. Each shot rises from its real
// place, and the last makes and misses stay on the wood. A run heats the ball up. The home side shoots at the right.
import { BIG, NEAR, R, SKIN, at, awayShirt, capOf, crew, filling, isRivalOf, lastName, lit, little, moment, n1, party, patch, picture, referee, trail, winners, speak } from './bandkit'
import { courtSays } from './calls'
import { untilText } from './board'
import { esc } from './field'
import { LEAGUES, periodName } from './leagues'
import type { Call, Man, Spot } from './bandkit'
import type { GameView, HoopStep, HoopView, Side, Sport, Team } from '../types'

const HALF = 47 // feet from the middle to a baseline
const HOT = 6 // points in a row that set the ball alight
const RIM_U = 1 - 5.25 / HALF
const upOf = (side: Side): 1 | -1 => (side === 'home' ? 1 : -1)
/** Feet out from the rim and across the floor, as a place in the picture. */
const spotOf = (side: Side, x: number, out: number): Spot => {
  const up = upOf(side)
  return [Math.max(-0.99, Math.min(0.99, up * (RIM_U - out / HALF))), Math.max(0.04, Math.min(0.97, side === 'home' ? x / 50 : 1 - x / 50))]
}
/** The rim in the air: over the lane, a little in from the baseline. */
const rimAt = (up: 1 | -1): Spot => { const [x, y] = at(up * RIM_U, 0.5); return [n1(x - up * 1), n1(y - 27)] }

const player = (id: string, shirt: string, trim: string, skin: string): string =>
  `<g id="${id}">${R(-2.8, -3.2, 1.7, 2.6, skin)}${R(0.9, -3.2, 1.7, 2.6, skin)}${R(-3.2, -0.9, 2.6, 0.9, '#f4f6f8')}${R(0.7, -0.9, 2.6, 0.9, '#f4f6f8')}${R(-3, -5.6, 6, 2.8, shirt, 'rx=".600"')}${R(-2.9, -9, 5.8, 3.8, shirt, `rx="1" stroke="#1b1206" stroke-width=".400"`)}${R(-3, -5.8, 6, 0.8, trim)}${R(2.2, -9.6, 1.4, 3.6, skin)}${R(-3.6, -8.4, 1.4, 3.2, skin)}<circle cy="-11.200" r="2.300" fill="${skin}"/><path d="M-2.300-11.600a2.300 2.300 0 0 1 4.600 0l-1.200-.700h-2.200z" fill="#2b1712"/></g>`
const BALL = '<circle r="4.200" fill="#f08a3c" stroke="#3a1c08" stroke-width="1"/><path d="M-4.200 0h8.400M0-4.200v8.400M-3-3q3 3 0 6M3-3q-3 3 0 6" fill="none" stroke="#3a1c08" stroke-width=".700"/>'
const FLAME = '<path class="flick" d="M-4.500 2Q-9-6-3-11Q-3.500-6.500-.500-8.500Q-1-13 3-15.500Q2-10 5.500-7Q8-2 4.500 2Z" fill="#ff6a2b"/><path class="flick" style="animation-delay:-.2s" d="M-2.500 2Q-5-3-1.500-6Q-1-3 1-5Q1-8 2.500-9.500Q2-5 3.500-3Q4 0 2.500 2Z" fill="#ffd23c"/>'

/** The three-point line of a league, as it lies on the floor. */
const arcOf = (sport: Sport, up: 1 | -1): string => {
  const { arc, corner } = LEAGUES[sport]
  const spots: Spot[] = [[up, 0.5 - corner / 50]]
  const from = Math.asin(corner / arc)
  for (let i = 0; i <= 18; i++) { const t = -from + (2 * from * i) / 18; spots.push([up * (RIM_U - (Math.cos(t) * arc) / HALF), 0.5 + (Math.sin(t) * arc) / 50]) }
  spots.push([up, 0.5 + corner / 50])
  return trail(spots, 'fill="none" stroke="#fff" stroke-width="1.500" stroke-opacity=".9"')
}
function floor(home: Team, away: Team, sport: Sport): string {
  const { lane } = LEAGUES[sport]
  let o = R(0, 40.5, 1000, 60, home.color) + R(0, 40.5, 1000, 60, '#000', 'opacity=".55"') + patch(-1, 1, 0, 1, 'fill="#d9a062"')
  const tones = ['#d29754', '#dda86c', '#cf9250']
  for (let i = 0; i < 36; i++) o += patch(-1 + i / 18, -1 + (i + 1) / 18, 0, 1, `fill="${tones[(i * 5) % 3]}" opacity=".55"`)
  // the lights on the lacquer
  o += [-0.6, -0.2, 0.2, 0.6].map(u => { const [x, y] = at(u, 0.3); return `<ellipse cx="${x}" cy="${y}" rx="52" ry="5" fill="#fff" opacity=".13"/>` }).join('')
  for (const up of [-1, 1] as const) {
    const paint = up < 0 ? home.color : awayShirt(home, away)
    o += patch(up, up * (1 - 19 / HALF), 0.5 - lane / 100, 0.5 + lane / 100, `fill="${paint}" stroke="#fff" stroke-width="1.500"`) + arcOf(sport, up)
    const spots: Spot[] = Array.from({ length: 13 }, (_, i) => { const t = -Math.PI / 2 + (Math.PI * i) / 12; return [up * (1 - 19 / HALF - (Math.cos(t) * 6) / HALF), 0.5 + (Math.sin(t) * 6) / 50] })
    o += trail(spots, 'fill="none" stroke="#fff" stroke-width="1.300"')
  }
  const [x, y] = at(0, 0.5)
  o += trail([[0, 0], [0, 1]], 'stroke="#fff" stroke-width="1.500"') + `<ellipse cx="${x}" cy="${y}" rx="60" ry="15" fill="${home.color}" stroke="#fff" stroke-width="1.500"/><text x="${x}" y="${y + 6.5}" text-anchor="middle" ${BIG} font-size="18" letter-spacing="1" fill="#fff">${esc(home.abbr)}</text>`
  return o + patch(-1, 1, 0, 1, 'fill="none" stroke="#fff" stroke-width="1.800"')
}
/** A basket from the side: the post behind the baseline, the glass, the rim and its net. */
const basket = (up: 1 | -1, isLit: boolean, isHot: boolean): string => {
  const [x, y] = rimAt(up)
  const [post, foot] = at(up * 1.012, 0.5)
  const glass = n1(x + up * 10)
  const post2 = `d="M${post} ${foot + 1}V${y - 4}L${glass} ${y - 6}" fill="none" stroke-linejoin="round"`
  return `<path ${post2} stroke="#0b0f13" stroke-width="5.200"/><path ${post2} stroke="#9aa6b2" stroke-width="3"/><path d="M${glass} ${y - 17}l${up * 4} 6v14l${-up * 4}-5z" fill="${isLit ? '#ff5a4f' : '#ffffff'}" fill-opacity=".85" stroke="#c8303f" stroke-width="1.200"/>` +
    (isHot ? `<g transform="translate(${n1(x - up * 1)} ${y + 1}) scale(1.100)">${FLAME}</g>` : '') +
    `<path class="net" d="M${n1(x - 7)} ${y}l3 10h8l3-10M${n1(x - 3.500)} ${y}l5 10M${n1(x + 3.500)} ${y}l-5 10" fill="none" stroke="#fff" stroke-width=".900"/><path d="M${n1(x - 7.500)} ${y}h15H${glass}" fill="none" stroke="#ff6a2b" stroke-width="2.200"/>`
}

/** The last sixteen shots: a full dot went in, a ring did not. */
const marks = (h: HoopView, inks: Record<Side, string>, skip: number): string =>
  h.shots.slice(0, h.shots.length - skip).slice(-16).map(t => {
    const [x, y] = at(...spotOf(t.side, t.x, t.y))
    return t.isMade ? `<circle cx="${x}" cy="${y}" r="2.900" fill="${inks[t.side]}" stroke="#fff" stroke-width="1"/>` : `<circle cx="${x}" cy="${y}" r="2.300" fill="none" stroke="${inks[t.side]}" stroke-width="1.300" opacity=".6"/>`
  }).join('')

/** The ten on the floor: the side with the ball spread around the basket, the other between it and the rim. */
function five(side: Side, spot: Spot | null, isLine: boolean): Man[] {
  const up = upOf(side)
  const other: Side = side === 'home' ? 'away' : 'home'
  const man = (out: number, v: number, s: Side, i: number, isFixed = false): Man => { const [x, y] = at(up * (RIM_U - out / HALF), v); return { x, y, id: `${s === 'home' ? 'hp' : 'vp'}${i % 3}`, look: (s === side ? up : -up) as 1 | -1, isFixed } }
  // a free throw: along the lane; else around the arc
  const near: Spot[] = isLine ? [[7, 0.3], [7, 0.72], [25, 0.3], [26, 0.74]] : [[25, 0.5], [21, 0.12], [20, 0.9], [6, 0.32], [8, 0.7]]
  const far: Spot[] = isLine ? [[4, 0.28], [4, 0.74], [10, 0.27], [10, 0.76], [24, 0.5]] : [[21, 0.52], [17, 0.2], [16, 0.82], [4, 0.4], [6, 0.62]]
  const men = far.map(([a, b], i) => man(a, b, other, i))
  if (spot === null) return [...near.slice(0, 5).map(([a, b], i) => man(a, b, side, i)), ...men]
  const [x, y] = at(...spot)
  // whoever stood nearest is the one who shoots
  const rest = near.map(([a, b], i) => man(a, b, side, i)).sort((p, q) => Math.hypot(q.x - x, (q.y - y) * 3) - Math.hypot(p.x - x, (p.y - y) * 3)).slice(0, 4)
  return [{ x, y: Math.min(NEAR - 1, y + 1), id: `${side === 'home' ? 'hp' : 'vp'}0`, look: up, isFixed: true }, ...rest, ...men]
}
/** Both sides around their coach. */
const huddles = (): Man[] => (['home', 'away'] as const).flatMap(side => Array.from({ length: 5 }, (_, i): Man => {
  const t = (i / 5) * Math.PI * 2
  const [x, y] = [(side === 'home' ? 250 : 750) + Math.cos(t) * 21, 68 + Math.sin(t) * 9]
  return { x, y, id: `${side === 'home' ? 'hp' : 'vp'}${i % 3}`, look: Math.cos(t) > 0 ? -1 : 1, isFixed: true }
}))

const nameOf = (who: string): string => { const n = lastName(who); return n === n.toUpperCase() ? n.charAt(0) + n.slice(1).toLowerCase() : n }
function told(s: HoopStep, v: GameView): string {
  const who = nameOf(s.who)
  const at = who === '' ? '' : `${who} `
  if (s.kind === 'shot') return `${at}${s.isMade ? (s.isDunk ? 'dunks it' : s.isThree ? 'hits a three' : 'scores') : s.isDunk ? 'misses the dunk' : s.isThree ? 'misses a three' : 'misses'}`.trim()
  if (s.kind === 'free') return `${at}${s.isMade ? 'makes the free throw' : 'misses the free throw'}`.trim()
  const team = s.side === null ? '' : s.side === 'home' ? v.home!.abbr : v.away!.abbr
  if (s.kind === 'foul') return `${/offensive/i.test(s.type) ? 'Offensive foul' : /technical/i.test(s.type) ? 'Technical foul' : 'Foul'}${team === '' ? '' : ` on ${team}`}`
  if (s.kind === 'turnover') return `Turnover${team === '' ? '' : `, ${team}`}`
  if (s.kind === 'timeout') return /TV/.test(s.type) ? 'TV timeout' : `Timeout${team === '' ? '' : `, ${team}`}`
  return ''
}
/** The best scorer of each side. */
const tops = (h: HoopView): string => [h.home, h.away].filter(t => t.top !== '').map(t => `${nameOf(` ${t.top}`)} ${t.topPoints}`).join('  ·  ')

/** The team's fouls of this period, lamp by lamp; all of them gold once the other side shoots for each. */
const lamps = (side: Side, fouls: number, most: number): string => most === 0 ? '' : Array.from({ length: most }, (_, i) => {
  const isOn = i < fouls
  const x = side === 'home' ? 5 + i * 9.5 : 995 - 7 - i * 9.5
  return R(x, 21.8, 7, 2, isOn ? (fouls >= most ? '#ffd23c' : '#ffffff') : '#000000', isOn ? 'rx="1"' : 'rx="1" opacity=".35"')
}).join('')

/** The half-time show: little Claudes run up, bounce and dunk. */
const show = (home: Team, away: Team): string => {
  const [rx] = rimAt(1)
  const [lx] = rimAt(-1)
  const tramp = (x: number): string => `<path d="M${x - 15} 84h30M${x - 12} 84l-4 9M${x + 12} 84l4 9" stroke="#15181f" stroke-width="2.400" stroke-linecap="round"/><path d="M${x - 13} 83.500h26" stroke="#4aa8ff" stroke-width="2"/>`
  const jump = (way: 1 | -1, t: Team): string => `<g class="${way > 0 ? 'leap' : 'peal'}">${little(0, 0, { shirt: t.color, hat: capOf(t.color), isGlad: true, look: way, gear: R(20, 4, 2, 8, '#d97757') + R(6.2, 11.6, 1.8, 3, '#d97757') + '<g transform="translate(22 1)">' + BALL + '</g>' })}</g>`
  const wait = (x: number, i: number, way: 1 | -1, t: Team): string => `<g class="step" style="animation-delay:-${(i % 2) * 0.35}s">${little(x, 92 - (i % 2) * 5, { shirt: t.color, hat: capOf(t.color), look: way })}</g>`
  return tramp(rx - 60) + tramp(lx + 60) + jump(1, home) + jump(-1, away) + [0, 1, 2, 3].map(i => wait(rx - 178 - i * 30, i, 1, home) + wait(lx + 178 + i * 30, i, -1, away)).join('')
}

/** The band for one moment of a basketball game. */
export function courtBand(v: GameView, fan: string, now: number): { svg: string; alt: string } | undefined {
  const { home, away } = v
  if (home === null || away === null || v.phase === 'none') return undefined
  const h = v.hoops
  const s = h?.last ?? null
  const league = LEAGUES[v.sport]
  const isLive = v.phase === 'live' && h !== null && s !== null
  const [a, b] = [s?.home ?? 0, s?.away ?? 0]
  const won: Side | null = v.phase !== 'final' || a === b ? null : a > b ? 'home' : 'away'
  const worn = awayShirt(home, away)
  const inks = { home: home.color, away: worn === '#f4f6f8' ? away.color : worn }
  const teamOf = (side: Side): Team => (side === 'home' ? home : away)
  const run = isLive && h!.run !== null && h!.run.points >= HOT ? h!.run : null
  const period = s === null ? '' : periodName(v.sport, s.period)
  const isLate = s !== null && s.period >= league.periods && secs(s.clock) <= 300
  let play = ''
  let big = ''
  let css = ''
  let isBig = false
  let isRival = false
  let isHotLeft = false
  let isHotRight = false
  if (isLive && h !== null && s !== null) {
    const side = s.side ?? 'home'
    const up = upOf(side)
    const isTry = (s.kind === 'shot' || s.kind === 'free') && s.side !== null
    const spot: Spot | null = s.kind === 'free' ? [up * (1 - 19 / HALF), 0.52] : s.at !== null && s.side !== null ? spotOf(side, s.at.x, s.at.y) : isTry ? spotOf(side, 25, 8) : null
    const [rx, ry] = rimAt(up)
    const isHot = run !== null && s.side === run.side && isTry && s.isMade
    if (run !== null && run.points >= 10) run.side === 'home' ? (isHotRight = true) : (isHotLeft = true)
    const isRest = s.kind === 'timeout' || s.kind === 'end'
    const dunk = s.isDunk && s.isMade
    const men = isRest ? huddles() : five(side, dunk ? null : spot, s.kind === 'free').slice(0, dunk ? 9 : 10)
    if (dunk) men.splice(3, 1)
    const isActed = v.isFresh && isTry
    let ball = ''
    let shot = ''
    let after = ''
    if (isTry && spot !== null) {
      const [x, y] = at(...spot)
      const from: Spot = [x + up * 3, y - 14]
      const far = Math.abs(rx - from[0])
      const top = n1(Math.max(27, Math.min(from[1], ry) - 8 - far * 0.075))
      // a miss comes off the rim
      const out: Spot = s.isMade ? [rx, ry + 9] : [n1(rx - up * 24), n1(ry + 16)]
      const mid = n1((from[0] + rx) / 2)
      const ctrl = n1(2 * top - (from[1] + ry) / 2)
      const path = `M${from[0]} ${from[1]}Q${mid} ${ctrl} ${rx} ${ry - 2}${s.isMade ? '' : `Q${n1(rx - up * 10)} ${ry - 12} ${out[0]} ${out[1]}`}`
      const ink = isHot ? '#ff7a2b' : s.isMade ? '#ffffff' : '#f3e2cc'
      if (!dunk) shot = `<path${isActed ? ' class="draw" pathLength="1"' : ''} d="${path}" fill="none" stroke="#1b1206" stroke-width="5" stroke-opacity=".4" stroke-linecap="round"/><path${isActed ? ' class="draw" pathLength="1"' : s.isMade ? '' : ' stroke-dasharray="5 4"'} d="${path}" fill="none" stroke="${ink}" stroke-width="${isHot ? 3.6 : 2.8}" stroke-linecap="round"/>`
      if (isActed) css = dunk ? '' : `@keyframes fly{from{transform:translate(${from[0]}px,${from[1]}px)}35%{transform:translate(${mid}px,${n1((from[1] + ry - 2) / 4 + ctrl / 2)}px)}70%{transform:translate(${rx}px,${ry - 3}px)}}`
      const end = dunk ? ([rx, ry + 5] as Spot) : out
      ball = `<g${isActed && !dunk ? ' class="ball"' : ''} transform="translate(${end[0]} ${end[1]})">${isHot && !s.isDunk ? `<g transform="translate(0 1)">${FLAME}</g>` : ''}${BALL}</g>`
      // the dunker hangs on the rim
      if (dunk) after = `<g${isActed ? ' class="hang"' : ''}><use href="#${side === 'home' ? 'hp' : 'vp'}0" transform="translate(${n1(rx - up * 6)} ${ry + 13}) scale(${1.35 * up} 1.35)"/></g>`
    }
    const says = h.whistle ? { words: h.whistle } : courtSays(s, h.isAndOne)
    const call: Call = h.whistle || s.kind === 'foul' ? 'arm' : isTry && s.isMade ? (s.isThree ? 'good' : 'first') : isTry ? 'stand' : s.kind === 'turnover' ? 'first' : 'stand'
    const refAt = isRest ? 500 : at(up * 0.28, 0.95)[0]
    play = `${isRest ? '' : marks(h, inks, s.kind === 'shot' && s.at !== null ? 1 : 0)}${basket(-1, false, isHotLeft)}${basket(1, false, isHotRight)}${crew(men, 1.32)}${shot}${ball}${after}`
    // the moments worth the big letters: a dunk, a run that reaches ten, and the lead changing hands late
    const crossed = run !== null && s.points > 0 && run.points >= 10 && run.points - s.points < 10
    const words = h.isLeadChange && isLate ? `${teamOf(side).abbr} LEADS` : crossed ? `${run!.points}–0 RUN` : dunk ? 'SLAM' : ''
    isBig = v.isFresh && words !== ''
    if (isBig) {
      isRival = isRivalOf(fan, teamOf(side), home, away)
      big = moment(words, teamOf(side), isRival, party(teamOf(side), crossed || isLate ? 70 : 26))
    }
    play += `<g${isBig ? ' class="late"' : ''}>${referee(refAt, 94, call, up)}${speak(refAt, 94, up === 1 ? -1 : 1, says.words, says.paper, says.ink, isActed && !isBig ? 0.95 : 0)}</g>`
  } else if (v.phase === 'half') play = basket(-1, false, false) + basket(1, false, false) + show(home, away)
  else if (won !== null) play = basket(-1, true, false) + basket(1, true, false) + winners(teamOf(won), !isRivalOf(fan, teamOf(won), home, away), 'That’s the game!', true)
  else {
    const [x] = at(0, 0.6)
    play = basket(-1, false, false) + basket(1, false, false) + referee(x, 66, 'arm', 1, 1.2) + crew([{ x: x - 13, y: 78, id: 'hp0', look: 1, isFixed: true }, { x: x + 13, y: 78, id: 'vp0', look: -1, isFixed: true }, ...[-64, -44, 46, 66].flatMap((d, i): Man[] => [{ x: x + d, y: 60 + (i % 2) * 24, id: `hp${i % 3}`, look: d > 0 ? -1 : 1 }, { x: x + d + 12, y: 66 + (i % 2) * 20, id: `vp${i % 3}`, look: d > 0 ? -1 : 1 }])], 1.25) + `<g transform="translate(${x} 56)">${BALL}</g>` + (v.phase === 'pre' && v.kickoff - now < 900_000 ? speak(x + 2, 60, 1, 'Ready to jump?') : '')
  }
  const lead = a - b
  const share = won !== null ? (won === 'home' ? 0.94 : 0.06) : s === null ? 0.5 : s.win ?? Math.max(0.1, Math.min(0.9, 0.5 + lead / 40))
  const isIn = s !== null && h !== null && v.phase !== 'pre'
  const ahead = lead === 0 ? 'All square' : `${lead > 0 ? home.abbr : away.abbr} by ${Math.abs(lead)}`
  const board = lit(home, away, {
    score: isIn ? { home: a, away: b } : null, won, isLoud: isBig,
    marks: isIn && isLive ? { home: lamps('home', h!.home.fouls, league.bonus), away: lamps('away', h!.away.fouls, league.bonus) } : undefined,
    left: !isIn ? '' : run !== null ? `${teamOf(run.side).abbr} on ${/^(8|11|18)/.test(String(run.points)) ? 'an' : 'a'} ${run.points}–0 run` : v.phase === 'final' ? (lead === 0 ? '' : `Won by ${Math.abs(lead)}`) : ahead,
    ink: run !== null ? '#ff9d42' : '#ffc45e',
    mid: !isIn ? untilText(v.kickoff, now, 'Tip-off') : v.phase === 'final' ? `FINAL${s!.period > league.periods ? ` ${period}` : ''}` : v.phase === 'half' ? 'HALFTIME' : s!.kind === 'end' ? `END OF ${period}` : `${period}  ${s!.clock}`,
    right: !isIn ? v.tv : isLive && s!.kind !== 'end' ? told(s!, v) : tops(h!),
  })
  const kits = [0, 1, 2].map(i => player(`hp${i}`, home.color, '#ffffff', SKIN[[4, 0, 3][i]!]!) + player(`vp${i}`, worn, worn === '#f4f6f8' ? away.color : '#ffffff', SKIN[[1, 2, 4][i]!]!)).join('')
  return {
    svg: picture(home, away, { css: MOVES + css, defs: kits, share, full: isIn ? 1 : filling(v.kickoff, now), isUp: (isBig && !isRival) || won !== null, ground: floor(home, away, v.sport), play: play + big, board }),
    alt: !isIn ? `${away.city} at ${home.city}, ${untilText(v.kickoff, now, 'tip-off')}` : `${away.city} ${b}, ${home.city} ${a}. ${v.phase === 'final' ? 'Final' : v.phase === 'half' ? 'Halftime' : `${period} ${s!.clock}${run === null ? '' : `, ${teamOf(run.side).city} on a ${run.points}–0 run`}. ${s!.text}`}`,
  }
}
const secs = (clock: string): number => { const p = clock.split(':').map(Number); return p.length > 1 ? (p[0] ?? 0) * 60 + (p[1] ?? 0) : p[0] ?? 0 }
const [RIMX, RIMY] = rimAt(1)
const [LIMX] = rimAt(-1)
const MOVES =
  '.flick{animation:flick .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes flick{from{transform:scale(1,.85) skewX(-5deg)}to{transform:scale(.92,1.12) skewX(6deg)}}' +
  '.hang{animation:hang .5s ease-in-out 8 alternate;transform-box:fill-box;transform-origin:70% 0}@keyframes hang{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}' +
  `.leap{animation:leap 5s ease-in-out infinite}@keyframes leap{0%{transform:translate(${RIMX - 170}px,92px)}30%{transform:translate(${RIMX - 78}px,90px)}36%{transform:translate(${RIMX - 60}px,85px)}50%{transform:translate(${RIMX - 24}px,${RIMY + 14}px)}58%{transform:translate(${RIMX - 14}px,${RIMY + 20}px)}72%{transform:translate(${RIMX - 14}px,92px);opacity:1}80%,99%{transform:translate(${RIMX - 14}px,92px);opacity:0}}` +
  `.peal{animation:peal 5s -2.500s ease-in-out infinite}@keyframes peal{0%{transform:translate(${LIMX + 170}px,92px)}30%{transform:translate(${LIMX + 78}px,90px)}36%{transform:translate(${LIMX + 60}px,85px)}50%{transform:translate(${LIMX + 24}px,${RIMY + 14}px)}58%{transform:translate(${LIMX + 14}px,${RIMY + 20}px)}72%{transform:translate(${LIMX + 14}px,92px);opacity:1}80%,99%{transform:translate(${LIMX + 14}px,92px);opacity:0}}`
