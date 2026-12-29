// Stadium's three big menu buttons. The one you are on is a floodlit field with an orange name plate, and little Claude
// plays on it: the coach works the sideline, the player warms up with the ball of the ground the theme is on, the fan waves
// the foam finger. The other two only blink and breathe. The Frozen Lake's work the same way, under the northern lights.

import { C, P, R, figure } from './scenes'
import type { Mood } from './claudes'

const [ORANGE, GOLD] = ['#ff8a1f', '#ffc933']
export const W = 108
export const FEET = 57.4
export const K = 2.35

export type Play = 'toss' | 'dribble' | 'puck' | 'juggle'
export type Side = {
  /** The tile when you are somewhere else, its line, and the field's two greens (or wood, or ice). */
  tile: string; edge: string; floor: string; stripe: string
  /** The lit air behind the one you are on; never near orange. */
  glow: string
  /** The player's headgear, the ball drawn around 0,0, and what is done with it. */
  player: string; ball: string; play: Play
  coach: string; scarf: string; finger: string
}

export const LEGS = ([[9, 'la'], [11.8, 'lb'], [14.8, 'la'], [17.6, 'lb']] as const).map(([x, side]) => `<g class="${side}">${R(x, 17, 1.4, 2.6, '#b95c3f')}</g>`).join('')
export const SIGN = R(23.3, 9.6, 0.9, 9, '#a88650') + R(20.2, 2.6, 7.2, 7.4, '#f6c445', 'rx="1"') + R(23.2, 3.9, 1.1, 3.4, '#4a2c00') + R(23.2, 8, 1.1, 1, '#4a2c00')
const BOARD = R(20.6, 10.4, 5.6, 7, '#c7a56a') + R(21.2, 11.4, 4.4, 5.4, '#f4f1ea') + R(22.4, 9.9, 2, 1.2, '#98a2b3') + R(21.9, 12.6, 1, 1, '#e0605a') + R(23.7, 14.8, 1, 1, '#2f6fc4') + R(23.4, 12.8, 1.6, 0.5, '#3f8f5f') + R(21.8, 15, 1.4, 0.5, '#3f8f5f')
const STICK = P('M21.4 11.6l1.2-.4 3.6 7.4h2.6v1.2h-3.6z', '#c7a56a')

// every step is a jump, as in a pixel game, and cheap to draw
export const CALM = '.hop{animation:h 2.4s steps(1) infinite}@keyframes h{50%{transform:translateY(-.5px)}}.blink{animation:b 5s steps(1) infinite;transform-box:fill-box;transform-origin:center}@keyframes b{94%{transform:scaleY(.15)}98%{transform:none}}'
const RUN = '.la,.lb{animation:l .5s steps(1) infinite}.lb{animation-delay:-.25s}@keyframes l{50%{transform:translateY(-1.3px)}}'
export const jog = (time: string, high: number): string => `.hop{animation:h ${time} steps(1) infinite}@keyframes h{50%{transform:translateY(-${high}px)}}`
export const BLINK = '.blink{animation:b 3.4s steps(1) infinite;transform-box:fill-box;transform-origin:center}@keyframes b{94%{transform:scaleY(.15)}97%{transform:none}}'
const PACE = '.pace{animation:p 4.8s steps(1) infinite}@keyframes p{0%{transform:translateX(0)}8%{transform:translateX(-3px)}16%{transform:translateX(-6px)}24%{transform:translateX(-9px)}40%{transform:translateX(-6px)}48%{transform:translateX(-3px)}56%{transform:translateX(0)}64%{transform:translateX(3px)}72%{transform:translateX(6px)}88%{transform:translateX(3px)}}'
export const swing = (name: string, time: string, x: number, y: number, by: number): string => `.${name}{transform-origin:${x}px ${y}px;animation:${name} ${time} steps(1) infinite}@keyframes ${name}{0%{transform:rotate(-${by}deg)}25%{transform:none}50%{transform:rotate(${by}deg)}75%{transform:none}}`
const BALLS: Record<Play, readonly [x: number, y: number, moves: string]> = {
  toss: [24.6, 11, '.ball{animation:j 1.1s steps(1) infinite}@keyframes j{0%{transform:none}10%{transform:translateY(-3.4px) rotate(30deg)}20%{transform:translateY(-6px) rotate(70deg)}32%{transform:translateY(-7.6px) rotate(120deg)}50%{transform:translateY(-8px) rotate(180deg)}66%{transform:translateY(-6.4px) rotate(240deg)}78%{transform:translateY(-3.6px) rotate(300deg)}90%{transform:translateY(-.8px) rotate(340deg)}}'],
  dribble: [24.4, 11.2, '.ball{animation:j .7s steps(1) infinite}@keyframes j{0%{transform:none}14%{transform:translateY(1.6px)}28%{transform:translateY(4px)}42%{transform:translateY(5.8px)}56%{transform:translateY(4px)}72%{transform:translateY(1.8px)}86%{transform:translateY(.4px)}}'],
  puck: [28, 18.4, '.ball{animation:j 1.6s steps(1) infinite}@keyframes j{0%{transform:none}15%{transform:translateX(1px)}30%{transform:translateX(2px)}45%{transform:translateX(2.6px)}62%{transform:translateX(1.8px)}80%{transform:translateX(.8px)}}'],
  juggle: [24.6, 16.6, '.ball{animation:j .9s steps(1) infinite}@keyframes j{0%{transform:none}12%{transform:translateY(-3.6px) rotate(40deg)}25%{transform:translateY(-6.4px) rotate(80deg)}42%{transform:translateY(-8px) rotate(130deg)}60%{transform:translateY(-6.8px) rotate(180deg)}76%{transform:translateY(-3.8px) rotate(250deg)}90%{transform:translateY(-.8px) rotate(320deg)}}'],
}

