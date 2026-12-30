// The scenes with little Claude and a friend at the top of each page. Each is a pure function: facts in, one picture out, 340
// wide. The desktop draws a picture as an image of its own, so ids and class names here cannot meet those of another one.
// Movement is in slow steps, to go easy on the machine, and stops where the Mac asks for less motion.
// What the two of them say comes from the lists in this file. Nothing here asks a model, and a grave subject gets no line.

import { shown } from './weather'
import type { Kind } from './weather'

export const n = (v: number): string => String(Math.round(v * 100) / 100)
const safe = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const R = (x: number, y: number, w: number, h: number, f: string, o = ''): string => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${o === '' ? '' : ` ${o}`}/>`
export const C = (x: number, y: number, r: number, f: string, o = ''): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${o === '' ? '' : ` ${o}`}/>`
export const P = (d: string, f: string, o = ''): string => `<path d="${d}" fill="${f}"${o === '' ? '' : ` ${o}`}/>`
export const SERIF = 'Iowan Old Style, Palatino, Georgia, serif'
export const SANS = '-apple-system, system-ui, sans-serif'
export const T = (x: number, y: number, size: number, text: string, f = '#fff', anchor: 'start' | 'middle' | 'end' = 'start', font = SANS, weight = 600): string =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" fill="${f}" text-anchor="${anchor}" font-family="${font}" font-weight="${weight}">${safe(text)}</text>`
export const span = (count: number): number[] => Array.from({ length: Math.max(0, Math.ceil(count)) }, (_, i) => i)
export const steps = (from: number, to: number, by: number): number[] => span((to - from) / by).map(i => from + i * by)
export const cut = (text: string, max: number): string => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`)
export const lines = (text: string, max: number, limit = 99): string[] => {
  const out: string[] = []
  for (const word of text.split(/\s+/)) {
    const last = out[out.length - 1]
    if (last !== undefined && `${last} ${word}`.length <= max) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }

  return out.length <= limit ? out : [...out.slice(0, limit - 1), cut(out.slice(limit - 1).join(' '), max)]
}

// ---- speech: one with its tail pointing down, one with the tail at its side
// the drawing cannot measure a letter, so wide and narrow ones are counted apart
export const wide = (text: string): number => [...text].reduce((sum, ch) => sum + (/[MWmw@]/.test(ch) ? 10.2 : /[A-Z?]/.test(ch) ? 7.8 : /[iljtfr.,'!: ]/.test(ch) ? 4.4 : 6.9), 22)
const PAPER = '#fff8ea'
const above = (x: number, y: number, text: string, tip: readonly [number, number]): string =>
  P(`M${n(tip[0] - 6)} ${n(y + 22)}L${n(tip[0])} ${n(tip[1])}L${n(tip[0] + 7)} ${n(y + 22)}z`, PAPER) + R(x, y, wide(text), 25, PAPER, 'rx="8"') + T(x + wide(text) / 2, y + 17, 12.5, text, '#33241c', 'middle')
const beside = (x: number, y: number, text: string, tip: readonly [number, number]): string => {
  const w = wide(text)
  const q = tip[0] < x ? x + 5 : x + w - 5

  return P(`M${n(q)} ${n(y + 6)}L${n(tip[0])} ${n(tip[1])}L${n(q)} ${n(y + 19)}z`, PAPER) + R(x, y, w, 25, PAPER, 'rx="8"') + T(x + w / 2, y + 17, 12.5, text, '#33241c', 'middle')
}

// ---- the two of them, on a 28-unit grid; the feet stand on (x, y)
type Hat = 'scout' | 'pilot' | 'lead' | 'chef' | 'beret' | 'shades' | 'pal' | 'cap'
type Face = 'busy' | 'done' | 'oh' | 'rests'
export const INK = '#2b1712'
export const HATS: Record<Hat, string> = {
  scout: R(6.4, 7.6, 15.2, 1.2, '#a88650') + R(9.4, 5.2, 9.2, 2.6, '#c7a56a') + R(9.4, 7, 9.2, 0.8, '#7a5c30'),
  pilot: R(8.6, 5.8, 10.8, 2.8, '#7d5230') + R(7.2, 8.2, 1.6, 5.4, '#7d5230') + R(19.2, 8.2, 1.6, 5.4, '#7d5230') + R(9.6, 6.6, 3.8, 2.4, '#d5dae2') + R(14.6, 6.6, 3.8, 2.4, '#d5dae2') + R(10.2, 7.1, 2.6, 1.3, '#7fd4ee') + R(15.2, 7.1, 2.6, 1.3, '#7fd4ee'),
  lead: R(8, 14.6, 12, 2.5, '#27365e') + P('M12 14.6h4l-2 2.4z', '#c8562b') + R(16.9, 15.2, 1.2, 0.6, '#f2c14e'),
  chef: R(8.6, 6, 10.8, 2.4, '#fff') + R(8, 2.6, 12, 3.8, '#fff') + R(9.4, 1.4, 3.6, 2, '#fff') + R(14.6, 1.4, 3.6, 2, '#fff') + R(8.6, 7.2, 10.8, 0.8, '#d9dce3'),
  beret: R(8.4, 6.4, 11.6, 1.8, '#c93b6e') + R(9.6, 5, 9.6, 1.8, '#c93b6e') + R(13.6, 4, 1.2, 1.2, '#8d2450'),
  shades: R(9.6, 10.6, 4, 2.6, '#15181f') + R(14.6, 10.6, 4, 2.6, '#15181f') + R(13, 11, 2, 0.8, '#15181f') + R(10.2, 11, 1.2, 0.6, '#7fa6c9') + R(15.2, 11, 1.2, 0.6, '#7fa6c9'),
  // the friend’s: a mustard beanie
  pal: R(13, 2.6, 2, 1.8, '#f6ead0') + R(9.4, 4.2, 9.2, 3.2, '#d99a2b') + R(8.6, 6.8, 10.8, 1.8, '#f6ead0') + R(10.4, 6.8, 1, 1.8, '#cdb98c') + R(13.4, 6.8, 1, 1.8, '#cdb98c') + R(16.4, 6.8, 1, 1.8, '#cdb98c'),
  cap: P('M9 8.6L12.4 3.8c2.6-.9 5.4.8 6.6 4.8z', '#5d74b8') + R(8.4, 8, 11.2, 1.3, '#e9edf8') + C(12, 3.8, 1.1, '#e9edf8'),
}
export type Pose = { wear?: string; k?: number; hat?: Hat; face?: Face; tilt?: number; holds?: string; hasLegs?: boolean; up?: '' | 'l' | 'r' | 'lr' }
// A costume with sleeves of its own says where they come and in what colors; his bare arms then stay out of the drawing.
export const sleeves = (color: string, band: string): string => `[sleeves ${color} ${band}]`
const SLEEVES = /\[sleeves (\S+) (\S+)\]/
const sleeve = (x: number, isUp: boolean, color: string, band: string): string => (isUp ? R(x < 14 ? x - 0.8 : x + 0.6, 12.2, 2.4, 4.6, color, 'rx=".6"') + R(x < 14 ? x - 0.8 : x + 0.6, 14.2, 2.4, 0.6, band) : R(x, 15.4, 2.4, 3, color, 'rx=".6"') + R(x, 17, 2.4, 0.6, band))
export const figure = (who: 'claude' | 'pal', x: number, y: number, pose: Pose = {}): string => {
  const { wear, k = 3, hat = who === 'claude' ? 'lead' : 'pal', face = 'busy', tilt = 0, holds = '', hasLegs = true, up = '' } = pose
  const [body, shade, cheek] = who === 'claude' ? ['#d97757', '#b95c3f', '#f4a68f'] : ['#4fb8ac', '#33877e', '#a9ecdf']
  const eyes =
    face === 'done'
      ? `<path d="M10.4 13.2l1.3-1.5 1.3 1.5M15 13.2l1.3-1.5 1.3 1.5" fill="none" stroke="${INK}" stroke-width=".9"/>` + R(12.8, 14.2, 2.4, 0.6, INK) + R(13.2, 14.8, 1.6, 0.5, '#7c2f22')
      : face === 'rests'
        ? R(10.5, 12.6, 2.5, 0.8, INK) + R(15, 12.6, 2.5, 0.8, INK) + R(13.2, 14.3, 1.6, 0.6, INK)
        : `<g class="blink">${R(11, 11, 1.6, 2.6, INK)}${R(15.4, 11, 1.6, 2.6, INK)}${R(11, 11, 0.7, 0.8, '#fff')}${R(15.4, 11, 0.7, 0.8, '#fff')}</g>` + (face === 'oh' ? R(13.4, 14.2, 1.2, 1.2, INK) : R(13.2, 14.3, 1.6, 0.6, INK))
  const inside =
    (hasLegs ? [9, 11.8, 14.8, 17.6].map(at => R(at, 17, 1.4, 2.6, shade)).join('') : '') +
    R(9, 8, 10, 1, body) + R(8, 9, 12, 7.2, body) + R(8, 16.2, 12, 0.9, shade) + R(9.2, 13.9, 1.7, 0.9, cheek) + R(17.1, 13.9, 1.7, 0.9, cheek) +
    eyes +
    (wear !== undefined && SLEEVES.test(wear) ? '' : R(6.2, up.includes('l') ? 8.4 : 11.6, 1.8, 2.8, body) + R(20, up.includes('r') ? 8.4 : 11.6, 1.8, 2.8, body)) +
    (wear ?? HATS[hat]).replace(SLEEVES, (_, color: string, band: string) => sleeve(5.2, up.includes('l'), color, band) + sleeve(20.6, up.includes('r'), color, band)) + holds // a theme brings its own costumes (kits.ts)

  return `<g transform="translate(${n(x)} ${n(y)})${tilt === 0 ? '' : ` rotate(${tilt})`} scale(${k}) translate(-14 -19.6)"><g class="${face === 'rests' ? 'still' : who === 'claude' ? 'hop' : 'hop b'}">${inside}</g></g>`
}

export const MOVES =
  '<style>.blink{animation:b 5s steps(1) infinite;transform-box:fill-box;transform-origin:center}@keyframes b{94%{transform:scaleY(.15)}98%{transform:none}}' +
  '.hop{animation:h 2.4s steps(1) infinite}.hop.b{animation-delay:-1.1s}@keyframes h{50%{transform:translateY(-.5px)}}' +
  '.tw{animation:t 4s steps(3) infinite}@keyframes t{50%{opacity:.25}}' +
  '.spin{animation:s 24s steps(96) infinite;transform-box:fill-box;transform-origin:center}@keyframes s{to{transform:rotate(360deg)}}' +
  '.fall{animation:f 2.4s steps(16) infinite}@keyframes f{from{transform:translateY(-24px)}to{transform:translateY(24px)}}' +
  '.rise{animation:u 3.6s steps(6) infinite}@keyframes u{0%{transform:translateY(5px);opacity:0}40%{opacity:.8}100%{transform:translateY(-9px);opacity:0}}' +
  '.glow{animation:g 3s steps(4) infinite}@keyframes g{50%{opacity:.7}}' +
  '@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>'
export type Art = { source: string; height: number }
export const scene = (h: number, inside: string, defs: string, edge: string): Art => ({
  height: h,
  source:
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${h}" width="340" height="${h}"><defs><clipPath id="cp"><rect width="340" height="${h}" rx="14"/></clipPath>${defs}</defs>${MOVES}` +
    `<g clip-path="url(#cp)">${inside}</g><rect x=".75" y=".75" width="338.5" height="${h - 1.5}" rx="13.5" fill="none" stroke="${edge}" stroke-width="1.5"/></svg>`,
})
export const fade = (id: string, stops: readonly (readonly [number, string, number?])[]): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([at, color, alpha]) => `<stop offset="${at}" stop-color="${color}"${alpha === undefined ? '' : ` stop-opacity="${alpha}"`}/>`).join('')}</linearGradient>`
export const dice = (seed: number): ((from: number, to: number) => number) => {
  let at = seed

  return (from, to) => {
    at = (at * 1103515245 + 12345) % 2147483648

    return from + (at / 2147483648) * (to - from)
  }
}
export const stars = (count: number, w: number, h: number, seed: number): string => {
  const roll = dice(seed)

  return span(count)
    .map(() => {
      const size = roll(0, 3) < 2 ? 1.5 : 2.5
      const [x, y, light, turn, late] = [roll(4, w), roll(4, h), roll(0.35, 0.95), roll(0, 1), roll(0, 4)]

      return R(Math.round(x), Math.round(y), size, size, '#fff', `opacity="${light.toFixed(2)}"${turn < 0.35 ? ` class="tw" style="animation-delay:-${late.toFixed(1)}s"` : ''}`)
    })
    .join('')
}
export const photo = (b64: string, x: number, y: number, w: number, h: number, kind = 'jpeg'): string => `<image x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid slice" href="data:image/${kind};base64,${b64}"/>`
const title = (text: string, color: string, y = 29): string => T(18, y, 19, text, color, 'start', SERIF)

