// The neon kit both scenes are drawn with.

export type Point = readonly [number, number]

// Neon letters: one bent tube each, on a grid 6 tall. The number is the letter's width.
const LETTERS: Record<string, readonly [number, string]> = {
  A: [4, 'M0 6L2 0L4 6M0.8 3.9L3.2 3.9'],
  C: [4, 'M4 1.2Q3.4 0 2 0Q0 0 0 3Q0 6 2 6Q3.4 6 4 4.8'],
  D: [4, 'M0 0L0 6L1.8 6Q4 6 4 3Q4 0 1.8 0L0 0'],
  E: [3.6, 'M3.6 0L0 0L0 6L3.6 6M0 3L2.9 3'],
  G: [4, 'M4 1.2Q3.4 0 2 0Q0 0 0 3Q0 6 2 6Q4 6 4 3.4L2.4 3.4'],
  I: [0, 'M0 0L0 6'],
  K: [4, 'M0 0L0 6M3.8 0L0 3.6M1.3 2.4L4 6'],
  L: [3.4, 'M0 0L0 6L3.4 6'],
  M: [5, 'M0 6L0 0L2.5 4.2L5 0L5 6'],
  N: [4, 'M0 6L0 0L4 6L4 0'],
  O: [4.4, 'M2.2 0Q4.4 0 4.4 3Q4.4 6 2.2 6Q0 6 0 3Q0 0 2.2 0'],
  R: [4, 'M0 6L0 0L2.3 0Q4 0 4 1.6Q4 3.2 2.3 3.2L0 3.2M2 3.2L4 6'],
  S: [4, 'M3.8 1.1Q3.3 0 2 0Q0.2 0 0.2 1.5Q0.2 2.7 2 3Q4 3.3 4 4.5Q4 6 2 6Q0.5 6 0 4.9'],
  T: [4, 'M0 0L4 0M2 0L2 6'],
  U: [4.2, 'M0 0L0 3.8Q0 6 2.1 6Q4.2 6 4.2 3.8L4.2 0'],
  V: [4, 'M0 0L2 6L4 0'],
  B: [3.8, 'M0 6L0 0L2.2 0Q3.6 0 3.6 1.5Q3.6 3 2 3L0 3M2 3Q3.8 3 3.8 4.5Q3.8 6 2.2 6L0 6'],
  H: [4, 'M0 0L0 6M4 0L4 6M0 3L4 3'],
  P: [3.8, 'M0 6L0 0L2.2 0Q3.8 0 3.8 1.7Q3.8 3.4 2.2 3.4L0 3.4'],
  ' ': [2, ''],
  Y: [4, 'M0 0L2 3L4 0M2 3L2 6'],
  W: [5.6, 'M0 0L1.4 6L2.8 1.6L4.2 6L5.6 0'],
  F: [3.4, 'M3.4 0L0 0L0 6M0 3L2.7 3'],
  '0': [3.6, 'M1.8 0Q3.6 0 3.6 3Q3.6 6 1.8 6Q0 6 0 3Q0 0 1.8 0'],
  '1': [1.6, 'M0 1.2L1.6 0L1.6 6'],
  '2': [3.6, 'M0.2 1.3Q0.7 0 1.9 0Q3.5 0 3.5 1.6Q3.5 2.8 0 6L3.6 6'],
  '3': [3.6, 'M0.2 0.9Q0.9 0 1.9 0Q3.4 0 3.4 1.5Q3.4 2.9 1.6 2.9Q3.6 2.9 3.6 4.4Q3.6 6 1.8 6Q0.6 6 0 5'],
  '4': [3.8, 'M2.8 6L2.8 0L0 4.2L3.8 4.2'],
  '7': [3.6, 'M0 0L3.6 0L1.4 6'],
  '-': [2.4, 'M0 3L2.4 3'],
}
const GAP = 1.5
export const tenth = (value: number): number => Math.round(value * 10) / 10

/** A word as one path, centred on x, its top at y. */
export function word(text: string, x: number, y: number, size: number): string {
  const glyphs = [...text].map(letter => LETTERS[letter] ?? ([0, ''] as const))
  const width = glyphs.reduce((sum, [wide]) => sum + wide, 0) + GAP * (glyphs.length - 1)
  let at = x - (width * size) / 2
  let path = ''

  for (const [wide, shape] of glyphs) {
    path += shape.replace(
      /(-?[\d.]+) (-?[\d.]+)/g,
      (_, px: string, py: string) => `${tenth(at + Number(px) * size)} ${tenth(y + Number(py) * size)}`,
    )
    at += (wide + GAP) * size
  }

  return path
}

/** A lit tube: a soft halo, the colored glass, and a pale core. */
export function tube(path: string, color: string, core: string, width: number, className = ''): string {
  return (
    `<g${className && ` class="${className}"`} fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${path}" stroke="${color}" stroke-width="${width * 3.6}" opacity=".16"/>` +
    `<path d="${path}" stroke="${color}" stroke-width="${width * 1.5}" opacity=".9"/>` +
    `<path d="${path}" stroke="${core}" stroke-width="${width * 0.6}"/></g>`
  )
}

