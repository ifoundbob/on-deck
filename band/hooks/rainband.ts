// The Code Rain band: code rains down into the strip above the message box and piles up there as glowing characters,
// a little deeper with every finished turn. A white rabbit hops across now and then, a black cat walks by, then
// walks by again right behind itself, and by turns a rubber duck, a red bug, a robot overlord, a spoon and a mug of coffee. By turns a terminal line types itself out across the pile and blinks.
import { makeShow } from './flakes'
import type { Walker } from './flakes'

const WIDE = 1000
const TALL = 45
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const into = (now: number, period: number): string => `-${((now / 1000) % period).toFixed(2)}s`
const GLYPHS = [...'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=*+']

type Inks = { code: string; dim: string; hot: string; back: string }
export type BandInk = 'green' | 'red' | 'cyan' | 'amber' | 'violet' | 'pink'
const INKS: Record<BandInk, Inks> = {
  green: { code: '#3dff94', dim: '#1a8f52', hot: '#e2ffee', back: '#020a06' },
  red: { code: '#ff3b46', dim: '#8f1a26', hot: '#ffd9d4', back: '#0b0203' },
  cyan: { code: '#33d9ff', dim: '#1a7f99', hot: '#d9f7ff', back: '#02080b' },
  amber: { code: '#ffad26', dim: '#99661a', hot: '#fff2cc', back: '#0a0602' },
  violet: { code: '#b366ff', dim: '#6a3d99', hot: '#f0e0ff', back: '#07030b' },
  pink: { code: '#ff5fa8', dim: '#993d6a', hot: '#ffe0ef', back: '#0b0307' },
}
export const isBandInk = (v: unknown): v is BandInk => typeof v === 'string' && Object.hasOwn(INKS, v)

const RABBIT = ['...........WW.', '..........WW..', '.........WWWW.', '........WWWQW.', '.WW....WWWWWW.', 'WWWWWWWWWWW...', '.WWWWWWWWWW...']
const CAT = ['............k..k', '............kkkk', '............kJkJ', 'k...........kkkk', '.k..........kkk.', '..kkkkkkkkkkkk..', '..kkkkkkkkkkkk..']
const CAT_LEGS: readonly [readonly string[], readonly string[]] = [['..k.k......k.k..', '..k.k......k.k..'], ['...k.k....k.k...', '...k.k....k.k...']]
const twice = (rows: readonly string[]): string[] => rows.map(row => row + '.'.repeat(20) + row)
const CAST: readonly Walker[] = [
  // the white rabbit, hopping
  { body: RABBIT, legs: [['..WWW...WW....', '..W.....W.....'], ['.WW.......WW..', 'W...........W.']], sink: 1 },
  // a black cat, and the same black cat again right behind it
  { body: twice(CAT), legs: [twice(CAT_LEGS[0]), twice(CAT_LEGS[1])], sink: 1 },
  // a rubber duck, here to hear about the bug
  { body: ['.........YYY....', '........YYKYY...', '........YYYYYOO.', 'Y.......YYYYY...', 'YY...YYYYYYY....', 'YYYYYYYYYYYYY...', '.YYYYYYYYYYY....'],
    legs: [['....OO...OO.....', '...OOO..OOO.....'], ['.....OO.OO......', '....OOO.OOO.....']], sink: 1 },
  // the bug itself, a red beetle
  { body: ['..........G..G..', '...........GG...', '...rrrrrr..GGG..', '..rrKrrKrrGGGGG.', '.rrrrrrrrrGGGG..', '.rrKrrKrrrGGG...', '..rrrrrrr.......'],
    legs: [['..G..G..G.......', '.G..G..G........'], ['...G..G..G......', '...G..G..G......']], sink: 1 },
  // a little robot overlord, its heart on its chest
  { body: ['.......J.......', '.......G.......', '....EEEEEEE....', '....EEJEEJE....', '....EEEEEEE....', '...GGGGGGGGG...', '.G.GGMGGGGGG.G.'],
    legs: [['....G....G.....', '...GG....GG....'], ['.....G..G......', '....GG..GG.....']], sink: 1 },
  // the spoon there is no of, out for a walk
  { body: ['..........EEE...', '.........EEEEE..', 'GEEEEEEEEEEEEEE.', '.........EEEEE..', '..........EEE...'],
    legs: [['....G......G....', '...G.......G....'], ['.....G....G.....', '.....G....G.....']], sink: 1 },
  // a mug of coffee, still steaming
  { body: ['....G..G....', '...G..G.....', '.WWWWWWWW...', '.WDDDDDDW...', '.WWWWWWWWWW.', '.WWWWWWWW..W', '.WWWWWWWWWW.', '..WWWWWW....'],
    legs: [['...G...G....', '..G...G.....'], ['....G.G.....', '....G.G.....']], sink: 1 },
]
const SHOW = makeShow(CAST, 19990331, 'mc')