// ---- what is no joking matter
export const isGrave = (text: string): boolean =>
  /\b(kill|dead|death|die[sd]?\b|dying|war\b|wars\b|warfare|battle|troops|army|armies|invad|invasion|conquer|siege|besieg|bomb|attack|assault|massacre|murder|assassin|execut(ed|ion)|hang(ed|ing)\b|behead|shooting|shot\b|gunm|terror|hijack|hostage|kidnap|genocide|holocaust|deport|slave|enslav|earthquake|tsunami|volcan|erupt|flood|famine|disaster|crash|collid|collision|sink|sank|sunk|capsiz|wreck|explosi|explod|collaps|fire\b|burn|hurricane|cyclone|tornado|typhoon|blizzard|avalanche|epidemic|pandemic|plague|influenza|cholera|disease|riot|uprising|revolt|rebellion|unrest|protest|coup\b|overthrow|arrest|imprison|prison|persecut|suicide|rape|abus|cancer|funeral|memorial|surger|hospital|mourn|crucif|torture|missile|nuclear|victim|injur|wound|missing|induction into the military)/i.test(text)

// ---- This Day: the time machine. `stop` is the place an event names, where it names one.
export const nextStop = (year: number, stop: string): string => (stop !== '' && stop.length <= 10 ? `Next stop: ${stop}!` : stop !== '' && stop.length <= 13 ? `Hop in: ${stop}!` : `Next stop: ${Math.abs(year)}${year < 0 ? ' BC' : ''}!`)
const gear = (x: number, y: number, r: number, f: string, teeth = 8): string =>
  `<g class="spin">${span(teeth).map(i => `<rect x="${x - 3.5}" y="${y - r - 5}" width="7" height="8" fill="${f}" transform="rotate(${n((i * 360) / teeth)} ${x} ${y})"/>`).join('')}${C(x, y, r, f)}${C(x, y, r * 0.45, '#2a1a26')}</g>`
