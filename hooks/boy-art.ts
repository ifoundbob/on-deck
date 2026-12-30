// The Claude-Boy Deck's drawings: an old wrist instrument
// in one phosphor. Pure functions: facts in, one picture out. Every slice is 367 across, the pane's own width, and stretches
// with it, so the frame and what is on the glass stay together in a pane of any width.
//

export type BoyColor = 'green' | 'amber' | 'blue' | 'white' | 'red'
export type BoyStyle = 'glass' | 'case'
/** deep: round the glass; ground, lit: the glass, dark and where it glows; line, mid, ink, bright: drawn on it, faint to brightest; words: long text. As claudeboy.ts has them. */
export type Phosphor = { deep: string; ground: string; lit: string; line: string; mid: string; ink: string; bright: string; words: string; /** What wants a look: amber, and coral where the phosphor itself is amber. */ lamp: string }
const of = (deep: string, ground: string, lit: string, line: string, mid: string, ink: string, bright: string, words: string, lamp = '#ffb347'): Phosphor => ({ deep, ground, lit, line, mid, ink, bright, words, lamp })
export const PHOSPHORS: Readonly<Record<BoyColor, Phosphor>> = {
  green: of('#030903', '#08190a', '#184d1e', '#2b6f30', '#4db653', '#84f07c', '#d2ffc4', '#e4f5de'),
  amber: of('#0a0502', '#1a0d04', '#42240a', '#70430f', '#b9741c', '#ffb648', '#ffe2ab', '#f6ead8', '#ff7e5c'),
  blue: of('#03060b', '#07111d', '#10304a', '#23587c', '#3f93c4', '#84d0f7', '#d3f0ff', '#e2eef6'),
  white: of('#060706', '#111412', '#2a302c', '#4c564f', '#8b988f', '#d3ddd5', '#ffffff', '#eef2ee'),
  red: of('#0a0303', '#1b0807', '#481512', '#79261f', '#c44638', '#ff7f6b', '#ffd2c6', '#f8e7e2', '#ffc44d'),
}
/** The case's olive metal, the same in every phosphor, and the amber of its lamps. */
export const METAL = { hi: '#a39c78', up: '#7c7757', body: '#5b583f', low: '#3f3d2b', dark: '#26251a', pit: '#14140d', brass: '#b8944f', lamp: '#ffb347', red: '#e2583e', tag: '#d8cfa4' } as const
const M = METAL

export const DW = 367
export const X0 = 30
export const X1 = 337
export const MIDDLE = (X0 + X1) / 2
/** The slices say they are wider than the pane, so each is drawn as wide as the pane is; boy.tsx caps the pane's own column. */
const STRETCH = 1.75

// ---- drawing helpers
export const n = (v: number): string => String(Math.round(v * 10) / 10)
const hex = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16)
export const mix = (a: string, b: string, t: number): string => `#${[1, 3, 5].map(i => Math.round(hex(a, i) * (1 - t) + hex(b, i) * t).toString(16).padStart(2, '0')).join('')}`
const safe = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const R = (x: number, y: number, w: number, h: number, f: string, o = ''): string => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${o === '' ? '' : ` ${o}`}/>`
export const C = (x: number, y: number, r: number, f: string, o = ''): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${o === '' ? '' : ` ${o}`}/>`
export const P = (d: string, f: string, o = ''): string => `<path d="${d}" fill="${f}"${o === '' ? '' : ` ${o}`}/>`
export const L = (d: string, c: string, w = 1, o = ''): string => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o === '' ? '' : ` ${o}`}/>`
export const each = (count: number, draw: (i: number) => string): string => Array.from({ length: Math.max(0, count) }, (_, i) => draw(i)).join('')
export const dice = (seed: number): ((from?: number, to?: number) => number) => {
  let at = seed

  return (from = 0, to = 1) => {
    at = (at * 16807) % 2147483647

    return from + (to - from) * (at / 2147483647)
  }
}
const FONT = 'Menlo, monospace'
/** How wide a letter is for each point of its size: Menlo's letters are all of one width. */
export const CHAR = 0.602
type Anchor = 'start' | 'middle' | 'end'
type Say = { anchor?: Anchor; weight?: number; gap?: number; o?: string }
export const T = (x: number, y: number, size: number, text: string, f: string, { anchor = 'start', weight = 700, gap = 0, o = '' }: Say = {}): string =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${f}" font-family="${FONT}" font-weight="${weight}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}${gap === 0 ? '' : ` letter-spacing="${gap}"`}${o === '' ? '' : ` ${o}`}>${safe(text)}</text>`
/** Letters with the phosphor's glow round them. The glow is a wide faint line, not a blur, so it costs nothing to draw. */
export const G = (x: number, y: number, size: number, text: string, f: string, say: Say = {}): string =>
  T(x, y, size, text, 'none', { ...say, o: `stroke="${f}" stroke-width="${n(size * 0.34)}" stroke-opacity=".1" stroke-linejoin="round"` }) + T(x, y, size, text, 'none', { ...say, o: `stroke="${f}" stroke-width="${n(size * 0.15)}" stroke-opacity=".17" stroke-linejoin="round"` }) + T(x, y, size, text, f, say)
