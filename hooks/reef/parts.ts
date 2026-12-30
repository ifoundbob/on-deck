// What Reef Tank's pictures are made of: what grows and swims there, bubbles, and the costumes little Claude and
// his friend wear in it. Used by its kit (kit.ts) and by the tank on top of the pane (tank.ts).

import { C, HATS, P, R, dice, n, sleeves, span } from '../scenes'

export const [BRASS, GOLD, UMBER] = ['#d9a94e', '#ffd27a', '#8f6326']
export const [CORAL, PINK, SAND, GLASS] = ['#ff7f50', '#f07ab8', '#ecd3a2', '#7fd4ee']
export const L = (d: string, color: string, w = 2, o = ''): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${o === '' ? '' : ` ${o}`}/>`
export const put = (x: number, y: number, k: number, inside: string, more = ''): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})${more === '' ? '' : ` ${more}`}">${inside}</g>`

// ---- what grows and swims there, each standing on 0,0
export const branch = (x: number, y: number, k: number, color: string, tip: string): string =>
  put(x, y, k, L('M0 0V-16M0-16L-7-26M-7-26L-15-29M-7-26L-8-34M0-16L1-28M1-28L-4-35M1-28L6-35M0-16L6-26M6-26L4-35M6-26L13-31', color, 4.2) + [[-15, -29], [-8, -34], [-4, -35], [6, -35], [4, -35], [13, -31]].map(([a = 0, b = 0]) => C(a, b, 2, tip)).join(''))
export const tubes = (x: number, y: number, k: number, color: string, dark: string): string => put(x, y, k, [[-9, 15, 7], [-1, 24, 8], [8, 12, 7]].map(([a = 0, h = 0, w = 0]) => R(a - w / 2, -h, w, h, color, 'rx="2.500"') + `<ellipse cx="${a}" cy="${-h + 1.4}" rx="${w / 2}" ry="1.900" fill="${dark}"/>`).join(''))
export const brain = (x: number, y: number, k: number, color: string, line: string): string => put(x, y, k, P('M-14 0a14 12 0 0 1 28 0z', color) + L('M-10-3q3.300-4 6.600 0t6.600 0 6.600 0M-7-7q3.300-3 7 0t7 0', line, 1.6))
export const kelp = (x: number, base: number, h: number, color: string, isLate = false): string =>
  `<g class="sway"${isLate ? ' style="animation-delay:-2.4s"' : ''}>${L(`M${x} ${base}${span(h / 14).map(i => `q${i % 2 === 0 ? 5 : -5}-7 0-14`).join('')}`, color, 2.6)}${span(h / 14).map(i => { const y = base - 7 - i * 14; const side = i % 2 === 0 ? 1 : -1; return P(`M${x + side * 2} ${y}q${side * 9}-1 ${side * 11}-9q${side * -9} 0 ${side * -11} 9z`, color) }).join('')}</g>`