export const timeScene = (year: number, stop: string, today: string, isSolemn: boolean): Art => {
  const flap = (x: number, digit: string): string => R(x, 72, 34, 50, '#17110f', 'rx="5"') + R(x + 2, 74, 30, 46, '#2b211d', 'rx="4"') + T(x + 17, 109, 36, digit, '#ffdf9a', 'middle', SERIF) + R(x, 96, 34, 2, '#17110f')
  const ticket = R(20.6, 10.4, 6, 3.6, '#f6e3b0') + R(24.8, 10.4, 0.5, 3.6, '#b1843c')
  const says = nextStop(year, stop)

  return scene(
    214,
    R(0, 0, 340, 214, 'url(#wall)') + steps(20, 340, 40).map(x => R(x, 0, 2, 170, '#000', 'opacity=".14"')).join('') + R(0, 170, 340, 44, '#5b3a2a') + steps(0, 340, 34).map(x => R(x, 170, 2, 44, '#3f271c')).join('') +
      gear(76, 64, 17, '#a9773a') + gear(262, 62, 20, '#c08a44', 10) + gear(284, 96, 11, '#8f6230', 7) +
      R(84, 50, 172, 128, '#8a5a2c', 'rx="12"') + R(90, 56, 160, 116, '#b37d3f', 'rx="9"') + R(96, 64, 148, 66, '#5a371c', 'rx="6"') +
      [...String(Math.abs(year)).padStart(4, ' ').slice(-4)].map((digit, i) => flap(102 + i * 35, digit)).join('') +
      C(112, 150, 9, '#f4ead2') + R(111, 143, 2, 8, '#7a1f1f') + C(142, 150, 5, '#e2574c', 'class="glow"') + C(160, 150, 5, '#f6c445', 'class="glow"') + C(178, 150, 5, '#6fd09c', 'class="glow"') +
      R(194, 141, 46, 18, '#2a1a12', 'rx="3"') + T(217, 154, 11, year < 0 ? 'BC' : today, '#ffb454', 'middle') +
      R(262, 120, 5, 50, '#6b6f78') + C(264.5, 118, 7, '#e2574c') +
      figure('claude', 296, 194, { k: 2.9, hat: 'pilot', up: 'l', face: isSolemn ? 'busy' : 'done' }) + figure('pal', 46, 196, { k: 2.9, holds: ticket }) +
      (isSolemn ? '' : beside(88, 183, says, [74, 186])) + title('On this day', '#ffe6c2'),
    fade('wall', [[0, '#4a2f45'], [1, '#6d4258']]),
    '#6b4a5a',
  )
}

// ---- Word: painting the billboard. A line for each word that ships with the mod; one added later gets a line for any word.
export const CRITIC: Record<string, string> = {
  sincere: 'I mean it. Lovely.', palimpsest: 'You missed a spot.', sonder: 'Whoa. Everyone?', liminal: 'In or out?', petrichor: 'I can smell it.', quixotic: 'Windmills, again?',
  chiaroscuro: 'More shadow!', serendipity: 'Lucky find.', sprezzatura: 'Made it look easy.', ephemeral: 'Quick, take a photo!', gestalt: 'I see it now.', verisimilitude: 'Looks real to me.',
  apricity: 'Best part of winter.', desideratum: 'I want one.', tessellate: 'Mind the gaps.', sfumato: 'Is it meant to blur?', perspicacious: 'I saw that coming.', numinous: 'Goosebumps.',
  bricolage: 'So, like my garage.', equanimity: 'Breathe in. Nice.', pentimento: 'Is that old paint?', lacuna: 'You left a gap.', halcyon: 'Take me back.', susurrus: 'Shh. Listen.',
  redolent: 'Smells like paint.', tenebrous: 'Bit gloomy. I like it.', felicity: 'Happy little word.', vellichor: 'Old books. Yes.', concinnity: 'It all lines up.', laconic: 'Nice.',
}
const ANY_WORD = ['Ooh. Fancy.', 'Say it slower?', 'Using that today.', 'Big letters. Good.', 'I would read that.']
export const pickOf = (list: readonly string[], seed: number): string => list[((seed % list.length) + list.length) % list.length] ?? ''
export const criticOf = (word: string): string => CRITIC[word.toLowerCase()] ?? pickOf(ANY_WORD, word.length)
export const wordScene = (word: string, part: string): Art => {
  const says = criticOf(word)
  const brush = R(3.4, 7.2, 3, 1.2, '#8a5a30') + R(1.6, 6.8, 2, 2, '#fff3d0')

  return scene(
    236,
    R(0, 0, 340, 236, 'url(#n)') + stars(26, 336, 60, 8) + ([[0, 46, 20], [46, 30, 46], [250, 40, 34], [290, 50, 10]] as const).map(([x, w, h]) => R(x, 80 - h, w, 160 + h, '#141733')).join('') +
      ([[10, 72], [24, 84], [56, 44], [56, 60], [66, 52], [262, 56], [274, 70], [304, 82], [320, 78]] as const).map(([x, y]) => R(x, y, 4, 5, '#ffd36b', 'opacity=".7"')).join('') +
      R(40, 140, 8, 60, '#3a3f63') + R(196, 140, 8, 60, '#3a3f63') + R(12, 46, 316, 102, '#3a3f63', 'rx="6"') + R(18, 52, 304, 90, 'url(#bb)', 'rx="3"') +
      [70, 150, 230].map(x => R(x - 1.5, 30, 3, 14, '#6b7199') + P(`M${x - 11} 48l5-9h12l5 9z`, '#8c93bf') + P(`M${x - 9} 49h18l34 92h-86z`, '#ffe39a', 'opacity=".13" class="glow"')).join('') +
      T(32, 108, Math.min(47, 212 / (word.length * 0.5)), word, '#fff3d0', 'start', SERIF, 500) + T(34, 130, 12.5, part, '#b9bde6', 'start', SANS, 400) +
      R(0, 204, 340, 32, '#1a1c38') + R(0, 204, 340, 2, '#3b3f6e') +
      [262, 300].map(x => `<path d="M${x} 206L${x + (x < 280 ? 8 : -8)} 118" stroke="#c99a5b" stroke-width="4"/>`).join('') + span(5).map(i => R(264 + i * 1.1, 190 - i * 17, 36 - i * 2.2, 3.5, '#c99a5b')).join('') +
      figure('claude', 281, 122, { k: 2.3, hat: 'beret', up: 'l', holds: brush }) + figure('pal', 232, 212, { k: 2.7, up: 'r', face: 'oh' }) +
      beside(Math.max(8, Math.min(40, 197 - wide(says))), 170, says, [209, 190]),
    fade('n', [[0, '#0d0f26'], [1, '#33366b']]) + fade('bb', [[0, '#2c2550'], [1, '#1a1836']]),
    '#444a86',
  )
}