export const clip = (text: string, most: number): string => (text.length <= most ? text : `${text.slice(0, Math.max(1, most - 1)).trimEnd()}…`)
export const fold = (text: string, most: number, limit = 99): string[] => {
  const out: string[] = []
  for (const word of text.split(/\s+/).filter(one => one !== '')) {
    const last = out[out.length - 1]
    if (last !== undefined && `${last} ${word}`.length <= most) out[out.length - 1] = `${last} ${word}`
    else out.push(clip(word, most))
  }

  return out.length <= limit ? out : [...out.slice(0, limit - 1), clip(out.slice(limit - 1).join(' '), most)]
}
export const lin = (id: string, stops: readonly (readonly [number, string, number?])[], to = 'x1="0" y1="0" x2="0" y2="1"'): string => `<linearGradient id="${id}" ${to}>${stops.map(([at, c, a = 1]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
export const rad = (id: string, stops: readonly (readonly [number, string, number?])[], to: string): string => `<radialGradient id="${id}" ${to}>${stops.map(([at, c, a = 1]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`

export type Slice = { source: string; height: number }
/** One slice of the pane, `h` tall. Movement is slow and small, and stops where the Mac asks for less motion. */
export const slice = (h: number, body: string, defs = '', moves = ''): Slice => ({
  height: h,
  source:
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DW} ${n(h)}" width="${n(DW * STRETCH)}" height="${n(h * STRETCH)}" data-boy="1">` +
    `${defs === '' ? '' : `<defs>${defs}</defs>`}${moves === '' ? '' : `<style>${moves}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`}${body}</svg>`,
})
/** A small drawing of its own size, for a button or a figure beside native words. */
export const small = (w: number, h: number, body: string, moves = ''): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}" data-boy="1">${moves === '' ? '' : `<style>${moves}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`}${body}</svg>`

// ---- little Claude in phosphor, on the figures' own grid of 28 (the feet at 20)
export type Piece = readonly [number, number, number, number, string]
export type Him = { look?: 'open' | 'glad' | 'up' | 'side' | 'shut'; l?: number; r?: number; wears?: readonly Piece[]; isBlinking?: boolean }
const CLAY = '#d97757', SHADE = '#b95c3f', CHEEK = '#f4a68f', DARK = '#2b1712'
/** The goggles, pushed up on his head, and the instrument on his wrist. */
export const GOGGLES: readonly Piece[] = [[8, 6.9, 12, 1.1, '#3a3a2a'], [9.8, 5.7, 3.8, 2.6, '#8b8055'], [14.6, 5.7, 3.8, 2.6, '#8b8055'], [10.4, 6.3, 2.6, 1.4, '#7fe38a'], [15.2, 6.3, 2.6, 1.4, '#7fe38a']]
export const WRIST: readonly Piece[] = [[19.6, 11.2, 3.6, 3.6, '#5b583f'], [20.1, 11.7, 2.6, 2, '#7fe38a'], [20.1, 14, 0.8, 0.5, '#ffb347']]
export const PHONES: readonly Piece[] = [[8.6, 6.8, 10.8, 1.2, '#4a566a'], [7, 9.4, 1.8, 3.6, '#8d9aab'], [19.2, 9.4, 1.8, 3.6, '#8d9aab'], [7.4, 7.6, 1.4, 1.9, '#4a566a'], [19.2, 7.6, 1.4, 1.9, '#4a566a']]
export const BOOK: readonly Piece[] = [[19.4, 11.2, 6.4, 4.8, '#f4ead2'], [22.3, 11.2, 0.7, 4.8, '#8b8055'], [20.2, 12.4, 1.5, 0.5, '#8b8055'], [20.2, 13.6, 1.5, 0.5, '#8b8055'], [23.6, 12.4, 1.5, 0.5, '#8b8055'], [23.6, 13.6, 1.5, 0.5, '#8b8055']]
export const LANTERN: readonly Piece[] = [[22.2, 9.4, 1, 1.8, '#8b8055'], [21, 11.2, 3.4, 0.7, '#8b8055'], [21.2, 11.9, 3, 3.4, '#fff6d8'], [21, 15.3, 3.4, 0.7, '#8b8055']]
export const shadeOf = (p: Phosphor) => (c: string): string => {
  const v = (hex(c, 1) * 0.4 + hex(c, 3) * 0.45 + hex(c, 5) * 0.15) / 255

  return v < 0.15 ? p.ground : v < 0.5 ? mix(p.line, p.mid, (v - 0.15) / 0.35) : v < 0.62 ? mix(p.mid, p.ink, (v - 0.5) / 0.12) : mix(p.ink, p.bright, (v - 0.62) / 0.38)
}
/** One slow blink every five seconds. */
export const BLINK = '.bl{animation:bl 5s steps(1) infinite;transform-box:fill-box;transform-origin:center}@keyframes bl{95%{transform:scaleY(.12)}98%{transform:none}}'
export const claude = (p: Phosphor, x: number, y: number, k: number, { look = 'open', l = 11.6, r = 11.6, wears = GOGGLES, isBlinking = false }: Him = {}): string => {
  const shade = shadeOf(p)
  const draw = (list: readonly Piece[]): string => list.map(([a, b, w, h, c]) => `<rect x="${n(a)}" y="${n(b)}" width="${Math.round(w * 100) / 100}" height="${Math.round(h * 100) / 100}" fill="${shade(c)}"/>`).join('')
  const eye = (a: number, b: number, w: number, h: number): Piece => [a, b, w, h, DARK]
  const eyes: readonly Piece[] =
    look === 'glad' ? [eye(10.4, 12.4, 0.9, 0.9), eye(11.2, 11.6, 1, 0.9), eye(12, 12.4, 0.9, 0.9), eye(15, 12.4, 0.9, 0.9), eye(15.8, 11.6, 1, 0.9), eye(16.6, 12.4, 0.9, 0.9)]
    : look === 'shut' ? [eye(10.5, 12.6, 2.5, 0.8), eye(15, 12.6, 2.5, 0.8)]
    : look === 'up' ? [eye(11, 10.2, 1.6, 2.4), eye(15.4, 10.2, 1.6, 2.4), [11.6, 10.2, 0.7, 0.8, '#ffffff'], [16, 10.2, 0.7, 0.8, '#ffffff']]
    : look === 'side' ? [eye(11.8, 11, 1.6, 2.6), eye(16.2, 11, 1.6, 2.6), [12.6, 11, 0.7, 0.8, '#ffffff'], [17, 11, 0.7, 0.8, '#ffffff']]
    : [eye(11, 11, 1.6, 2.6), eye(15.4, 11, 1.6, 2.6), [11, 11, 0.7, 0.8, '#ffffff'], [15.4, 11, 0.7, 0.8, '#ffffff']]
  const mouth: readonly Piece[] = look === 'glad' ? [eye(12.8, 14.2, 2.4, 0.7), eye(13.2, 14.8, 1.6, 0.5)] : [eye(13.2, 14.3, 1.6, 0.6)]
  const body: readonly Piece[] = [...[9, 11.8, 14.8, 17.6].map((a): Piece => [a, 17, 1.4, 2.9, SHADE]), [9, 8, 10, 1.2, CLAY], [8, 9, 12, 7.4, CLAY], [8, 16.2, 12, 0.9, SHADE], [9.2, 13.9, 1.7, 0.9, CHEEK], [17.1, 13.9, 1.7, 0.9, CHEEK]]

  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k})" shape-rendering="crispEdges">${draw(body)}${isBlinking ? `<g class="bl">${draw(eyes)}</g>` : draw(eyes)}${draw(mouth)}${draw([[6.2, l, 1.8, 2.8, CLAY], [20, r, 1.8, 2.8, CLAY]])}${draw(wears)}</g>`
}