// The lines the terminal types, one every LINE seconds, by turns.
const LINES = [
  '> signal found', '> tracing the call...', '> the rabbit went left', '> it is only code', '> there is no band', '> knock twice for yes',
  '> wake up', '> 1 new message', '> coffee.exe not found', '> the duck is listening', '> rendering reality...', '> are you still there?',
]
const LINE = 34
// What there is no of: a new one each time round the lines, in a jumbled order.
const NOTHING = [
  'band', 'spoon', 'fork', 'knife', 'spork', 'claude', 'ai overlord', 'cloud', 'bug', 'deadline', 'merge conflict',
  'production', 'meeting', 'inbox', 'cake', 'try', 'undo', 'weekend', 'sandbox', 'backup', 'off switch', 'cat',
]
const NOTHING_LINE = LINES.indexOf('> there is no band')
// One loop of the terminal goes round the lines this many times, each time with another thing there is no of.
const ROUNDS = 4
/** The terminal's whole loop for the stretch of time `now` falls in: ROUNDS turns of the lines. */
export function linesAt(now: number): string[] {
  const loop = Math.floor(now / 1000 / (ROUNDS * LINES.length * LINE))
  return Array.from({ length: ROUNDS }, (_, r) => {
    const what = NOTHING[((loop * ROUNDS + r) * 7) % NOTHING.length]
    return LINES.map((line, k) => (k === NOTHING_LINE ? `> there is no ${what}` : line))
  }).flat()
}

export const DEEPEST_CODE = 8

