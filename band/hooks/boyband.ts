// The Claude-Boy band: a strip of the instrument's own glass above the message box. The
// pulse is the backdrop's, on a paper-strip recorder: it runs to the left from a pen by the clock and fades, never quite away.
// On the left, how things stand: WORKING, YOUR TURN, TROUBLE, STANDING BY, or JACKPOT and what was won. On the right a clock
// that runs while Claude works, then how long that took. The valley's lines lie faint along the foot. In the case it sits in
// the olive metal, with a lamp of its own.
// The words are drawn in real points and hold to the ends, so a narrow panel shortens the pulse and squeezes nothing.

export type BoyInk = 'green' | 'amber' | 'blue' | 'white' | 'red'
export type BoyFrame = 'glass' | 'case'
/** deep: round the glass; ground, lit: the glass, dark and where it glows; line, mid, ink, bright: drawn on it, faint to brightest; lamp: what wants a look. As the Deck's hooks/boy-art.ts has them. */
export type BoyInks = { deep: string; ground: string; lit: string; line: string; mid: string; ink: string; bright: string; lamp: string }
const of = (deep: string, ground: string, lit: string, line: string, mid: string, ink: string, bright: string, lamp = '#ffb347'): BoyInks => ({ deep, ground, lit, line, mid, ink, bright, lamp })
const PAINTS: Readonly<Record<BoyInk, BoyInks>> = {
  green: of('#030903', '#08190a', '#184d1e', '#2b6f30', '#4db653', '#84f07c', '#d2ffc4'),
  amber: of('#0a0502', '#1a0d04', '#42240a', '#70430f', '#b9741c', '#ffb648', '#ffe2ab', '#ff7e5c'),
  blue: of('#03060b', '#07111d', '#10304a', '#23587c', '#3f93c4', '#84d0f7', '#d3f0ff'),
  white: of('#060706', '#111412', '#2a302c', '#4c564f', '#8b988f', '#d3ddd5', '#ffffff'),
  red: of('#0a0303', '#1b0807', '#481512', '#79261f', '#c44638', '#ff7f6b', '#ffd2c6', '#ffc44d'),
}
export const isBoyInk = (v: unknown): v is BoyInk => typeof v === 'string' && Object.hasOwn(PAINTS, v)
/** The phosphor's inks, for what is drawn over the band (bakelooks.ts). */
export const boyInks = (color: BoyInk): BoyInks => PAINTS[color]
const METAL = { hi: '#a39c78', up: '#7c7757', body: '#5b583f', low: '#3f3d2b', dark: '#26251a', pit: '#14140d', red: '#e2583e' } as const

export type BoyNow = {
  isWorking: boolean
  /** The turn is over and the next word is yours. */
  isWaiting: boolean
  isTrouble: boolean
  /** What was won, while the jackpot show is on; '' for a show with no words; null for none. */
  won: string | null
  /** When this turn began, in milliseconds; 0 where that is not known. */
  since: number
  /** How long the last turn took, in milliseconds; 0 where that is not known. */
  took: number
}

const n = (v: number): string => String(Math.round(v * 10) / 10)
const hex = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16)
const mix = (a: string, b: string, t: number): string => `#${[1, 3, 5].map(i => Math.round(hex(a, i) * (1 - t) + hex(b, i) * t).toString(16).padStart(2, '0')).join('')}`
/** Any drawing's colours in this phosphor, by how light they are, as the Deck does; reds that warn become the lamp's. */
export const inPhosphor = (drawing: string, p: BoyInks): string => {
  const own = new Set(Object.values(p))

  return drawing.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi, was => {
    const c = was.length === 4 ? `#${[1, 2, 3].map(i => (was[i] ?? '0').repeat(2)).join('')}` : was.toLowerCase()
    if (own.has(c)) return c
    if (c === '#ff5a4f' || c === '#ffb3aa') return p.lamp
    const v = (hex(c, 1) * 0.4 + hex(c, 3) * 0.45 + hex(c, 5) * 0.15) / 255

    return v < 0.15 ? p.ground : v < 0.5 ? mix(p.line, p.mid, (v - 0.15) / 0.35) : v < 0.62 ? mix(p.mid, p.ink, (v - 0.5) / 0.12) : mix(p.ink, p.bright, (v - 0.62) / 0.38)
  })
}

