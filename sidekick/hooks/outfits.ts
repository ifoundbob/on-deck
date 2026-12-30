// What the little Claude wears on seven of the themes, and what he does there and nowhere else. The costumes are
// the Deck's (its hooks/kits.ts), drawn again in blocks. The grid is the one of moods.ts.
import { move } from './blocks'
import { CLAUDEBOY, WASTER } from './claudeboy'
import { BARE, BLUE, CLAY, GOLD, GREEN, INK, PINK, RED, SHADE, SKY, STEEL, WHITE, WOOD, face, him } from './pal'
import { each, note, spark } from './moods'
import type { Frame, Piece } from './blocks'
import type { Dress, Stand } from './pal'
import type { Ctx, Doing } from './moods'

export type Theme = 'vegas' | 'stadium' | 'rain' | 'frozen' | 'googie' | 'reef' | 'claudeboy'
export const THEMES: readonly Theme[] = ['vegas', 'stadium', 'rain', 'frozen', 'googie', 'reef', 'claudeboy']
/** The theme a scene belongs to, by the scene's name; '' for none of the seven. */
export const themeOf = (scene: string): Theme | '' =>
  scene === 'vegas' || scene === 'frozen' || scene === 'googie' || scene === 'reef' || scene === 'claudeboy' ? scene : scene.startsWith('stadium') ? 'stadium' : scene.startsWith('code-rain') ? 'rain' : ''

const INKS: Record<string, string> = { green: '#1aff6a', red: '#ff4b4b', cyan: '#33d9ff', amber: '#ffad26', violet: '#b98aff', pink: '#ff7ab8' }
export const inkOf = (scene: string, color: string): string => INKS[scene.endsWith('-red') ? 'red' : color] ?? '#1aff6a'

// ---- costumes
const bow = (color: string): Piece[] => [[11.6, 15.1, 1.8, 1.8, color], [14.6, 15.1, 1.8, 1.8, color], [13.3, 15.6, 1.4, 0.9, color]]
const DEALER: Dress = { hat: [[8.2, 7, 11.6, 1.5, '#125c36'], [7, 8.4, 14, 1.5, '#35c77f']], face: [], chest: [[8, 14.9, 12, 2.2, '#2f1a2a'], [11.6, 14.9, 4.8, 2.2, WHITE], ...bow('#ff2b4e')] }
const COACH: Dress = { hat: [[9, 5, 10, 3.4, WHITE], [12.4, 5.6, 3.2, 1.7, '#ff8a1f'], [8.6, 8, 14, 1.2, '#ff8a1f'], [6.8, 9.6, 1.7, 3.6, '#6b7d74'], [7.4, 13.6, 3, 0.8, '#6b7d74']], face: [], chest: [[8, 15.4, 12, 1.7, '#3f7f5a']] }
const COAT = '#2f3f36'
const coat = (ink: string): Piece[] => [[7, 15, 14, 4.2, COAT], [6.6, 13.4, 1.8, 2.4, COAT], [19.6, 13.4, 1.8, 2.4, COAT], [12.2, 15, 3.6, 4.2, '#0f1512'], [11.6, 15, 0.6, 4.2, ink], [15.8, 15, 0.6, 4.2, ink]]
const lenses = (ink: string): Piece[] => [[9.4, 10.6, 4.2, 2.6, '#0a0f0c'], [14.4, 10.6, 4.2, 2.6, '#0a0f0c'], [13, 11, 2, 0.8, '#0a0f0c'], [9.9, 11, 1.7, 0.5, ink], [14.9, 11, 1.7, 0.5, ink]]
const TOQUE: Dress = { hat: [[13, 2.8, 2.2, 2, '#ffffff'], [9.4, 4.4, 9.2, 3, '#d8343f'], [8.2, 7, 11.6, 2, '#ffffff']], face: [], chest: [[7.6, 15.4, 12.8, 1.6, '#d8343f'], [16.4, 16.6, 2.2, 2.4, '#d8343f'], [16.4, 18.6, 2.2, 0.8, '#ffffff']] }
const CARHOP: Dress = { hat: [[9.8, 4.8, 8.4, 2.4, '#ffffff'], [8.8, 7, 10.4, 1.6, '#ff4fa0']], face: [], chest: [[8, 15, 12, 2.1, '#35bfcf'], ...bow('#ff4fa0')] }
// the clear dome: see-through glass around his head, a ring, a shine and the suit's collar.
// The glass stops at his face, so that keeps its color; its rows never overlap, two layers would show as a band.
const [RIM, HEM, GLASS] = ['#dcebf2', '#9fb2bd', '#8fdcff30']
const DIVER: Dress = {
  hat: [
    [10.8, 4.2, 6.4, 0.7, GLASS], [9, 4.9, 10, 1, GLASS], [7.7, 5.9, 12.6, 1.7, GLASS], [7.1, 7.6, 13.8, 0.4, GLASS], [7.1, 8, 1.9, 1, GLASS], [19, 8, 1.9, 1, GLASS], [7.1, 9, 0.9, 2.6, GLASS], [20, 9, 0.9, 2.6, GLASS],
    [10.4, 3.2, 7.2, 1, RIM], [8.6, 3.9, 2.2, 1, RIM], [17.2, 3.9, 2.2, 1, RIM], [7.4, 4.7, 1.6, 1.2, RIM], [19, 4.7, 1.6, 1.2, RIM], [6.6, 5.7, 1.1, 1.9, RIM], [20.3, 5.7, 1.1, 1.9, RIM], [6.1, 7.4, 1, 4.2, RIM], [20.9, 7.4, 1, 4.2, RIM],
    [16.8, 5.2, 1.6, 0.7, '#ffffff'], [18.2, 5.9, 0.8, 1.6, '#ffffff'],
  ],
  face: [], chest: [[8, 16.4, 12, 0.9, '#f7fbfd'], [7, 14.8, 14, 1.4, '#ffffff'], [7, 16, 14, 0.6, HEM]],
}
export const dressOf = (theme: Theme | '', ink = '#1aff6a'): Dress =>
  theme === 'vegas' ? DEALER : theme === 'stadium' ? COACH : theme === 'frozen' ? TOQUE : theme === 'googie' ? CARHOP : theme === 'reef' ? DIVER : theme === 'claudeboy' ? WASTER : theme === 'rain' ? { hat: [], face: lenses(ink), chest: coat(ink) } : BARE