// ---- Quote: open mic. The room grows with the quotation.
export const micScene = (text: string, who: string, source: string): Art => {
  const [size, max, gap] = text.length <= 64 ? [22, 24, 30] : text.length <= 135 ? [18.5, 27, 25] : [15.5, 32, 21]
  const said = lines(`“${text.trim()}”`, max)
  const credit = lines(source, 38, 2)
  const at = 84 + (said.length - 1) * gap
  const end = at + 32 + credit.length * 18
  const down = Math.max(0, end - 186)
  const curtain = (from: number, side: 1 | -1): string => span(4).map(i => R(from + side * i * 13 - (side < 0 ? 13 : 0), 0, 13, 262 + down - i * 10, ['#8e1f31', '#a92a3e', '#741627'][i % 3] ?? '#8e1f31')).join('')

  return scene(
    322 + down,
    R(0, 0, 340, 322 + down, '#1c0d14') + P(`M170 -20L30 ${n(300 + down)}h280z`, '#ffe9b8', 'opacity=".16"') + P(`M170 -20L80 ${n(300 + down)}h180z`, '#ffe9b8', 'opacity=".13" class="glow"') +
      `<g transform="translate(0 ${n(down)})">` + R(0, 258, 340, 64, '#7c4a2b') + [270, 284, 300].map(y => R(0, y, 340, 1.5, '#5c341d')).join('') + `<ellipse cx="170" cy="284" rx="92" ry="15" fill="#ffe9b8" opacity=".32"/></g>` +
      curtain(0, 1) + curtain(340, -1) + steps(-2, 340, 43).map((x, i) => P(`M${x} 0h43v14a21.5 16 0 0 1-43 0z`, i % 2 === 0 ? '#a92a3e' : '#8e1f31')).join('') +
      said.map((line, i) => T(170, 84 + i * gap, size, line, '#fff4dc', 'middle', SERIF, 500)).join('') + T(170, at + 32, 14, cut(who, 34), '#ffcf87', 'middle') + credit.map((line, i) => T(170, at + 50 + i * 16, 12, line, '#d9b9a4', 'middle', SANS, 400)).join('') +
      `<g transform="translate(0 ${n(down)})">` + figure('claude', 160, 284, { k: 3.2, up: 'l' }) + R(203, 222, 3, 62, '#aab0ba') + R(194, 282, 21, 4, '#7d838e') +
      `<g transform="rotate(-18 204 220)">${R(198, 208, 13, 18, '#2b2f38', 'rx="6"')}${R(198, 214, 13, 2, '#8a919d')}</g>` +
      figure('pal', 284, 316, { k: 2.7, face: 'done', up: 'lr' }) + figure('claude', 52, 318, { k: 2.2, hat: 'beret', face: 'done', up: 'lr' }) + '</g>',
    '',
    '#7a3846',
  )
}

