// The big menu buttons of Vegas, Googie and Code Rain, on the idea of sideline.ts: the one you are on is a small stage in
// the theme's own place, with its name on a plate of the theme's own colour, and little Claude plays a part on it. The
// other two only blink and breathe.

import type { Mood } from './claudes'
import { C, P, R, dice, figure, n, span } from './scenes'
import { BLINK, CALM, FEET, K, LEGS, SIGN, W, at, jog, swing } from './sideline'

export type Act = {
  wear: string; holds?: string; up?: '' | 'l' | 'r' | 'lr'; moves: string
  /** A tall hat needs a smaller figure. */
  k?: number
  /** Where the feet stand, across. */
  x?: number
  /** Drawn in the button's own pixels: behind the figure, moving with it but behind it, and in front of it. */
  behind?: string; pack?: string; front?: string
  /** The shadow stays on the ground while the figure leaves it. */
  isLeaving?: boolean
}
export type Stage = {
  /** The button when you are somewhere else, without its figure. */
  away: string
  back: string; defs?: string; plate: string; line: string; rx: number; moves?: string
}
const wavesSign = (wear: string): Act => ({ wear, holds: `<g class="wag">${SIGN}</g>`, up: 'r', moves: jog('.6s', 0.8) + swing('wag', '1.2s', 23.7, 17, 9) })

