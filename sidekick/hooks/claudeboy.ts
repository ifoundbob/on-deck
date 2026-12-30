// The little Claude on the Claude-Boy: goggles pushed up, a worn jacket and the instrument
// on his wrist, and five doings of his own. On the glass he is on the screen, so all of him is in the one phosphor that is picked
// in the theme's settings, as on the Deck; by the metal case he stands on the bare metal under the glass, so there he is in his own
// clay, and only his instrument's screen is lit. Drawn in plain colors on the grid of moods.ts and turned at the end, so what he
// does everywhere needs no drawing of its own.
import { move } from './blocks'
import { CLAY, GOLD, INK, STEEL, WHITE, WOOD, him, zed } from './pal'
import { burst, each, spark } from './moods'
import type { Frame, Piece } from './blocks'
import type { Dress, Stand } from './pal'
import type { Ctx, Doing } from './moods'

/** ground: the dark glass; line, mid, ink, bright: drawn on it, faint to brightest; lamp: what wants a look. As the Deck's hooks/boy-art.ts has them. */
type Phosphor = { ground: string; line: string; mid: string; ink: string; bright: string; lamp: string }
const of = (ground: string, line: string, mid: string, ink: string, bright: string, lamp = '#ffb347'): Phosphor => ({ ground, line, mid, ink, bright, lamp })
const PHOSPHORS: Readonly<Record<string, Phosphor>> = {
  green: of('#08190a', '#2b6f30', '#4db653', '#84f07c', '#d2ffc4'),
  amber: of('#1a0d04', '#70430f', '#b9741c', '#ffb648', '#ffe2ab', '#ff7e5c'),
  blue: of('#07111d', '#23587c', '#3f93c4', '#84d0f7', '#d3f0ff'),
  white: of('#111412', '#4c564f', '#8b988f', '#d3ddd5', '#ffffff'),
  red: of('#1b0807', '#79261f', '#c44638', '#ff7f6b', '#ffd2c6', '#ffc44d'),
}
export const phosphorOf = (color: string): Phosphor => (Object.hasOwn(PHOSPHORS, color) ? PHOSPHORS[color] : undefined) ?? (PHOSPHORS.green as Phosphor)
const hex = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16)
const mix = (a: string, b: string, t: number): string => `#${[1, 3, 5].map(i => Math.round(hex(a, i) * (1 - t) + hex(b, i) * t).toString(16).padStart(2, '0')).join('')}`

/** Every piece in the phosphor, by how light it is, as the Deck does. isSign: its gold is what wants a look. keep: a color that stays, his team's. */
export const inPhosphor = (frames: readonly Frame[], color: string, isSign = false, keep = ''): Frame[] => {
  const p = phosphorOf(color)
  // the globe's land and sea are as light as each other, so its land is told
  const known = new Map<string, string>([[LAMP, p.lamp], ['#4fb56a', p.bright], ...(isSign ? [[GOLD, p.lamp], ['#4a2c00', p.ground]] as const : []), ...(keep === '' ? [] : [[keep, keep]] as const)])
  const shade = (c: string): string => {
    const was = known.get(c)
    if (was !== undefined) return was
    const v = (hex(c, 1) * 0.4 + hex(c, 3) * 0.45 + hex(c, 5) * 0.15) / 255
    // glass stays as clear as it was
    const now = (v < 0.15 ? p.ground : v < 0.5 ? mix(p.line, p.mid, (v - 0.15) / 0.35) : v < 0.62 ? mix(p.mid, p.ink, (v - 0.5) / 0.12) : mix(p.ink, p.bright, (v - 0.62) / 0.38)) + c.slice(7)
    known.set(c, now)

    return now
  }

  return frames.map(f => f.map(([x, y, w, h, c]): Piece => [x, y, w, h, shade(c)]))
}

/** By the metal case: his own colors, with what is lit on his instrument in the phosphor. */
export const byTheCase = (frames: readonly Frame[], color: string): Frame[] => {
  const p = phosphorOf(color)

  return frames.map(f => f.map(([x, y, w, h, c]): Piece => [x, y, w, h, c === LIT ? p.ink : c === GLASS ? p.ground : c]))
}

