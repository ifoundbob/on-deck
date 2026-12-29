// More for the little Claude to do: a few doings for each activity, so that he is not always at the same thing. Which one
// he does is picked in choose.ts. Everything stands on the Deck's grid of 28 by 23, of which x 2.8 to 27.8 and y 2 to 20
// show; his own body is 8 to 20 across, his feet are at 20. One beat is 240 ms, and nothing here is quicker than two.
import { move } from './blocks'
import { BLUE, CAP, CLAY, GOLD, GREEN, INK, PINK, RED, SHADE, SKY, STEEL, WHITE, WOOD, board, him, howMany, zed } from './pal'
import type { Frame, Piece } from './blocks'
import type { Dress, Stand } from './pal'

/** What he is at. The kinds of work are told apart by the tool that is used (choose.ts). */
export type Kind = 'read' | 'write' | 'run' | 'search' | 'talk' | 'paint' | 'think'
export type Activity = 'idle' | 'done' | 'sleep' | 'wave' | 'cheer' | 'crew' | Kind
/** count: messages that wait, or helpers that run. color: the team's that scored. ink: the color of Code Rain. ball: the one of Stadium's ground. */
export type Ctx = { d: Dress; count: number; color: string; ink: string; ball: Frame }
export type Doing = { when: readonly Activity[]; hold: number; draw: (c: Ctx) => Frame[] }

/** The same frame made from each number. */
export const each = (n: number, f: (i: number) => Frame): Frame[] => Array.from({ length: n }, (_, i) => f(i))
export const note = (x: number, y: number, color: string): Piece[] => [[x, y + 3, 1.9, 1.5, color], [x + 1.3, y, 0.7, 3.4, color], [x + 1.3, y, 2, 0.9, color]]
export const spark = (x: number, y: number, color: string, r = 1): Piece[] => [[x - r * 1.5, y - 0.4, r * 3, 0.8, color], [x - 0.4, y - r * 1.5, 0.8, r * 3, color]]
/** A burst: eight sparks at a distance from the middle. */
export const burst = (x: number, y: number, r: number, a: string, b: string, size = 1.1): Piece[] =>
  [[0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7]].flatMap(([dx = 0, dy = 0], i): Piece[] => [
    [x + dx * r - size / 2, y + dy * r - size / 2, size, size, i % 2 === 0 ? a : b],
    ...(r > 2.4 && i % 2 === 0 ? [[x + dx * r * 0.5 - size * 0.35, y + dy * r * 0.5 - size * 0.35, size * 0.7, size * 0.7, '#ffffff'] as const] : []),
  ])
const steam = (x: number, y: number, i: number): Piece[] => [[x + (i % 2) * 0.7, y, 0.9, 1.4, '#c9d3e0'], [x + 1.9 - (i % 2) * 0.7, y - 1.2, 0.9, 1.4, '#c9d3e0']]

// ---- idle
const mug = (x: number, y: number): Piece[] => [[x + 4, y + 0.9, 1.5, 2.2, '#cfd6e0'], [x, y, 4.2, 4, WHITE], [x, y, 4.2, 0.9, '#6b3f22'], [x, y + 2.2, 4.2, 0.8, BLUE]]
const pot = (tall: number, isOpen: boolean): Piece[] => [
  [21.4, 16.6, 5, 0.9, '#4f8fd0'], [21.9, 17.5, 4, 2.4, '#3a6fae'], [23.5, 16.6 - tall, 0.9, tall, '#4fa35a'],
  ...(tall > 1.5 ? [[22, 16.4 - tall * 0.5, 1.6, 1, GREEN] as const] : []), ...(tall > 3 ? [[24.3, 16.4 - tall * 0.75, 1.6, 1, GREEN] as const] : []),
  ...(isOpen ? ([[22.2, 15.6 - tall, 3.4, 1.6, PINK], [23.1, 14.7 - tall, 1.6, 3.4, PINK], [23.4, 15.9 - tall, 1, 1, GOLD]] as const) : []),
]
const CAN: Piece[] = [[16.9, 8.6, 3.8, 3.4, GOLD], [17.6, 7.4, 2.4, 0.8, '#d6990f'], [20.7, 9.6, 1.6, 0.9, GOLD], [22.2, 8.9, 1, 1.8, '#d6990f']]
const ARC = [[5.2, 9], [6.6, 4.8], [10.6, 2.4], [15.2, 2.4], [19.2, 4.8], [20.6, 9]] as const