// the ball of each ground, around its own middle
const FOOTBALL: Piece[] = [[-2.6, -1, 5.2, 2, '#a86030'], [-1.7, -1.6, 3.4, 3.2, '#a86030'], [-1, -0.35, 2, 0.7, '#ffffff']]
const round = (a: string, b: string): Piece[] => [[-1.2, -1.8, 2.4, 3.6, a], [-1.8, -1.2, 3.6, 2.4, a], [-0.35, -1.8, 0.7, 3.6, b], [-1.8, -0.35, 3.6, 0.7, b]]
const BALLS: Record<string, Frame> = {
  'stadium-hoops': round('#e8772e', '#5a2a0c'), 'stadium-rink': [[-1.8, -0.8, 3.6, 1.6, '#4a5563'], [-1.8, -0.8, 3.6, 0.6, STEEL]],
  'stadium-pitch': [[-1.2, -1.8, 2.4, 3.6, '#ffffff'], [-1.8, -1.2, 3.6, 2.4, '#ffffff'], [-0.6, -0.6, 1.2, 1.2, '#1d2230'], [-1.8, -0.4, 0.7, 0.9, '#1d2230'], [1.1, -0.4, 0.7, 0.9, '#1d2230']],
  'stadium-rugby': [[-2.6, -1.1, 5.2, 2.2, '#f1ead8'], [-1.7, -1.7, 3.4, 3.4, '#f1ead8'], [-2.6, -0.3, 5.2, 0.6, '#0c5c3f']],
}
export const ballOf = (scene: string): Frame => BALLS[scene] ?? FOOTBALL

const at = (c: Ctx, s: Stand): Piece[] => him(c.d, s)

// ---- Vegas
const card = (x: number, y: number, suit: string): Piece[] => [[x, y, 3, 4, '#ffffff'], [x + 0.9, y + 1.1, 1.3, 1.6, suit]]
const TABLE: Piece[] = [[16.8, 15.8, 11, 1.6, '#1c8a50'], [16.8, 17.4, 11, 0.8, GOLD], [21.4, 18.2, 1.8, 1.7, '#7d5230']]
const reel = (x: number, k: number): Piece[] => { const color = [GOLD, '#e2574c', GREEN, '#8f86ea'][k % 4] ?? GOLD; return [[x, 9, 1.8, 3.4, '#fff8ea'], [x + 0.3, 9.8, 1.2, 1.8, color]] }
const slot = (reels: readonly number[], isWin: boolean): Piece[] => [[19.8, 5.4, 7.6, 14.5, '#c21c3c'], [20.6, 3.4, 6, 2.2, isWin ? '#fff3a8' : GOLD], [20.4, 8.3, 6.6, 4.8, '#6d0d26'], ...reels.flatMap((k, i) => reel(20.8 + i * 2.05, k)), [20.8, 14.2, 5.6, 0.9, GOLD], [21, 16, 5.2, 2.4, '#2a0a18']]
const lever = (down: number): Piece[] => [[17.8, 13, 2.2, 1.6, STEEL], down === 0 ? [18, 7.6, 1, 5.6, WHITE] : down === 1 ? [17.6, 10.6, 1, 2.8, WHITE] : [18, 14, 1, 3, WHITE], [17.2, [5.6, 8.8, 16.4][down] ?? 5.6, 2.4, 2.4, '#ff2b4e']]
const coin = (x: number, y: number): Piece[] => [[x, y, 2, 2, GOLD], [x + 0.7, y + 0.5, 0.6, 1, '#a8700c']]
const HAIR = '#4a3358'
const CROONER: Dress = {
  hat: [[8.6, 5, 11.4, 3.6, HAIR], [10, 3.4, 9.6, 2.2, HAIR], [11, 4.2, 6, 0.8, '#8a6fa3'], [7.4, 7.4, 1.4, 5, HAIR], [19.2, 7.4, 1.4, 5, HAIR]],
  face: [[9.4, 10.5, 4.2, 2.9, GOLD], [14.4, 10.5, 4.2, 2.9, GOLD], [13, 11, 2, 0.8, GOLD], [10, 11.1, 3, 1.7, '#5a3410'], [15, 11.1, 3, 1.7, '#5a3410']],
  chest: [[7.6, 14.6, 4.8, 2.5, '#ffffff'], [15.6, 14.6, 4.8, 2.5, '#ffffff'], [8, 16.4, 12, 1, '#ffffff'], [13, 16.3, 2, 1.2, GOLD]],
}