/** The band. `depth` (0 to 8) is how deep the code has piled; `hue` the rain's colour. */
export function rainBand(depth: number, hue: BandInk = 'green', now = Date.now()): { svg: string; alt: string } {
  const ink = INKS[hue]
  const next = random(1999)
  const pick = (): string => GLYPHS[Math.floor(next() * GLYPHS.length)] ?? '0'
  const rows = 1 + Math.floor(Math.min(depth, DEEPEST_CODE) / 3)
  const pileTop = TALL - rows * 8 - 1

  // the pile: rows of small characters, the top row brightest, a few blinking
  let pile = ''
  let blink = ''
  for (let r = 0; r < rows; r += 1) {
    const y = TALL - 2 - r * 8
    const xs: number[] = []
    let chars = ''
    for (let x = 18; x < WIDE - 18; x += 7.4) {
      xs.push(Math.round(x))
      chars += pick()
      if (r === rows - 1 && next() < 0.07) blink += `<text x="${Math.round(x)}" y="${y}" class="mb" style="animation-delay:-${(next() * 3).toFixed(2)}s">${pick()}</text>`
    }
    pile += `<text x="${xs.join(' ')}" y="${y}" fill="${r === rows - 1 ? ink.code : ink.dim}" opacity="${r === rows - 1 ? 0.85 : 0.6}">${chars}</text>`
  }

  // the rain: characters falling from the top onto the pile, each column on its own clock
  let rain = ''
  for (let x = 24; x < WIDE - 20; x += 16 + next() * 22) {
    const dur = 1.8 + next() * 2.6
    rain += `<text x="${T(x)}" y="0" class="mf" style="animation-duration:${dur.toFixed(2)}s;animation-delay:-${(next() * dur).toFixed(2)}s">${pick()}</text>`
  }

  // the terminal: each line types itself out over a dark plate, holds with a blinking cursor, and goes
  const lines = linesAt(now)
  const period = lines.length * LINE
  const term = lines.map((line, k) => {
    const wide = line.length * 6.62
    const at = (k * LINE) / period * 100
    const typed = ((k * LINE + 2.4) / period) * 100
    const gone = ((k * LINE + 9) / period) * 100
    const fade = ((k * LINE + 8.4) / period) * 100 // in seconds, so a longer loop keeps the line up
    const pc = (v: number): string => `${v.toFixed(3)}%`
    const css =
      `@keyframes mt${k}{0%,${pc(Math.max(0, at - 0.01))}{opacity:0}${pc(at)},${pc(fade)}{opacity:1}${pc(gone)},100%{opacity:0}}` +
      `@keyframes mk${k}{0%,${pc(at)}{transform:translateX(0)}${pc(typed)},100%{transform:translateX(${T(wide)}px)}}`
    const body =
      `<g style="animation:mt${k} ${period}s linear infinite;animation-delay:${into(now, period)};opacity:0">` +
      `<clipPath id="mtc${k}"><rect x="30" y="2" width="${T(wide + 14)}" height="15" rx="2"/></clipPath>` +
      `<rect x="30" y="2" width="${T(wide + 14)}" height="15" rx="2" fill="${ink.back}" opacity=".9"/><g clip-path="url(#mtc${k})">` +
      `<text x="36" y="13" fill="${ink.code}" class="mt">${line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>` +
      `<g style="animation:mk${k} ${period}s steps(${line.length}) infinite;animation-delay:${into(now, period)}">` +
      `<rect x="36" y="3" width="${T(wide + 8)}" height="13" fill="${ink.back}"/><rect x="36" y="4" width="6" height="11" fill="${ink.code}" class="mc"/></g></g></g>`
    return { css, body }
  })

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}">` +
    '<style>text{font-family:Menlo,Hiragino Sans,monospace;font-weight:600}' +
    `.mf{font-size:9px;fill:${ink.code};animation:mf 3s linear infinite}@keyframes mf{0%{transform:translateY(-6px);opacity:0}10%{opacity:1}100%{transform:translateY(${pileTop}px);opacity:.45}}` +
    `.mb{font-size:9px;fill:${ink.hot};animation:mb 3s steps(1) infinite}@keyframes mb{0%{opacity:1}30%{opacity:0}}` +
    '.mt{font-size:11px}.mc{animation:mcb 1s steps(1) infinite}@keyframes mcb{50%{opacity:0}}' +
    SHOW.css + '.s{animation:s .6s steps(1) infinite}.t{animation:s .6s steps(1) -.3s infinite}@keyframes s{0%{opacity:1}50%{opacity:0}}' +
    term.map(one => one.css).join('') + '</style>' +
    `<defs><clipPath id="mbc"><rect x="14" y="0" width="${WIDE - 28}" height="${TALL}"/></clipPath>` +
    `<linearGradient id="mbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ink.code}" stop-opacity="0"/><stop offset="1" stop-color="${ink.code}" stop-opacity=".16"/></linearGradient></defs>` +
    `<g clip-path="url(#mbc)"><rect x="14" y="${pileTop - 6}" width="${WIDE - 28}" height="${TALL - pileTop + 6}" fill="url(#mbg)"/>` +
    `<g opacity=".85">${rain}</g><g style="font-size:9px">${pile}${blink}</g>` +
    SHOW.draw(pileTop - 1, now) + term.map(one => one.body).join('') + '</g></svg>'
  return {
    svg,
    alt: 'Code raining down above the message box and piling up as glowing characters, crossed now and then by a white rabbit, a black cat that walks by twice, a rubber duck, a red bug, a little robot, a spoon and a mug of coffee, with a terminal line typing itself out now and then',
  }
}