// ---- the frame: a tall picture under the page, and a foot that closes it. Its sides are straight, so it may be any height.
/** The inside of the tube, from its bowed top down to `h`: `a` is its left side, `top` its top; `by` widens it. */
const tube = (a: number, top: number, h: number, by = 0): string => {
  const [l, r] = [a - by, DW - a + by]
  const t = top - by

  return `M${n(l - 3.5)} ${n(h)}V${n(t + 360)}Q${n(l - 3.2)} ${n(t + 120)} ${n(l + 1.4)} ${n(t + 26)}Q${n(l + 0.8)} ${n(t + 2.6)} ${n(l + 26)} ${n(t + 1.8)}Q${DW / 2} ${n(t - 5)} ${n(r - 26)} ${n(t + 1.8)}Q${n(r - 0.8)} ${n(t + 2.6)} ${n(r - 1.4)} ${n(t + 26)}Q${n(r + 3.2)} ${n(t + 120)} ${n(r + 3.5)} ${n(t + 360)}V${n(h)}`
}
/** The tube's end, drawn from the top of the foot down to `low`. */
const end = (a: number, low: number, by = 0): string => {
  const [l, r, b] = [a - by, DW - a + by, low + by]

  return `M${n(l - 3.5)} 0Q${n(l - 2.6)} ${n(b - 40)} ${n(l + 1.4)} ${n(b - 26)}Q${n(l + 0.8)} ${n(b - 2.6)} ${n(l + 26)} ${n(b - 1.8)}Q${DW / 2} ${n(b + 5)} ${n(r - 26)} ${n(b - 1.8)}Q${n(r - 0.8)} ${n(b - 2.6)} ${n(r - 1.4)} ${n(b - 26)}Q${n(r + 2.6)} ${n(b - 40)} ${n(r + 3.5)} 0`
}
const SIDE = { glass: 9, case: 15 } as const
const TOP = { glass: 9, case: 44 } as const
const grain = `<filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8 .5" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 0 0 0 -.34"/></filter><pattern id="gp" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" filter="url(#gr)"/></pattern>`
const screw = (x: number, y: number, r = 6, turn = 30): string =>
  C(x, y + 0.8, r + 1, M.pit, 'opacity=".55"') + C(x, y, r, M.up) + C(x - r * 0.15, y - r * 0.2, r * 0.8, M.hi, 'opacity=".55"') + `<path d="M${n(x - r * 0.75)} ${n(y)}h${n(r * 1.5)}" stroke="${M.pit}" stroke-width="${n(r * 0.3)}" transform="rotate(${turn} ${n(x)} ${n(y)})"/>`