export const play = (s: Stage, act: Act, isNow: boolean, mood: Mood, isAsking: boolean): string => {
  const face = mood === 'done' ? 'done' : 'busy'
  const stop = '@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>'
  if (!isNow) return `<style>${CALM}${stop}${s.away}${figure('claude', W / 2, FEET, { k: K, wear: LEGS + act.wear, face, up: isAsking ? 'r' : '', hasLegs: false, holds: isAsking ? SIGN : '' })}`
  const x = act.x ?? W / 2
  const shade = `<ellipse cx="${x}" cy="${FEET}" rx="19" ry="2.4" fill="#000" opacity=".4"/>`

  return (
    `<style>${act.moves}${BLINK}${s.moves ?? ''}${stop}<defs>${s.defs ?? ''}<clipPath id="t"><rect x="1" y="1" width="${W - 2}" height="80" rx="${s.rx}"/></clipPath></defs><g clip-path="url(#t)">${s.back}${act.behind ?? ''}${act.isLeaving === true ? shade : ''}` +
    `<g class="pace">${act.isLeaving === true ? '' : shade}${act.pack ?? ''}${figure('claude', x, FEET, { k: act.k ?? K, wear: LEGS + act.wear, face, up: act.up ?? '', hasLegs: false, holds: act.holds ?? '' })}</g>${act.front ?? ''}` +
    `${s.plate}</g><rect x="1.5" y="1.5" width="${W - 3}" height="79" rx="${s.rx - 0.5}" fill="none" stroke="${s.line}" stroke-width="3"/>`
  )
}
const frames = (name: string, steps: readonly (readonly [number, string])[]): string => `@keyframes ${name}{${steps.map(([when, css]) => `${when}%{${css}}`).join('')}}`
const path = (d: string, color: string, w: number, o = ''): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${o}/>`

// ---- Vegas: the marquee's bulbs run round, the dealer deals, the kick line kicks, the slot machine pays
const [RED, GOLD] = ['#ff2b4e', '#ffc83d']
export const runningBulbs = (): string => {
  const around = [...span(5).map(i => [5.5, 57 - i * 11.6]), ...span(9).map(i => [11 + i * 10.75, 5.5]), ...span(5).map(i => [W - 5.5, 10.6 + i * 11.6])]

  return around.map(([x = 0, y = 0], i) => C(x, y, 1.9, '#ffe27a', `class="b${i % 3}"`)).join('')
}
export const RUNNING = '.b0,.b1,.b2{animation:r .9s steps(1) infinite}.b1{animation-delay:-.6s}.b2{animation-delay:-.3s}@keyframes r{0%{fill:#fff}34%{fill:#c8871e}}.spin{animation:s 16s steps(48) infinite;transform-box:fill-box;transform-origin:center}@keyframes s{to{transform:rotate(360deg)}}.glow{animation:g 3s steps(3) infinite}@keyframes g{50%{opacity:.4}}.tw{animation:t 1.4s steps(1) infinite}@keyframes t{50%{opacity:.25}}'
const CARD = R(20.6, 11.4, 2.9, 3.9, '#fff', 'rx=".4"') + R(21.4, 12.5, 1.3, 1.5, RED)
const TABLE = R(74, 50, 34, 3.4, '#125c36') + R(74, 53.4, 34, 1.4, GOLD) + R(88, 54.8, 5, 6, '#5a2c14') + R(80, 48.8, 5, 1.4, '#fff') + R(96, 47.6, 5, 2.4, RED) + R(96, 46.2, 5, 1.2, '#7fe0ff')
const reel = (x: number, late: number): string => R(x, 34.6, 5, 9, '#fff8ea') + `<g class="reel" style="animation-delay:-${late}s">${C(x + 2.5, 36.6, 1.5, '#e2574c')}${R(x + 1, 40, 3, 2.4, '#2f8f5f')}</g><g class="reel" style="animation-delay:-${(late + 0.15).toFixed(2)}s">${R(x + 0.8, 35.4, 3.4, 1.6, '#f6c445')}${C(x + 2.5, 41.4, 1.6, '#8f86ea')}</g><g class="seven">${R(x, 34.6, 5, 9, '#fff8ea')}${P(`M${x + 0.8} 36h3.600v1.200l-1.900 5.400h-1.500l1.800-5h-2z`, RED)}</g>`
const SLOT =
  R(81, 25, 19, 8, GOLD, 'rx="3"') + R(83, 26.6, 15, 4, '#8a1230', 'rx="1.5"') + [85.5, 90.5, 95.5].map((x, i) => C(x, 28.6, 1.2, '#fff', `class="b${i}"`)).join('') + R(79, 31, 23, 27, '#b3122f', 'rx="2.5"') + reel(80.6, 0) + reel(88, 0.1) + reel(95.4, 0.2) +
  R(81, 47, 19, 3, '#6d0d26') + R(83, 52, 15, 4, '#2a0a18', 'rx="1.5"') + `<g class="lever">${R(75.6, 31, 1.6, 13, '#d5dae2')}${C(76.4, 30.4, 2.6, RED)}</g>` + R(75, 43, 4.4, 3, '#98a2b3')
const COINS = [[86, 0, -1], [90.5, 0.12, 0], [95, 0.24, 1]].map(([x = 0, late = 0, side = 0]) => `<g class="coin${side < 0 ? 'l' : side > 0 ? 'r' : 'm'}" style="animation-delay:${late}s">${C(x, 53, 2.2, GOLD)}${R(x - 0.4, 51.800, 0.8, 2.4, '#a8700c')}</g>`).join('')
const coin = (name: string, dx: number): string => `.coin${name}{opacity:0;animation:c${name} 3.6s steps(1) infinite}${frames(`c${name}`, [[0, 'opacity:0'], [62, 'opacity:1;transform:none'], [66, `opacity:1;transform:translate(${dx}px,-9px)`], [70, `opacity:1;transform:translate(${dx * 2}px,-15px)`], [75, `opacity:1;transform:translate(${dx * 3}px,-17px)`], [80, `opacity:1;transform:translate(${dx * 4}px,-12px)`], [85, `opacity:1;transform:translate(${dx * 5}px,-3px)`], [89, 'opacity:0']])}`
const PULLS =
  jog('1.2s', 0.4) + `.reel{animation:z .3s steps(1) infinite}@keyframes z{0%{opacity:1}50%{opacity:0}}.seven{animation:v 3.6s steps(1) infinite}@keyframes v{0%{opacity:1}6%{opacity:0}58%{opacity:1}}.lever{transform-origin:76.400px 44px;animation:e 3.6s steps(1) infinite}` +
  frames('e', [[0, 'transform:none'], [3, 'transform:rotate(-28deg)'], [6, 'transform:rotate(-58deg)'], [11, 'transform:rotate(-28deg)'], [14, 'transform:none']]) +
  '.pace{animation:p 3.6s steps(1) infinite}' + frames('p', [[0, 'transform:none'], [4, 'transform:translateY(1px)'], [12, 'transform:none'], [62, 'transform:translateY(-5px)'], [66, 'transform:none'], [72, 'transform:translateY(-5px)'], [76, 'transform:none'], [82, 'transform:translateY(-5px)'], [86, 'transform:none']]) + coin('l', -1.6) + coin('m', 0.3) + coin('r', 1.4)
const DEALS = jog('.8s', 0.5) + '.deal{transform-box:fill-box;transform-origin:center;animation:d 1.2s steps(1) infinite}' + frames('d', [[0, 'transform:none'], [20, 'transform:translate(3px,-2.200px) rotate(8deg)'], [32, 'transform:translate(6.500px,-2.400px) rotate(14deg)'], [44, 'transform:translate(10px,-.6px) rotate(20deg)'], [56, 'transform:translate(12px,1px) rotate(24deg)'], [80, 'opacity:0'], [90, 'opacity:0;transform:none']])
const KICKS =
  '.la,.lb{transform-box:fill-box;transform-origin:50% 0;animation:l 1.28s steps(1) infinite}' + frames('l', [[0, 'transform:none'], [12, 'transform:rotate(38deg)'], [22, 'transform:rotate(70deg)'], [38, 'transform:rotate(38deg)'], [48, 'transform:none']]) + '.lb{animation-name:lr;animation-delay:-.64s}' + frames('lr', [[0, 'transform:none'], [12, 'transform:rotate(-38deg)'], [22, 'transform:rotate(-70deg)'], [38, 'transform:rotate(-38deg)'], [48, 'transform:none']]) +
  jog('.64s', 1) + `.pace{transform-origin:${W / 2}px ${FEET}px;animation:p 1.28s steps(1) infinite}` + frames('p', [[0, 'transform:none'], [12, 'transform:rotate(-4deg)'], [22, 'transform:rotate(-7deg)'], [38, 'transform:rotate(-4deg)'], [50, 'transform:none'], [62, 'transform:rotate(4deg)'], [72, 'transform:rotate(7deg)'], [88, 'transform:rotate(4deg)']])
export const vegasAct = (id: string, isAsking: boolean, lead: string, showgirl: string, fan: string): Act =>
  isAsking ? wavesSign(lead)
  : id === 'read' ? { wear: showgirl, up: 'lr', k: 2.05, moves: KICKS }
  : id === 'look' ? { wear: fan, up: 'r', x: 45, moves: PULLS, behind: SLOT, front: COINS }
  : { wear: lead, x: 43, moves: DEALS, holds: R(20.2, 11.2, 2.9, 3.9, '#d5dae2', 'rx=".4"') + `<g class="deal">${CARD}</g>`, behind: TABLE }

// ---- Googie: a carhop on skates, a hula hoop, a jet pack
const SHAKE = R(19.6, 7, 8.4, 0.9, '#e9f7ff') + P('M22.200 2.600h3.600l-.5 4.400h-2.600z', '#ffb3d1') + C(24, 2.4, 1.7, '#fff') + C(24, 0.6, 0.7, '#e2574c') + path('M25 1.800l1.200-2.600', '#35dcea', 0.6)
const WHEELS = R(8.4, 18, 4.6, 1.2, '#fff') + R(14.4, 18, 4.6, 1.2, '#fff') + [9.3, 12, 15.3, 18].map(x => C(x, 19.7, 0.75, '#ffd447')).join('')
const ROLLS = `.pace{transform-origin:${W / 2}px ${FEET}px;animation:p 3.6s steps(1) infinite}@keyframes p{${[at(0, 0, 6), at(6, 5, 7), at(12, 10, 6), at(18, 13, 3), at(25, 14, 0), at(33, 12, -4), at(39, 8, -6), at(45, 3, -7), at(51, -3, -7), at(57, -8, -6), at(63, -12, -3), at(70, -13, 0), at(80, -11, 4), at(87, -7, 6), at(94, -3, 7)].join('')}}`
const hoop = (sweep: 0 | 1): string => `<g class="hoop">${path(`M28.500 47A25.500 6 0 0 ${sweep} 79.500 47`, '#35dcea', 3)}${path(`M28.500 47A25.500 6 0 0 ${sweep} 79.500 47`, '#fff', 0.9, 'stroke-dasharray="3 6"')}</g>`
const HULAS = jog('.45s', 0.7) + '.hoop{transform-origin:54px 47px;animation:o .9s steps(1) infinite}' + frames('o', [[0, 'transform:translateX(4px) rotate(5deg)'], [13, 'transform:translate(3px,1px) rotate(3deg)'], [25, 'transform:translateY(1.500px)'], [38, 'transform:translate(-3px,1px) rotate(-3deg)'], [50, 'transform:translateX(-4px) rotate(-5deg)'], [63, 'transform:translate(-3px,-1px) rotate(-3deg)'], [75, 'transform:translateY(-1.500px)'], [88, 'transform:translate(3px,-1px) rotate(3deg)']]) + '.pace{animation:p .9s steps(1) infinite}' + frames('p', [[0, 'transform:translateX(-1.500px)'], [25, 'transform:none'], [50, 'transform:translateX(1.500px)'], [75, 'transform:none']])
const tank = (x: number): string => R(x, 33, 7.4, 17, '#e9f7ff', 'rx="2.5"') + P(`M${x} 35q3.700-9 7.400 0z`, '#ff4fa0') + R(x, 41, 7.4, 2, '#35dcea') + R(x + 1.6, 50, 4.2, 2, '#6a5a94') + `<g class="fire">${P(`M${x + 1} 52h5.400l-2.700 11z`, '#ff8a2a')}${P(`M${x + 2.2} 52h3l-1.500 6z`, '#ffe27a')}</g>`
const FLIES = jog('2.8s', 0) + '.pace{animation:p 2.8s steps(1) infinite}' + frames('p', [[0, 'transform:translateY(-3px)'], [9, 'transform:translate(1px,-5px)'], [18, 'transform:translate(2px,-7px)'], [28, 'transform:translate(2px,-9px)'], [42, 'transform:translate(1px,-10px)'], [55, 'transform:translateY(-9px)'], [65, 'transform:translate(-1px,-7px)'], [75, 'transform:translate(-2px,-5px)'], [86, 'transform:translate(-1px,-3px)']]) + '.fire{transform-box:fill-box;transform-origin:50% 0;animation:i .28s steps(1) infinite}@keyframes i{50%{transform:scaleY(.62)}}'
export const googieAct = (id: string, isAsking: boolean, lead: string, dancer: string, flier: string): Act =>
  isAsking ? wavesSign(lead)
  : id === 'read' ? { wear: dancer, up: 'lr', moves: HULAS, behind: hoop(1), front: hoop(0) }
  : id === 'look' ? { wear: flier, moves: FLIES, pack: tank(29.6) + tank(71), isLeaving: true }
  : { wear: lead, up: 'r', holds: SHAKE + WHEELS, moves: jog('1.2s', 0.3) + ROLLS }
export const STARRY = '.glow{animation:g 1.8s steps(3) infinite}@keyframes g{50%{opacity:.5}}.tw{animation:t 1.2s steps(1) infinite}@keyframes t{50%{opacity:.3}}'

// ---- Code Rain: code comes down behind; the program is written, the glyphs stop in the air, the dark suit is not alone
/** All columns take their steps at the same moment, so the picture is drawn three times a second and not thirty. */
const TICK = 0.33
export const fallingCode = (ink: string, pale: string): string => {
  const roll = dice(21)
  const glyphs = [...'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾊﾋﾌﾍﾎ0123456789']

  return `<g font-family="Menlo, Monaco, monospace" font-size="7.5" fill="${ink}">${span(11).map(i => {
    const long = Math.round(roll(5, 9))
    const x = 6 + i * 9.6
    const steps = [11, 14, 18][Math.floor(roll(0, 3))] ?? 14
    const word = span(long).map(() => glyphs[Math.floor(roll(0, glyphs.length))] ?? '0')

    return `<g class="cd" style="animation:cd ${n(steps * TICK)}s steps(${steps}) -${n(Math.floor(roll(0, steps)) * TICK)}s infinite"><text opacity="${n(roll(0.35, 0.7))}" x="${word.map(() => n(x)).join(' ')}" y="${word.map((_, j) => n(j * 8 - long * 8)).join(' ')}">${word.join('')}</text><text x="${n(x)}" y="0" fill="${pale}" opacity=".85">${word[0]}</text></g>`
  }).join('')}</g>`
}
export const RAINING = '@keyframes cd{from{transform:translateY(-6px)}to{transform:translateY(134px)}}.tw{animation:t 1s steps(1) infinite}@keyframes t{50%{opacity:0}}'
const screen = (ink: string): string =>
  R(77, 31, 27, 20, '#0b0f0c', `rx="2" stroke="${ink}" stroke-width="1.4"`) + [[14, 0], [19, 1], [9, 2], [16, 3]].map(([w = 0, i = 0]) => R(80, 34.6 + i * 3.8, w, 1.8, ink, `class="ln${i}"`)).join('') + R(87, 51, 7, 3, '#1a211d') + R(64, 54, 44, 2, ink, 'opacity=".8"') + R(64.5, 51.8, 11, 2, '#c9d6cd')
const types = (): string => jog('1s', 0.4) + '.hand{animation:y .28s steps(1) infinite}@keyframes y{50%{transform:translateY(.8px)}}' + [0, 1, 2, 3].map(i => `.ln${i}{animation:n${i} 2.8s steps(1) infinite}${frames(`n${i}`, [[0, 'opacity:0'], [6 + i * 18, 'opacity:.5'], [14 + i * 18, 'opacity:1']])}`).join('')
// they come in, slow down before the open hand, hang there, and drop
const SHOTS = [[73, 22, 0], [80, 29.5, 3], [74, 37, 1.5], [82, 44, 4.5]] as const
const shots = (ink: string): string => SHOTS.map(([x, y], i) => `<g class="shot s${i}"><g transform="translate(${x} ${y})"><g class="hang">${[11, 16, 22].map((at, r) => `<ellipse cx="${at}" cy="1.1" rx="1.4" ry="${3.4 - r * 0.7}" fill="none" stroke="${ink}" stroke-width=".8" opacity="${0.8 - r * 0.2}"/>`).join('')}</g>${R(2.4, 0, 6, 2.2, '#e9f5ec', 'rx=".5"')}${P('M2.600 0L0 1.100l2.600 1.100z', '#e9f5ec')}</g></g>`).join('')
const STOPS =
  jog('2s', 0.3) + '.shot{opacity:0}.hang{animation:hg 5s steps(1) infinite}' + frames('hg', [[0, 'opacity:1'], [34, 'opacity:.7'], [44, 'opacity:.35'], [54, 'opacity:0']]) +
  SHOTS.map(([, y, late], i) => `.s${i}{animation:k${i} 5s steps(1) infinite}${frames(`k${i}`, [[0, 'opacity:0'], ...[40, 30, 21, 13, 7, 3, 1].map((x, j) => [8 + late + j * 3, `opacity:1;transform:translateX(${x}px)`] as const), [29 + late, 'opacity:1;transform:none'], [72 + late / 2, `opacity:1;transform:translateY(${n((54 - y) * 0.2)}px)`], [74 + late / 2, `opacity:1;transform:translateY(${n((54 - y) * 0.6)}px)`], [76 + late / 2, `opacity:1;transform:translateY(${n(54 - y)}px)`], [90, 'opacity:0']])}`).join('')
const copies = (suit: string): string => ([[14, 1.45, 0.5], [94, 1.45, 0.7], [27, 1.9, 0], [81, 1.9, 0.2]] as const).map(([x, k, late]) => `<g class="copy" style="animation-delay:${late}s">${figure('claude', x, FEET - (k < 1.6 ? 2.5 : 0.6), { k, wear: LEGS + suit, hasLegs: false })}</g>`).join('')
const MULTIPLIES = jog('1.4s', 0.5) + '.copy{opacity:0;animation:m 4.4s steps(1) infinite}' + frames('m', [[0, 'opacity:0'], [20, 'opacity:.35;transform:translateX(1px)'], [22, 'opacity:.1;transform:translateX(-1px)'], [25, 'opacity:.7'], [27, 'opacity:.3;transform:translateX(1px)'], [30, 'opacity:1'], [74, 'opacity:.4;transform:translateX(-1px)'], [77, 'opacity:.8'], [80, 'opacity:0']])
export const rainAct = (id: string, isAsking: boolean, owl: string, suit: string, ink: string): Act =>
  isAsking ? wavesSign(owl)
  : id === 'read' ? { wear: owl, up: 'r', x: 41, moves: STOPS, holds: R(21.4, 8.6, 2.6, 2.4, '#d97757') + R(23.4, 7.6, 1, 4.4, '#d97757'), front: shots(ink) }
  : id === 'look' ? { wear: suit, moves: MULTIPLIES, behind: copies(suit) }
  : { wear: owl, x: 43, holds: `<g class="hand">${R(21, 12.4, 3.2, 1.7, '#d97757')}</g>`, moves: types(), behind: screen(ink) }