// ---- Calendar: the diner. The clock's hands stand at the next event, and the board says what it is.
export type Plate = 'meal' | 'coffee'
export const dinerSays = (name: string): { plate: Plate; says: string } => {
  if (isGrave(name) || /\b(doctor|dentist|clinic|vet\b|court|therapy|scan\b|biops)/i.test(name)) return { plate: 'coffee', says: '' }
  if (/\b(lunch|breakfast|brunch|dinner|supper|potluck)\b/i.test(name)) return { plate: 'meal', says: 'Usual table?' }
  if (/\b(holiday|vacation|day off|out of office|pto|birthday)\b/i.test(name)) return { plate: 'coffee', says: 'Pancakes?' }
  if (/\b(call|zoom|teams|phone|webinar)\b/i.test(name)) return { plate: 'coffee', says: 'Coffee and a call?' }

  return { plate: 'coffee', says: 'Coffee to go?' }
}
export const dinerScene = (next: { name: string; when: string; time: string; hour: number; minute: number } | null): Art => {
  const { plate, says } = next === null ? { plate: 'meal' as Plate, says: 'Quiet day. Pie?' } : dinerSays(next.name)
  const fork = R(21.8, 6.4, 0.7, 7, '#e6eaf0') + [20.9, 21.9, 22.9].map(x => R(x, 4.6, 0.5, 2.4, '#e6eaf0')).join('') + R(20.9, 6.4, 2.5, 0.6, '#e6eaf0')
  const hand = (deg: number, w: number, long: number, f: string): string => `<rect x="${n(54 - w / 2)}" y="${72 - long}" width="${w}" height="${long + 2}" fill="${f}" transform="rotate(${n(deg)} 54 72)"/>`
  const isShort = next !== null && next.name.length <= 8 && next.time.length <= 8
  const board =
    next === null
      ? T(216, 72, 12, 'Next', '#9fd6bf', 'middle', SANS, 500) + T(216, 94, 20, 'Nothing booked', '#fff8e2', 'middle', SERIF, 500)
      : isShort
        ? T(122, 62, 12, `Next, ${next.when}`, '#9fd6bf', 'start', SANS, 500) + T(122, 94, 30, next.time, '#fff8e2', 'start', SERIF, 500) + T(312, 94, next.name.length > 6 ? 15 : 17, next.name, '#ffd36b', 'end', SERIF)
        : T(122, 61, 12, `Next, ${next.when}, ${next.time}`, '#9fd6bf', 'start', SANS, 500) + lines(next.name, 21, 2).map((line, i, all) => T(122, (all.length === 1 ? 88 : 80) + i * 20, 18, line, '#fff8e2', 'start', SERIF, 500)).join('')
  const burger = R(207, 133, 26, 4, '#d9dce3') + R(211, 124, 18, 4, '#e9b75f') + R(210, 128, 20, 2.5, '#6fae4e') + R(211, 130.5, 18, 3, '#c9783a') + R(211, 120, 18, 5, '#d99a45', 'rx="2"')
  const cup = R(207, 133, 26, 4, '#d9dce3') + R(212, 120, 14, 13, '#fffaf0', 'rx="2"') + R(226, 123, 5, 2, '#fffaf0') + R(229, 123, 2, 7, '#fffaf0') + R(226, 128, 5, 2, '#fffaf0') + R(212, 120, 14, 3, '#6b4327')

  return scene(
    232,
    R(0, 0, 340, 232, '#2c6b68') + R(0, 0, 340, 232, 'url(#d)') + steps(0, 340, 10).map(x => R(x, 152, 10, 10, (x / 10) % 2 === 1 ? '#f4ead2' : '#23302f')).join('') +
      C(54, 72, 33, '#f4ead2') + C(54, 72, 29, '#fffaf0') + span(12).map(i => `<rect x="53" y="46" width="2" height="5" fill="#39312b" transform="rotate(${i * 30} 54 72)"/>`).join('') +
      hand(((next?.hour ?? 10) % 12) * 30 + (next?.minute ?? 10) / 2, 3, 17, '#39312b') + hand((next?.minute ?? 10) * 6, 1.8, 24, '#e2574c') + C(54, 72, 3, '#39312b') +
      R(106, 40, 220, 72, '#6b4327', 'rx="6"') + R(111, 45, 210, 62, '#22332e', 'rx="3"') + board +
      figure('claude', 188, 172, { k: 3, hat: 'chef', hasLegs: false, up: 'r' }) + (plate === 'meal' ? burger : cup) +
      R(0, 162, 340, 12, '#f4ead2') + R(0, 174, 340, 58, '#c8463f') + steps(16, 340, 24).map(x => R(x, 174, 3, 58, '#a9352f')).join('') + R(0, 174, 340, 3, '#d9dce3') +
      R(268, 212, 36, 7, '#2f3a44', 'rx="3"') + R(283, 218, 6, 14, '#aab0ba') + figure('pal', 286, 214, { k: 3, up: 'r', holds: plate === 'meal' ? fork : '', face: says === '' ? 'busy' : 'done' }) +
      (says === '' ? '' : beside(14, 122, says, [160, 142])) + title('Calendar', '#fff3d8', 28),
    fade('d', [[0, '#000', 0], [1, '#000', 0.33]]),
    '#3f7472',
  )
}
/** A tear-off page of the calendar: the day, its date, and the first thing on it. */
export const dayLeaf = (day: string, date: string, time: string, name: string, more: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 106 104" width="106" height="104"><rect x="1" y="5" width="104" height="98" rx="8" fill="#fffaf0"/><path d="M1 13a8 8 0 0 1 8-8h88a8 8 0 0 1 8 8v16H1z" fill="#e2574c"/>` +
  R(26, 0, 5, 12, '#8d979e', 'rx="2"') + R(75, 0, 5, 12, '#8d979e', 'rx="2"') + T(53, 23, 12.5, day, '#fff', 'middle') + T(53, 61, 27, date, '#39312b', 'middle', SERIF) + R(18, 69, 70, 1, '#dccfb4') +
  T(53, 82, 11, more > 0 ? `${time}  +${more}` : time, '#7a6c5c', 'middle', SANS, 500) + T(53, 96, 11.5, cut(name, 15), '#39312b', 'middle') + '</svg>'

// ---- Sky: on the roof. The moon is lit to its real phase.
export type Moon = { name: string; lit: number; toFull: number; toNew: number; phase: number }
export const moonArt = (phase: number, cx: number, cy: number, r: number): string => {
  const k = (1 - Math.cos(2 * Math.PI * phase)) / 2
  const lit = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${n(r * Math.abs(1 - 2 * k))} ${r} 0 0 ${k < 0.5 ? 0 : 1} ${cx} ${cy - r} Z`
  const flip = phase < 0.5 ? '' : ` transform="translate(${2 * cx} 0) scale(-1 1)"`

  return (
    `<radialGradient id="halo"><stop offset=".55" stop-color="#f3ecd8" stop-opacity=".22"/><stop offset="1" stop-color="#f3ecd8" stop-opacity="0"/></radialGradient><clipPath id="lit"><path d="${lit}"${flip}/></clipPath>` +
    C(cx, cy, r + 46, 'url(#halo)', `opacity="${(0.25 + 0.75 * k).toFixed(2)}"`) + C(cx, cy, r, '#232b52', 'stroke="#39416f"') + `<path d="${lit}"${flip} fill="#f3ecd8"/>` +
    `<g clip-path="url(#lit)" fill="#8b8676" opacity=".2"><ellipse cx="${cx - 20}" cy="${cy - 24}" rx="20" ry="15"/><ellipse cx="${cx + 18}" cy="${cy - 6}" rx="13" ry="18"/><ellipse cx="${cx - 8}" cy="${cy + 26}" rx="22" ry="12"/><circle cx="${cx + 34}" cy="${cy + 30}" r="7"/></g>`
  )
}
export const roofScene = (m: Moon): Art => {
  const says = m.lit <= 3 ? 'Where did it go?' : m.lit >= 97 ? 'Look at that thing!' : 'Best seat in town.'
  const towers = [[0, 30, 40], [30, 22, 62], [52, 34, 34], [86, 16, 78], [150, 38, 46], [188, 26, 66], [214, 44, 30], [258, 24, 58], [282, 58, 38]] as const
  const lamps = [[6, 232, 0], [16, 240, 1], [36, 212, 0], [42, 226, 2], [62, 238, 0], [91, 196, 1], [95, 212, 0], [160, 226, 2], [174, 236, 0], [196, 206, 0], [204, 222, 1], [226, 242, 0], [264, 214, 2], [270, 232, 0], [296, 234, 1], [322, 240, 0]] as const

  return scene(
    344,
    R(0, 0, 340, 344, 'url(#k)') + stars(50, 336, 200, 5) + moonArt(m.phase, 184, 122, 84) + towers.map(([x, w, h]) => R(x, 262 - h, w, h + 20, '#10132e')).join('') + P('M108 270l26-44 26 44z', '#191d42') + R(132, 226, 4, 4, '#ffe27a', 'class="glow"') +
      R(240, 176, 5, 90, '#10132e') + P('M232 186h21l-5-10h-11z', '#1a1e44') + R(241.5, 158, 2, 20, '#10132e') + R(240.5, 156, 4, 4, '#ff6b6b', 'class="tw"') + lamps.map(([x, y, i]) => R(x, y, 3, 4, ['#ffd36b', '#ff8fc6', '#7fd4ee'][i] ?? '#ffd36b', 'opacity=".85"')).join('') +
      R(0, 272, 340, 72, '#3a2c3f') + R(0, 268, 340, 7, '#5d4660') + span(6).flatMap(row => steps(-9, 340, 18).map(x => R(x + (row % 2 === 1 ? 9 : 0), 276 + row * 11, 16, 9, '#443449'))).join('') +
      `<g transform="rotate(-34 128 292)">${R(112, 286, 52, 12, '#d9dce3', 'rx="3"')}${R(158, 283, 12, 18, '#9aa3b5', 'rx="3"')}${R(104, 288, 10, 8, '#6b7199')}</g><path d="M136 296l-12 36M136 296l12 36M136 296v36" stroke="#8a6a4a" stroke-width="3.5"/>` +
      figure('claude', 82, 334, { k: 2.9, hat: 'scout' }) + P('M222 330l12-34h52l-8 20h-44l-6 14z', '#e2574c') + R(228, 326, 4, 12, '#aab0ba') + R(272, 316, 4, 22, '#aab0ba') + figure('pal', 254, 322, { k: 2.8, face: m.lit <= 3 ? 'oh' : 'done' }) +
      above(330 - wide(says), 238, says, [256, 268]) + title('Sky tonight', '#eef0ff', 30),
    fade('k', [[0, '#0b0e2a'], [0.75, '#3a2f6b'], [1, '#7a4a7a']]),
    '#3a4274',
  )
}
export const sunScene = (rise: string, set: string, daylight: string): Art =>
  scene(
    152,
    R(0, 0, 340, 152, 'url(#dw)') + '<path d="M36 118a134 72 0 0 1 268 0" fill="none" stroke="#ffe0a3" stroke-width="2" stroke-dasharray="3 6"/>' + R(0, 118, 340, 34, '#5a3350') + P('M0 118l40-16 46 16 50-22 60 22 54-12 90 12z', '#7c4560') +
      C(214, 50, 28, '#ffd36b', 'opacity=".28" class="glow"') + C(214, 50, 16, '#ffd36b') + figure('claude', 214, 37, { k: 1.35, hat: 'shades' }) + C(36, 118, 5, '#ffd36b') + C(304, 118, 5, '#ff8f6b') +
      T(36, 142, 13, rise, '#fff', 'middle') + T(304, 142, 13, set, '#fff', 'middle') + T(170, 142, 12, daylight, '#f3cfd8', 'middle', SANS, 500),
    fade('dw', [[0, '#4f7fb8'], [1, '#f0a37c']]),
    '#3a4274',
  )

// ---- Themes: the gallery. The canvas on the easel is the theme that is on; the picture on the wall is another of ours.
export const galleryScene = (canvas: string, wall: string, turn: number): Art => {
  const palette = '<ellipse cx="23.6" cy="13.4" rx="3.4" ry="2.4" fill="#d8b07a"/>' + R(21.6, 12.4, 1.1, 1.1, '#e2574c') + R(23.2, 11.8, 1.1, 1.1, '#5a9fe8') + R(24.8, 12.8, 1.1, 1.1, '#f6c445') + R(22.8, 14.2, 1.1, 1.1, '#6fd09c')

  return scene(
    232,
    R(0, 0, 340, 232, '#5b3a63') + R(0, 0, 340, 232, 'url(#gw)') + R(0, 180, 340, 6, '#c99a5b') + R(0, 186, 340, 46, '#7a4f38') + steps(-10, 350, 52).map(x => P(`M${x} 186h26l-10 46h-30z`, '#6a4330')).join('') +
      R(20, 44, 112, 76, '#d9a94e', 'rx="3"') + (wall === '' ? R(26, 50, 100, 64, '#1c1220') : photo(wall, 26, 50, 100, 64)) + R(58, 34, 36, 5, '#d9a94e') + P('M58 39h36l22 80H36z', '#ffe9b0', 'opacity=".14"') +
      '<path d="M196 112l-16 92M272 112l16 92M234 104v96" stroke="#8a5a30" stroke-width="5"/>' + R(178, 42, 112, 82, '#fffaf0') + (canvas === '' ? '' : photo(canvas, 182, 46, 104, 74)) + R(172, 124, 124, 6, '#a87038') +
      figure('claude', 306, 212, { k: 2.9, hat: 'beret', holds: R(3.2, 8.6, 3.4, 1, '#8a5a30') + R(1.6, 8.2, 1.8, 1.8, '#ff8fc6'), up: 'l' }) + figure('pal', 74, 214, { k: 3, holds: palette }) +
      above(92, 142, pickOf(['More neon.', 'Ooh. Shiny.', 'More pink?', 'Hang it up!'], turn), [96, 166]) + title('The gallery', '#ffe6f4', 28),
    fade('gw', [[0, '#000', 0], [1, '#1a0a22', 0.6]]),
    '#6d4a74',
  )
}
/** A theme's picture in a gold frame; the one that is on has its lamp lit. */
export const framed = (thumb: string, isOn: boolean): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 106" width="150" height="106">` + R(0, 4, 150, 102, isOn ? '#ffd46b' : '#d9a94e', 'rx="3"') + R(3, 7, 144, 96, isOn ? '#e0a02c' : '#a87a2c', 'rx="2"') + R(6, 10, 138, 90, '#1c1220') + photo(thumb, 8, 12, 134, 86) +
  R(55, 0, 40, 5, isOn ? '#fff3c4' : '#f0cf85', 'rx="2"') + P('M55 5h40l30 60H25z', '#fff', `opacity="${isOn ? 0.2 : 0.07}"`) + '</svg>'

// ---- Sky: the weather. The two of them stand by a sign with the temperature, dressed for the day.
export const cloud = (x: number, y: number, k: number, color: string, o = ''): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})"${o === '' ? '' : ` ${o}`}>${C(-14, 0, 10, color)}${C(0, -7, 14, color)}${C(15, -1, 11, color)}${R(-24, -1, 50, 11, color, 'rx="5.5"')}</g>`
export const SKIES: Record<Kind, readonly [string, string]> = {
  clear: ['#3b8bd0', '#bfe1ee'], partly: ['#4a90cb', '#c6dfe9'], cloudy: ['#6f7f92', '#bcc5cd'], fog: ['#949ca5', '#d3d5d4'], rain: ['#465468', '#8b99a8'], snow: ['#8395ad', '#dbe4ee'], storm: ['#262b3f', '#5d6279'], windy: ['#a98456', '#ead3a6'],
}
/** The temperatures are in Fahrenheit; `isMetric` shows them in Celsius. */
export type Now = { isMetric?: boolean; temp: number; feels: number; word: string; kind: Kind; isDay: boolean; says: string; phase: number; place: string }
export const weatherScene = (w: Now): Art => {
  const { kind, isDay, feels } = w
  const isWet = kind === 'rain' || kind === 'storm'
  const isDull = isWet || kind === 'cloudy' || kind === 'fog' || kind === 'snow'
  const isCold = feels <= 45 || kind === 'snow'
  const [top, low] = isDay ? SKIES[kind] : isDull ? ['#1a2036', '#434b66'] : kind === 'windy' ? ['#241d2e', '#5b4a4c'] : ['#0b0e2a', '#43357a']
  const roll = dice(41)
  const band = (x: number, y: number, wd: number): string => R(x, y, wd, 16, '#f1f1ef', `rx="8" opacity="${isDay ? 0.42 : 0.2}"`)
  const gray = isDay ? (isWet ? '#75839a' : '#eef2f6') : '#59637f'
  const light = kind === 'cloudy' || isWet || kind === 'fog' || kind === 'snow' ? '' : isDay ? C(286, 42, 32, '#ffe27a', 'opacity=".3" class="glow"') + C(286, 42, 20, '#ffd84d') : moonArt(w.phase, 286, 42, 19)
  const clouds = kind === 'clear' ? '' : kind === 'partly' ? cloud(258, 54, 0.95, gray) + cloud(206, 26, 0.5, gray, 'opacity=".8"') : kind === 'windy' ? '' : cloud(204, 38, 1.05, gray, 'opacity=".85"') + cloud(270, 32, 1.3, gray) + cloud(322, 48, 0.9, gray, 'opacity=".9"')
  const falls = isWet || kind === 'snow'
    ? span(34).map(() => {
        const [x, y, late] = [roll(4, 336), roll(66, 196), roll(0, 2.4)]
        const style = `class="fall" style="animation-delay:-${late.toFixed(1)}s"`

        return kind === 'snow' ? C(x, y, 2, '#fff', `opacity=".9" ${style}`) : R(x, y, 1.6, 9, '#bfe0f5', `opacity=".75" ${style}`)
      }).join('')
    : ''
  const gusts = kind !== 'windy' ? '' : ['M176 34h54q12 0 12-9t-10-7', 'M182 48h62q12 0 12 9t-10 7', 'M8 176h54q10 0 10-8'].map(d => `<path d="${d}" fill="none" stroke="#fff4dc" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`).join('') + `<g class="spin">${C(91, 190, 9, 'none', 'stroke="#8a6334" stroke-width="2"')}<path d="M83 186q8 8 16 6M86 197q4-10 12-13M84 192q9-6 14 4" fill="none" stroke="#8a6334" stroke-width="1.6"/></g>`
  // the sign: a pole, a board with a row of bulbs, the figures in it
  const bulbs = [...span(11).flatMap(i => [[24 + i * 13.4, 49], [24 + i * 13.4, 137]]), ...span(5).flatMap(i => [[21, 64 + i * 14.6], [161, 64 + i * 14.6]])].map(([x = 0, y = 0], i) => C(x, y, 2.1, i % 2 === 0 ? '#ffe27a' : '#fff3c4', i % 3 === 0 ? 'class="tw"' : '')).join('')
  const sign = R(58, 140, 7, 60, '#6d7480') + R(117, 140, 7, 60, '#6d7480') + R(15, 43, 152, 100, '#a8324a', 'rx="12"') + R(27, 55, 128, 76, '#1e0f1c', 'rx="6"') + bulbs + T(93, 95, 40, `${shown(w.temp, w.isMetric)}°`, '#ffe27a', 'middle', SERIF) + T(91, 112, w.word.length > 15 ? 11 : 12.5, w.word, '#fff', 'middle') + T(91, 126, 10.5, `feels like ${shown(feels, w.isMetric)}°`, '#d8b9c4', 'middle', SANS, 500)
  const scarf = (color: string): string => R(7.8, 15.6, 12.4, 1.8, color) + R(16.4, 16.8, 2.2, 3.2, color)
  const lean = kind === 'windy' ? -9 : 0
  const isHot = feels >= 84 && !isDull
  const claude = figure('claude', 212, 198, { k: 2.9, hat: isHot && isDay ? 'shades' : isCold ? 'cap' : 'lead', tilt: lean, face: kind === 'fog' ? 'oh' : 'busy', up: isWet ? 'r' : '', holds: isWet ? R(21.2, -4, 0.9, 16, '#5b4636') + P('M8 -3.6a13.6 9.6 0 0 1 27.2 0z', '#f2c14e') + P('M17 -3.6a4.6 9.6 0 0 1 9.2 0z', '#e2574c') : isCold ? scarf('#e2574c') : '' })
  const pal = figure('pal', 288, 198, { k: 2.9, tilt: lean, face: kind === 'storm' || kind === 'snow' ? 'oh' : isCold ? 'busy' : 'done', up: kind === 'rain' || kind === 'snow' ? 'lr' : isHot ? 'r' : '', holds: isHot ? R(21.6, 8.6, 0.7, 3, '#e8d3a0') + R(20.4, 4, 3.2, 5.2, '#ff8fb0', 'rx="1.4"') : isCold ? scarf('#c3cacf') : '' })

  return scene(
    214,
    R(0, 0, 340, 214, 'url(#wx)') + (isDay || isDull ? '' : stars(34, 336, 120, 9)) + light + clouds + (kind === 'storm' ? P('M212 48l-12 26h10l-8 24 24-32h-11l9-18z', '#ffe27a', 'class="glow"') : '') +
      P('M0 170l36-26 30 10 44-30 40 22 36-16 48 28 42-22 64 26v52H0z', isDay ? (isDull ? '#6d7f7a' : '#6f9a72') : '#2a2346') + P('M0 184l60-16 70 12 80-18 60 14 70-10v50H0z', isDay ? (isDull ? '#586b66' : '#4c7a58') : '#1f1a37') + R(0, 190, 340, 24, isDay ? (kind === 'snow' ? '#e9eef4' : isDull ? '#a98f73' : '#dcb27a') : '#3b3050') +
      (kind === 'fog' ? band(120, 112, 240) + band(-20, 146, 260) + band(150, 166, 220) : '') + falls + sign + gusts + claude + pal + (kind === 'fog' ? band(130, 188, 230) + band(-20, 196, 190) : '') +
      (w.says === '' ? '' : above(334 - wide(w.says), 72, w.says, [289, 132])) + title(w.place, '#fff'),
    fade('wx', [[0, top], [1, low]]),
    '#3a4274',
  )
}
/** A small sign for one hour or one day, about 26 across, round (x, y). */
const mini = (kind: Kind, isDay: boolean, x: number, y: number, isLight: boolean): string => {
  const gray = isLight ? '#8a97a9' : '#c9d3e2'
  const line = (d: string, color: string, wd = 1.8): string => `<path d="${d}" stroke="${color}" stroke-width="${wd}" stroke-linecap="round" fill="none"/>`
  const gold = isLight ? '#d98a00' : '#ffd84d'
  const sun = (cx: number, cy: number, r: number): string => C(cx, cy, r, gold) + span(8).map(i => { const [a, b] = [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]; return line(`M${n(cx + a * (r + 2.4))} ${n(cy + b * (r + 2.4))}L${n(cx + a * (r + 4.6))} ${n(cy + b * (r + 4.6))}`, gold, 1.6) }).join('')
  const moon = (cx: number, cy: number, r: number): string => P(`M${n(cx + r * 0.35)} ${n(cy - r)}a${r} ${r} 0 1 0 ${n(r * 0.75)} ${n(r * 1.5)}a${n(r * 0.86)} ${n(r * 0.86)} 0 0 1 -${n(r * 0.75)} -${n(r * 1.5)}z`, isLight ? '#5b66a8' : '#f2ecd2')
  const lit = isDay ? sun : moon
  const puff = (dy = 0): string => cloud(x, y + dy, 0.5, gray)
  if (kind === 'clear') return lit(x, y, isDay ? 6 : 8)
  if (kind === 'partly') return lit(x + 6, y - 4, isDay ? 4.6 : 6) + cloud(x - 2, y + 3, 0.46, gray)
  if (kind === 'fog') return [-5, 0, 5].map((dy, i) => line(`M${x - 10 + i * 2} ${y + dy}h18`, gray, 2.2)).join('')
  if (kind === 'windy') return line(`M${x - 11} ${y - 3}h14q5 0 5-4t-4-3`, gray, 2) + line(`M${x - 9} ${y + 3}h17q5 0 5 4t-4 3`, gray, 2)
  if (kind === 'rain') return puff(-3) + [-6, 0, 6].map(dx => line(`M${x + dx} ${y + 6}l-1.6 5`, isLight ? '#2f7fc4' : '#7fc4ff')).join('')
  if (kind === 'snow') return puff(-3) + [-6, 0, 6].map((dx, i) => C(x + dx, y + (i === 1 ? 10 : 7), 1.6, isLight ? '#6f93bd' : '#fff')).join('')
  if (kind === 'storm') return puff(-3) + P(`M${x + 2} ${y + 2}l-6 7h4l-2 6 7-8h-4l3-5z`, gold)

  return puff()
}
export type Slot = { name: string; kind: Kind; isDay: boolean; temp: number; rain: number }
const BLUE = (isLight: boolean): string => (isLight ? '#1f6db0' : '#8fcbff')
export const hoursArt = (list: readonly Slot[], isLight: boolean, isMetric = false): Art => {
  const wd = 314 / Math.max(1, list.length)
  const hasRain = list.some(s => s.rain >= 15)
  const h = hasRain ? 86 : 72

  return {
    height: h,
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 314 ${h}" width="314" height="${h}">${list.map((s, i) => { const x = wd * (i + 0.5); return T(x, 12, 11.5, s.name, isLight ? '#6a6258' : '#b9b2ab', 'middle', SANS, 500) + mini(s.kind, s.isDay, x, 34, isLight) + T(x + 2, 66, 14.5, `${shown(s.temp, isMetric)}°`, isLight ? '#2a2620' : '#f1eee8', 'middle') + (s.rain >= 15 ? T(x, 82, 11, `${Math.round(s.rain)}%`, BLUE(isLight), 'middle') : '') }).join('')}</svg>`,
  }
}
const heat = (t: number): string => (t <= 35 ? '#7fb4f0' : t <= 50 ? '#74c9d8' : t <= 65 ? '#8fd08a' : t <= 80 ? '#f2cf5b' : t <= 95 ? '#f59a4a' : '#e8574c')
export const daysArt = (days: readonly { name: string; kind: Kind; hi: number; lo: number; rain: number }[], isLight: boolean, isMetric = false): Art => {
  const low = Math.min(...days.map(d => d.lo))
  const wideness = Math.max(1, Math.max(...days.map(d => d.hi)) - low)
  const h = days.length * 28
  const [ink, dim] = isLight ? ['#2a2620', '#6a6258'] : ['#f1eee8', '#b9b2ab']
  const at = (t: number): number => 186 + ((t - low) / wideness) * 88

  return {
    height: h,
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 314 ${h}" width="314" height="${h}"><defs>${days.map((d, i) => `<linearGradient id="d${i}"><stop offset="0" stop-color="${heat(d.lo)}"/><stop offset="1" stop-color="${heat(d.hi)}"/></linearGradient>`).join('')}</defs>` +
      days.map((d, i) => { const y = i * 28 + 14; return T(0, y + 4.5, 13, d.name, ink) + mini(d.kind, true, 95, y, isLight) + (d.rain >= 15 ? T(114, y + 4, 11, `${Math.round(d.rain)}%`, BLUE(isLight)) : '') + T(176, y + 4.5, 13, `${shown(d.lo, isMetric)}°`, dim, 'end') + R(186, y - 3, 88, 6, isLight ? '#00000014' : '#ffffff1c', 'rx="3"') + R(at(d.lo), y - 3, Math.max(6, at(d.hi) - at(d.lo)), 6, `url(#d${i})`, 'rx="3"') + T(314, y + 4.5, 13, `${shown(d.hi, isMetric)}°`, ink, 'end') }).join('') + '</svg>',
  }
}
