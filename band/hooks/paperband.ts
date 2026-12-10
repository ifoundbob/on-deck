// Shared with the Deck (hooks/paper.ts): the band draws the strip, the Deck the sheet.
// Pressed Paper: a simple textured background with some subtle motion. One ink, a few steps of it: a sheet of
// handmade paper behind the chat, its fibres raised and lit softly from
// the top left, and the shadows of leaves from a branch outside the window lying across it, swaying a little. A patch of
// sunlight drifts slowly over the sheet.
// - busy (Claude at work): a breeze, and the leaf shadows stir;
// - waiting (the next word is yours): the sunlight warms and breathes in the lower corner;
// - trouble (a tool failing): a cloud passes and the light dims;
// - party (a win): the jackpot show. Two bursts of paper confetti fly up from the lower corners and flutter down, then
//   pressed petals drift down across the sheet; in the ink's tones, with white and a little gold leaf.
// The motion is slow and small throughout, and stops for reduced motion.

// The inks run round the spectrum, and three quiet ones after; every ink
// comes in ten shades, 1 the softest wash to 10 the richest.
export const INKS = ['red', 'orange', 'gold', 'green', 'teal', 'blue', 'violet', 'pink', 'sage', 'slate', 'sand'] as const
export type Ink = (typeof INKS)[number]
export const SHADES = 10
export type SheetMood = { ink: Ink; shade: number; busy: boolean; waiting: boolean; trouble: boolean; party: boolean; still: boolean; now: number; partyAt?: number }

type Hex = `#${string}`
export type Paint = { deep: Hex; mid: Hex; paper: Hex; light: Hex }
// The app's own colours in the ink: three surfaces, three text tones, the accent and your message bubble.
export type Chrome = { s0: Hex; s1: Hex; s2: Hex; t0: Hex; t1: Hex; t2: Hex; accent: Hex; bubble: Hex }

const hsl = (h: number, s: number, l: number): Hex => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const f = (n: number): string => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(v * 255).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
const shadeT = (shade: number): number => (Math.max(1, Math.min(SHADES, Math.round(shade))) - 1) / (SHADES - 1)

// Each ink: its hue, how strong its colour is (the quiet ones far less), and how much darker its accent must sit to read
// on a light card (yellows and greens are bright for their lightness).
const HUES: Readonly<Record<Ink, { h: number; sat: number; dim: number }>> = {
  red: { h: 356, sat: 1, dim: 0 },
  orange: { h: 22, sat: 1, dim: 6 },
  gold: { h: 44, sat: 1, dim: 16 },
  green: { h: 128, sat: 0.7, dim: 12 },
  teal: { h: 174, sat: 0.75, dim: 12 },
  blue: { h: 212, sat: 0.9, dim: 2 },
  violet: { h: 268, sat: 0.8, dim: 0 },
  pink: { h: 336, sat: 1, dim: 0 },
  sage: { h: 110, sat: 0.28, dim: 8 },
  slate: { h: 215, sat: 0.3, dim: 4 },
  sand: { h: 34, sat: 0.42, dim: 6 },
}
// The paper from a near-white wash down to the ink's richest as the shade rises; deep is its shadow, mid its middle.
export function paintOf(ink: Ink, shade: number): Paint {
  const { h, sat } = HUES[ink] ?? HUES.pink
  const t = shadeT(shade)
  return {
    paper: hsl(h, sat * lerp(78, 82, t), lerp(96, 70, t)),
    mid: hsl(h, sat * lerp(70, 72, t), lerp(84, 56, t)),
    deep: hsl(h - 2, sat * lerp(48, 62, t), lerp(42, 26, t)),
    light: '#fff6f2',
  }
}
// The app follows the shade too, but more gently than the paper, so the words always sit on a light card.
export function chromeOf(ink: Ink, shade: number): Chrome {
  const { h, sat, dim } = HUES[ink] ?? HUES.pink
  const t = shadeT(shade)
  return {
    s0: hsl(h, sat * lerp(66, 74, t), lerp(91, 80, t)),
    s1: hsl(h, sat * lerp(72, 78, t), lerp(95, 87, t)),
    s2: hsl(h, sat * lerp(80, 82, t), lerp(98, 93, t)),
    t0: hsl(h - 2, sat * 55, 14),
    t1: hsl(h - 2, sat * 40, 26),
    t2: hsl(h - 2, sat * 30, 36),
    accent: hsl(h, sat * lerp(62, 78, t), lerp(46, 40, t) - dim),
    bubble: hsl(h, sat * lerp(70, 76, t), lerp(87, 76, t)),
  }
}