/** Bulbs spaced along a line, in three groups that breathe one after another. */
export function bulbs(points: readonly Point[], step: number, radius: number): string {
  const groups = ['', '', '']
  let count = 0

  points.slice(1).forEach(([toX, toY], index) => {
    const [fromX, fromY] = points[index] as Point
    const steps = Math.round(Math.hypot(toX - fromX, toY - fromY) / step)

    for (let at = 0; at < steps; at += 1) {
      const x = tenth(fromX + ((toX - fromX) * at) / steps)
      const y = tenth(fromY + ((toY - fromY) * at) / steps)
      groups[count % 3] += `M${x} ${y}h0`
      count += 1
    }
  })

  return groups
    .map(
      (path, index) =>
        `<g class="gs-bulb gs-b${index}" fill="none" stroke-linecap="round">` +
        `<path d="${path}" stroke="#ffb13b" stroke-width="${radius * 4.4}" opacity=".22"/>` +
        `<path d="${path}" stroke="#ffe9b0" stroke-width="${radius * 2}"/></g>`,
    )
    .join('')
}

/** A starburst's spokes, long and short by turns. */
export function spokes(x: number, y: number, size: number): string {
  return Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2
    const reach = size * (index % 4 === 0 ? 1 : index % 2 === 0 ? 0.68 : 0.4)
    return `M${tenth(x + Math.cos(angle) * 6)} ${tenth(y + Math.sin(angle) * 6)}L${tenth(x + Math.cos(angle) * reach)} ${tenth(y + Math.sin(angle) * reach)}`
  }).join('')
}

export function palm(x: number, foot: number, tall: number, lean: number): string {
  const top = foot - tall
  const head = x + lean
  const reach = 34 + tall * 0.16
  // Fronds fan out from the crown, arch, and hang at their tips.
  const fronds = [-176, -158, -138, -114, -88, -62, -40, -20, -4]
    .map(degrees => {
      const angle = (degrees / 180) * Math.PI
      const bendX = head + Math.cos(angle) * reach * 0.62
      const bendY = top + Math.sin(angle) * reach * 0.75 - reach * 0.12
      const tipX = tenth(head + Math.cos(angle) * reach)
      const tipY = tenth(top + Math.sin(angle) * reach * 0.62 + reach * 0.36)
      return `M${head} ${top}Q${tenth(bendX)} ${tenth(bendY)} ${tipX} ${tipY}Q${tenth(bendX)} ${tenth(bendY + reach * 0.24)} ${head} ${top + 4}`
    })
    .join('')
  return (
    `<path d="M${x} ${foot}Q${x + lean * 0.2} ${foot - tall * 0.5} ${head} ${top}" fill="none" stroke="#080818" stroke-width="${tenth(tall * 0.028)}"/>` +
    `<path d="${fronds}" fill="#080818" stroke="#080818" stroke-width="2"/>`
  )
}

export function stars(): string {
  let seed = 7
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const groups = ['', '']
  for (let index = 0; index < 110; index += 1) {
    groups[index % 2] += `M${Math.round(next() * 1600)} ${Math.round(next() ** 1.5 * 600)}h0`
  }
  return groups
    .map((path, index) => `<path class="gs-star${index}" d="${path}" stroke="#dfe4ff" stroke-width="${index === 0 ? 1.6 : 2.4}" stroke-linecap="round" opacity=".6"/>`)
    .join('')
}

/** The motion every sign shares. Slow on purpose: nothing here flashes. */
export const MOTION =
  '.gs-bulb{animation:gs-chase 3.6s ease-in-out infinite}.gs-b1{animation-delay:-2.4s}.gs-b2{animation-delay:-1.2s}' +
  '@keyframes gs-chase{0%,100%{opacity:1}50%{opacity:.4}}' +
  '.gs-star1{animation:gs-twinkle 7s ease-in-out infinite}@keyframes gs-twinkle{50%{opacity:.2}}' +
  '.gs-burst{animation:gs-breathe 6s ease-in-out infinite}@keyframes gs-breathe{50%{opacity:.6}}'

export const glow = (id: string, color: string, strength: number): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${strength}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

/** A light's long reflection on the wet road. */
export const wet = (x: number, light: string): string =>
  `<ellipse cx="${x}" cy="934" rx="26" ry="56" fill="url(#${light})"/>`

/**
 * Where the signs stand. 'edges': at the window's edges. 'gaps': smaller, in the gaps between the sidebar, the words and
 * an open side pane, which cover the edges.
 */
export type Layout = 'edges' | 'gaps'

/** Moves a drawing that is centred on `from` to `to`, sized about the ground line. */
export const stand = (drawing: string, from: number, to: number, size: number): string =>
  `<g transform="translate(${to} 880) scale(${size}) translate(${-from} -880)">${drawing}</g>`

/** A narrow sign with its letters stacked, for the gap between the chat and a side pane. */
export function pylon(text: string, x: number, top: number, color: string, panel: string): string {
  const foot = top + 26 + text.length * 76
  const frame: readonly Point[] = [[x - 52, top], [x + 52, top], [x + 52, foot], [x - 52, foot], [x - 52, top]]
  return (
    `<path d="M${x - 22} ${foot}V880M${x + 22} ${foot}V880" stroke="#1d2238" stroke-width="10"/>` +
    `<path d="M${x - 60} ${top - 8}H${x + 60}V${foot + 8}H${x - 60}Z" fill="#6b430c"/><path d="M${x - 43} ${top + 9}H${x + 43}V${foot - 9}H${x - 43}Z" fill="${panel}"/>` +
    bulbs(frame, 19, 2.8) +
    [...text].map((letter, index) => tube(word(letter, x, top + 22 + index * 76, 10), color, '#fff6ea', 5.6)).join('') +
    tube(spokes(x, top - 50, 40), '#ffb02e', '#fff3cf', 2, 'gs-burst')
  )
}