const TALL = 45
const FONT = 'Menlo, monospace'
const SIZE = 12.5
const CHAR = SIZE * 0.602
const safe = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const word = (x: number, y: number, text: string, f: string, more = ''): string => `<text x="${n(x)}" y="${n(y)}" fill="${f}"${more === '' ? '' : ` ${more}`}>${safe(text)}</text>`
/** Letters with the phosphor's glow round them: a wide faint line, not a blur, so it costs nothing to draw. */
const glow = (x: number, y: number, text: string, f: string, more = ''): string =>
  word(x, y, text, 'none', `stroke="${f}" stroke-width="4.200" stroke-opacity=".1" stroke-linejoin="round"${more}`) + word(x, y, text, 'none', `stroke="${f}" stroke-width="1.900" stroke-opacity=".17" stroke-linejoin="round"${more}`) + word(x, y, text, f, more.trim())
/** Drawn from the right end, whatever the panel's width: x counts back from there. */
const fromRight = (inside: string): string => `<svg x="100%" overflow="visible">${inside}</svg>`
const fromMiddle = (inside: string): string => `<svg x="50%" overflow="visible">${inside}</svg>`
const wide = (inset: number): string => `style="width:calc(100% - ${n(inset)}px)"`

// ---- the pulse, as the backdrop's still has it (the Deck's hooks/claudeboy.ts), in its own measure, without the small rise before
// the spike: that is 2 points high here, and only made the line cross the same points once more as it runs by
const BEAT = [[87.9, 0], [6.3, 14.8], [8.5, -94.2], [9.5, 105.8], [9.5, -26.4], [14.8, 0], [12.7, -14.8], [16.9, 14.8], [83.6, 0]] as const
const WAVE = 150
const LONG = BEAT.reduce((sum, [x]) => sum + x, 0)
/** Enough beats for the widest panel, ending one beat past the pen. */
const pulse = (high: number): string => {
  const one = BEAT.map(([x, y]) => `l${((x / LONG) * WAVE).toFixed(2)} ${(y * high).toFixed(2)}`).join('')

  return `M${-8 * WAVE} 0${one.repeat(9)}`
}

// ---- the valley's lines, stretched with the panel
const hash = (i: number, s: number): number => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) }
const noise = (x: number, s: number): number => { const i = Math.floor(x); const f = x - i; const u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u }
const VALLEY = Array.from({ length: 5 }, (_, row) => {
  const near = row / 4
  const d = Array.from({ length: 101 }, (_, i) => {
    const side = Math.abs(i / 100 - 0.5) * 2
    const peak = (0.3 + 0.7 * side ** 1.4) * (noise(i / 7 + row * 0.13, 4) * 0.75 + noise(i / 2.4 + row * 0.2, 9) * 0.25)

    return `${i === 0 ? 'M' : 'L'}${i * 10} ${n(43 - 28 * (1 - near) * (0.2 + 0.8 * peak))}`
  }).join('')

  return `<path d="${d}" opacity="${n(0.2 + 0.2 * near)}"/>`
}).join('')

// ---- the clock: a wheel of figures for each place, turning by itself, so nothing has to draw the strip again every second
const LINE = 16
const wheel = (x: number, figures: readonly string[], every: string, into: number, isEnd = false): string =>
  `<svg x="${n(x)}" y="0" width="${n(isEnd ? CHAR * 2 + 0.4 : CHAR + 0.4)}" height="${LINE}" overflow="hidden"><g class="pb-${every}" style="animation-delay:-${into.toFixed(2)}s">${figures.map((one, i) => (one === '' ? '' : word(0, 12 + i * LINE, one, 'inherit'))).join('').replace(/ fill="inherit"/g, '')}</g></svg>`
const TEN = Array.from({ length: 10 }, (_, i) => String(i))
const SIX = TEN.slice(0, 6)
/** 7 places, `1:04:12`, the hour only once there is one; its left end at 0. */
const clock = (ran: number, f: string): string => {
  const s = Math.max(0, ran / 1000)

  return `<g class="pb-clock" fill="${f}">${wheel(0, TEN.map((_, i) => (i === 0 ? '' : `${i}:`)), 'h', s % 36000, true)}${wheel(CHAR * 2, SIX, 'mm', s % 3600)}${wheel(CHAR * 3, TEN, 'm', s % 600)}${word(CHAR * 4, 11.4, ':', f)}${wheel(CHAR * 5, SIX, 'ss', s % 60)}${wheel(CHAR * 6, TEN, 's', s % 10)}</g>`
}
export const spell = (ms: number): string => {
  const s = Math.round(ms / 1000)
  const two = (v: number): string => String(v).padStart(2, '0')

  return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
}