// ---- costume
const [OLIVE, BRASS, DARK, GLASS, LIT, HIDE, STRAP, LAMP] = ['#5b583f', '#8b8055', '#26251a', '#101a10', '#7fe38a', '#6b5636', '#3a3a2a', '#ffb347']
export const WASTER: Dress = {
  hat: [[8.6, 8, 10.8, 1.4, STRAP], [7.6, 8.4, 1.2, 1.4, STRAP], [19.2, 8.4, 1.2, 1.4, STRAP], [9.4, 7, 4.2, 3, BRASS], [14.4, 7, 4.2, 3, BRASS], [13.4, 8, 1.2, 0.8, BRASS], [10, 7.6, 3, 1.8, GLASS], [15, 7.6, 3, 1.8, GLASS], [10.3, 7.8, 0.9, 0.7, '#ffffff'], [15.3, 7.8, 0.9, 0.7, '#ffffff']],
  face: [],
  chest: [[8, 15.3, 4, 1.8, HIDE], [16, 15.3, 4, 1.8, HIDE], [11.2, 15.3, 0.8, 1.8, BRASS], [16, 15.3, 0.8, 1.8, BRASS]],
  cuff: [[0, -0.3, 3, 3.3, OLIVE], [0.5, 0.2, 2, 1.8, LIT], [0.5, 2.3, 0.7, 0.4, LAMP]],
}

// ---- what he does here only
const at = (c: Ctx, s: Stand): Piece[] => him(c.d, s)
// the instrument held up large, and three of its pages: the pulse, a list, the valley with a blip
const PULSE = [[11.4, 0.7], [11.4, 0.7], [10.8, 1.3], [9.2, 2.9], [9.2, 4.2], [11.4, 2], [11.4, 0.7], [11, 1.1], [11.4, 0.7], [11.4, 0.7]] as const
const pageOf = (i: number): Piece[] =>
  i < 2 ? each(10, k => { const [y, tall] = PULSE[(k + 8 - i * 8) % 10] ?? PULSE[0]; return [[19.8 + k * 0.68, y, 0.68, tall, LIT]] }).flat()
  : i < 4 ? each(4, k => [[20, 9.4 + k * 1.2, k === i - 1 ? 6 : [4.6, 3.4, 5.2, 4][k] ?? 4, 0.7, k === i - 1 ? '#ffffff' : BRASS]]).flat()
  : [...[12.8, 12, 11.4, 12.2, 12.9, 12.3, 11.2, 10.4, 11.4].flatMap((y, k): Piece[] => [[19.4 + k * 0.844, y, 0.85, 14.2 - y, OLIVE], [19.4 + k * 0.844, y, 0.85, 0.6, LIT]]), [21, i === 4 ? 9.6 : 9.2, 1.3, 1.3, LAMP]]
const INSTRUMENT: Piece[] = [[18.6, 7.2, 9.2, 10, OLIVE], [18.6, 7.2, 9.2, 0.7, BRASS], [19.4, 8.6, 7.6, 5.6, GLASS], [19.8, 15.2, 1.5, 1.3, BRASS], [22, 15.2, 1.5, 1.3, BRASS], [25.4, 15.3, 1.1, 1.1, LAMP]]
// a ticking meter on a strap, its wand, and a stone that likes to be found
const wand = (x: number): Piece[] => [[16.4, 12.6, 2.2, 1.9, CLAY], [18, 13.4, 1.6, 0.9, STEEL], [19.2, 14, Math.max(0.6, x - 19), 0.9, STEEL], [x, 13.4, 2.4, 2.1, BRASS]]
const meter = (level: number): Piece[] => [[6.4, 14.9, 6.4, 4, OLIVE], [6.4, 14.9, 6.4, 0.6, BRASS], [7.2, 15.8, 4.8, 2, WHITE], [7.6 + level * 1.1, 15.9, 0.6, 1.8, INK]]
const tin = (lit: number, isUp: boolean): Piece[] => [
  [23, 4.6, 0.8, 1.6, STEEL], [22.6, 3.4, 1.6, 1.4, lit > 1 ? LAMP : DARK], [20.8, 6, 5.2, 4, STEEL], [21.6, 7.2, 1.3, 1.3, lit > 0 ? '#ffffff' : DARK], [23.9, 7.2, 1.3, 1.3, lit > 1 ? '#ffffff' : DARK],
  [22, 9, 2.8, 0.4, DARK], [20.4, 10.4, 6, 5.6, STEEL], [21.3, 11.4, 4.2, 2.4, DARK], ...each(3, k => [[21.8 + k * 1.2, 12.2, 0.8, 0.8, k < lit + 1 ? LIT : OLIVE]]).flat(),
  [21, 16, 1.7, 3.9, OLIVE], [24.1, 16, 1.7, 3.9, OLIVE], [19, 10.8, 1.3, 4, OLIVE], isUp ? [26.5, 6.4, 1.3, 5, OLIVE] : [26.5, 10.8, 1.3, 4, OLIVE],
]
const fire = (i: number): Piece[] => [
  [19.6, 18.6, 7.6, 1.3, WOOD], [20.6, 17.8, 5.6, 1, '#7d5230'],
  ...(i % 2 === 0 ? ([[21, 15, 4.8, 3, LAMP], [21.8, 13.4, 2.6, 1.8, LAMP], [22.2, 11.8, 1.2, 1.8, LAMP], [24.6, 13.8, 0.9, 1.4, LAMP], [22.3, 15.8, 2, 2.2, '#ffffff']] as const) : ([[21, 15, 4.8, 3, LAMP], [22.4, 13.2, 2.6, 2, LAMP], [23.6, 11.4, 1.2, 2, LAMP], [21.2, 13.6, 0.9, 1.6, LAMP], [22.7, 16.1, 1.8, 1.9, '#ffffff']] as const)),
  [22.4 + (i % 2) * 1.6, 10.4 - (i % 3) * 0.9, 0.7, 0.7, LAMP],
]
const STARS = [[17.4, 3.4], [21, 5.4], [25.6, 3], [27, 7.4]] as const