/** Paint worn off an edge: chips of bright metal and thin scratches. */
const wear = (x: number, y: number, w: number, h: number, count: number, seed: number): string => {
  const d = dice(seed)

  return each(count, () => {
    const [a, b, s] = [x + d() * w, y + d() * h, 1 + d() * 3.2]

    return d() > 0.45
      ? P(`M${n(a)} ${n(b)}l${n(s * 1.5)} ${n(-s * 0.4)}l${n(s * 0.7)} ${n(s * 0.8)}l${n(-s * 1.3)} ${n(s * 0.6)}z`, M.hi, `opacity="${n(d(0.2, 0.6))}"`)
      : L(`M${n(a)} ${n(b)}l${n(s * d(2, 6))} ${n(s * d(-1, 1))}`, d() > 0.5 ? M.hi : M.pit, 0.7, `opacity="${n(d(0.3, 0.6))}"`)
  })
}
const lamp = (x: number, y: number, r: number, c: string, isOn: boolean): string =>
  C(x, y, r + 2.6, M.pit) + C(x, y, r + 1.6, M.up) + (isOn ? [2.9, 2.3, 1.8].map(by => C(x, y, r * by, c, 'opacity=".1"')).join('') : '') + C(x, y, r, isOn ? c : mix(c, '#000000', 0.68)) + C(x - r * 0.3, y - r * 0.35, r * 0.32, '#ffffff', `opacity="${isOn ? 0.75 : 0.18}"`)
/** `turn`: where its mark points, in degrees, 0 straight up. */
const knob = (x: number, y: number, r: number, turn: number): string =>
  C(x, y + r * 0.14, r * 1.1, M.pit, 'opacity=".6"') + C(x, y, r, M.dark) +
  each(28, i => { const a = (i / 28) * Math.PI * 2; return L(`M${n(x + Math.cos(a) * r * 0.86)} ${n(y + Math.sin(a) * r * 0.86)}L${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`, M.up, 1.1) }) +
  C(x, y, r * 0.78, 'url(#kn)') + C(x, y, r * 0.78, 'none', `stroke="${M.pit}" stroke-width="1"`) +
  `<g transform="rotate(${n(turn)} ${n(x)} ${n(y)})"><path d="M${n(x)} ${n(y - r * 0.68)}V${n(y - r * 0.2)}" stroke="${M.tag}" stroke-width="${n(Math.max(1.6, r * 0.09))}" stroke-linecap="round"/></g>`
const KNOB = rad('kn', [[0, '#8d8867'], [0.55, M.body], [1, M.dark]], 'cx=".38" cy=".3" r=".8"')
const plate = (x: number, y: number, w: number, text: string): string => R(x, y, w, 15, M.dark, 'rx="2"') + R(x, y, w, 15, 'none', `rx="2" stroke="${M.brass}"`) + T(x + w / 2, y + 10.8, 9.5, text, M.brass, { anchor: 'middle', gap: 0.8 })
const tag = (x: number, y: number, text: string): string => T(x, y, 9, text, M.tag, { anchor: 'middle', gap: 0.6, o: 'opacity=".85"' })
export const NAME = 'CLAUDE-BOY  MARK IV'