const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${((((now / 1000 + shift) % period) + period) % period).toFixed(1)}s`

// The paper: the ink's sheet, its fibres lifted by a low light, a fine grain over it, and the edges a shade deeper.
function paper(id: string, c: Paint): { defs: string; body: string } {
  const defs =
    `<filter id="${id}-fibre" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    '<feTurbulence type="fractalNoise" baseFrequency=".008 .011" numOctaves="4" seed="11" result="n"/>' +
    '<feDiffuseLighting in="n" surfaceScale="4" diffuseConstant="1.1" lighting-color="#ffffff"><feDistantLight azimuth="225" elevation="55"/></feDiffuseLighting></filter>' +
    `<filter id="${id}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/>` +
    '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.1"/></filter>' +
    `<radialGradient id="${id}-edge" cx="50%" cy="45%" r="75%"><stop offset=".55" stop-color="${c.deep}" stop-opacity="0"/><stop offset="1" stop-color="${c.deep}" stop-opacity=".16"/></radialGradient>`
  const body =
    `<rect width="100%" height="100%" fill="${c.paper}"/>` +
    `<rect width="100%" height="100%" filter="url(#${id}-fibre)" opacity=".9" style="mix-blend-mode:soft-light"/>` +
    `<rect width="100%" height="100%" filter="url(#${id}-grain)" opacity=".15" style="mix-blend-mode:multiply"/>` +
    `<rect width="100%" height="100%" fill="url(#${id}-edge)"/>`
  return { defs, body }
}

// One leaf shadow: a soft-edged leaf, its fill fading out at the rim, as a shadow does out of focus.
const LEAF = 'M0 0C9 -8 26 -9 38 0C26 9 9 8 0 0Z'

// The branch outside the window: two sprays of leaves coming in from the top right, each on its own slow sway.
function shadows(id: string, mood: SheetMood): string {
  const pick = random(4021)
  const stir = mood.busy ? 1 : 0
  let out = ''
  const sprays: readonly { x: number; y: number; a: number; n: number }[] = [
    { x: 1640, y: -30, a: 148, n: 15 },
    { x: 1660, y: 210, a: 172, n: 11 },
    { x: 1240, y: -60, a: 118, n: 9 },
  ]
  sprays.forEach((s, i) => {
    let leaves = ''
    const len = 260 + s.n * 16
    // the twig, faint
    leaves += `<path d="M0 0Q${T(len * 0.5)} ${T(-18)} ${T(len)} ${T(10)}" fill="none" stroke="url(#${id}-twig)" stroke-width="5" stroke-linecap="round"/>`
    for (let k = 0; k < s.n; k++) {
      const t = (k + 0.6) / s.n
      const x = len * t
      const y = -18 * 4 * t * (1 - t) + 10 * t
      const side = k % 2 === 0 ? -1 : 1
      const ang = side * (35 + pick() * 30)
      const size = 1.5 + pick() * 0.9 - t * 0.4
      const sway = 5 + pick() * 4
      leaves += `<g transform="translate(${T(x)} ${T(y)})"><g class="${id}-leaf" style="animation-duration:${T(sway * (stir ? 0.35 : 1))}s;animation-delay:${into(mood.now, sway, pick() * sway)}">` +
        `<path d="${LEAF}" transform="rotate(${T(ang)}) scale(${T(size)})" fill="url(#${id}-leafy)"/></g></g>`
    }
    const swing = 11 + i * 3
    out += `<g transform="translate(${s.x} ${s.y}) rotate(${s.a})"><g class="${id}-sway${stir ? ` ${id}-stir` : ''}" style="animation-duration:${T(swing * (stir ? 0.3 : 1))}s;animation-delay:${into(mood.now, swing, i * 3)}">${leaves}</g></g>`
  })
  return out
}

