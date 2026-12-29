// The still picture under DECKAMP's ribbons, and the app's colours when a Winamp skin is on. The moving scene is
// ribbons/scene.ts; its numbers are the same, so its first frame is this picture. The still shows alone where no shader
// plays: Reduce Motion, a weak GPU, a phone.
import type { ThemeColors } from 'claude-code'
import type { AmpPaint } from '../types'

import { DECKAMP_COLORS, DECKAMP_PROBLEMS } from './colors'
import { makeColors } from './make-colors.js'

/** What the ribbons are painted with: the dark behind everything, and the skin's three lights. */
export type RibbonPaint = { night: string; accent: string; second: string; bright: string }

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
/** A skin's colours, checked: they come from a file anyone may have made. */
export const paintIn = (v: unknown): AmpPaint => {
  if (typeof v !== 'object' || v === null) return null
  const { file, night, accent, second, bright, glass, ink, bars } = v as Record<string, unknown>
  if (typeof file !== 'string' || !Array.isArray(bars) || bars.length !== 3) return null
  const [low, middle, high] = bars as unknown[]
  return isHex(night) && isHex(accent) && isHex(second) && isHex(bright) && isHex(glass) && isHex(ink) && isHex(low) && isHex(middle) && isHex(high)
    ? { file: file.slice(0, 200), night, accent, second, bright, glass, ink, bars: [low, middle, high] }
    : null
}

const mix = (one: string, two: string, part: number): string =>
  '#' + [1, 3, 5].map(at => Math.round(parseInt(one.slice(at, at + 2), 16) * (1 - part) + parseInt(two.slice(at, at + 2), 16) * part).toString(16).padStart(2, '0')).join('')

type Sheet = { count: number; base: number; amp: number; long: number; phase: number; spread: number; from: keyof RibbonPaint; to: keyof RibbonPaint }
const SHEETS: readonly Sheet[] = [
  { count: 54, base: 685, amp: 120, long: 264, phase: 0.4, spread: 335, from: 'accent', to: 'bright' },
  { count: 38, base: 335, amp: 96, long: 327, phase: 2.3, spread: 240, from: 'second', to: 'accent' },
]
const lineOf = (s: Sheet, x: number, t: number): number =>
  s.base + s.amp * (Math.sin(x / s.long + s.phase + 1.5 * t) + 0.45 * Math.sin(x / (0.47 * s.long) - 2 * s.phase + 3.1 * t)) +
  (t - 0.5) * s.spread * (1 + 0.75 * Math.sin(x / (1.3 * s.long) + s.phase))

const sheetOf = (s: Sheet, paint: RibbonPaint): string =>
  Array.from({ length: s.count }, (_, at) => {
    const t = at / s.count
    let d = ''
    for (let x = -20; x <= 1620; x += 40) d += `${d === '' ? 'M' : 'L'}${x} ${Math.round(lineOf(s, x, t))}`
    return `<path d="${d}" stroke="${mix(paint[s.from], paint[s.to], t)}" stroke-opacity="${(0.1 + 0.5 * Math.sin(Math.PI * t) ** 2).toFixed(2)}"/>`
  }).join('')

/** The words' column in either layout, with the Deck open or closed: one picture for both, so opening it restarts nothing. */
const FROM = 390
const TO = 1200
/** `over`: drawn on top in the same 1600 by 1000 measure, uncut and unstretched (the fireworks of a win). */
export function ribbonScene(paint: RibbonPaint, over = ''): string {
  const { night, accent } = paint
  const glow = `<radialGradient id="rb-glow"><stop offset="0" stop-color="${accent}" stop-opacity=".3"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>`
  const calm = [[0, 0], [0.09, 0.42], [0.2, 0.76], [0.8, 0.76], [0.91, 0.42], [1, 0]].map(([at, dark]) => `<stop offset="${at}" stop-color="${night}" stop-opacity="${dark}"/>`).join('')
  // The shader reads its colours here (swatch, in ribbons/scene.ts): 8 by 5 units each, under the sidebar's corner.
  const swatches = [night, accent, paint.second, paint.bright].map((color, at) => `<path d="M${at * 8} 995h8v5h-8Z" fill="${color}"/>`).join('')

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="none">' +
    `<defs><linearGradient id="rb-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(night, '#000000', 0.5)}"/><stop offset="1" stop-color="${mix(night, accent, 0.1)}"/></linearGradient>${glow}` +
    `<linearGradient id="rb-calm">${calm}</linearGradient></defs>` +
    '<path d="M0 0H1600V1000H0Z" fill="url(#rb-deep)"/><ellipse cx="401" cy="685" rx="486" ry="287" fill="url(#rb-glow)"/><ellipse cx="1521" cy="446" rx="401" ry="319" fill="url(#rb-glow)"/>' +
    `<g fill="none" stroke-width="1.5" stroke-linejoin="round">${SHEETS.map(one => sheetOf(one, paint)).join('')}</g>` +
    `<path d="M${FROM - 130} 0H${TO + 130}V1000H${FROM - 130}Z" fill="url(#rb-calm)"/>${swatches}${over}</svg>`
  )
}