/** What lies under every page: the glass with its glow and lines, and the case's metal round it. Taller than any pane; the pane cuts it. */
export const backArt = (p: Phosphor, style: BoyStyle, h = 2600): Slice => {
  const isCase = style === 'case'
  const [a, top] = [SIDE[style], TOP[style]]
  const glass = `${tube(a, top, h)}Z`
  const defs =
    rad('dg', [[0, p.lit], [0.55, mix(p.ground, p.lit, 0.42)], [1, p.ground]], `gradientUnits="userSpaceOnUse" cx="${DW / 2}" cy="380" r="560"`) +
    `<pattern id="ds" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" opacity=".2"/></pattern>` +
    lin('dv', [[0, '#000000', 0.5], [0.12, '#000000', 0], [0.88, '#000000', 0], [1, '#000000', 0.5]], 'x1="0" y1="0" x2="1" y2="0"') +
    lin('dt', [[0, '#000000', 0.42], [1, '#000000', 0]], `gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${top + 90}"`) +
    rad('dh', [[0, '#ffffff', 0.05], [1, '#ffffff', 0]], 'cx=".5" cy=".5" r=".5"') +
    `<clipPath id="dc"><path d="${glass}"/></clipPath>` +
    (isCase ? grain + lin('dm', [[0, M.up], [0.03, M.body], [0.14, M.low], [1, M.low]]) + lin('db', [[0, M.pit], [0.02, M.dark], [0.1, M.dark], [1, M.dark]]) : '')
  const metal = !isCase
    ? R(0, 0, DW, h, p.deep)
    : R(0, 0, DW, h, 'url(#dm)') + R(0, 0, DW, h, 'url(#gp)', 'opacity=".5"') + wear(0, 2, DW, 30, 26, 13) + wear(0, 40, 5, 900, 20, 17) + wear(DW - 6, 40, 5, 900, 20, 19) + L(`M0 1.5H${DW}`, M.hi, 1.5, 'opacity=".6"') +
      P(`${tube(a, top, h, 7)}Z`, 'url(#db)') + L(tube(a, top, h, 7), M.hi, 0.8, 'opacity=".35"') + P(`${tube(a, top, h, 2)}Z`, M.pit) + plate(DW / 2 - 80, 13, 160, NAME) + screw(20, 21, 6, 40) + screw(DW - 20, 21, 6, 120)

  return slice(h, metal + P(glass, 'url(#dg)') + `<g clip-path="url(#dc)">${R(0, 0, DW, h, 'url(#ds)')}${R(0, 0, DW, h, 'url(#dv)')}${R(0, 0, DW, top + 90, 'url(#dt)')}<ellipse cx="110" cy="${top + 40}" rx="220" ry="110" fill="url(#dh)"/></g>` +
    (isCase ? '' : L(tube(a, top, h), '#000000', 5, 'opacity=".8"')) + L(tube(a, top, h), p.mid, 1.3, 'opacity=".5"'), defs)
}
/** The valley's own lines, faint, along the bottom of the glass. */
const ridges = (p: Phosphor, low: number, tall: number, rows: number, light = 1): string => {
  const hash = (i: number, s: number): number => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) }
  const noise = (x: number, s: number): number => { const i = Math.floor(x); const f = x - i; const u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u }

  return each(rows, row => {
    const near = row / Math.max(1, rows - 1) // 0 the far ridge, 1 the near one
    const d = Array.from({ length: 62 }, (_, i) => {
      const x = i * 6.1 - 2
      const side = Math.abs(x / DW - 0.5) * 2 // higher at both sides, as round the valley
      const peak = (0.25 + 0.75 * side ** 1.4) * (noise(x / 46 + row * 0.13, 4) * 0.75 + noise(x / 15 + row * 0.2, 9) * 0.25)

      return `${i === 0 ? 'M' : 'L'}${n(x)} ${n(low - tall * (1 - near) * (0.24 + 0.76 * peak) - tall * 0.04 * near)}`
    }).join('')

    return L(d, p.mid, 1, `opacity="${n((0.16 + 0.3 * near) * light * 10) === '0' ? 0.1 : Math.round((0.16 + 0.3 * near) * light * 100) / 100}" stroke-linejoin="round"`)
  })
}
export type FootNow = { page: string; isWorking: boolean; waiting: number; isFault: boolean; week: number | null; volume: number | null; part: number }
/** The frame's foot. In the case it carries the machine's own read-outs: the needle and the knobs show, and are not pressed. */
export const footArt = (p: Phosphor, style: BoyStyle, now: FootNow): Slice => {
  const a = SIDE[style]
  const outside = (h: number, low: number, by = 0): string => `M0 -1H${DW}V${h}H0ZM${end(a, low, by).slice(1)}Z`
  if (style === 'glass') {
    const h = 74

    return slice(h, `<g clip-path="url(#fc)">${ridges(p, 60, 52, 9)}</g>` + P(outside(h, 64), p.deep, 'fill-rule="evenodd"') + L(end(a, 64), '#000000', 5, 'opacity=".8"') + L(end(a, 64), p.mid, 1.3, 'opacity=".5"'), `<clipPath id="fc"><path d="${end(a, 64)}Z"/></clipPath>`)
  }
  const isHeavy = now.page === 'radio'
  const low = 58
  const chin = isHeavy ? 300 : 158
  const h = chin + (isHeavy ? 44 : 36)
  const [volume, turn] = [now.volume === null ? -135 : -135 + 270 * now.volume, -135 + 270 * now.part]
  const needle = (cx: number, cy: number, r: number, part: number): string => {
    const at = Math.PI * (1.18 + 0.64 * part)

    return P(`M${cx - r - 8} ${cy + 12}V${n(cy - r * 0.5)}Q${cx} ${n(cy - r * 1.55)} ${cx + r + 8} ${n(cy - r * 0.5)}V${cy + 12}Z`, M.pit, `stroke="${M.up}" stroke-width="3"`) + P(`M${cx - r - 4} ${cy + 8}V${n(cy - r * 0.46)}Q${cx} ${n(cy - r * 1.46)} ${cx + r + 4} ${n(cy - r * 0.46)}V${cy + 8}Z`, mix(p.lit, p.mid, 0.25)) +
      each(9, i => { const b = Math.PI * (1.18 + 0.08 * i); const k = i % 4 === 0 ? 0.8 : 0.88; return L(`M${n(cx + Math.cos(b) * r * 0.98)} ${n(cy + 4 + Math.sin(b) * r * 0.98)}L${n(cx + Math.cos(b) * r * k)} ${n(cy + 4 + Math.sin(b) * r * k)}`, p.bright, i % 4 === 0 ? 1.8 : 1.1) }) +
      L(`M${cx} ${cy + 4}L${n(cx + Math.cos(at) * r * 0.92)} ${n(cy + 4 + Math.sin(at) * r * 0.92)}`, M.lamp, 2.2) + C(cx, cy + 6, 6, M.dark) + T(cx, cy - r * 0.3, 9, 'WEEK', p.bright, { anchor: 'middle' })
  }
  const lamps = (x: number, y: number, by: readonly [number, number], isTagged: boolean): string =>
    ([[p.ink, now.isWorking, 'WORK'], [M.lamp, now.waiting > 0, now.waiting > 0 ? `YOU ${now.waiting}` : 'YOU'], [M.red, now.isFault, 'FAULT']] as const).map(([c, isOn, name], i) => lamp(x + by[0] * i, y + by[1] * i, 6, c, isOn) + (isTagged ? tag(x + by[0] * i, y + by[1] * i + 23, name) : '')).join('')
  const y = 69 // the chin begins under the glass's rim
  const under = isHeavy
    ? needle(96, y + 100, 62, now.week ?? 0) + tag(96, y + 130, now.week === null ? 'NO READING' : `${Math.round(now.week * 100)}% LEFT`) + knob(252, y + 78, 42, turn) + tag(252, y + 142, 'TRACK') +
      each(11, i => { const at = Math.PI * (0.8 + i * 0.14); return L(`M${n(252 + Math.cos(at) * 50)} ${n(y + 78 + Math.sin(at) * 50)}L${n(252 + Math.cos(at) * 56)} ${n(y + 78 + Math.sin(at) * 56)}`, M.tag, 1.4, 'opacity=".8"') }) + lamps(334, y + 42, [0, 28], false) +
      each(9, i => R(36 + i * 13, y + 160, 6, 44, M.pit, 'rx="3"') + R(42 + i * 13, y + 161, 1, 42, M.hi, 'opacity=".4"')) + knob(196, y + 182, 17, volume) + tag(196, y + 216, 'VOL') + plate(246, y + 174, 84, 'MK IV') + screw(20, y + 18, 6, 25) + screw(DW - 20, y + 18, 6, 80) + screw(20, y + 212, 6, 140) + screw(DW - 20, y + 212, 6, 10)
    : knob(58, y + 43, 24, volume) + tag(58, y + 81, 'VOL') + knob(DW - 58, y + 43, 24, turn) + tag(DW - 58, y + 81, 'TRACK') + lamps(136, y + 43, [47.5, 0], true) + screw(18, y + 13, 5, 25) + screw(DW - 18, y + 13, 5, 80)
  const metal = outside(chin, low, 7)

  return slice(
    h,
    `<g clip-path="url(#fc)">${ridges(p, 54, 46, 8)}</g>` + P(`M0 -1H${DW}V${chin}H0ZM${end(a, low).slice(1)}Z`, M.pit, 'fill-rule="evenodd"') + P(`M0 -1H${DW}V${chin}H0ZM${end(a, low, 2).slice(1)}Z`, 'url(#fb)', 'fill-rule="evenodd"') + P(metal, 'url(#fm)', 'fill-rule="evenodd"') + P(metal, 'url(#gp)', 'fill-rule="evenodd" opacity=".5"') +
      L(end(a, low, 7), M.hi, 0.8, 'opacity=".5"') + L(end(a, low), p.mid, 1.3, 'opacity=".5"') + wear(0, y + 4, DW, chin - y - 8, isHeavy ? 80 : 36, 29) + under + L(`M0 ${chin - 1}H${DW}`, M.pit, 3) +
      R(0, chin, DW, h - chin, '#2a2117') + R(0, chin, DW, h - chin, 'url(#fs)') + L(`M24 ${chin}V${h}M${DW - 24} ${chin}V${h}`, '#8d744c', 1.5, 'stroke-dasharray="7 5" opacity=".8"'),
    `<clipPath id="fc"><path d="${end(a, low)}Z"/></clipPath>${grain}${KNOB}${lin('fm', [[0, M.low], [0.35, M.low], [0.5, M.body], [0.85, M.low], [1, M.dark]])}${lin('fb', [[0, M.dark], [0.3, M.dark], [0.42, mix(M.up, M.hi, 0.4)], [1, M.up]])}${lin('fs', [[0, '#000000', 0.55], [0.5, '#7a5f3a', 0.28], [1, '#000000', 0.6]])}`,
  )
}