// ---- Stadium
const REFEREE: Dress = { hat: [[9, 5.2, 10, 3, '#3a414e'], [8, 7.8, 12, 1.1, '#3a414e'], [11.4, 5.2, 0.9, 2.6, '#ffffff'], [15.7, 5.2, 0.9, 2.6, '#ffffff']], face: [], chest: [[8, 15.6, 12, 1.6, '#3a414e'], [12, 15.6, 0.8, 1.6, '#ffffff'], [15.2, 15.6, 0.8, 1.6, '#ffffff']] }
const WHISTLE: Piece[] = [[13, 13.6, 3.4, 2, GOLD], [16.2, 13.6, 2.4, 0.9, GOLD], [13.7, 14.2, 1, 0.9, '#7a5a10']]
const foam = (x: number, y: number): Piece[] => [[x, y, 5.6, 6.4, GOLD], [x + 1, y - 5.4, 2.6, 5.8, GOLD], [x - 1.4, y + 2, 1.6, 2.8, GOLD], [x + 1, y + 2, 3.6, 0.6, '#c98f12'], [x + 1, y + 3.8, 3.6, 0.6, '#c98f12']]
// A teammate's arm reaches in from the side and holds it: without one the cooler hung in the air.
const cooler = (x: number, y: number, isTipped: boolean): Piece[] => [...box(x, y, isTipped), [2.8, y + 1.9, 2.6, 2, '#4fb8a8'], [5, y + 1.5, 1.4, 2.8, '#7fd6c8']]
const box = (x: number, y: number, isTipped: boolean): Piece[] => (isTipped ? [[x, y, 6.4, 5, '#ff7a1a'], [x + 6.2, y - 0.3, 1.4, 5.6, '#ffffff'], [x + 1.6, y, 1, 5, '#ffb070']] : [[x, y, 6, 5.6, '#ff7a1a'], [x - 0.4, y - 1.2, 6.8, 1.4, '#ffffff'], [x, y + 1.6, 6, 1, '#ffb070']])

// ---- Code Rain
const column = (x: number, y: number, long: number, ink: string): Piece[] => each(long, k => { const at = y + k * 1.7; return at < 1.8 || at > 18.6 ? [] : [[x + (k % 2) * 0.3, at, k === long - 1 ? 1.4 : 1.2, 1.2, k === long - 1 ? '#eafff1' : ink]] }).flat()
/** He leans back, feet where they were: he is cut in slices, each a little further over than the one under it. */
const lean = (c: Ctx, k: number): Piece[] => {
  const over = ([x, y, w, tall, color]: Piece): Piece => [x - (17 - (y + tall / 2)) * k * 0.62, 17 - (17 - y) * (1 - k * 0.24), w, tall * (1 - k * 0.24) + 0.1, color]
  const trunk = each(6, i => [[i === 0 ? 9 : 8, 8 + i * 1.5, i === 0 ? 10 : 12, 1.6, CLAY]]).flat()

  return [...[9, 11.8, 14.8, 17.6].map((x): Piece => [x, 17, 1.4, 2.9, SHADE]), ...[...trunk, ...face('open'), ...lenses(c.ink)].map(over), ...coat(c.ink).map(([x, y, w, tall, color]): Piece => (k > 0.2 && y < 16 ? [x, 16.6, w, Math.max(0.1, y + tall - 16.6), color] : [x, y, w, tall, color])), over([6 - k * 2.4, 11.6 + k * 2, 2.2, 2.2, CLAY]), over([19.8 + k, 11.6 + k * 2.4, 2.4, 2, CLAY])]
}
const bullet = (x: number, y: number, ink: string): Piece[] => [[x, y, 2.6, 1.3, WHITE], ...[3.6, 5.6, 7.6].flatMap((by, i): Piece[] => (x + by > 27 ? [] : [[x + by, y - 0.5 + i * 0.2, 0.7, 2.3 - i * 0.4, ink]]))]
const pill = (x: number, y: number, a: string, b: string): Piece[] => [[x, y, 4.4, 2.4, a], [x + 0.6, y + 0.4, 1.6, 0.7, b]]