/** What the scene is told: whether a song plays, how fast it goes, and whether something was just won. 100 stands in for a song with no tempo of its own. */
export const ribbonKnobs = (song: { isPlaying: boolean; bpm?: number } | undefined, isWin = false): { play: number; bpm: number; win: number } => ({
  play: song?.isPlaying === true ? 1 : 0,
  bpm: Math.min(240, Math.max(40, song?.bpm || 100)),
  win: isWin ? 1 : 0,
})

// How light a colour is to the eye, 0 to 1, and a colour of a given hue that is just as light as another.
const lightOf = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const hueOf = (hex: string): { hue: number; rich: number } => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
  const high = Math.max(r, g, b), gap = high - Math.min(r, g, b)
  const turn = gap === 0 ? 0 : high === r ? ((g - b) / gap + 6) % 6 : high === g ? (b - r) / gap + 2 : (r - g) / gap + 4
  const sum = 2 * high - gap
  return { hue: turn * 60, rich: gap === 0 ? 0 : gap / (1 - Math.abs(sum - 1)) }
}
const hexOf = (hue: number, rich: number, light: number): string =>
  '#' + [0, 8, 4].map(n => {
    const k = (n + hue / 30) % 12
    return Math.round(255 * (light - rich * Math.min(light, 1 - light) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0')
  }).join('')
const asLightAs = (model: string, { hue, rich }: { hue: number; rich: number }): string => {
  const goal = lightOf(model)
  let low = 0, high = 1
  for (let turn = 0; turn < 14; turn += 1) {
    const middle = (low + high) / 2
    if (lightOf(hexOf(hue, rich, middle)) < goal) low = middle
    else high = middle
  }
  return hexOf(hue, rich, high)
}

/** The worst a set of colours does in the check, as a part of what is asked for: 1 is a pass, 0 is one the app won't paint. */
const worstOf = (problems: readonly string[]): number =>
  Math.min(1, ...problems.map(line => {
    const [, is, needs] = /is ([\d.]+):1.*?needs ([\d.]+):1/.exec(line) ?? []
    return is === undefined || needs === undefined ? 0 : Number(is) / Number(needs)
  }))
/** DECKAMP's own colours fall a little short in five places: no skin may do worse than they do. */
const ENOUGH = worstOf(DECKAMP_PROBLEMS) - 0.005

const made = new Map<string, ThemeColors>()
/**
 * The app in a skin's colours: each of DECKAMP's own (colors.ts, DECKAMP_COLORS) turned to the skin's hue and kept just as
 * light, so words read as well as they do there. Should a skin still do worse, the app stays in DECKAMP's own.
 */
export function ampColors(paint: RibbonPaint): ThemeColors {
  const key = [paint.night, paint.accent].join('')
  const kept = made.get(key)
  if (kept !== undefined) return kept
  const lit = hueOf(paint.accent), dark = hueOf(paint.night)
  // a night that is nearly grey says nothing of its hue: the accent's then, faintly
  const base = dark.rich < 0.12 ? { hue: lit.hue, rich: 0.07 } : { hue: dark.hue, rich: Math.min(0.5, dark.rich) }
  const words = { hue: base.hue, rich: Math.min(0.3, base.rich) }
  let colors: ThemeColors = DECKAMP_COLORS
  try {
    const { theme, problems } = makeColors({
      label: 'DECKAMP, in a skin', only: 'dark',
      roles: { accent: asLightAs('#3350d8', { hue: lit.hue, rich: Math.min(0.7, lit.rich) }), danger: '#ff6a4a', success: '#3ecf54', warning: '#e0b23a', pro: '#d8b45a' },
      dark: {
        gray: {
          anchors: {
            'surface-0': asLightAs('#0d0d17', base), 'surface-1': asLightAs('#12121e', base), 'surface-2': asLightAs('#171725', base), 'surface-3': asLightAs('#1c1c2c', base),
            'text-primary': asLightAs('#eeeff6', words), 'text-secondary': asLightAs('#c8cadb', words), 'text-muted': asLightAs('#a3a6bd', words),
          },
        },
      },
    })
    if (worstOf(problems) >= ENOUGH) colors = theme
  } catch { /* a colour it cannot use: DECKAMP's own */ }
  made.set(key, colors)

  return colors
}