// ---- the head: four tabs, and the row of the tab's own pages
export type BoyPage = { k: string; name: string; count: number; isOff: boolean; press: string }
export type BoyTab = { id: string; name: string; press: string; count: number; pages: readonly BoyPage[] }
export type HitArea = { key: string; x: number; y: number; wide: number; tall: number; isKey: boolean }
export const HEAD_TALL = 120
const TAB_Y = 62
const PAGE_Y = 92
export const headArt = (p: Phosphor, style: BoyStyle, tabs: readonly BoyTab[], now: string, clock: string): Slice & { areas: HitArea[]; alt: string } => {
  const here = tabs.find(one => one.pages.some(page => page.k === now)) ?? tabs[0]
  const w = (X1 - X0) / Math.max(1, tabs.length)
  const pages = here?.pages ?? []
  const said = pages.map(one => (one.count > 0 ? `${one.name} (${one.count})` : one.name))
  // the names share the line; a full one is set a little smaller
  const size = Math.min(10.5, (X1 - X0 - 9 * Math.max(0, said.length - 1)) / (said.join('').length * CHAR || 1))
  const wide = said.map(one => one.length * size * CHAR)
  const gap = said.length < 2 ? 0 : Math.min(46, (X1 - X0 - wide.reduce((a, b) => a + b, 0)) / (said.length - 1))
  let x = X0
  const areas: HitArea[] = tabs.map((one, i) => ({ key: one.press, x: X0 + i * w, y: TAB_Y - 3, wide: w, tall: 29, isKey: true }))
  const names = pages.map((one, i) => {
    const at = x
    const long = wide[i] ?? 0
    x += long + gap
    const isNow = one.k === now
    if (!one.isOff) areas.push({ key: one.press, x: Math.max(0, at - Math.min(gap, 14) / 2), y: TAB_Y + 27, wide: long + Math.min(gap, 14), tall: 26, isKey: true })

    return `<g${one.isOff ? ' opacity=".4"' : ''}>${isNow ? G(at, PAGE_Y + 11, Math.round(size * 10) / 10, said[i] ?? '', p.bright) : T(at, PAGE_Y + 11, Math.round(size * 10) / 10, said[i] ?? '', one.count > 0 ? p.ink : dimOf(p))}</g>${isNow ? L(`M${n(at)} ${PAGE_Y + 16}h${n(long)}`, p.bright, 1.6) : ''}`
  })

  return {
    ...slice(
      HEAD_TALL,
      (style === 'glass' ? T(X0, 40, 10.5, NAME, dimOf(p)) + G(X1, 40, 10.5, clock, p.ink, { anchor: 'end' }) : '') +
        tabs.map((one, i) => {
          const [at, isNow] = [X0 + i * w, one === here]

          return (isNow ? R(at - 1, TAB_Y - 2, w + 2, 27, p.ink, 'opacity=".12"') + R(at + 1, TAB_Y, w - 2, 23, p.ink) : '') + (isNow ? T(at + w / 2, TAB_Y + 16, 13, one.name, p.ground, { anchor: 'middle', gap: 0.6 }) : G(at + w / 2, TAB_Y + 16, 13, one.name, p.ink, { anchor: 'middle', gap: 0.6 })) +
            (one.count > 0 && !isNow ? C(at + w / 2 + (one.name.length * 13 * CHAR) / 2 + 7, TAB_Y + 6.5, 2.6, p.lamp) : '')
        }).join('') + L(`M${X0} ${TAB_Y + 25.5}H${X1}`, p.mid, 1.4) + names.join(''),
    ),
    areas,
    alt: `${tabs.map(one => (one === here ? `${one.name}, open` : one.name)).join('; ')}. ${said.join('; ')}`,
  }
}