export const star = (x: number, y: number, r: number, color = CORAL, turn = 0): string => {
  const at = (deg: number, far: number): string => `${n(x + far * Math.sin((deg * Math.PI) / 180))} ${n(y - far * Math.cos((deg * Math.PI) / 180))}`

  return P(`M${span(5).flatMap(i => [at(i * 72 + turn, r), at(i * 72 + 36 + turn, r * 0.42)]).join('L')}z`, color, `stroke="${color}" stroke-width="${n(r * 0.28)}" stroke-linejoin="round"`) + span(5).map(i => { const a = ((i * 72 + turn) * Math.PI) / 180; return C(x + r * 0.5 * Math.sin(a), y - r * 0.5 * Math.cos(a), r * 0.09, '#fff3d6') }).join('')
}
/** A scallop, its hinge at x, y and its ribs fanned upward. */
export const scallop = (x: number, y: number, r: number, color: string, line: string, o = ''): string => {
  const at = (deg: number, far: number): readonly [number, number] => [x + far * Math.sin((deg * Math.PI) / 180), y - far * Math.cos((deg * Math.PI) / 180)]
  const rim = span(9).map(i => at(-80 + i * 20, r))

  return `<g${o === '' ? '' : ` ${o}`}>${P(`M${x} ${y}L${n(rim[0]?.[0] ?? x)} ${n(rim[0]?.[1] ?? y)}${rim.slice(1).map(([a, b]) => `A${n(r * 0.18)} ${n(r * 0.18)} 0 0 1 ${n(a)} ${n(b)}`).join('')}z`, color)}${span(8).map(i => { const [a, b] = at(-70 + i * 20, r * 0.98); return L(`M${x} ${y}L${n(a)} ${n(b)}`, line, r * 0.022, 'opacity=".7"') }).join('')}${P(`M${n(x - r * 0.24)} ${y}q${n(r * 0.24)}-${n(r * 0.2)} ${n(r * 0.48)} 0z`, line)}</g>`
}
export type Fish = 'clown' | 'yellow' | 'blue' | 'chromis'
export const fish = (kind: Fish, x: number, y: number, k: number, isLeft = false): string => {
  const tail = 'M-9 0L-17-7L-15 0L-17 7Z'
  const eye = C(8, -2, 1.7, '#0b1420') + C(8.5, -2.5, 0.5, '#fff')
  const one = {
    clown: P(tail, '#ff8a1c') + '<ellipse rx="12" ry="7" fill="#ff8a1c"/>' + L('M4-6.500q-2 6.500 0 13M-4-6.500q2 6.500 0 13', '#fff', 2.6),
    yellow: P(tail, '#ffd726') + '<ellipse rx="12" ry="8" fill="#ffd726"/>',
    blue: P(tail, '#ffd726') + '<ellipse rx="12" ry="8" fill="#2f66f0"/>' + P('M5-3q-7-5-13 1q6 0 9 4q5 0 4-5z', '#101a3c'),
    chromis: P('M-7 0L-13-5L-11 0L-13 5Z', '#62dcd6') + '<ellipse rx="9" ry="4.600" fill="#62dcd6"/>',
  }[kind]

  return `<g transform="translate(${n(x)} ${n(y)}) scale(${isLeft ? -k : k} ${k})">${one}${eye}</g>`
}
export const bubble = (x: number, y: number, r: number, o = ''): string => `<g${o === '' ? '' : ` ${o}`}>${C(x, y, r, '#e9fbff', 'fill-opacity=".2" stroke="#f2fdff" stroke-width=".9"')}${C(x - r * 0.35, y - r * 0.35, r * 0.25, '#fff')}</g>`
/** Bubbles on their way up from x, y. */
export const stream = (x: number, y: number, count: number, seed: number): string => {
  const roll = dice(seed)

  return span(count).map(i => bubble(x + roll(-6, 6), y, roll(1.4, 3.6), `class="up" style="animation-delay:-${((i * 6) / count).toFixed(1)}s"`)).join('')
}
// what moves in the pages: bubbles rise, weed sways, a fish drifts there and back. calm.ts puts all of it on its beat.
export const MOVE = '<style>.up{opacity:0;animation:up 6s steps(45) infinite}@keyframes up{0%{transform:translateY(0);opacity:0}10%{opacity:.9}85%{opacity:.8}100%{transform:translateY(-104px);opacity:0}}.sway{animation:sw 4.8s steps(8) infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes sw{0%{transform:rotate(-2.500deg)}50%{transform:rotate(2.500deg)}100%{transform:rotate(-2.500deg)}}.drift{animation:dr 12s steps(60) infinite}@keyframes dr{0%{transform:translateX(0)}50%{transform:translateX(24px)}100%{transform:translateX(0)}}</style>'