const C = (x: number, y: number, r: number, f: string, more = ''): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${more === '' ? '' : ` ${more}`}/>`
const screw = (x: number, turn: number): string =>
  C(x, 23, 6, METAL.pit, 'opacity=".55"') + C(x, 22.4, 5, METAL.up) + C(x - 0.8, 21.4, 4, METAL.hi, 'opacity=".55"') + `<path d="M${n(x - 3.8)} 22.400h7.600" stroke="${METAL.pit}" stroke-width="1.500" transform="rotate(${turn} ${n(x)} 22.4)"/>`
/** Paint worn off the metal along the top and foot of the strip; `x` in hundredths of the width. */
const WORN = Array.from({ length: 26 }, (_, i) => {
  const [x, y, w] = [hash(i, 3) * 100, i % 2 === 0 ? 1 + hash(i, 5) * 3 : 41.5 + hash(i, 5) * 2.5, 2 + hash(i, 7) * 11]

  return `<rect x="${n(x)}%" y="${n(y)}" width="${n(w)}" height=".8" fill="${i % 3 === 0 ? METAL.pit : METAL.hi}" opacity="${n(0.25 + hash(i, 11) * 0.35)}"/>`
}).join('')

export function boyBand(now: number, color: BoyInk, frame: BoyFrame, is: BoyNow): { svg: string; alt: string } {
  const p = PAINTS[color]
  const isCase = frame === 'case'
  const isWin = is.won !== null
  // as the backdrop has it: trouble before work, work before waiting
  const mood = isWin ? 'win' : is.isTrouble ? 'trouble' : is.isWorking ? 'work' : is.isWaiting ? 'wait' : 'rest'
  // how high the pulse stands, how long one beat takes, and in how many steps (30 a second while Claude works, 15 while it waits, 10 at rest, where it stands most of the day)
  const [high, lasts, steps] = { win: [0.23, 2, 60], work: [0.215, 2.4, 72], wait: [0.13, 6, 90], trouble: [0.05, 5, 75], rest: [0.1, 10, 100] }[mood] as [number, number, number]
  const [says, tone] = { win: ['JACKPOT', p.bright], work: ['WORKING', p.bright], wait: ['YOUR TURN', p.lamp], trouble: ['TROUBLE', p.lamp], rest: ['STANDING BY', mix(p.mid, p.ink, 0.7)] }[mood] as [string, string]
  const [left, right, top, low] = isCase ? [48, 27, 4.5, 40.5] : [1, 1, 1, 44]
  const hasClock = is.isWorking && is.since > 0 && !isWin // what was won has the strip to itself
  const note = hasClock || isWin ? '' : is.took > 0 && !is.isWorking ? `${is.isWaiting ? 'TOOK' : 'LAST'} ${spell(is.took)}` : 'MK IV'
  const isLong = hasClock ? now - is.since > 3_300_000 : false // the hour's place is kept free from five minutes before it is wanted
  const from = left + (isCase ? 13 : 27)
  const noteWide = hasClock ? CHAR * (isLong ? 7 : 5) : note.length * CHAR
  const pen = isWin ? right + 8 : right + 13 + noteWide + 13
  const base = isCase ? 27.5 : 30
  const y = isCase ? 26.8 : 27
  const wordEnd = from + says.length * (CHAR + 0.6) + 10
  const line = pulse(high)

  const wonText = (is.won ?? '').trim()
  const prize = wonText.length > 38 ? `${wonText.slice(0, 37).trimEnd()}…` : wonText
  const half = prize === '' ? 0 : (prize.length * CHAR) / 2 + 6
  const clear = prize === '' ? 90 : half + 44 // the pulse stops short of the words and the sparks
  const burst = (x: number, late: number): string =>
    `<g transform="translate(${n(x)} ${n(y - 4.5)})"><g class="pb-b" style="animation-delay:-${late}s">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; const [near, far] = [5, i % 2 === 0 ? 17 : 12]; return `<path d="M${n(Math.cos(a) * near)} ${n(Math.sin(a) * near)}L${n(Math.cos(a) * far)} ${n(Math.sin(a) * far)}" stroke="${i % 3 === 0 ? p.lamp : p.bright}"/>` }).join('')}</g></g>`
  const aside = (wordEnd - right) / 2 // the middle of what is free beside the word
  const party = !isWin ? '' : fromMiddle(`<g transform="translate(${n(aside)} 0)"><g stroke-width="1.800" stroke-linecap="round">${prize === '' ? [-66, 0, 66].map((x, i) => burst(x, i * 0.9)).join('') : burst(-half - 24, 0) + burst(half + 24, 1.4)}</g>${prize === '' ? '' : glow(0, y, prize, p.bright, ' text-anchor="middle"')}</g>`)

  const style =
    `<style>text{font:700 ${SIZE}px ${FONT};white-space:pre}` +
    `.pb-w{animation:pbw ${lasts}s steps(${steps}) infinite;animation-delay:-${((now / 1000) % lasts).toFixed(2)}s}@keyframes pbw{from{transform:translateX(0px)}to{transform:translateX(-${WAVE}px)}}` +
    (mood === 'wait' ? '.pb-l{animation:pbl 3.600s ease-in-out infinite}@keyframes pbl{0%,100%{opacity:1}50%{opacity:.35}}' : '') +
    (party === '' ? '' : '.pb-b{opacity:0;animation:pbb 2.800s linear infinite}@keyframes pbb{0%{transform:scale(.3);opacity:0}12%{opacity:1}60%{opacity:.9}100%{transform:scale(1.15);opacity:0}}') +
    (hasClock ? ([['s', 10, 10], ['ss', 60, 6], ['m', 600, 10], ['mm', 3600, 6], ['h', 36000, 10]] as const).map(([name, long, many]) => `.pb-${name}{animation:pb${name} ${long}s steps(${many}) infinite}@keyframes pb${name}{from{transform:translateY(0px)}to{transform:translateY(-${many * LINE}px)}}`).join('') : '') +
    '@media(prefers-reduced-motion:reduce){.pb-w,.pb-l,.pb-b{animation:none!important}.pb-b{opacity:1}.pb-clock{display:none}}</style>'
  const defs =
    `<defs><radialGradient id="pb-g" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${p.lit}"/><stop offset=".6" stop-color="${mix(p.ground, p.lit, 0.45)}"/><stop offset="1" stop-color="${p.ground}"/></radialGradient>` +
    '<pattern id="pb-s" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3V1H0z" fill="#000" opacity=".2"/></pattern>' +
    '<linearGradient id="pb-f" gradientUnits="userSpaceOnUse" x1="-560" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".45" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff"/></linearGradient>' +
    '<linearGradient id="pb-e" x1="0" x2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>' +
    `<mask id="pb-m" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="${TALL}">${fromRight(`<g transform="translate(-${n(pen)} 0)"><path d="M-1300 0H0V${TALL}H-1300z" fill="url(#pb-f)"/></g>`)}<path d="M0 0H${n(wordEnd)}V${TALL}H0z" fill="#000"/><rect x="${n(wordEnd - 0.5)}" width="46" height="${TALL}" fill="url(#pb-e)"/>${party === '' ? '' : fromMiddle(`<g transform="translate(${n(aside)} 0)"><path d="M${n(-clear)} 0H${n(clear)}V${TALL}H${n(-clear)}z" fill="#000"/><path d="M${n(clear - 0.5)} 0h40v${TALL}h-40z" fill="url(#pb-e)"/><path d="M${n(clear - 0.5)} 0h40v${TALL}h-40z" fill="url(#pb-e)" transform="scale(-1 1)"/></g>`)}</mask>` +
    `<clipPath id="pb-t"><path d="M-22 -${TALL}H0V${TALL}H-22z"/></clipPath>` +
    `<clipPath id="pb-c"><rect x="${left}" y="${top}" height="${low - top}" rx="${isCase ? 6 : 9}" ${wide(left + right)}/></clipPath>` +
    (isCase ? `<linearGradient id="pb-x" x2="0" y2="1"><stop offset="0" stop-color="${METAL.up}"/><stop offset=".12" stop-color="${METAL.body}"/><stop offset=".8" stop-color="${METAL.low}"/><stop offset="1" stop-color="${METAL.dark}"/></linearGradient>` : '') + '</defs>'
  const lampOn = mood === 'wait' || mood === 'trouble' ? (mood === 'trouble' && color !== 'red' ? METAL.red : p.lamp) : mood === 'rest' ? '' : p.ink
  const lampAt = isCase ? 34 : left + 15
  const lit = lampOn === '' ? '' : `<g${mood === 'wait' ? ' class="pb-l"' : ''}>${[2.6, 1.9].map(by => C(lampAt, isCase ? 22.4 : y - 4.4, (isCase ? 4.4 : 3.2) * by, lampOn, 'opacity=".13"')).join('')}${C(lampAt, isCase ? 22.4 : y - 4.4, isCase ? 4.4 : 3.2, lampOn)}</g>`
  const metal = !isCase ? '' :
    `<rect width="100%" height="${TALL}" fill="url(#pb-x)"/>${WORN}<rect width="100%" height="1" fill="${METAL.hi}" opacity=".6"/><rect x="${left - 3}" y="${top - 2.5}" height="${low - top + 5}" rx="8" fill="${METAL.pit}" ${wide(left + right - 6)}/><rect x="${left - 3}" y="${top - 2.5}" height="${low - top + 5}" rx="8" fill="none" stroke="${METAL.hi}" stroke-opacity=".3" ${wide(left + right - 6)}/>` +
    screw(14, 35) + fromRight(screw(-13.5, 120)) + C(lampAt, 22.4, 7, METAL.pit) + C(lampAt, 22.4, 5.8, METAL.up) + C(lampAt, 22.4, 4.4, METAL.dark)
  const strip = (paint: string): string => `<g transform="translate(-${n(pen)} ${base})"><g class="pb-w" fill="none" stroke-linejoin="round">${paint}</g></g>`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" preserveAspectRatio="none">${style}${defs}${metal}` +
    `<g clip-path="url(#pb-c)"><rect width="100%" height="${TALL}" fill="url(#pb-g)"/><svg viewBox="0 0 1000 ${TALL}" width="100%" height="${isCase ? 41 : TALL}" preserveAspectRatio="none"><g fill="none" stroke="${p.mid}" vector-effect="non-scaling-stroke">${VALLEY.replace(/<path /g, '<path vector-effect="non-scaling-stroke" ')}</g></svg><rect width="100%" height="${TALL}" fill="url(#pb-s)"/>` +
    `<g mask="url(#pb-m)">${fromRight(strip(`<path d="${line}" stroke="${p.ink}" stroke-width="6" opacity=".12"/><path d="${line}" stroke="${p.ink}" stroke-width="1.700"/>`))}</g>` +
    (fromRight(`<g transform="translate(-${n(pen)} 0)"><path d="M0 ${top + 5}V${isWin ? top + 5 : low - 5}" stroke="${p.mid}" stroke-width="1" opacity=".55"/></g><g transform="translate(-${n(pen)} ${base})"><g clip-path="url(#pb-t)"><g class="pb-w" fill="none" stroke-linejoin="round"><path d="${line}" stroke="${p.bright}" stroke-width="2.400"/></g></g></g>`)) +
    `</g><rect x="${left}" y="${top}" height="${low - top}" rx="${isCase ? 6 : 9}" fill="none" stroke="${p.mid}" stroke-width="1.200" opacity=".5" ${wide(left + right)}/>` +
    lit +
    ((lampOn === '' && !isCase ? C(lampAt, y - 4.4, 2.8, 'none', `stroke="${p.mid}" stroke-width="1.200"`) : '') + `<g letter-spacing=".6">${glow(from, y, says, tone)}</g>` +
      fromRight(hasClock ? `<g transform="translate(-${n(right + 13 + CHAR * 7)} ${y - 12})">${clock(now - is.since, p.ink)}</g>` : word(-right - 13, y, note, is.took > 0 && !is.isWorking ? p.ink : mix(p.mid, p.ink, 0.55), 'text-anchor="end"'))) +
    `${party}</svg>`
  const alt = {
    win: `Jackpot${prize === '' ? '' : `: ${prize}`}`,
    work: 'Claude is working, and the pulse runs quickly',
    wait: `Your turn${is.took > 0 ? `: that took ${spell(is.took)}` : ''}`,
    trouble: 'Trouble: the last step failed, and the pulse is almost flat',
    rest: `Standing by${is.took > 0 ? `; the last turn took ${spell(is.took)}` : ''}`,
  }[mood]

  return { svg, alt: `${alt}. A strip of ${color} phosphor${isCase ? ' in olive metal' : ''} above the message box` }
}