/** One big button without its name and count: `id` is today, read or look. */
export const sideline = (s: Side, id: string, isNow: boolean, mood: Mood): string => {
  const face = mood === 'done' ? 'done' : 'busy'
  const asks = id === 'today' && mood === 'asks'
  const [bx, by, ballMoves] = BALLS[s.play]
  const ball = `<g transform="translate(${bx} ${by})"><g class="ball">${s.ball}</g></g>`
  const [wear, holds, up, moves] =
    id === 'read'
      ? [s.player, (s.play === 'puck' ? STICK : '') + (isNow ? ball : ''), s.play === 'toss' ? 'r' : '', jog('.5s', 0.9) + RUN + ballMoves] as const
      : id === 'look'
        ? [s.scarf, `<g class="wag">${s.finger}</g>`, 'r', jog('.64s', 1.5) + swing('wag', '1.28s', 21, 9.4, 13)] as const
        : asks
          ? [s.coach, `<g class="wag">${SIGN}</g>`, 'r', jog('.6s', 0.8) + swing('wag', '1.2s', 23.7, 17, 9)] as const
          : [s.coach, isNow ? BOARD : '', '', jog('.5s', 0.6) + RUN + PACE] as const
  const shade = isNow ? `<ellipse cx="${W / 2}" cy="${FEET}" rx="21" ry="2.6" fill="#04120a" opacity=".45"/>` : ''
  const who = `<g class="pace">${shade}${figure('claude', W / 2, FEET, { k: K, wear: LEGS + wear, face, up, hasLegs: false, holds })}</g>`
  const style = `<style>${isNow ? moves + BLINK : CALM}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
  const ticks = [13, 26.5, 40, 53.5, 67, 80.5, 94].map(x => R(x, 54, 1, 4, s.edge, 'opacity=".45"')).join('')
  if (!isNow) return style + R(1, 1, W - 2, 80, s.tile, `fill-opacity=".95" stroke="${s.edge}" stroke-opacity=".65" stroke-width="1.4" rx="6"`) + ticks + R(6, 58, W - 12, 1, s.edge, 'opacity=".45"') + who

  const lamps = (x: number): string => R(x, 5, 15, 8, '#2a332e', 'rx="1.5"') + [0, 1, 2].flatMap(a => [0, 1].map(b => C(x + 3 + a * 4.5, 7.2 + b * 3.6, 1.3, '#fff6d8'))).join('')

  return (
    `${style}<defs><clipPath id="t"><rect x="1" y="1" width="${W - 2}" height="80" rx="10"/></clipPath><radialGradient id="g" cx=".5" cy=".6" r=".62"><stop offset="0" stop-color="${s.glow}"/><stop offset="1" stop-color="${s.glow}" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#t)">` +
    R(0, 0, W, 82, '#06100b') + R(6, 4, 96, 58, 'url(#g)') + P('M10 8L22 60h64z', '#dcffe9', 'opacity=".11"') + P(`M${W - 10} 8L${W - 22} 60h-64z`, '#dcffe9', 'opacity=".11"') +
    R(0, 51, W, 12, s.floor) + [0, 2, 4].map(i => R(i * 21.6, 51, 21.6, 12, s.stripe)).join('') + R(0, 51, W, 1.2, s.edge, 'opacity=".8"') + lamps(W - 19) + (asks || id === 'today' ? '' : lamps(4)) +
    who +
    R(0, 62, W, 20, ORANGE) + R(0, 62, W, 1.4, GOLD) + `</g><rect x="1.5" y="1.5" width="${W - 3}" height="79" rx="9.5" fill="none" stroke="${ORANGE}" stroke-width="3"/>`
  )
}