// The jackpot show, timed from the win: a redraw part way through picks up where the show is, never starts it again.
const GOLD = ['#e9c46a', '#c9963a'] as const
const SLIP = 'M-8 -5H8V5H-8Z'
const DOT = 'M0 -5A5 5 0 1 1 0 5A5 5 0 1 1 0 -5Z'
const CURL = 'M-10 -2C-5 -7 0 3 5 -2S12 -3 12 -3L10 2C8 2 6 6 1 2S-6 3 -12 3Z'
const PETAL = 'M0 -11C8 -11 13 -3 10 4Q5 11 0 8Q-5 11 -10 4C-13 -3 -8 -11 0 -11Z'
function jackpot(id: string, c: Paint, now: number, at: number): { css: string; svg: string } {
  const pick = random(Math.floor(at / 1000) % 100000 + 17)
  const since = Math.max(0, (now - at) / 1000)
  const tones = [c.deep, c.mid, c.light, c.deep, '#ffffff', c.mid, GOLD[0], c.deep, GOLD[1]]
  const when = (delay: number): string => `${(delay - since).toFixed(2)}s`
  // each shape is drawn once and used by every piece; a piece's size goes on its arc's group, the arc divided by it
  let out = `<defs>${[SLIP, DOT, CURL, PETAL].map((d, k) => `<path id="${id}-q${k}" d="${d}" stroke="${c.deep}" stroke-opacity=".28" stroke-width=".6"/>`).join('')}</defs>`
  // two bursts, from the lower left and then the lower right
  for (const [side, x0, start] of [[1, 120, 0], [-1, 1480, 0.9]] as const) {
    for (let k = 0; k < 90; k++) {
      const shape = [0, 0, 1, 2, 0][k % 5] ?? 0
      const size = 1.6 + pick() * 1.4
      const ax = (side * (120 + pick() * 1000)) / size
      const ay = -(380 + pick() * 600) / size
      const fx = ax * (1.15 + pick() * 0.5)
      const fill = tones[Math.floor(pick() * tones.length)] ?? c.deep
      out += `<g transform="translate(${x0} 1010) scale(${T(size)})"><g class="${id}-jk" style="--ax:${T(ax)}px;--ay:${T(ay)}px;--fx:${T(fx)}px;--y:${T(120 / size)}px;animation-duration:${T(5.5 + pick() * 3)}s;animation-delay:${when(start + pick() * 0.35)}">` +
        `<use href="#${id}-q${shape}" class="${id}-flip" fill="${fill}" style="animation-duration:${T(0.5 + pick() * 0.9)}s"/></g></g>`
    }
  }
  // then pressed petals drift down over the whole sheet
  for (let k = 0; k < 40; k++) {
    const size = 1.4 + pick() * 1.1
    const fill = [c.deep, c.mid, '#ffffff', c.deep][k % 4] ?? c.deep
    out += `<g transform="translate(${T(pick() * 1600)} -30) scale(${T(size)})"><g class="${id}-pt" style="--dx:${T(((pick() - 0.5) * 260) / size)}px;--y:${T(1080 / size)}px;animation-duration:${T(5 + pick() * 2)}s;animation-delay:${when(1.5 + pick() * 2)}">` +
      `<use href="#${id}-q3" class="${id}-turn" fill="${fill}" style="animation-duration:${T(1.6 + pick() * 1.6)}s"/></g></g>`
  }
  const css =
    `.${id}-jk{animation:${id}-jk 7s linear both}@keyframes ${id}-jk{0%{transform:translate(0,0);opacity:1;animation-timing-function:cubic-bezier(.15,.7,.35,1)}16%{transform:translate(var(--ax),var(--ay));animation-timing-function:cubic-bezier(.4,0,.9,.6)}92%{opacity:1}100%{transform:translate(var(--fx),var(--y));opacity:0}}` +
    `.${id}-flip{animation:${id}-flip .8s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}@keyframes ${id}-flip{from{transform:rotate(-40deg) scaleX(1)}to{transform:rotate(50deg) scaleX(.15)}}` +
    `.${id}-pt{animation:${id}-pt 8s linear both;opacity:0}@keyframes ${id}-pt{0%{transform:translate(0,0);opacity:0}8%{opacity:1}85%{opacity:1}100%{transform:translate(var(--dx),var(--y));opacity:0}}` +
    `.${id}-turn{animation:${id}-turn 3s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}@keyframes ${id}-turn{from{transform:rotate(-50deg) scale(1,.5)}to{transform:rotate(60deg) scale(.6,1)}}`
  // the show stands over the window's own shape, its corners on the window's corners
  return { css, svg: `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" overflow="visible">${out}</svg>` }
}