// ---- work
const page = (x: number, y: number, w: number, tall: number, lines: number): Piece[] => [[x, y, w, tall, WHITE], ...each(lines, i => [[x + 0.8, y + 1 + i * 1.4, i % 2 === 0 ? w - 1.6 : w - 2.6, 0.6, '#9aa3b2']]).flat()]
const pencil = (x: number, y: number): Piece[] => [[x, y - 1.2, 1.1, 1.1, INK], [x - 1, y - 0.4, 1.5, 1.5, '#f3d9b0'], [x - 2.1, y + 0.6, 1.7, 1.6, GOLD], [x - 3.2, y + 1.7, 1.7, 1.6, GOLD], [x - 4.2, y + 2.8, 1.6, 1.5, PINK]]
const wave = (i: number): Piece[] => {
  const by = (i % 2) * 0.7

  return [
    [24.8, 5.6 + by, 3, 14.3, '#2f79c4'], [22.8, 11 + by, 2.2, 9, '#3f8fd8'], [20.8, 14.4 + by, 2.2, 5.5, '#4fa3e6'],
    [21.6, 4.6 + by, 6.2, 1.8, WHITE], [20.4, 5.8 + by, 1.9, 1.7, WHITE], [22.8, 6.4 + by, 2, 1, '#cfeeff'],
    [2.8, 18.6, 25, 1.4, '#3f8fd8'], [4 + i, 18.6, 3, 0.6, '#cfeeff'], [13 + i, 18.6, 3, 0.6, '#cfeeff'],
  ]
}
const GLOBE: Piece[] = [[22.3, 16.6, 1.6, 2.2, WOOD], [20.2, 18.6, 5.8, 1.3, WOOD], [20.8, 6.6, 4.8, 10.2, '#3f8fd8'], [19.4, 7.7, 7.6, 8, '#3f8fd8'], [18.4, 9.2, 9.4, 5, '#3f8fd8']]
const LANDS = [[[19.6, 8.4, 3.4, 2.6], [20.4, 11, 2, 3], [25, 10, 2.6, 2.4]], [[21.4, 8, 3.8, 2.6], [22.2, 10.6, 2.2, 3.6], [18.6, 11, 1.8, 2]], [[23.4, 8.4, 3.4, 2.8], [24.2, 11.2, 2, 2.6], [19.4, 10, 2.6, 2.6]], [[25.4, 9.4, 2.2, 2.6], [20.8, 8.8, 3.6, 2.6], [21.6, 12, 2, 2.6]]] as const
const mini = (x: number, y: number, hat: string, isGlad = false): Piece[] => [
  [x + 0.6, y + 4.4, 0.9, 1.5, SHADE], [x + 3, y + 4.4, 0.9, 1.5, SHADE], [x, y + 0.9, 4.5, 3.7, CLAY], [x + 0.2, y - 0.5, 4.1, 1.5, hat],
  [x + 0.9, y + 2, 0.9, isGlad ? 0.7 : 1.4, INK], [x + 2.7, y + 2, 0.9, isGlad ? 0.7 : 1.4, INK],
]
const HATS = [BLUE, GOLD, GREEN]
const crewOf = (c: Ctx): number => Math.max(1, Math.min(3, c.count))
const says = (x: number, y: number, isMine: boolean): Piece[] => [[x, y, 5, 3, WHITE], [isMine ? x : x + 3.4, y + 3, 1.2, 1, WHITE], ...[0, 1, 2].map((k): Piece => [x + 0.8 + k * 1.3, y + 1.1, 0.8, 0.8, '#5b6b86'])]
const HORN: Piece[] = [[17.4, 12.6, 1.4, 2.4, STEEL], [18.8, 11.8, 1.6, 4, RED], [20.4, 10.8, 1.6, 6, RED], [22, 9.6, 1.4, 8.4, WHITE]]
const BERET: Piece[] = [[8.4, 6.4, 11.6, 1.8, '#c93b6e'], [9.6, 5, 9.6, 1.8, '#c93b6e'], [13.6, 4, 1.2, 1.2, '#8d2450']]
const camera = (y: number): Piece[] => [[9, y, 10, 6, '#39414f'], [10.2, y - 1.1, 3, 1.2, '#39414f'], [9, y + 1, 10, 0.7, STEEL], [12, y + 1.3, 4.4, 4.2, '#161b22'], [12.9, y + 2.1, 2.6, 2.6, '#4f7fbf'], [13, y + 2.2, 1, 1, '#ffffff'], [16.9, y - 0.8, 1.4, 0.9, RED]]
const bulb = (isLit: boolean): Piece[] => [[12.2, 1.7, 3.8, 3.4, isLit ? '#ffe27a' : '#6d7686'], [12.9, 5, 2.4, 0.7, isLit ? GOLD : '#59616f'], [13.2, 5.8, 1.8, 1, STEEL], ...(isLit ? ([[8.8, 3, 2, 0.8, GOLD], [17.4, 3, 2, 0.8, GOLD], [9.6, 5.6, 1.4, 0.8, GOLD], [17.2, 5.6, 1.4, 0.8, GOLD]] as const) : [])]
const cube = (i: number): Piece[] => [
  [10.4, 13.4, 7.2, 6.5, '#161b22'],
  ...each(9, k => [[10.9 + (k % 3) * 2.2, 13.8 + Math.floor(k / 3) * 2, 1.8, 1.6, i === 3 ? GOLD : ([GOLD, RED, BLUE, GREEN, WHITE][(k * (i + 2) + Math.floor(k / 3) + i) % 5] ?? GOLD)]]).flat(),
]