// ---- Frozen Lake
export type Lake = {
  /** A button when you are somewhere else, without its figure; and what stands behind the figure on the one you are on. */
  plain: string; back: string; defs: string
  lead: string; skater: string; fan: string
}
const [FIRE, SNOW] = ['#ffb35a', '#f3f9ff']
const SHOVEL = R(22.9, 6.4, 1, 10.4, '#a8794e') + R(21.9, 5.8, 3, 1, '#a8794e') + R(20.9, 16.2, 5, 3.4, '#c2ccd4', 'rx=".6"') + R(21.4, 15.6, 4, 1.4, SNOW, 'rx=".7"')
const MUG = R(20.8, 10.6, 4.4, 4, '#d8343f') + R(25.2, 11.4, 1.3, 2.2, 'none', 'stroke="#d8343f" stroke-width=".7"') + R(20.8, 10.2, 4.4, 0.9, '#fff') + `<path class="steam" d="M22 9.4q-.8-1 0-2M24 9.4q-.8-1 0-2" fill="none" stroke="#fff" stroke-width=".6" opacity=".8"/>`
const SKATES = R(8.4, 19.2, 4.6, 0.7, '#dfeaf2') + R(14.4, 19.2, 4.6, 0.7, '#dfeaf2')
const SNOWMAN = `<g transform="translate(18.5 57)">${C(0, -6, 6.6, SNOW) + C(0, -16, 4.8, SNOW) + R(-3.6, -23.6, 7.2, 3.6, '#1d2230') + R(-5.4, -20.6, 10.8, 1.2, '#1d2230') + R(-2.2, -17.4, 1.2, 1.2, '#1d2230') + R(1, -17.4, 1.2, 1.2, '#1d2230') + P('M.4-15.600l5 .9-5 .9z', '#ff8a2a') + R(-4.4, -12.6, 8.8, 1.7, '#4fa8d8')}<path d="M-6-9l-6 3" stroke="#6d4a34" stroke-width="1.2"/><g class="hi"><path d="M6-9l7-6M11-13.300l3 .2M11-13.300l.3-3" stroke="#6d4a34" stroke-width="1.2" fill="none"/></g></g>`
// back and forth over the ice, leaning into it, with a twirl on the way
export const at = (when: number, x: number, lean: number, turn = 1): string => `${when}%{transform:translateX(${x}px) rotate(${lean}deg) scaleX(${turn})}`
const GLIDE = `.pace{transform-origin:${W / 2}px ${FEET}px;animation:p 4.4s steps(1) infinite}@keyframes p{${[at(0, 0, 7), at(5, 5, 8), at(10, 10, 8), at(15, 14, 5), at(20, 17, 0), at(27, 17, -4), at(32, 14, -7), at(37, 9, -8), at(42, 4, -5), at(47, 1, 0, 0.45), at(50, 0, 0, -1), at(53, -1, 0, -0.45), at(56, -1, 0, 0.45), at(59, -1, 0, -1), at(62, -2, 0, 0.45), at(65, -4, -7), at(70, -9, -8), at(75, -14, -5), at(80, -17, 0), at(87, -17, 4), at(92, -11, 7), at(96, -5, 8)].join('')}}`
const DIG = `${swing('dig', '1.6s', 21, 12, 11)}.puff{animation:q 1.6s steps(1) infinite}@keyframes q{0%{opacity:0}50%{opacity:1;transform:none}60%{opacity:1;transform:translate(5px,-7px)}70%{opacity:.9;transform:translate(10px,-9px)}80%{opacity:.6;transform:translate(15px,-5px)}90%{opacity:0}}`
const SIP = '.mug{animation:m 3.6s steps(1) infinite}@keyframes m{55%{transform:translate(-1px,-.8px)}62%{transform:translate(-2.4px,-1.2px)}84%{transform:translate(-1px,-.6px)}91%{transform:none}}.steam{animation:w 1.2s steps(1) infinite}@keyframes w{33%{transform:translateY(-.5px)}66%{transform:translateY(-1px);opacity:.4}}' + swing('hi', '1.4s', 6, -9, 12)
const FALL = '.fl{animation:f 3.6s steps(14) infinite}@keyframes f{from{transform:translateY(-14px)}to{transform:translateY(46px)}}.glow{animation:g 5s steps(4) infinite}@keyframes g{50%{opacity:.75}}'