// ---- the pieces the pages are made of
export const corners = (x: number, y: number, w: number, h: number, c: string, s = 10): string =>
  L(`M${n(x)} ${n(y + s)}V${n(y)}H${n(x + s)}M${n(x + w - s)} ${n(y)}H${n(x + w)}V${n(y + s)}M${n(x + w)} ${n(y + h - s)}V${n(y + h)}H${n(x + w - s)}M${n(x + s)} ${n(y + h)}H${n(x)}V${n(y + h - s)}`, c, 1.6)
/** Small quiet words: still 4.5 to 1 on the lightest glass, red too. */
export const dimOf = (p: Phosphor): string => mix(p.mid, p.ink, 0.55)
export const title = (p: Phosphor, y: number, text: string, note = ''): string => G(X0, y, 12.5, clip(text, note === '' ? 40 : 38 - note.length), p.bright, { gap: 0.5 }) + (note === '' ? '' : T(X1, y, 10.5, note, dimOf(p), { anchor: 'end' })) + L(`M${X0} ${n(y + 7)}H${X1}`, p.line, 1.2)
export const titleArt = (p: Phosphor, text: string, note = ''): Slice => slice(27, title(p, 16, text.toUpperCase(), note.toUpperCase()))
/** The same line at the width of a page's own column, for pages of native words. */
const COLUMN = X1 - X0
const column = (h: number, body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X0} 0 ${COLUMN} ${n(h)}" width="${n(COLUMN * STRETCH)}" height="${n(h * STRETCH)}" data-boy="1">${body}</svg>`
export const columnTitle = (p: Phosphor, text: string, note = ''): string => column(26, title(p, 15, text.toUpperCase(), note.toUpperCase()))
export const columnBar = (p: Phosphor, states: readonly ('done' | 'now' | 'next')[]): string => {
  const w = COLUMN / Math.max(1, states.length)

  return column(11, states.map((one, i) => R(X0 + i * w + 0.6, 1, Math.max(1, w - 3.2), 8.6, one === 'done' ? p.ink : one === 'now' ? p.line : 'none', `stroke="${one === 'next' ? p.mid : p.ink}" stroke-width="1.1"`)).join(''))
}
export const bar = (p: Phosphor, x: number, y: number, w: number, h: number, part: number, cells = 0, even = -1): string => {
  const on = Math.max(0, Math.min(1, part))

  return (cells > 0
    ? each(cells, i => R(x + (i * w) / cells, y, w / cells - 2, h, i < on * cells - 0.01 ? p.ink : 'none', `stroke="${p.mid}"`))
    : R(x, y, w, h, 'none', `stroke="${p.mid}" stroke-width="1.2"`) + R(x + 2, y + 2, (w - 4) * on, h - 4, p.ink)) + (even < 0 ? '' : P(`M${n(x + w * even)} ${n(y - 1)}l-3 -4.5h6z`, p.lamp))
}