export function paperSheet(mood: SheetMood): { svg: string; alt: string } {
  const c = paintOf(mood.ink, mood.shade)
  const id = 'pa'
  const { defs, body } = paper(id, c)
  const pick = random(733)
  // the sunlight: a soft slanted window of light crossing the sheet over ten minutes and back
  const cross = 600
  const sun =
    `<g class="${id}-sun" style="animation-delay:${into(mood.now, cross * 2)}"><g transform="skewX(-18)">` +
    `<rect x="560" y="-80" width="520" height="1160" fill="url(#${id}-beam)" style="mix-blend-mode:soft-light"/></g></g>`
  // waiting: the light pools warm in the lower right and breathes
  const glow = mood.waiting
    ? `<ellipse class="${id}-breathe" cx="1380" cy="880" rx="420" ry="260" fill="url(#${id}-pool)" style="mix-blend-mode:soft-light"/>`
    : ''
  // trouble: a cloud's shadow over all of it
  const cloud = mood.trouble ? `<rect class="${id}-cloud" x="-200" y="-200" width="2000" height="1400" fill="${c.deep}"/>` : ''
  const show = mood.party ? jackpot(id, c, mood.now, mood.partyAt ?? mood.now) : { css: '', svg: '' }
  const style = '<style>' +
    `.${id}-sun{animation:${id}-sun ${cross}s ease-in-out infinite alternate}@keyframes ${id}-sun{from{transform:translateX(-700px)}to{transform:translateX(900px)}}` +
    `.${id}-sway{animation:${id}-sway 12s ease-in-out infinite alternate;transform-origin:0 0}@keyframes ${id}-sway{from{transform:rotate(-1.6deg)}to{transform:rotate(1.8deg)}}` +
    `.${id}-stir{animation-name:${id}-stir}@keyframes ${id}-stir{from{transform:rotate(-4deg) translate(0,-6px)}to{transform:rotate(4.5deg) translate(4px,4px)}}` +
    `.${id}-leaf{animation:${id}-leaf 6s ease-in-out infinite alternate}@keyframes ${id}-leaf{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}` +
    `.${id}-breathe{animation:${id}-breathe 5s ease-in-out infinite alternate}@keyframes ${id}-breathe{from{opacity:.55}to{opacity:1}}` +
    `.${id}-cloud{animation:${id}-cloud 9s ease-in-out infinite alternate;opacity:.05}@keyframes ${id}-cloud{to{opacity:.13}}` +
    show.css +
    (mood.still ? '*{animation:none!important}' : '') +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const gradients =
    `<linearGradient id="${id}-beam"><stop offset="0" stop-color="${c.light}" stop-opacity="0"/><stop offset=".25" stop-color="${c.light}" stop-opacity=".5"/><stop offset=".75" stop-color="${c.light}" stop-opacity=".5"/><stop offset="1" stop-color="${c.light}" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="${id}-pool"><stop offset="0" stop-color="${c.light}" stop-opacity=".9"/><stop offset="1" stop-color="${c.light}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-leafy" cx="40%" cy="50%" r="60%"><stop offset="0" stop-color="${c.deep}" stop-opacity=".2"/><stop offset=".6" stop-color="${c.deep}" stop-opacity=".13"/><stop offset="1" stop-color="${c.deep}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${id}-twig"><stop offset="0" stop-color="${c.deep}" stop-opacity=".14"/><stop offset="1" stop-color="${c.deep}" stop-opacity=".02"/></linearGradient>`
  // the scenery is drawn on a 1600 by 1000 sheet, laid over the window from its top right corner
  const scenery = `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMin slice" overflow="visible">${sun}${shadows(id, mood)}${glow}</svg>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${style}<defs>${defs}${gradients}</defs>${body}${scenery}${cloud}${show.svg}</svg>`
  const doing = [
    mood.busy ? 'the leaf shadows stirring in a breeze' : '',
    mood.waiting ? 'sunlight pooling warm in the lower corner' : '',
    mood.trouble ? 'a cloud dimming the light' : '',
    mood.party ? 'paper confetti bursting up from the corners and petals drifting down' : '',
  ].filter(Boolean).join(', ')
  return { svg, alt: `A sheet of ${mood.ink} handmade paper (shade ${mood.shade} of ${SHADES}), soft leaf shadows from a branch lying across it and a patch of sunlight drifting slowly over it${doing === '' ? '' : `; ${doing}`}` }
}