// ---- Frozen Lake
const ICE: Piece[] = [[2.8, 18.9, 25, 1.1, '#cfe9f7'], [5, 19.3, 5, 0.5, '#9cc6de'], [13, 19.3, 4, 0.5, '#9cc6de']]
const fish = (x: number, y: number): Piece[] => [[x, y + 1.6, 2.4, 3.6, '#ff8a3c'], [x - 0.5, y + 2.2, 3.4, 2.2, '#ff8a3c'], [x - 0.3, y, 3, 1.2, '#ff8a3c'], [x + 0.5, y + 1, 1.4, 0.9, '#ff8a3c'], [x + 1.4, y + 3.8, 0.8, 0.8, INK]]
const SNOW = '#ffffff'
const snowman = (i: number): Piece[] => [
  [19.4, 14.8, 8.4, 3.4, SNOW], [20.4, 13.8, 6.4, 5.4, SNOW], [20.4, 18.4, 6.4, 0.8, '#c4dcec'], ...(i > 0 ? ([[21.4, 9.2, 4.4, 4.8, SNOW], [20.8, 10, 5.6, 3.2, SNOW], [21.4, 13.4, 4.4, 0.5, '#c4dcec']] as const) : []),
  ...(i > 1 ? ([[22, 10.6, 0.9, 1, INK], [24.4, 10.6, 0.9, 1, INK], [20.4, 11.7, 2.9, 0.9, '#ff8a1f'], [23.2, 15.2, 1, 1, INK], [23.2, 17, 1, 1, INK]] as const) : []), ...(i > 2 ? ([[20.6, 8.4, 6.2, 1.1, '#39414f'], [21.8, 5.6, 3.8, 3, '#39414f'], [21.8, 7.4, 3.8, 0.8, RED]] as const) : []),
]
const skates = (x: number, y = 0): Piece[] => [[8.6 + x, 18.2 + y, 4.8, 0.8, '#ffffff'], [14.4 + x, 18.2 + y, 4.8, 0.8, '#ffffff'], [8 + x, 19 + y, 6, 0.6, STEEL], [13.9 + x, 19 + y, 6, 0.6, STEEL]]

// ---- Googie
const shakeGlass = (x: number, y: number): Piece[] => [[x + 2.6, y - 2.4, 0.8, 2.6, '#35dcea'], [x + 0.4, y - 0.8, 2.8, 1.4, '#ffffff'], [x + 1.2, y - 1.8, 1.2, 1.2, '#e2574c'], [x, y + 0.6, 3.6, 2.6, '#ffb3d1'], [x + 0.6, y + 3.2, 2.4, 0.9, '#dfeef5']]
const rollers = (x: number): Piece[] => [[8.4 + x, 17.8, 4.8, 1.1, '#ffffff'], [14.4 + x, 17.8, 4.8, 1.1, '#ffffff'], ...[8.8, 11.6, 14.8, 17.6].map((at): Piece => [at + x, 18.8, 1.2, 1.1, '#ffd447'])]
const flame = (x: number, isLong: boolean): Piece[] => [[x, 14.8, 2.4, isLong ? 3.2 : 2.2, '#ff8a2a'], [x + 0.6, 14.8, 1.2, isLong ? 4.6 : 3.2, '#ffe27a']]

// ---- Reef Tank
const SEABED: Piece[] = [[2.8, 19.3, 25, 0.7, '#ecd3a2']]
const swimmer = (x: number, y: number, body: string, isLeft = false, k = 1): Piece[] => {
  const one: Piece[] = [[1.2, 0.5, 3.2, 1.6, body], [1.8, 0, 2, 2.6, body], [0, 0.1, 1, 0.9, body], [0, 1.6, 1, 0.9, body], [0.5, 0.8, 1, 1, body], [3.4, 0.8, 0.6, 0.6, INK]]

  return one.map(([a, b, w, tall, color]) => [x + (isLeft ? 4.4 - a - w : a) * k, y + b * k, w * k, tall * k, color])
}
const bubble = (x: number, y: number, r: number): Piece[] => [[x + r * 0.25, y, r * 0.5, r, '#cfeeff'], [x, y + r * 0.25, r, r * 0.5, '#cfeeff'], [x + r * 0.28, y + r * 0.22, r * 0.25, r * 0.25, '#ffffff']]
const [BRASS, GLOW] = ['#d9a441', '#ffe6ad']
const chest = (open: number): Piece[] => [
  ...(open === 0 ? ([[19.4, 11.6, 8, 2.6, '#a5652f'], [19.4, 13.6, 8, 0.7, BRASS]] as const) : ([[19.4, open === 1 ? 9 : 7.4, 8, 2.8, '#a5652f'], [20.2, open === 1 ? 10.6 : 9.4, 6.4, 1.6, '#4a2814']] as const)),
  ...(open === 0 ? [] : ([[20.2, 12.4, 6.4, 2, GOLD], [21.2, 11.6, 1.8, 1.4, '#ffe27a'], [24, 11.4, 1.6, 1.6, '#fff8ee']] as const)),
  [19.4, 14.2, 8, 5.2, '#8a4e22'], [19.4, 14.2, 8, 0.8, BRASS], [20.4, 14.2, 1, 5.2, BRASS], [25.4, 14.2, 1, 5.2, BRASS], [22.7, 15, 1.4, 1.6, GLOW],
]
// where the fish of the school are, around him
const RING = [[2.9, 11.2], [3.4, 4.4], [8, 0.2], [17, 0.2], [22.6, 4.4], [22.9, 10.8]] as const
const flippers = (x: number, y: number, kick: number): Piece[] => [[7.6 + x, 18 + y + kick, 4.4, 1.2, '#ffd726'], [15.8 + x, 18 + y - kick, 4.4, 1.2, '#ffd726']]