// ---- done
const cup = (y: number): Piece[] => [[9.6, y + 0.6, 1.3, 2.4, '#d6990f'], [17.1, y + 0.6, 1.3, 2.4, '#d6990f'], [10.8, y, 6.4, 3.4, GOLD], [11.8, y + 3.2, 4.4, 1, GOLD], [11.5, y + 0.6, 1, 2, '#fff3c4'], [13.3, y + 4, 1.5, 1, '#d6990f'], [11.8, y + 4.9, 4.4, 1.1, '#8a5c20']]
const disco = (i: number): Piece[] => [
  [23.9, 1.6, 0.6, 1.6, STEEL], [22.4, 3.2, 3.6, 4.6, '#c7d2e2'], [21.7, 4, 5, 3, '#c7d2e2'],
  ...each(3, k => [[22.2 + ((k * 1.7 + i * 0.8) % 3.6), 3.8 + k * 1.2, 1, 0.9, [PINK, '#ffffff', BLUE][k] ?? '#ffffff']]).flat(),
  ...each(5, k => [[3.4 + ((k * 5.3 + i * 2.6) % 23), 19.1, 2.2, 0.8, [PINK, GOLD, BLUE, GREEN][(k + i) % 4] ?? GOLD]]).flat(),
]
export const SHADES: Piece[] = [[9.6, 10.6, 4, 2.8, '#15181f'], [14.6, 10.6, 4, 2.8, '#15181f'], [13, 11, 2, 0.8, '#15181f'], [10.2, 11, 1.2, 0.7, '#7fa6c9'], [15.2, 11, 1.2, 0.7, '#7fa6c9']]
const checks = (i: number): Piece[] => [
  [20.2, 2.4, 0.9, 11.6, WOOD],
  ...each(4, x => {
    const y = 2.6 + ((x + i) % 2) * 0.7

    return [[21.1 + x * 1.7, y, 1.7, 5.7, WHITE], ...each(3, k => ((x + k) % 2 === 0 ? [[21.1 + x * 1.7, y + k * 1.9, 1.7, 1.9, '#1d2230']] : [])).flat()] as Piece[]
  }).flat(),
]

// ---- sleep
const sheep = (x: number, y: number): Piece[] => [[x + 0.8, y + 2.8, 0.8, 1.5, '#39414f'], [x + 3.4, y + 2.8, 0.8, 1.5, '#39414f'], [x + 0.6, y, 4.2, 3.2, '#ffffff'], [x, y + 0.7, 5.4, 1.8, '#ffffff'], [x - 1.3, y + 0.5, 2, 1.9, '#39414f'], [x - 0.9, y + 1, 0.6, 0.6, '#ffffff']]
const MASK: Piece[] = [[8, 11.6, 12, 0.8, '#5b4a94'], [9.6, 10.9, 8.8, 2.7, '#7c67c4'], [10.6, 12, 2.4, 0.6, '#c9bdf2'], [15, 12, 2.4, 0.6, '#c9bdf2']]
const PALMS: Piece[] = [[3.4, 5, 1.5, 14.9, '#8a6038'], [25.2, 5, 1.5, 14.9, '#8a6038'], [2.8, 3.4, 4.6, 1.4, '#4fa35a'], [2.8, 4.6, 1.4, 2, GREEN], [6.6, 4.4, 1.4, 1.8, GREEN], [23, 3.4, 4.8, 1.4, '#4fa35a'], [22.2, 4.4, 1.4, 1.8, GREEN], [26.4, 4.6, 1.4, 2, GREEN]]

const at = (c: Ctx, s: Stand): Piece[] => him(c.d, s)

