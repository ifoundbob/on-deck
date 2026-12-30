// The little Claude who stands beside the message box: his body, and the six poses he began with. The Deck's own (its
// hooks/claudes.ts), drawn again in blocks. More doings are in moods.ts, the themes' costumes and doings in outfits.ts.
import { figures, move, rows } from './blocks'
import type { Frame, Piece } from './blocks'

export type Pose = 'sleep' | 'idle' | 'work' | 'done' | 'cheer' | 'wave'
/** hold: how many beats of 240 ms a frame stays. */
export type Act = { frames: Frame[]; hold: number }

export const SIZE = { w: 25, h: 18 }
export const [CLAY, SHADE, INK, BLUSH] = ['#d97757', '#b95c3f', '#2b1712', '#f4a68f']
export const [WHITE, GOLD, RED, BLUE, GREEN, PINK, WOOD, STEEL, SKY] = ['#f4f1ea', '#f6c445', '#e0605a', '#7db8f5', '#6fd09c', '#f09ac8', '#a88650', '#8d9aab', '#cfeeff']

/** What a theme has him wear. A doing that brings its own hat takes the place of this one. */
export type Dress = { hat: Frame; face: Frame; chest: Frame; /** On his left arm, counted from where that arm begins. */ cuff?: Frame }
export const BARE: Dress = { hat: [], face: [], chest: [] }

export type Look = 'open' | 'shut' | 'side' | 'left' | 'up' | 'glad'
export const eyes = (look: Look): Piece[] => {
  if (look === 'shut') return [[10.5, 12.6, 2.5, 0.8, INK], [15, 12.6, 2.5, 0.8, INK]]
  if (look === 'glad') return [10.2, 14.8].flatMap((x): Piece[] => [[x, 12.5, 1, 1, INK], [x + 1, 11.6, 1, 1, INK], [x + 2, 12.5, 1, 1, INK]])
  const [to, up, glint] = look === 'side' ? [0.7, 0, 0.9] : look === 'left' ? [-0.7, 0, 0] : look === 'up' ? [0.3, -1, 0.5] : [0, 0, 0]

  return [11, 15.4].flatMap((x): Piece[] => [[x + to, 11 + up, 1.6, 2.6, INK], [x + to + glint, 11 + up, 0.7, 0.8, '#ffffff']])
}
export type Mouth = 'line' | 'open' | 'none'
export const LEGS: readonly number[] = [9, 11.8, 14.8, 17.6]
export const face = (look: Look, mouth: Mouth = 'line'): Piece[] => [
  [9.2, 13.9, 1.7, 0.9, BLUSH], [17.1, 13.9, 1.7, 0.9, BLUSH],
  ...eyes(look),
  ...(mouth === 'none' ? [] : mouth === 'open' ? [[13.2, 14.1, 1.6, 1.4, INK] as const] : [[13.2, 14.3, 1.6, 0.6, INK] as const]),
]
export const arm = (side: 'l' | 'r', y: number): Piece => [side === 'l' ? 6.2 : 20, y, 1.8, 2.8, CLAY]

/** l, r: how high each arm is, null for none. x, y: moved by. hat, face, chest: instead of what the theme has him wear. */
export type Stand = { look?: Look; mouth?: Mouth; l?: number | null; r?: number | null; legs?: number; feet?: readonly number[]; x?: number; y?: number; hat?: Frame; face?: Frame; chest?: Frame }
export const him = (d: Dress, s: Stand = {}): Piece[] => {
  const { look = 'open', mouth = 'line', l = 11.6, r = 11.6, legs = 2.9, feet = LEGS } = s

  return move([
    ...feet.map((x): Piece => [x, 17, 1.4, legs, SHADE]),
    [9, 8, 10, 1.2, CLAY], [8, 9, 12, 7.4, CLAY], [8, 16.2, 12, 0.9, SHADE],
    ...(s.chest ?? d.chest), ...face(look, mouth),
    ...(l === null ? [] : [arm('l', l), ...move(d.cuff ?? [], 6.2, l)]), ...(r === null ? [] : [arm('r', r)]),
    ...(s.hat ?? d.hat), ...(s.face ?? d.face),
  ], s.x ?? 0, s.y ?? 0)
}