export const onIce = (s: Lake, id: string, isNow: boolean, mood: Mood): string => {
  const asks = id === 'today' && mood === 'asks'
  const [wear, holds, up, moves] =
    id === 'read'
      ? [s.skater, SKATES, isNow ? 'lr' : '', GLIDE] as const
      : id === 'look'
        ? [s.fan, isNow ? `<g class="mug">${MUG}</g>` : '', '', jog('1.2s', 0.6) + SIP] as const
        : asks
          ? [s.lead, `<g class="wag">${SIGN}</g>`, 'r', jog('.6s', 0.8) + swing('wag', '1.2s', 23.7, 17, 9)] as const
          : [s.lead, isNow ? `<g class="dig">${SHOVEL}</g><g class="puff">${C(25, 14, 1.3, SNOW) + C(27, 12.6, 0.9, SNOW) + C(26.6, 15.4, 0.8, SNOW)}</g>` : '', '', jog('.8s', 0.7) + DIG] as const
  const figureAt = figure('claude', W / 2, FEET, { k: K, wear: LEGS + wear, face: mood === 'done' ? 'done' : 'busy', up, hasLegs: false, holds })
  const style = `<style>${isNow ? moves + BLINK + FALL : CALM}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`
  if (!isNow) return style + s.plain + figureAt

  return (
    `${style}<defs>${s.defs}<clipPath id="t"><rect x="1" y="1" width="${W - 2}" height="80" rx="11"/></clipPath></defs><g clip-path="url(#t)">${s.back}` +
    R(0, 51, W, 14, '#9cc6de') + P(`M0 51h${W}v2.200q-14 3-32 1t-40 1-36-.6z`, SNOW) + (id === 'look' ? SNOWMAN : '') +
    `<g class="pace"><ellipse cx="${W / 2}" cy="${FEET}" rx="20" ry="2.4" fill="#0c2a40" opacity=".35"/>${figureAt}</g>` +
    [[12, 0], [31, 1.3], [47, 2.6], [70, 0.7], [84, 2], [99, 3.1]].map(([x = 0, late = 0], i) => `<g class="fl" style="animation-delay:-${late}s">${C(x, 6 + (i % 3) * 5, 1.1, '#fff', 'opacity=".85"')}</g>`).join('') +
    R(0, 61, W, 21, FIRE) + P(`M0 60h${W}v2.400q-9 2.600-18 .7t-20 .5-22-.3-24 .6-24-1z`, SNOW) + `</g><rect x="1.5" y="1.5" width="${W - 3}" height="79" rx="10.5" fill="none" stroke="${FIRE}" stroke-width="3"/>`
  )
}