/** By the word that shows each: /sidekick try juggle. His first six (pal.ts) belong to the same activities. */
export const MOODS = {
  // idle
  juggle: { when: ['idle'], hold: 2, draw: c => each(6, i => [...at(c, { look: 'up', l: i % 2 === 0 ? 10.4 : 11.4, r: i % 2 === 0 ? 11.4 : 10.4, hat: [] }), ...[RED, GOLD, BLUE].map((color, k): Piece => { const [x, y] = ARC[(i + k * 2) % 6] ?? ARC[0]; return [x, y, 2.4, 2.4, color] })]) },
  coffee: {
    when: ['idle'], hold: 4,
    draw: c => [0, 1, 2, 2, 4, 1].map(i => (i === 2 ? [...at(c, { look: 'shut', mouth: 'none', r: null }), ...mug(11.6, 14), [16.4, 17.2, 3.8, 0.7, SHADE], [16.4, 15.2, 3.8, 2.1, CLAY], [20, 13.4, 1.4, 3.9, CLAY]] : [...at(c, { look: i === 4 ? 'glad' : 'open', r: 12.4 }), ...mug(21.6, 11), ...steam(22.2, 8.6, i)])),
  },
  plant: { when: ['idle'], hold: 4, draw: c => [0, 1, 2, 3, 4].map(i => [...at(c, { x: -3, look: i > 3 ? 'glad' : 'side', r: i > 3 ? 8.6 : 10 }), ...pot([1.2, 2.4, 4, 5, 5][i] ?? 5, i > 2), ...(i > 3 ? [] : [...CAN, [22.6, 11.4, 0.8, 1.4, BLUE] as const, [23.4, 13.2 - (i % 2), 0.8, 1.4, BLUE] as const])]) },
  balloon: {
    when: ['idle'], hold: 4,
    draw: c => [0, 1, 2, 1].map(i => [...at(c, { x: -3.4, y: -i * 0.9, look: i === 0 ? 'open' : 'up', r: null, l: 11.6 - i }), [16.6, 10.6 - i * 0.9, 4, 1.9, CLAY], [20, 8.4 - i * 0.3, 0.6, 2.4 - i * 0.6, WHITE], ...move([[18.4, 1.9, 4, 6, RED], [17.4, 2.8, 6, 4.2, RED], [18.6, 3, 1.1, 1.6, '#ffc2bd'], [19.8, 7.8, 1.2, 0.8, '#b8433f']], 0, -i * 0.3)]),
  },
  hum: { when: ['idle'], hold: 3, draw: c => [0, 1, 2, 3].map(i => [...at(c, { look: 'glad', mouth: 'open', x: [-2.6, -2, -1.4, -2][i] ?? 0, l: i % 2 === 0 ? 11 : 12 }), ...note(20.4, 9.4 - i * 0.9, BLUE), ...(i > 0 ? note(24.2, 5.8 - i * 0.7, PINK) : [])]) },
  // work: reading
  read: {
    when: ['read'], hold: 4,
    draw: c => [0, 1, 0, 2].map(i => [
      ...at(c, { look: i === 0 ? 'left' : 'side', mouth: 'none', l: null, r: null, y: -1.4, legs: 4.2 }), [4.9, 12.6, 18.2, 7, '#3568b8'], ...page(5.7, 11.9, 8, 6.9, 4), ...page(14.3, 11.9, 8, 6.9, 4), [13.7, 11.9, 0.6, 7, '#c9cfd9'],
      ...(i === 2 ? ([[12.4, 10.4, 3.2, 8.2, '#ffffff'], [15.6, 10.4, 0.6, 8.2, '#b9c2d0']] as const) : []), [4, 14.4, 1.9, 2.6, CLAY], [22.1, 14.4, 1.9, 2.6, CLAY],
    ]),
  },
  magnify: {
    when: ['read'], hold: 4,
    draw: c => [0, 1, 2, 1].map(i => [...at(c, { x: 1.4, look: i === 2 ? 'left' : 'side', l: 11.2, r: null }), ...page(2.9, 7.6, 5.4, 8.8, 5), [15.4, 8.6, 7.4, 7.6, '#e8dcc0'], [16.3, 9.5, 5.6, 5.8, SKY], [17 + i * 0.6, 10.2, 2.8, 4.4, INK], [17.4 + i * 0.6, 10.7, 1.1, 1.2, '#ffffff'], [21.8, 15.6, 1.8, 1.8, WOOD], [23, 16.8, 1.8, 1.8, WOOD], [24.2, 18, 1.8, 1.8, WOOD], [21.4, 13.4, 1.8, 2.8, CLAY]]),
  },
  // writing and editing
  write: {
    when: ['write'], hold: 2,
    draw: c => each(4, i => { const [row, x] = [Math.floor(i / 2), i % 2 === 0 ? 22 : 25.4]; const y = 9 + row * 3; return [...at(c, { x: -3.4, look: 'side', r: null }), [18, 6, 9.8, 13.9, WHITE], [18, 6, 9.8, 1.4, BLUE], ...(row > 0 ? [[19.2, 9, 7.2, 1, '#5b6b86'] as const] : []), [19.2, y, x - 19.2, 1, '#5b6b86'], ...pencil(x, y + 0.4), [16.4, y + 3, x - 19.6, 1.8, CLAY]] }),
  },
  type: {
    when: ['write'], hold: 2,
    draw: c => each(4, i => [...at(c, { x: -3.4, look: 'side', r: null }), ...page(19.6, 11.6 - i * 1.9, 6, 3 + i * 1.9, 1 + i), [17.6, 13.4, 10, 1.5, '#39414f'], [18.2, 14.8, 8.8, 5.1, '#3f8f86'], ...each(4, k => [[19 + k * 1.9, 17, 1.2, 1, WHITE]]).flat(), [16.2, i % 2 === 0 ? 15 : 16.2, 3.4, 1.9, CLAY]]),
  },
  // running commands
  treadmill: {
    when: ['run'], hold: 2,
    draw: c => each(4, i => [
      ...at(c, { x: -1.4, y: i % 2 === 0 ? -1.5 : -2.1, look: 'side', l: i % 2 === 0 ? 10.4 : 12.6, r: i % 2 === 0 ? 12.6 : 10.4, legs: i % 2 === 0 ? 2.7 : 3.3, feet: i % 2 === 0 ? [7.6, 11.4, 15.2, 19] : [10, 12, 14.6, 16.6], hat: [[7.8, 9.2, 12.4, 1.3, RED]] }),
      [5, 18.3, 18.6, 1.6, '#39414f'], ...each(4, k => [[5.4 + ((k * 4.6 + (4 - i) * 1.2) % 17.4), 18.3, 1.2, 0.7, STEEL]]).flat(), [23, 7.4, 1.2, 11.6, STEEL], [21, 6, 5.4, 2.6, '#39414f'], [21.8, 6.7, i + 1, 1.1, GREEN], [21, 11, 2.4, 0.9, STEEL], [3.4 + (i % 2), 7 + i * 0.7, 1, 1.4, SKY],
    ]),
  },
  // the web
  surf: {
    when: ['search'], hold: 3,
    draw: c => each(4, i => [...wave(i), ...at(c, { x: -2.4, y: [-1.9, -2.5, -1.9, -1.4][i] ?? 0, look: i === 1 ? 'glad' : 'side', mouth: 'open', l: i % 2 === 0 ? 9.4 : 10.4, r: i % 2 === 0 ? 11.6 : 10.4, legs: 2 }), [3.6, 17.3 + ([0, -0.6, 0, 0.5][i] ?? 0), 17.4, 1.4, GOLD], [10.6, 17.3 + ([0, -0.6, 0, 0.5][i] ?? 0), 2.6, 1.4, RED]]),
  },
  globe: { when: ['search'], hold: 3, draw: c => each(4, i => [...at(c, { x: -3.4, look: i === 3 ? 'open' : 'side', l: 11.6, r: null }), ...GLOBE, ...(LANDS[i] ?? []).map(([x, y, w, tall]): Piece => [x, y, w, tall, '#4fb56a']), [20.4, 7.6, 1.6, 0.8, '#a9d3f5'], [16.6, 11 + (i % 2) * 0.8, 2.6, 1.9, CLAY]]) },
  // helpers
  team: {
    when: ['talk'], hold: 3,
    draw: c => each(4, i => [...at(c, { look: i < 2 ? 'side' : 'left', mouth: i % 2 === 0 ? 'open' : 'line', x: -0.6, y: -0.2, l: i < 2 ? 11.6 : 9.2, r: i < 2 ? 9.2 : 11.6 }), ...mini(2.9, i === 3 ? 12.6 : 14, BLUE, i === 3), ...mini(22.8, i === 1 ? 12.6 : 14, GOLD, i === 1), ...(i === 1 ? says(22.6, 7, false) : i === 3 ? says(2.9, 7, true) : [])]),
  },
  megaphone: { when: ['talk'], hold: 2, draw: c => each(4, i => [...at(c, { x: -3.2, look: i === 0 ? 'side' : 'shut', mouth: 'none', l: i === 0 ? 11.6 : 10, r: null }), ...HORN, [16.6, 14.6, 2.6, 1.9, CLAY], ...each(i, k => [[24.2 + k * 1.3, 11.8 - k * 1.3, 0.8, 4 + k * 2.6, GOLD]]).flat()]) },
  // while helpers run: a small one for each, three at most
  crew: {
    when: ['crew'], hold: 3,
    draw: c => each(4, i => {
      const spots = [[18.3, 14], [23.3, 14], [20.8, 8.3]].slice(0, crewOf(c))
      const up = i % 2 === 0

      return [...at(c, { x: -3.4, look: i === 3 ? 'glad' : 'side', mouth: 'open', l: up ? 9.6 : 11.6, r: null }), ...spots.flatMap(([x = 0, y = 0], k) => mini(crewOf(c) === 1 ? 21 : x, k === i % 3 && (k === 2 || crewOf(c) < 3) ? y - 0.9 : y, HATS[k] ?? BLUE, k === i % 3)), [16.4, up ? 8.4 : 11, 1.9, 2.6, CLAY], ...(up ? ([[17.6, 7, 0.8, 1.8, WHITE], [18.2, 5.4, 0.8, 1.8, WHITE]] as const) : ([[18, 10.4, 1.9, 0.8, WHITE], [19.6, 9.8, 1.4, 0.8, WHITE]] as const))]
    }),
  },
  tower: {
    when: ['crew'], hold: 3,
    draw: c => each(4, i => { const by = [-0.5, 0, 0.5, 0][i] ?? 0; return [...at(c, { x: -3.2, look: crewOf(c) > 1 ? 'up' : 'side', mouth: 'open', l: 9 + Math.abs(by), r: 9.6 - Math.abs(by) }), ...each(crewOf(c), k => mini(21 + by * k, 14 - k * 5.2, HATS[k] ?? BLUE, k === 2)).flat()] }),
  },
  // pictures
  paint: {
    when: ['paint'], hold: 4,
    draw: c => each(4, i => [
      ...at(c, { x: -3.4, look: 'side', hat: BERET, r: null }), [19.2, 14.8, 1, 5.1, WOOD], [25.6, 14.8, 1, 5.1, WOOD], [18, 4.8, 9.8, 10.4, WOOD], [18.8, 5.6, 8.2, 8.8, WHITE],
      ...(i > 0 ? [[18.8, 5.6, 8.2, 5.6, BLUE] as const] : []), [18.8, 11.4, 8.2, 3, '#4fa35a'], ...(i > 1 ? [[24, 6.4, 2, 2, GOLD] as const] : []), ...(i > 2 ? ([[20, 9.2, 3.4, 3.4, RED], [19.4, 8.4, 4.6, 1.1, '#8a3f3a'], [21.2, 10.8, 1.2, 1.8, WHITE]] as const) : []),
      [16.6, 11.4 - (i % 2), 1.9, 2.4, CLAY], [17.6, 10.4 - (i % 2), 1.4, 1.4, '#f3d9b0'], [18.8, 9.4 - (i % 2), 1.5, 1.5, [GREEN, BLUE, GOLD, RED][i] ?? RED],
    ]),
  },
  photo: {
    when: ['paint'], hold: 4,
    draw: c => [0, 1, 2, 3].map(i => [...at(c, { look: i === 3 ? 'glad' : 'open', mouth: i === 3 ? 'line' : 'none', l: i === 3 ? 11.6 : 10.8, r: i === 3 ? 9.4 : 10.8 }), ...(i === 3 ? ([[21.4, 3.6, 6.2, 7.2, WHITE], [22.1, 4.3, 4.8, 4.4, BLUE], [23.2, 5.8, 2.6, 2.2, CLAY], [23.6, 6.4, 0.6, 0.8, INK], [24.8, 6.4, 0.6, 0.8, INK]] as const) : camera(i === 0 ? 13 : 9.6)), ...(i === 2 ? [...burst(17.6, 8.6, 4, '#fff3c4', GOLD, 1.3), [16.4, 7.4, 2.4, 2.4, '#ffffff'] as const] : [])]),
  },
  // thinking
  think: { when: ['think'], hold: 4, draw: c => each(4, i => [...at(c, { x: -2.6, look: 'up', r: null }), [14.4, 14.6, 1.8, 2.4, CLAY], [16, 15.8, 2.4, 1.4, CLAY], [18.4, 8.6, 1.3, 1.2, WHITE], [19.6, 6.8, 1.8, 1.5, WHITE], [18.2, 2.8, 9.6, 2.6, WHITE], [19, 2, 8, 4.2, WHITE], [20.4, 1.5, 3, 1, WHITE], [21.6, 5.8, 3.6, 1, WHITE], ...each(i, k => [[20 + k * 2.3, 3.3, 1.5, 1.5, '#5b6b86']]).flat()]) },
  bulb: { when: ['think'], hold: 5, draw: c => [0, 1, 2, 2].map((i, k) => [...at(c, { look: i === 2 ? 'glad' : 'up', mouth: i === 2 ? 'open' : 'line', l: i === 2 ? 9.4 : 11.6, r: i === 2 ? 9.4 : 11.6 - i, hat: [] }), ...bulb(i === 2), ...(k === 3 ? spark(5.4, 6.4, GOLD) : []), ...(k === 2 ? spark(22.8, 6.4, GOLD) : [])]) },
  cube: { when: ['think'], hold: 4, draw: c => each(4, i => [...at(c, { y: -1.6, legs: 4.5, look: i === 3 ? 'glad' : i % 2 === 0 ? 'open' : 'side', mouth: 'none', l: null, r: null }), ...cube(i), [8.4, i % 2 === 0 ? 15 : 16, 2.2, 2.4, CLAY], [17.4, i % 2 === 0 ? 16 : 15, 2.2, 2.4, CLAY], ...(i === 3 ? [...spark(5.6, 9, GOLD), ...spark(22.6, 11, GOLD)] : [])]) },
  // done
  trophy: { when: ['done'], hold: 3, draw: c => each(4, i => { const up = i % 2; return [...at(c, { look: 'glad', mouth: 'open', hat: [], l: null, r: null, y: up === 0 ? 0.6 : 0, legs: up === 0 ? 2.3 : 2.9 }), [7.2, 5.4 - up, 1.8, 5.6, CLAY], [19, 5.4 - up, 1.8, 5.6, CLAY], [8.6, 5 - up, 1.8, 1.8, CLAY], [17.6, 5 - up, 1.8, 1.8, CLAY], ...cup(2.6 - up), ...spark(i < 2 ? 5 : 23, i < 2 ? 5 : 4, GOLD), ...spark(i < 2 ? 24 : 4.6, i < 2 ? 10 : 11, '#fff3c4', 0.7)] }) },
  dance: { when: ['done'], hold: 2, draw: c => each(4, i => [...disco(i), ...at(c, { x: [-3.2, -2, -0.8, -2][i] ?? 0, y: i % 2 === 0 ? 0 : -0.9, look: 'glad', mouth: 'open', face: SHADES, l: i < 2 ? 7.4 : 12, r: i < 2 ? 12 : 7.4, legs: i % 2 === 0 ? 2.2 : 3, feet: i % 2 === 0 ? [8.2, 11, 15.6, 18.4] : [9.8, 12, 14.6, 16.8] })]) },
  fireworks: {
    when: ['done'], hold: 2,
    draw: c => each(5, i => [...at(c, { look: i === 0 ? 'up' : 'glad', mouth: 'open', l: i % 2 === 0 ? 9.4 : 8.4, r: i % 2 === 0 ? 9.4 : 8.4, y: 0 }), ...(i === 0 ? ([[24, 9, 0.9, 2.4, GOLD], [24, 12, 0.9, 1.4, '#d6990f']] as const) : i < 4 ? burst(24.2, 5.6, i * 1.05, PINK, GOLD, 1.3) : []), ...(i === 2 ? ([[4.4, 9, 0.9, 2.4, GOLD], [4.4, 12, 0.9, 1.4, '#d6990f']] as const) : i > 2 ? burst(5.6, 5, (i - 2) * 1.1, BLUE, GREEN, 1.2) : [])]),
  },
  finish: { when: ['done'], hold: 3, draw: c => each(4, i => [...at(c, { x: -2, look: 'glad', mouth: 'open', l: i % 2 === 0 ? 10 : 8.6, r: 10.4, y: i % 2 === 0 ? 0 : -0.8, legs: i % 2 === 0 ? 2.9 : 3.7 }), ...move(checks(i), 0, i % 2 === 0 ? 0 : -0.8)]) },
  // sleep
  bed: {
    when: ['sleep'], hold: 7,
    draw: c => each(4, i => { const y = i % 2 === 0 ? 0 : -0.6; return [[4.4, 6.4, 19.2, 12.4, '#7d5230'], [4.4, 5.4, 1.8, 14.5, '#5f3d22'], [21.8, 5.4, 1.8, 14.5, '#5f3d22'], [6.8, 8.2, 14.4, 7, '#ffffff'], ...at(c, { look: 'shut', legs: 0.1, l: null, r: null, hat: CAP, chest: [], y: 1.2 }), [6.2, 15 + y, 15.6, 4 - y, '#4f7fbf'], [6.2, 15 + y, 15.6, 1.2, SKY], [9, 17 + y, 1.6, 1.4, GOLD], [14.6, 17.2 + y, 1.6, 1.4, GOLD], [19, 16.8 + y, 1.6, 1.4, GOLD], ...(i > 1 ? zed(24, i === 2 ? 4.6 : 2.6, 0.7) : [])] }),
  },
  sheep: { when: ['sleep'], hold: 5, draw: c => ([[22.4, 11.4], [18, 4.8], [11.4, 2.2], [5, 4.8], [4.2, 14.6]] as const).map(([x, y], i) => [...at(c, { look: 'shut', legs: 1.2, l: 13, r: 13, x: 1.4, y: 1.7, hat: [], face: MASK }), ...sheep(x, y), ...(i > 3 ? zed(23, 7, 0.8) : [])]) },
  hammock: {
    when: ['sleep'], hold: 6,
    draw: c => [0, 1, 0, -1].map((by, i) => [...PALMS, ...at(c, { look: 'shut', legs: 0.1, l: null, r: null, chest: [], y: -0.6, x: by * 0.6 }), ...move([[5.2, 11.4, 2.2, 1.2, WOOD], [20.8, 11.4, 2.2, 1.2, WOOD], [6.6, 12.4, 1.8, 2.4, RED], [19.8, 12.4, 1.8, 2.4, RED], [7.4, 14.6, 13.4, 1.6, GOLD], [8.4, 16.2, 11.4, 1.6, RED], [10, 17.8, 8.2, 1.2, GOLD]], by * 0.6, 0), ...(i > 1 ? zed(17.6, 2.4, 0.9) : [])]),
  },
  snore: {
    when: ['sleep'], hold: 5,
    draw: c => each(5, i => { const s = [1.4, 2.8, 4.2, 5.4, 0][i] ?? 0; return [...at(c, { look: i === 4 ? 'open' : 'shut', legs: 1.6, l: 13, r: 13, y: 1.3 + (i % 2) * 0.3, mouth: i === 4 ? 'open' : 'line' }), ...(i === 4 ? burst(20, 13, 3.6, SKY, '#ffffff', 1) : ([[16.2, 15.2 - s * 0.7, s * 1.1, s * 0.7, '#a9d3ec'], [16.2 + s * 0.16, 15.2 - s * 0.85, s * 0.78, s, '#a9d3ec'], [16.2 + s * 0.62, 15.2 - s * 0.68, s * 0.24, s * 0.24, '#ffffff']] as const))] }),
  },
  // a message waits
  bell: { when: ['wave'], hold: 2, draw: c => each(4, i => { const by = [-1, 0, 1, 0][i] ?? 0; return [...at(c, { x: 1.6, mouth: 'open', l: 10.6, r: 9.4 - (i % 2) * 0.6 }), ...move(board(c.count), -16.9, 0), ...move([[24.6, 7.6, 0.9, 1.6, WOOD], [23.8, 4, 2.4, 1.4, GOLD], [23.2, 5.2, 3.6, 2.6, GOLD], [22.6, 7.6, 4.8, 1, '#d6990f'], [24.4 - by * 0.8, 8.6, 1.2, 1.1, RED]], by * 0.5 - 0.4, 0), ...(by === 0 ? [] : [[by < 0 ? 21 : 27, 3, 0.8, 2.4, WHITE] as const])] }) },
  letter: {
    when: ['wave'], hold: 3,
    draw: c => [0, 1].map(i => [...at(c, { x: -3.2, mouth: 'open', look: i === 0 ? 'open' : 'side', l: i === 0 ? 11.6 : 9.6, r: 10.4 - i }), ...move([[16.8, 9.8, 10.2, 7.8, '#8d8470'], [17.3, 10.3, 9.2, 6.8, WHITE], ...each(7, k => [[17.3 + k * 1.31, 10.3 + (3 - Math.abs(3 - k)) * 1.05, 1.34, 1, '#a59b84']]).flat(), [21.9, 3.4, 5.6, 7, '#d8343f'], ...howMany(c.count, '#ffffff', 23.2, 4.4)], 0, -i)]),
  },
  picket: { when: ['wave'], hold: 2, draw: c => [0, 1].map(i => [...at(c, { look: i === 0 ? 'open' : 'glad', mouth: 'open', hat: [], y: i === 0 ? 2 : 1.4, legs: i === 0 ? 0.9 : 1.5, l: null, r: null }), ...move([[5.4, 6, 1.8, 6.4, CLAY], [20.8, 6, 1.8, 6.4, CLAY], [6.2, 2.2, 15.6, 7, '#8f5a00'], [6.8, 2.8, 14.4, 5.8, '#f6c445'], ...howMany(c.count, '#4a2c00', 12.5, 3.2), [7.6, 3.6, 0.9, 0.9, '#8f5a00'], [7.6, 6.9, 0.9, 0.9, '#8f5a00'], [19.5, 3.6, 0.9, 0.9, '#8f5a00'], [19.5, 6.9, 0.9, 0.9, '#8f5a00']], 0, i === 0 ? 0.4 : -0.4)]) },
  // a team of his has scored
  banner: {
    when: ['cheer'], hold: 2,
    draw: c => each(4, i => [...at(c, { x: -3, look: 'glad', mouth: 'open', l: i % 2 === 0 ? 9 : 7.6, r: 9.4, y: i % 2 === 0 ? 0 : -1, legs: i % 2 === 0 ? 2.9 : 3.9, chest: [[8, 14.9, 12, 2.2, c.color]] }), [17.4, 2, 1, 12.4, WOOD], ...each(4, k => { const y = 2.4 + ([0, 0.9, 1.4, 0.9][(k + i) % 4] ?? 0); return [[18.4 + k * 2.3, y, 2.3, 7, c.color], [18.4 + k * 2.3, y + 2.7, 2.3, 1.6, '#ffffff']] as Piece[] }).flat()]),
  },
} as const satisfies Record<string, Doing>