export const CLAUDEBOY: Record<string, Doing> = {
  wrist: {
    when: ['idle', 'think'], hold: 4,
    draw: c => each(6, i => [...him({ ...c.d, cuff: [] }, { x: -3.4, look: i === 5 ? 'glad' : 'side', r: null, l: i > 1 && i < 4 ? 12.4 : 11.6 }), [15.8, 12.6, 3, 2.6, CLAY], ...INSTRUMENT, ...pageOf(i)]),
  },
  meter: {
    when: ['idle', 'search'], hold: 3,
    draw: c => each(5, i => { const near = [0, 1, 2, 3, 2][i] ?? 0; return [...at(c, { x: -3.4, look: near === 3 ? 'glad' : 'side', mouth: near > 1 ? 'open' : 'line', l: 12.4, r: null }), ...meter(near), ...wand(18.8 + near * 1.7), [22.4, 17.8, 4.8, 2.1, OLIVE], [23.2, 16.9, 3.2, 1, near > 1 ? LIT : OLIVE], ...each(near, k => [[22.4 + k * 1.7, 11.4 - k * 0.8, 0.8, 1.5, LAMP]]).flat()] }),
  },
  robot: {
    when: ['idle', 'run'], hold: 3,
    draw: c => each(6, i => { const lit = i < 3 ? 0 : i - 2; const y = i % 2 === 0 ? 11 : 12.4; return [...at(c, { x: -3.4, look: i > 3 ? 'glad' : 'side', mouth: i > 3 ? 'open' : 'line', l: i > 3 ? 9 : 11.6, r: i > 3 ? 9 : null }), ...tin(Math.min(2, lit), i === 5), ...(i > 3 ? [] : [[16.4, y, 2, 2, CLAY], [17.6, y - 0.9, 1, 2.4, BRASS], [17.2, y - 1.9, 2.4, 1.1, BRASS]] as Piece[]), ...(i === 1 || i === 2 ? spark(19.6, 8.4 + i, '#ffffff', 0.7) : [])] }),
  },
  flare: {
    when: ['done'], hold: 2,
    draw: c => each(6, i => [
      ...at(c, { x: -3.4, look: i < 2 ? 'up' : 'glad', mouth: 'open', l: i % 2 === 0 ? 10.4 : 9.4, r: null }), [16.6, 7, 1.8, 5.4, CLAY], [16.4, 4.8, 2.2, 2.4, OLIVE], [18.2, 4.8, 1.8, 1, BRASS],
      ...(i === 0 ? [] : i === 1 ? ([[20.6, 4.9, 1.2, 0.8, WHITE], [22.4, 5.4, 1.6, 1.6, LAMP]] as const) : i < 5 ? [...burst(23.4, 7.4, (i - 1) * 1.15, LAMP, '#ffffff', 1.2), [22.7, 6.7, 1.4, 1.4, '#ffffff'] as const] : each(5, k => [[20 + k * 1.7, 10 + ((k * 3) % 5), 0.9, 1.3, LAMP]]).flat()),
    ]),
  },
  camp: {
    when: ['sleep'], hold: 4,
    draw: c => each(4, i => [...STARS.map(([x, y], k): Piece => [x, y, k === i ? 1.1 : 0.7, k === i ? 1.1 : 0.7, WHITE]), ...at(c, { x: -3.2, y: 1.3 + (i % 2) * 0.2, look: 'shut', legs: 1.6, l: 13, r: 13 }), ...fire(i), ...(i > 1 ? move(zed(18, 7.4 - (i - 2) * 1.2, 0.7), 0, 0) : [])]),
  },
}