// ---- STATUS: little Claude in the middle, the readings drawn off him
export type StatusNow = {
  week: { left: number; even: number } | null
  /** The day's share of the week, and the five hours, each where there is one. */
  today: { left: number; share: number; isOver: boolean } | null
  hours: { left: number; even: number } | null
  full: number | null
  /** How many helpers are at work now. */
  helpers: number
  line: string
  warn: string
  mood: 'busy' | 'asks' | 'done' | 'rests' | 'failed'
}
export const statusArt = (p: Phosphor, now: StatusNow): Slice => {
  const cx = MIDDLE
  const warned = now.warn === '' ? [] : fold(now.warn, 44, 3)
  const dim = dimOf(p)
  const gauge = (x: number, y: number, name: string, say: string, part: number, cells: number, anchor: 'start' | 'end', color = p.bright, even = -1): string =>
    T(x, y, 10, name, dim, { anchor }) + G(x, y + 19, 18, say, color, { anchor }) + bar(p, anchor === 'end' ? x - 84 : x, y + 26, 84, 9, part, cells, even)
  const percent = (v: number | null | undefined): string => (v === null || v === undefined ? '--' : `${Math.round(v)}%`)
  // with both windows on show the five hours take the right side, and today's share stands under the week
  const right = now.hours !== null
    ? gauge(X1 - 12, 24, '5 HOURS LEFT', percent(now.hours.left), now.hours.left / 100, 5, 'end', now.hours.left < 15 ? p.lamp : p.bright)
    : now.today === null ? gauge(X1 - 12, 24, 'TODAY LEFT', '--', 0, 0, 'end') : gauge(X1 - 12, 24, now.today.isOver ? 'OVER TODAY' : 'TODAY LEFT', percent(now.today.left), now.today.isOver ? 1 : now.today.left / now.today.share, 0, 'end', now.today.isOver ? p.lamp : p.bright)
  const today = now.hours === null || now.today === null ? '' : T(X0 + 12, 74, 10, `TODAY ${now.today.isOver ? `${Math.round(now.today.left)}% OVER` : `${Math.round(now.today.left)}%`}`, now.today.isOver ? p.lamp : p.ink)
  const isAsking = now.mood === 'asks'

  return slice(
    276 + warned.length * 15,
    corners(X0, 2, X1 - X0, 264, p.mid) +
      `<ellipse cx="${cx}" cy="216" rx="72" ry="13" fill="${p.lit}" fill-opacity=".5" stroke="${p.mid}" stroke-width="1.4"/><ellipse cx="${cx}" cy="216" rx="92" ry="19" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-dasharray="4 5"/>` +
      `<ellipse cx="${cx}" cy="160" rx="74" ry="66" fill="url(#ha)"/>` +
      claude(p, cx - 14 * 6.2, 216 - 20 * 6.2, 6.2, { look: now.mood === 'rests' ? 'shut' : now.mood === 'done' ? 'glad' : isAsking ? 'open' : 'glad', l: now.mood === 'done' ? 9.6 : 11.6, r: isAsking ? 9.4 : 11.6, wears: isAsking ? GOGGLES : [...GOGGLES, ...WRIST], isBlinking: now.mood !== 'rests' }) +
      (isAsking ? R(cx + 42, 112, 22, 24, p.lamp) + T(cx + 53, 130, 17, '!', p.ground, { anchor: 'middle' }) + L(`M${cx + 45} 136v16`, p.lamp, 2) : '') +
      L(`M${X0 + 100} 56H${cx - 26}V84M${X1 - 100} 56H${cx + 26}V84`, p.mid, 1.2) + C(cx - 26, 86, 2.4, p.ink) + C(cx + 26, 86, 2.4, p.ink) +
      gauge(X0 + 12, 26, 'WEEK LEFT', percent(now.week?.left), (now.week?.left ?? 0) / 100, 7, 'start', (now.week?.left ?? 100) < 10 ? p.lamp : p.bright, now.week === null ? -1 : now.week.even) + right + today +
      gauge(X0 + 12, 162, 'CONTEXT', percent(now.full), (now.full ?? 0) / 100, 0, 'start', (now.full ?? 0) > 80 ? p.lamp : p.bright) +
      gauge(X1 - 12, 162, 'HELPERS', now.helpers === 0 ? 'NONE' : String(now.helpers), now.helpers / 4, 4, 'end', now.helpers === 0 ? dim : p.bright) +
      T(cx, 254, 10.5, clip(now.line, 42), p.ink, { anchor: 'middle' }) + warned.map((one, i) => T(X0, 284 + i * 15, 11, one, p.lamp, { weight: 400 })).join(''),
    rad('ha', [[0, p.ink, 0.22], [1, p.ink, 0]], 'cx=".5" cy=".5" r=".5"'),
    BLINK,
  )
}
/** A square that is filled, holds an arrow, or is empty. */
export const markArt = (p: Phosphor, state: 'done' | 'now' | 'next'): string =>
  small(14, 14, R(1, 1, 12, 12, state === 'done' ? p.ink : 'none', `stroke="${state === 'next' ? p.mid : p.ink}" stroke-width="1.3"`) + (state === 'now' ? P('M4 3.5l6 3.5l-6 3.5z', p.bright) : ''))
/** Another drawing in the square frame of the lists. */
export const keyArt = (p: Phosphor, name: string, isFull: boolean, tone = p.ink): { source: string; w: number; h: number } => {
  const w = Math.round(name.length * 10.5 * CHAR + 18)

  return { w, h: 22, source: small(w, 22, R(1, 1, w - 2, 20, isFull ? tone : p.ground, isFull ? '' : `fill-opacity=".4" stroke="${tone === p.ink ? p.mid : tone}" stroke-width="1.2"`) + T(w / 2, 14.8, 10.5, name, isFull ? p.ground : tone, { anchor: 'middle' })) }
}