// ---- costumes, on the figures' 28-unit grid (the head's top is at 8, the eyes at 11 to 13.6, the collar at 14.6)
// Claude's diving suit, a white one with a clear dome: the dome lies
// over his face, the suit over the foot of the dome. The boots are la and lb, so that they walk where his bare legs do.
const SUIT = '#f7fbfd'
const boot = (x: number, name: string): string => `<g class="${name}">${R(x + 0.8, 17.6, 4.8, 1.2, SUIT) + R(x, 18.5, 5.6, 1.6, '#8b98a3', 'rx=".4"')}</g>`
export const HELMET = C(14, 9.8, 8.1, '#e6f8ff', 'fill-opacity=".12" stroke="#7f98a5" stroke-width="1.5"') + C(14, 9.8, 8.1, 'none', 'stroke="#e8f3f7" stroke-width=".95"') + L('M17.600 4.200q3 1.500 3.400 5', '#fff', 1.25, 'opacity=".9"') + C(8.3, 6.6, 0.55, '#fff', 'opacity=".8"') + boot(7.8, 'la') + boot(14.6, 'lb') + R(8, 15.6, 12, 2.6, SUIT) + R(8, 17.6, 12, 0.6, '#c9dbe4') + sleeves(SUIT, '#d8475a') + R(16.4, 16.4, 1.7, 1.2, '#f6d25a') + R(6.8, 14.8, 14.4, 1.7, '#fff', 'rx=".7"') + R(6.8, 16.1, 14.4, 0.5, '#9fb2bd')
export const mask = (frame: string, tube: string): string => `<rect x="9.200" y="10" width="9.600" height="4.300" rx="1.300" fill="#bfeaf7" fill-opacity=".26" stroke="${frame}" stroke-width="1"/>` + R(7.9, 11.4, 1.2, 1.1, frame) + R(18.9, 11.4, 1.2, 1.1, frame) + R(4.9, 2.8, 1.3, 10.6, tube) + R(4.9, 2.2, 1.3, 1.9, '#fff') + R(4.9, 13, 4.6, 1.1, tube)
export const CAPTAIN = P('M7.600 5.600q6.400-3.600 12.800 0l-.8 1.800H8.400z', '#fff') + R(8.2, 6.6, 11.6, 1.7, '#1c3557') + R(8.8, 8.1, 10.4, 0.9, '#0c1a2c') + C(14, 6.6, 1.3, GOLD) + R(8, 14.6, 12, 2.4, '#1c3557') + R(13.4, 14.9, 1.2, 1.6, GOLD)
export const TRESSES = P('M6.800 11C5.600 4.600 9.600 3 14 3s8.400 1.600 7.200 8l1 6.600h-3l-.5-7-2.300-2.300-6.200.2-2 2.100-.4 7H5.800z', '#8a3fb0') + star(18, 5.8, 2.4, GOLD, 12) + [9, 10.8, 12.6, 14.4, 16.2, 18].map((x, i) => C(x + 0.5, 15.2 + Math.sin((i + 0.5) * 0.52) * 0.9, 0.75, '#fff8ee')).join('')
export const claw = (x: number, y: number, side: 1 | -1): string => put(x, y, 1, `<g transform="scale(${side} 1)">${P('M0 3C-1-1 2-4.600 5.600-4.200L4-1.400 6.800-2C7.400 1 4.600 4.600 1.600 4.400z', '#e8452e')}${C(3, -2.6, 0.6, '#ffb09a')}</g>`)
export const CRAB = R(10.2, 3.6, 0.9, 3.8, '#e8452e') + R(16.9, 3.6, 0.9, 3.8, '#e8452e') + C(10.6, 3.2, 1.6, '#fff') + C(17.4, 3.2, 1.6, '#fff') + C(10.9, 3.3, 0.8, '#0b1420') + C(17.1, 3.3, 0.8, '#0b1420') + P('M7.400 8.600Q8.400 5.800 14 5.800t6.600 2.800z', '#e8452e') + [10.4, 13.6, 16.8].map(x => C(x, 7.4, 0.5, '#ffb09a')).join('')
export const CLAWS = claw(20.6, 8, 1) + claw(7.4, 8, -1)
export const OCTOPUS = P('M7 9C6 3 9.400.4 14 .4S22 3 21 9z', '#9a5ad6') + [9.6, 12.4, 17.6].map((x, i) => C(x, 3.6 + (i % 2) * 1.8, 0.9, '#c79af0')).join('') + R(7, 8, 14, 1.3, '#7a3fb8')
export const chefIn = (band: string): string => HATS.chef + R(8.6, 7, 10.8, 1.1, band)
// held up when it is your turn
export const SIGNED = R(23.3, 9.6, 0.9, 9, '#a88650') + R(20.2, 2.6, 7.2, 7.4, '#f6c445', 'rx="1"') + R(23.2, 3.9, 1.1, 3.4, '#4a2c00') + R(23.2, 8, 1.1, 1, '#4a2c00')