// The band above the message box: a strip of the same paper, a slow light passing along it; a breeze sends a leaf
// shadow across while Claude works, a warm spot breathes at the end while the next word is yours, petals for a win.
export const BAND_WIDE = 1000
export const BAND_TALL = 45
export function paperBand(mood: SheetMood): { svg: string; alt: string } {
  const c = paintOf(mood.ink, mood.shade)
  const id = 'pb'
  const { defs, body } = paper(id, c)
  const pick = random(91)
  const pass = mood.busy ? 14 : 40
  let life = `<rect class="${id}-pass" x="-260" y="0" width="240" height="${BAND_TALL}" fill="url(#${id}-beam)" style="mix-blend-mode:soft-light;animation-duration:${pass}s;animation-delay:${into(mood.now, pass)}"/>`
  if (mood.busy) for (let k = 0; k < 3; k++) {
    const dur = 11 + k * 3
    life += `<g class="${id}-drift" style="animation-duration:${dur}s;animation-delay:${into(mood.now, dur, k * 4)}"><path d="${LEAF}" transform="translate(0 ${T(12 + k * 9)}) rotate(${T(-20 + pick() * 40)}) scale(1.1)" fill="url(#${id}-leafy)"/></g>`
  }
  if (mood.waiting) life += `<ellipse class="${id}-breathe" cx="${BAND_WIDE - 40}" cy="${BAND_TALL / 2}" rx="70" ry="30" fill="url(#${id}-pool)" style="mix-blend-mode:soft-light"/>`
  if (mood.party) for (let k = 0; k < 34; k++) {
    const dur = 1.2 + pick()
    life += `<circle class="${id}-pop" cx="${T(pick() * BAND_WIDE)}" cy="${BAND_TALL - 4}" r="${T(2 + pick() * 2)}" fill="${[c.deep, c.mid, '#ffffff', GOLD[0]][k % 4] ?? c.deep}" style="--dx:${T((pick() - 0.5) * 40)}px;animation-duration:${T(dur)}s;animation-delay:${into(mood.now, dur, pick() * 2)}"/>`
  }
  const style = '<style>' +
    `.${id}-pass{animation:${id}-pass 40s linear infinite}@keyframes ${id}-pass{to{transform:translateX(${BAND_WIDE + 520}px)}}` +
    `.${id}-drift{animation:${id}-drift 12s linear infinite}@keyframes ${id}-drift{from{transform:translateX(${BAND_WIDE + 40}px)}to{transform:translateX(-60px)}}` +
    `.${id}-breathe{animation:${id}-breathe 2.6s ease-in-out infinite alternate}@keyframes ${id}-breathe{from{opacity:.4}to{opacity:1}}` +
    `.${id}-pop{animation:${id}-pop 1.4s ease-out infinite;opacity:0}@keyframes ${id}-pop{10%{opacity:1}100%{transform:translate(var(--dx),-28px);opacity:0}}` +
    (mood.still ? '*{animation:none!important}' : '') +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const gradients =
    `<linearGradient id="${id}-beam"><stop offset="0" stop-color="${c.light}" stop-opacity="0"/><stop offset=".5" stop-color="${c.light}" stop-opacity=".8"/><stop offset="1" stop-color="${c.light}" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="${id}-pool"><stop offset="0" stop-color="${c.light}" stop-opacity=".9"/><stop offset="1" stop-color="${c.light}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}-leafy"><stop offset="0" stop-color="${c.deep}" stop-opacity=".22"/><stop offset="1" stop-color="${c.deep}" stop-opacity="0"/></radialGradient>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BAND_WIDE} ${BAND_TALL}" width="${BAND_WIDE}" height="${BAND_TALL}" preserveAspectRatio="none">${style}<defs>${defs}${gradients}</defs>${body}${life}` +
    `<path d="M0 .5H${BAND_WIDE}" stroke="${c.deep}" stroke-opacity=".18"/></svg>`
  return { svg, alt: `A strip of ${mood.ink} paper above the message box, a soft light passing along it` }
}