/** By the word that shows each. Those of `done` come once a turn is over, the others among the usual ones of their activity. */
export const OWN: Record<Theme, Record<string, Doing>> = {
  vegas: {
    cards: {
      when: ['idle', 'talk'], hold: 2,
      draw: c => each(5, i => [...at(c, { x: -3.4, look: i === 4 ? 'glad' : 'side', r: null }), ...TABLE, [16.6, i % 2 === 0 ? 11.6 : 12.4, 2.4, 1.9, CLAY], ...(i < 4 ? card(17.4, 8.4, '#3568b8') : []), ...(i === 0 ? card(20.6, 6.6, '#ff2b4e') : card(18.6, 11.8, '#ff2b4e')), ...(i === 2 ? card(22.6, 6.8, INK) : i > 2 ? card(21.6, 11.8, INK) : []), ...(i === 4 ? [...card(24.6, 11.8, '#ff2b4e'), ...spark(23, 8, GOLD)] : [])]),
    },
    slot: {
      when: ['idle', 'run'], hold: 2,
      draw: c => each(6, i => [...at(c, { x: -3.4, look: i > 3 ? 'glad' : 'side', mouth: i > 3 ? 'open' : 'line', l: i > 3 ? 8.6 : 11.6, r: i > 3 ? 8.6 : null, y: i === 5 ? -0.8 : 0, legs: i === 5 ? 3.7 : 2.9 }), ...slot(i === 0 ? [1, 2, 3] : i > 3 ? [0, 0, 0] : [i + 1, i * 2 + 1, i + 3], i > 3), ...lever([0, 1, 2, 0, 0, 0][i] ?? 0), ...(i > 3 ? [] : [[16, [7, 9.6, 14.6, 10][i] ?? 10, 2.2, 2, CLAY] as const]), ...(i > 3 ? [...coin(21.4, i === 4 ? 16 : 17.6), ...coin(24, i === 4 ? 17.6 : 16)] : [])]),
    },
    crooner: {
      when: ['idle', 'done'], hold: 2,
      draw: () => each(4, i => { const by = [-0.9, 0, 0.9, 0][i] ?? 0; return [...him(CROONER, { x: -2.6 + by, look: 'open', mouth: 'open', l: i < 2 ? 8 : 12, r: null, feet: i === 0 ? [7.4, 10.6, 15.6, 18.4] : i === 2 ? [9.6, 12.4, 17, 19.8] : [9, 11.8, 14.8, 17.6] }), [20.6, 12.4, 0.9, 7.2, STEEL], [18.8, 19, 4.6, 0.9, STEEL], [19.6, 10.4, 2.8, 2.6, '#39414f'], [19.6, 11.2, 2.8, 0.7, STEEL], [17 + by, 12.8, 3.6, 1.8, CLAY], ...note(i % 2 === 0 ? 23 : 24.2, i % 2 === 0 ? 6 : 4.4, '#ff5fa8')] }),
    },
    jackpot: {
      when: ['done'], hold: 2,
      draw: c => each(4, i => [...at(c, { look: 'glad', mouth: 'open', l: i % 2 === 0 ? 9 : 7.6, r: i % 2 === 0 ? 9 : 7.6, y: i % 2 === 0 ? 0 : -0.8, legs: i % 2 === 0 ? 2.9 : 3.7 }), ...[[3.4, 0], [5.6, 6], [21, 3], [23.4, 9], [25.4, 1]].flatMap(([x = 0, late = 0]) => coin(x, 2 + ((late + i * 3) % 12))), [3, 18.4, 5.4, 1.5, GOLD], [4.2, 17.2, 3, 1.4, '#ffd86b'], [20.6, 18.4, 6.8, 1.5, GOLD], [22, 17.2, 4, 1.4, '#ffd86b'], [23, 16.2, 2, 1.2, GOLD]]),
    },
  },
  stadium: {
    whistle: {
      when: ['idle', 'talk'], hold: 3,
      draw: () => [0, 1, 2, 3].map(i => [...him(REFEREE, { x: -1, look: i === 1 || i === 2 ? 'shut' : 'open', mouth: 'none', l: i === 0 ? 11.6 : 11, r: i === 3 ? null : 11.6 }), ...(i === 3 ? ([[19, 6, 1.9, 6.4, CLAY], [18.7, 5, 2.6, 1.8, CLAY], [21.2, 1.9, 3.6, 5, GOLD], [21.2, 1.9, 3.6, 0.7, '#ffe9a6']] as const) : []), ...move(WHISTLE, -1, 0), ...(i === 1 || i === 2 ? ([[21.4, 13.4, 1.6, 0.9, GOLD], [21.4, 15.4, 1.6, 0.9, GOLD]] as const) : []), ...(i === 2 ? ([[23.4, 12.4, 2.6, 0.9, WHITE], [23.8, 14.4, 3, 0.9, WHITE], [23.4, 16.4, 2.6, 0.9, WHITE]] as const) : [])]),
    },
    finger: { when: ['idle', 'done'], hold: 2, draw: c => [0, 1, 2, 1].map(i => [...at(c, { x: -2.6, look: 'glad', mouth: 'open', l: 10.4 - i, r: 9.4, y: i === 2 ? -0.9 : 0, legs: i === 2 ? 3.8 : 2.9 }), ...foam(18.8 + i * 1.5, 7.6 - (i === 1 ? 0.6 : 0))]) },
    catch: {
      when: ['idle', 'run'], hold: 2,
      draw: c => each(6, i => { const [x, y] = ([[25, 4], [23.6, 8], [23, 12.6], [23, 11.8], [23.6, 7.4], [25, 3.8]] as const)[i] ?? [23, 12.6]; const holds = i === 2 || i === 3; return [...at(c, { x: -1.6, look: i === 3 ? 'glad' : 'side', mouth: i === 3 ? 'open' : 'line', l: i === 3 ? 8.8 : 10.6, r: holds ? null : 9.4, y: i === 2 ? 0.6 : 0, legs: i === 2 ? 2.3 : 2.9 }), ...move(c.ball, x, y), ...(holds ? ([[18.4, i === 2 ? 14.2 : 13.4, 6, 1.9, CLAY]] as const) : [])] }),
    },
    cooler: {
      when: ['done'], hold: 3,
      draw: c => each(5, i => [
        ...at(c, { x: 1.4, look: i === 0 ? 'open' : i < 3 ? 'shut' : 'glad', mouth: i === 0 ? 'line' : 'open', l: i > 2 ? 8.6 : 11.6, r: i > 2 ? 8.6 : 11.6, ...(i > 0 ? { hat: [] } : {}) }), ...cooler(3, i === 0 ? 4.6 : i === 4 ? 3 : 1.9, i > 0 && i < 4),
        ...(i > 0 && i < 4 ? ([[10.4, 3, 6, 1.6, BLUE], [12, 4.4, 7.4, 2, BLUE], [10, 6.2, 11, 2, SKY], [8.6, 8 + i * 0.8, 1.2, 4, BLUE], [21.2, 7.6 + i * 0.8, 1.2, 4, BLUE], [15.6, 5, 1.6, 1.6, '#ffffff']] as const) : []), ...(i > 1 ? [[4.6, 19, 21, 1, BLUE] as const] : []), ...(i === 4 ? ([[6.6, 9, 1, 1.6, SKY], [23, 7.4, 1, 1.6, SKY], [24.6, 12, 1, 1.6, SKY]] as const) : []),
      ]),
    },
  },
  rain: {
    code: { when: ['idle', 'run'], hold: 2, draw: c => each(6, i => [...([[3, 0, 5], [5.4, 7, 4], [8.6, -6, 3], [18.4, 3, 3], [22.4, 5, 5], [24.6, -3, 5], [26.4, 9, 4]] as const).flatMap(([x, late, long]) => column(x, ((late + i * 3.4) % 20.4) - 4, long, c.ink)), ...at(c, { r: 8.8, l: 11.6 })]) },
    dodge: { when: ['idle', 'done'], hold: 2, draw: c => [0, 0.5, 1, 1, 1, 0.5].map((k, i) => [...lean(c, k), ...(i === 0 ? bullet(23, 9.6, c.ink) : i === 1 ? bullet(17, 8, c.ink) : i === 2 ? bullet(10, 5.6, c.ink) : i === 3 ? [...bullet(3.4, 5.6, c.ink), ...bullet(20, 8, c.ink)] : i === 4 ? bullet(12, 6.6, c.ink) : [])]) },
    pills: { when: ['idle', 'think'], hold: 4, draw: c => [0, 1, 0, 2].map(i => [...at(c, { l: i === 1 ? 10 : 12, r: i === 2 ? 10 : 12, look: 'open' }), ...pill(3, i === 1 ? 6.8 : 9.2, '#ff3b4e', '#ffc2c8'), ...pill(20.6, i === 2 ? 6.8 : 9.2, '#3b8bff', '#c2dcff'), ...(i === 1 ? spark(5, 4, '#ff8f9a', 0.8) : i === 2 ? spark(23, 4, '#9ac4ff', 0.8) : [])]) },
    fly: {
      when: ['done'], hold: 2,
      draw: c => each(4, i => [...at(c, { y: [-1.6, -2.4, -3, -2.4][i] ?? 0, look: 'open', l: 12.6, r: null, legs: 2.4, chest: [...coat(c.ink), [i % 2 === 0 ? 5 : 5.6, 17.6, 3, 2, '#18231d'], [i % 2 === 0 ? 20 : 19.4, 17.6, 3, 2, '#18231d'], [i % 2 === 0 ? 5 : 5.6, 19.4, 3, 0.5, c.ink], [i % 2 === 0 ? 20 : 19.4, 19.4, 3, 0.5, c.ink]] }), ...move([[20, 4.6, 1.9, 7, CLAY], [19.7, 3.6, 2.5, 2, CLAY]], 0, [0, -0.8, -1.4, -0.8][i] ?? 0), ...each(5, k => [[3.6 + k * 5.2, 15 + ((k * 2 + i * 1.4) % 4), 0.9, 2.2, c.ink]]).flat().filter(([x]) => x < 6 || x > 21), [8, 19.4, 12, 0.6, c.ink]]),
    },
  },
  frozen: {
    fishing: {
      when: ['idle', 'search'], hold: 4,
      draw: c => each(6, i => { const isUp = i > 3; return [...ICE, [19.8, 18.7, 6.4, 1.3, '#1f4f74'], [4.6, 17.4, 12.4, 1.8, WOOD], ...at(c, { x: -3.4, y: -0.6, legs: 2, look: isUp ? 'glad' : i === 3 ? 'up' : i === 0 ? 'open' : 'side', mouth: isUp || i === 3 ? 'open' : 'line', r: null, l: isUp ? 9 : 11.6 }), [16.6, 12, 2.2, 2.2, CLAY], [18, 10.6, 1.8, 1.6, WOOD], [19.6, 9.2 - (isUp ? 1.6 : 0), 1.8, 1.6, WOOD], [21.2, 7.8 - (isUp ? 2.4 : 0) + (i === 3 ? 1.6 : 0), 2, 1.5, WOOD], ...(isUp ? [[23, 6.2, 0.5, 3, WHITE] as const, ...fish(22.2 + (i % 2) * 0.6, 9)] : ([[23, 8.6, 0.5, 9.6, WHITE], [22.4, i % 2 === 0 ? 16.6 : 17.6, 1.7, 1.7, RED]] as const)), ...(i === 3 ? ([[20.6, 16.4, 1, 1.4, SKY], [25, 16, 1, 1.4, SKY]] as const) : [])] }),
    },
    skate: {
      when: ['idle', 'run'], hold: 3,
      draw: c => each(4, i => { const x = [-3.2, 0, 3.2, 0][i] ?? 0; const isBack = i > 1; return [...ICE, ...at(c, { x, y: -1.3, legs: 2.6, look: isBack ? 'left' : 'side', mouth: 'open', l: isBack ? 9.4 : 12, r: isBack ? 12 : 9.4 }), ...skates(x, -0.4), ...(isBack ? ([[23.4 + x * 0.6, 12, 2.4, 0.8, SKY], [24 + x * 0.6, 15, 1.8, 0.8, SKY]] as const) : ([[3 + (x + 3.2) * 0.4, 12, 2, 0.8, SKY], [2.9, 15, 1.6, 0.8, SKY]] as const))] }),
    },
    snowman: { when: ['idle', 'write'], hold: 4, draw: c => each(5, i => [...ICE, ...at(c, { x: -3.2, look: i > 3 ? 'glad' : 'side', r: i > 3 ? 9 : null, l: i > 3 ? 9 : 11.6, y: -0.6 }), ...snowman(i), ...(i > 3 ? [] : [[16.4, i === 0 ? 14 : i === 3 ? 9 : 11.4, 3, 1.9, CLAY] as const])]) },
    snowball: {
      when: ['done'], hold: 2,
      draw: c => each(6, i => [...at(c, { look: i > 3 ? 'glad' : 'open', mouth: i > 1 ? 'open' : 'line', l: i > 3 ? 13 : 11.6, r: [11.6, 7.4, 13, 12.4, 13, 13][i] ?? 11.6 }), ...(i === 0 ? ([[21.4, 11, 3, 3, SNOW]] as const) : i === 1 ? ([[20.6, 4, 3, 3, SNOW]] as const) : i === 2 ? ([[20.4, 6.8, 4.4, 4.4, SNOW], [21, 7.4, 1.4, 1.4, '#dfeef8']] as const) : [[20.2, 3.4, 5, 8, SNOW] as const, [18.6, 5, 8.2, 5, SNOW] as const, [17.4, 3, 1.4, 1.4, SNOW] as const, [26.2, 3, 1.4, 1.4, SNOW] as const, [18, 11.4, 1.4, 1.4, SNOW] as const, [26, 11, 1.2, 1.2, SNOW] as const, [21, 11.2, 1.4, i === 3 ? 1 : i === 4 ? 3 : 5, SNOW] as const, [23.6, 11.2, 1.2, i === 3 ? 0.6 : i === 4 ? 2 : 3.4, SNOW] as const])]),
    },
  },
  googie: {
    carhop: {
      when: ['idle', 'run'], hold: 3,
      draw: c => each(4, i => { const x = [-3.4, -2.4, -1.4, -2.4][i] ?? 0; const y = i % 2 === 0 ? 0 : -0.4; return [...at(c, { x, y: -1, legs: 2, look: i === 2 ? 'glad' : 'side', mouth: 'open', l: i % 2 === 0 ? 10.6 : 11.6, r: null }), ...rollers(x), ...move([[19, 9.2, 2.2, 3.4, CLAY], [18.8, 8.5, 9.6, 1, STEEL], ...shakeGlass(19.8, 4.4), [24.2, 6.2, 3.4, 0.9, '#e0a050'], [24, 7, 3.8, 0.7, '#4fa35a'], [24.2, 7.6, 3.4, 0.9, '#a8612c']], x + 0.8, y), [2.9, 19.4, 2 + i * 0.5, 0.5, PINK]] }),
    },
    milkshake: {
      when: ['idle', 'think'], hold: 3,
      draw: c => each(6, i => { const left = Math.max(0, 7.6 - i * 1.9); const isCold = i > 3; return [...at(c, { x: -3.2, look: isCold ? 'shut' : i === 0 ? 'open' : 'side', mouth: isCold ? 'open' : 'none', r: 12.4, l: isCold ? 9 : 11.6 }), ...(isCold ? ([[5.4, 9.2, 10.8, 1.5, '#9fd8ff']] as const) : []), [19, 8.6, 6.6, 8.6, '#dfeef5'], [19.8, 9 + (7.6 - left), 5, left, '#ffb3d1'], ...(i === 0 ? ([[19.6, 6.8, 5.4, 2, '#ffffff'], [21.8, 5.4, 1.7, 1.7, '#e2574c']] as const) : []), [20.8, 17.2, 3, 1.4, '#dfeef5'], [19.6, 18.6, 5.4, 1.2, '#dfeef5'], ...(isCold ? ([[17.8, 4.4 + (i % 2), 1.2, 1.2, SKY], [15.6, 3 + (i % 2), 1.2, 1.2, SKY], [4.6, 5 - (i % 2), 1.2, 1.2, SKY]] as const) : ([[16.6, 13.4, 4.4, 0.9, '#35dcea'], [20.4, 9.6, 0.9, 4.6, '#35dcea']] as const))] }),
    },
    saucer: {
      when: ['idle', 'search'], hold: 3,
      draw: c => each(4, i => move([[9, 4.2, 10.6, 0.8, SKY], [7.4, 5, 1.6, 0.9, SKY], [19.6, 5, 1.6, 0.9, SKY], [6.4, 5.8, 0.9, 8, SKY], [21.3, 5.8, 0.9, 8, SKY], ...him({ ...c.d, hat: [] }, { y: -1.4, x: 0.3, legs: 0.1, look: i === 1 ? 'side' : i === 3 ? 'left' : 'glad', l: null, r: null }), [3, 13.6, 22.6, 2.4, '#35bfcf'], [5.6, 12.8, 17.4, 1, '#8fe6ee'], [6, 16, 16.6, 1.6, '#ff4fa0'], [10, 17.6, 8.6, 1, '#b83478'], ...each(5, k => [[4.8 + k * 4.2, 14.2, 1.7, 1.2, (k + i) % 2 === 0 ? GOLD : '#ffffff']]).flat()], 0.2, [0, -0.7, -1.2, -0.7][i] ?? 0)),
    },
    jetpack: {
      when: ['done'], hold: 2,
      draw: c => each(4, i => [...move([[4.6, 9, 3.2, 5.8, '#dfeef5'], [20.2, 9, 3.2, 5.8, '#dfeef5'], [5, 7.6, 2.4, 1.5, '#ff4fa0'], [20.6, 7.6, 2.4, 1.5, '#ff4fa0'], [4.6, 11.4, 3.2, 1, '#35bfcf'], [20.2, 11.4, 3.2, 1, '#35bfcf'], ...flame(5, i % 2 === 0), ...flame(20.6, i % 2 === 0), ...at(c, { look: 'glad', mouth: 'open', l: 10, r: 10, legs: 2 })], 0, [-0.8, -1.8, -2.6, -1.8][i] ?? 0), ...[[3.4, 0], [8.4, 1], [18.6, 1], [24, 0]].map(([x = 0, k = 0]): Piece => [x - (i % 2) * 0.4, 18.6 - k * 0.4, 3, 1.3, '#c9d3e0'])]),
    },
  },
  reef: {
    bubbles: {
      when: ['idle', 'think'], hold: 3,
      draw: c => each(6, i => [...SEABED, ...at(c, { x: -2.2, look: i < 2 ? 'open' : i === 5 ? 'glad' : 'up', mouth: i < 2 ? 'line' : 'open' }), ...[0, 2, 4].flatMap((late, k) => { const up = (i + late) % 6; return bubble(18.6 + k * 2.6 + (up % 2) * 0.5, 13.6 - up * 2.2, 1.4 + up * 0.28) })]),
    },
    treasure: {
      when: ['idle', 'run'], hold: 3,
      draw: c => each(6, i => { const open = i === 0 ? 0 : i === 1 || i === 5 ? 1 : 2; return [...SEABED, ...chest(open), ...at(c, { x: -3.4, look: open === 2 ? 'glad' : 'side', mouth: open === 2 ? 'open' : 'line', r: open === 0 ? 12.4 : 9.4, l: open === 2 ? 9 : 11.6 }), ...(open === 2 ? [...bubble(21.4 + (i % 2), 6.4 - i, 1.6), ...bubble(24.8 - (i % 2), 7.6 - i, 1.2), ...spark(18.6, 5 + (i % 2), GLOW, 0.8)] : [])] }),
    },
    swim: {
      when: ['idle', 'search'], hold: 2,
      draw: c => each(6, i => { const y = [-0.7, -1, -1.4, -1.6, -1.2, -0.9][i] ?? -1; const kick = i % 2 === 0 ? 0.5 : -0.5; return [...SEABED, ...swimmer(23.4 - i * 0.7, 3.4, '#ff8a1c', true, 0.9), ...swimmer(3 + i * 0.4, 5.6, '#2f8fd0', false, 0.8), [23.6, 14.6, 1.2, 4.8, '#e77ad4'], [22, 13.6, 1.2, 3, '#e77ad4'], [25.4, 12.6, 1.2, 3.6, '#e77ad4'], [22, 16, 4.6, 1.1, '#e77ad4'], ...at(c, { x: -0.6, y, legs: 1.4, look: i > 2 ? 'side' : 'open', l: i % 2 === 0 ? 10.4 : 12.2, r: i % 2 === 0 ? 12.2 : 10.4 }), ...flippers(-0.6, y, kick)] }),
    },
    school: {
      when: ['done'], hold: 2,
      draw: c => each(6, i => [...at(c, { look: 'glad', mouth: 'open', l: i % 2 === 0 ? 9 : 7.8, r: i % 2 === 0 ? 9 : 7.8, y: i % 2 === 0 ? 0 : -0.7, legs: i % 2 === 0 ? 2.9 : 3.6 }), ...['#ff8a1c', '#ffd726', '#62dcd6', '#2f8fd0', '#ff8ac0'].flatMap((color, k) => { const [x, y] = RING[(k + i) % 6] ?? [3, 3]; return swimmer(x, y + 1.6, color, (k + i) % 6 > 2, 0.85) })]),
    },
  },
  claudeboy: CLAUDEBOY,
}