export const zed = (x: number, y: number, size: number, color = '#a9b6d8'): Piece[] => [[x, y, 4, 1], [x + 2, y + 1, 1.4, 1], [x + 0.6, y + 2, 1.4, 1], [x, y + 3, 4, 1]].map(([a = 0, b = 0, w = 0, tall = 0]): Piece => [x + (a - x) * size, y + (b - y) * size, w * size, tall * size, color])
export const CAP: Piece[] = [[9.6, 6.8, 9.2, 1.6, '#5d74b8'], [10.4, 5.4, 7, 1.6, '#5d74b8'], [11.4, 4.2, 4.2, 1.4, '#5d74b8'], [8.4, 8, 11.2, 1.4, '#e9edf8'], [10, 2.8, 2, 2, '#e9edf8']]
const PHONES: Piece[] = [[8.6, 6.8, 10.8, 1.2, '#4a566a'], [7, 9.4, 1.8, 3.6, '#4a566a'], [19.2, 9.4, 1.8, 3.6, '#4a566a'], [7.4, 7.6, 1.4, 1.9, '#4a566a'], [19.2, 7.6, 1.4, 1.9, '#4a566a']]
const desk = (beat: number): Piece[] => [
  [21, 13, 6.2, 5.2, '#8d9aab'], [21.5, 13.5, 5.2, 4.2, '#16202c'], [20.4, 18.2, 7.2, 1.7, '#aab5c4'],
  ...([['#7db8f5', 3.4], ['#6fd09c', 2.2], ['#f0c05a', 3], ['#f09ac8', 2.6]] as const).flatMap(([color, w], i): Piece[] => (i === (beat + 3) % 4 ? [] : [[22, 14 + ((i + beat) % 4) * 0.9, w, 0.6, color]])),
]
/** How many messages wait, in figures 3 wide and 5 tall: a ! for none, 9 for more. */
export const howMany = (count: number, color: string, x: number, y: number): Piece[] => move(figures(count > 9 ? '9' : count > 0 ? String(count) : '!', color).pieces, x, y)
export const board = (count: number): Piece[] => [[22.9, 10.6, 1, 8.4, '#a88650'], [19.6, 3.2, 7.8, 7.6, '#8f5a00'], [20.1, 3.7, 6.8, 6.6, '#f6c445'], ...howMany(count, '#4a2c00', 22, 4.5)]
const STAR = rows(['..x..', '.xxx.', 'xxxxx', '.xxx.', '.x.x.'], { x: '#f6c445' })
const PAPER = ['#6fd09c', '#f09ac8', '#7db8f5', '#f6c445'] as const
const confetti = (beat: number): Piece[] =>
  [[4, 3.4], [7.4, 5.2], [20.4, 4], [25.4, 9], [3.2, 9.4], [23.6, 6.4]].map(([x = 0, y = 0], i): Piece => [x + ((beat + i) % 2) * 0.8, 3 + ((y - 3 + beat * 2.4) % 9), 1.1, 1.1, PAPER[(i + beat) % 4] ?? '#fff'])
export const HEART = rows(['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'], { x: '#ff6b8b' })
const pompom = (x: number, y: number, color: string): Piece[] => [[x + 0.8, y, 2.4, 4, color], [x, y + 0.8, 4, 2.4, color], [x + 1.4, y + 1.4, 1.2, 1.2, '#ffffff']]

/** The drawings share the Deck's grid of 28 by 23; this takes the part of it that is shown, and trims what stands out. */
export const cut = (frames: Frame[]): Frame[] =>
  frames.map(f => move(f, -2.8, -2).flatMap(([x, y, w, tall, color]): Piece[] => {
    const [left, top, right, low] = [Math.max(0, x), Math.max(-0.5, y), Math.min(SIZE.w, x + w), Math.min(SIZE.h, y + tall)]

    return right - left > 0.05 && low - top > 0.05 ? [[left, top, right - left, low - top, color]] : []
  }))

/** `count`: the number on the sign he waves. `color`: his team's, when it has just scored. `d`: what the theme has him wear. */
export const actOf = (pose: Pose, count = 0, color = '#0076b6', d: Dress = BARE): Act => {
  if (pose === 'sleep') {
    // he sits, so all of him is a little lower
    const low = him(d, { look: 'shut', legs: 1.6, l: 13, r: 13, hat: CAP, y: 1.3 })

    return { hold: 6, frames: cut([low, [...low, ...zed(21.2, 9, 0.8)], [...low, ...zed(21.2, 9, 0.8), ...zed(24.2, 4.6, 0.6)], [...low, ...zed(24.2, 4.6, 0.6)]]) }
  }
  if (pose === 'work') return { hold: 2, frames: cut([0, 1, 2, 3].map(i => [...him(d, { look: i === 3 ? 'open' : 'side', hat: PHONES, l: 12.2, r: null }), [20, i % 2 === 0 ? 14 : 14.9, 1.8, 2.4, CLAY], ...desk(i)])) }
  if (pose === 'wave') return { hold: 3, frames: cut([[...him(d, { mouth: 'open', r: 10.6 }), ...board(count)], [...him(d, { mouth: 'open', l: 10.8, r: 9.4 }), ...move(board(count), 0, -1)]]) }
  if (pose === 'done') return { hold: 3, frames: cut([0, 1, 2, 3].map(i => [...(i % 2 === 0 ? him(d, { look: 'glad', l: 9.4, r: 9.4 }) : him(d, { look: 'glad', legs: 3.9, l: 8.2, r: 8.2, y: -1 })), ...confetti(i), ...move(STAR, 21.8, i % 2 === 0 ? 13 : 12)])) }
  if (pose === 'cheer') {
    const up = (by: number, y = 0): Piece[] => [...him(d, { look: 'glad', mouth: 'open', l: 11.4 - by * 3, r: 11.4 - by * 3, chest: [[8, 14.9, 12, 2.2, color]], y }), ...move([...pompom(3.6, 9.6 - by * 4, color), ...pompom(20.6, 9.6 - by * 4, color)], 0, y)]

    return { hold: 2, frames: cut([up(0), up(1, -1.5), up(0), up(1)]) }
  }

  return { hold: 5, frames: cut((['open', 'open', 'shut', 'open', 'side', 'side'] as const).map(look => him(d, { look }))) }
}
