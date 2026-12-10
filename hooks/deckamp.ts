// A late-nineties music player: a wall-sized spectrum, and the three small windows everyone kept docked. Original art: no logo.
import type { Layout } from './neon'

// A skin paints the windows, the spectrum and the app: Classic and three originals.
export type DeckampSkin = 'classic' | 'sunset' | 'glacier' | 'ember'
export const DECKAMP_SKINS: readonly DeckampSkin[] = ['classic', 'sunset', 'glacier', 'ember']
export type SkinPaint = {
  title: string
  led: string // the green of the displays
  gold: string // the title bar's pinstripes
  ground: string // behind everything
  metal: readonly [string, string, string]
  heat: readonly [string, string, string, string, string] // the spectrum, top to bottom
  pick: string // the playlist's chosen row
  edge: readonly [string, string] // a window's light and dark edges
}
export const PAINTS: Readonly<Record<DeckampSkin, SkinPaint>> = {
  classic: { title: 'Classic', led: '#27e03c', gold: '#d8b45a', ground: '#07070f', metal: ['#42425e', '#2e2e45', '#25253a'], heat: ['#e8321e', '#f08a1c', '#e6d224', '#57c81e', '#128a22'], pick: '#1526b8', edge: ['#7A7A9C', '#0C0C16'] },
  sunset: { title: 'Chrome Sunset', led: '#ff9a4a', gold: '#ff5fae', ground: '#0d0610', metal: ['#5e3656', '#422644', '#2e1b31'], heat: ['#fff1a8', '#ffb02e', '#ff5a6e', '#c03aa8', '#4b1d7a'], pick: '#8a1d6a', edge: ['#a0709a', '#150a16'] },
  glacier: { title: 'Glacier', led: '#86ecff', gold: '#d6ecf8', ground: '#040911', metal: ['#4c5c74', '#34425c', '#26314b'], heat: ['#ffffff', '#b8f2ff', '#4fd0f0', '#2a7fd0', '#1a3a8a'], pick: '#1f5aa8', edge: ['#8ea4c0', '#0a1220'] },
  ember: { title: 'Ember', led: '#ffb43a', gold: '#ec5a32', ground: '#0c0704', metal: ['#54402f', '#3c2c21', '#2b1e17'], heat: ['#fff2b0', '#ffc23a', '#ff7a1e', '#d8321e', '#6a1408'], pick: '#8a2a10', edge: ['#a08670', '#160d08'] },
}
let K: SkinPaint = PAINTS.classic

// The song the Deck hears playing in Music or Spotify. Absent: the made-up mixtape.
// `bpm` is the song's tempo where it carries one (Music's BPM field); 0 or absent, the bars keep their own easy pace.
export type DeckampSong = { title: string; artist: string; isPlaying: boolean; elapsed: number; length: number; bpm?: number }
let SONG: DeckampSong | undefined
const xml = (text: string): string => text.replace(/[\u0000-\u001f]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const clock = (seconds: number): string => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, '0')}`
// The spectrum: where it starts, one bar's pitch, one cell's pitch, and how tall the lit part can get.
const FOOT = 1000
const PITCH = 32
const CELL = 14
const TALL = 560
// A player window is 275 units wide; this is how large it stands.
const SIZE = 1.28

const TRACKS: readonly (readonly [string, string])[] = [
  ['Hello World', '3:33'], ['Viva Las Volume (Long Mix)', '10:00'], ['Neon Boneyard Blues', '5:07'], ['Llama on the Strip', '2:58'],
  ['Googie Motel', '3:41'], ['Scarlet Boulevard', '3:12'], ['Code Rain (Red Mix)', '6:01'], ['Neon After Dark', '4:20'],
  ['Jukebox Bop', '2:37'], ['Chrome to Chrome', '3:59'], ['Merged (Fireworks Edit)', '1:21'], ['Refactor and Carry On', '4:08'],
  ['Last Call at the Tiki Bar', '7:15'],
]
const NOW = 1
const TICKER = '2. VIVA LAS VOLUME (10:00)  ***  TURN IT UP  ***  '
/** The scrolling title: the song playing, or the mixtape's. */
const tickerText = (): string => {
  if (SONG === undefined) return TICKER.trim()
  const words = `${NOW + 1}. ${SONG.artist === '' ? '' : `${SONG.artist} - `}${SONG.title} (${clock(SONG.length)})`.toUpperCase()
  return xml(`${words}  ***  ${words}`.slice(0, 64))
}

// How far a bar is from its resting height, in pixels, through one loop.
const DANCES: readonly (readonly number[])[] = [
  [0, -90, -30, -130, -50, -100, 0], [-60, 20, -110, -20, -80, 30, -60], [10, -70, -140, -40, -90, -10, 10],
  [-100, -20, -60, 30, -120, -50, -100], [-30, -120, 10, -80, -10, -110, -30],
]

const STYLE =
  '<style>.wa{font-family:Menlo,monospace;font-weight:700}' +
  DANCES.map(
    (dance, index) =>
      `.wa-${index}{animation:wa-${index} 4s ease-in-out infinite}@keyframes wa-${index}{` +
      dance.map((to, at) => `${Math.round((at / (dance.length - 1)) * 100)}%{transform:translateY(${to}px)}`).join('') + '}',
  ).join('') +
  '.wa-tick{animation:wa-tick 24s linear infinite}@keyframes wa-tick{to{transform:translateX(-322px)}}' +
  '.wa-seek{animation:wa-seek 600s linear infinite}@keyframes wa-seek{to{transform:translateX(219px)}}' +
  '.wa-s{animation:wa-s 10s steps(10) infinite}@keyframes wa-s{to{transform:translateY(-200px)}}' +
  '.wa-t{animation:wa-t 60s steps(6) infinite}@keyframes wa-t{to{transform:translateY(-120px)}}' +
  '.wa-m{animation:wa-s 600s steps(10) infinite}</style>'

const box = (x: number, y: number, wide: number, tall: number, fill: string): string => `<path d="M${x} ${y}h${wide}v${tall}h${-wide}Z" fill="${fill}"/>`

/** A raised (or, with the colors swapped, a sunken) panel with one-unit edges. */
const bevel = (x: number, y: number, wide: number, tall: number, fill: string, light: string, dark: string): string =>
  box(x, y, wide, tall, dark) + box(x, y, wide - 1, tall - 1, light) + box(x + 1, y + 1, wide - 2, tall - 2, fill)

const screen = (x: number, y: number, wide: number, tall: number): string => bevel(x, y, wide, tall, '#000', '#12121d', '#62627f')
const button = (x: number, y: number, wide: number, tall: number): string => bevel(x, y, wide, tall, '#b4b9c6', '#f2f4f8', '#4b4e5e')
const label = (text: string, x: number, y: number, size: number, fill: string, anchor = 'start'): string =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${text}</text>`

/** A window's body and its title bar with the gold pinstripes. */
function panel(title: string, tall: number): string {
  const half = title.length * 2.7 + 6
  const stripes = [6, 9].map(y => `M8 ${y}H${137 - half}M${137 + half} ${y}H244`).join('')

  return (
    bevel(0, 0, 275, tall, 'url(#wa-metal)', K.edge[0], K.edge[1]) +
    `<path d="${stripes}" stroke="${K.gold}" stroke-width="1.4"/>` +
    label(title, 137, 11, 8.6, '#f4f0e2', 'middle') +
    [247, 256, 265].map(x => bevel(x, 4, 7, 7, '#8f7a45', '#e6cf8d', '#3a2f14')).join('')
  )
}

// Seven-segment digits, 11 wide and 17 tall: top, upper left, upper right, middle, lower left, lower right, bottom.
const BARS = ['M1.5 0H8.5', 'M0 1.5V7', 'M10 1.5V7', 'M1.5 8.5H8.5', 'M0 10V15.5', 'M10 10V15.5', 'M1.5 17H8.5']
const LIT = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011']
const digit = (value: number, y: number): string =>
  `<path transform="translate(2 ${y + 1.5})" d="${BARS.filter((_, bar) => LIT[value]?.[bar] === '1').join('')}"/>`

/** One place of the clock: its digits on a strip that steps past a window. */
const place = (x: number, count: number, name: string): string =>
  `<svg x="${x}" y="27" width="14" height="20" viewBox="0 0 14 20"><g class="${name}">${Array.from({ length: count }, (_, at) => digit(at, at * 20)).join('')}</g></svg>`

/** A win takes over the clock and the title. */
const winLine = (win: string): string => `***  JACKPOT  ***  ${win.toUpperCase()}  `.padEnd(62, '* ').slice(0, 62).replace(/&/g, '&amp;').replace(/</g, '&lt;')

function player(win?: string): string {
  const keys = ['M6 5V13M16 5L8 9L16 13Z', 'M8 4.5L17 9L8 13.5Z', 'M8 5V13M14 5V13', 'M7 5H16V13H7Z', 'M7 5L15 9L7 13ZM17 5V13']
  const little = Array.from({ length: 15 }, (_, at) => `M${24 + at * 5} 63v${-[9, 12, 10, 13, 8, 11, 7, 9, 6, 8, 5, 6, 3, 5, 2][at]!}`).join('')

  return (
    panel('DECKAMP', 116) +
    screen(9, 20, 96, 47) +
    (SONG !== undefined && !SONG.isPlaying ? `<path d="M14 33h2.4v8H14ZM18 33h2.4v8H18Z" fill="${K.led}"/>` : `<path d="M14 33L20 37L14 41Z" fill="${K.led}"/>`) +
    `<g fill="none" stroke="${K.led}" stroke-width="2.2" stroke-linecap="square"${SONG !== undefined && !SONG.isPlaying ? ' class="wa-blink"' : ''}>` +
    (win === undefined
      ? place(40, 10, 'wa-m') + place(61, 6, 'wa-t') + place(77, 10, 'wa-s')
      : `<g stroke="${K.gold}">${[40, 61, 77].map(x => `<g transform="translate(${x} 27)">${digit(7, 0)}</g>`).join('')}</g>`) + '</g>' +
    box(56.5, 32, 2.4, 2.4, K.led) + box(56.5, 40, 2.4, 2.4, K.led) +
    `<path d="${little}" stroke="url(#wa-little)" stroke-width="3.6"/>` +
    screen(110, 20, 156, 14) +
    `<svg x="112" y="21" width="152" height="12" viewBox="0 0 152 12"><g class="wa-tick">` +
    [0, 322].map(x => `<text x="${x}" y="9.2" font-size="8.6" fill="${K.led}" textLength="316" xml:space="preserve">${win === undefined ? tickerText() : winLine(win)}</text>`).join('') + '</g></svg>' +
    screen(110, 38, 20, 12) + label('192', 112, 47, 8, K.led) + label('kbps', 133, 47, 7.4, '#c9cbe0') +
    screen(156, 38, 15, 12) + label('44', 158, 47, 8, K.led) + label('kHz', 174, 47, 7.4, '#c9cbe0') +
    label('mono', 206, 47, 7.4, '#63637f') + label('stereo', 232, 47, 7.4, K.led) +
    bevel(108, 58, 66, 7, '#e08a1e', '#12121d', '#62627f') + button(152, 56, 13, 11) +
    bevel(179, 58, 36, 7, '#1f9c34', '#12121d', '#62627f') + button(190, 56, 13, 11) +
    [['EQ', 220], ['PL', 244]].map(([text, x]) => bevel(Number(x), 56, 22, 11, '#34344c', K.edge[0], K.edge[1]) + label(String(text), Number(x) + 5, 64.5, 8, K.led)).join('') +
    bevel(14, 73, 248, 9, '#15151f', '#0c0c16', '#62627f') +
    `<g class="wa-seek">${bevel(15, 73, 28, 9, K.gold, '#fff0bd', '#5c4716')}</g>` +
    keys.map((key, at) => button(14 + at * 24, 89, 23, 18) + `<path transform="translate(${14 + at * 24} 89)" d="${key}" fill="${at === 2 ? 'none' : '#23242e'}" stroke="#23242e" stroke-width="${at === 2 ? 3 : 1.4}"/>`).join('') +
    button(141, 90, 22, 16) + '<path d="M147 99L152 94L157 99ZM147 101.5H157" fill="#23242e" stroke="#23242e" stroke-width="1.4"/>' +
    button(170, 90, 50, 15) + label('SHUFFLE', 195, 100.5, 8, '#23242e', 'middle') + button(222, 90, 40, 15) + label('REPEAT', 242, 100.5, 8, '#23242e', 'middle')
  )
}

function equalizer(): string {
  const levels = [30, 14, 10, 18, 27, 34, 36, 30, 22, 14, 11]
  const names = ['PRE', '60', '170', '310', '600', '1K', '3K', '6K', '12K', '14K', '16K']
  const x = (at: number): number => (at === 0 ? 20 : 60 + at * 18.4)
  const curve = levels.slice(1).map((level, at) => `${at === 0 ? 'M' : 'L'}${92 + at * 11.5} ${19 + level * 0.42}`).join('')

  return (
    panel('EQUALIZER', 116) +
    [['ON', 14], ['AUTO', 40]].map(([text, at]) => bevel(Number(at), 18, String(text).length * 6 + 10, 12, '#34344c', K.edge[0], K.edge[1]) + label(String(text), Number(at) + 5, 27, 8, K.led)).join('') +
    screen(86, 17, 117, 20) + `<path d="${curve}" fill="none" stroke="url(#wa-curve)" stroke-width="1.6" stroke-linejoin="round"/>` +
    button(213, 18, 50, 12) + label('PRESETS', 238, 27, 8, '#23242e', 'middle') +
    levels.map((level, at) => bevel(x(at), 42, 10, 58, 'url(#wa-slot)', '#12121d', '#62627f') + button(x(at) - 1, 42 + level, 12, 10)).join('') +
    names.map((name, at) => label(name, x(at) + 5, 110, 6.6, '#c9cbe0', 'middle')).join('')
  )
}

function playlist(): string {
  const rows = TRACKS.map(([made, madeTime], at) => {
    const title = at === NOW && SONG !== undefined ? xml(`${SONG.artist === '' ? '' : `${SONG.artist} - `}${SONG.title}`.slice(0, 34)) : made
    const time = at === NOW && SONG !== undefined ? clock(SONG.length) : madeTime
    const y = 34 + at * 18
    const fill = at === NOW ? '#fff' : K.led
    return (at === NOW ? box(12, y - 12.5, 243, 17, K.pick) : '') + label(`${at + 1}. ${title}`, 16, y, 10.4, fill) + label(time, 251, y, 10.4, fill, 'end')
  }).join('')

  return (
    panel('PLAYLIST', 300) + screen(10, 18, 247, 246) + rows + bevel(260, 18, 9, 246, '#1b1b2a', '#0c0c16', '#62627f') + button(261, 34, 7, 22) +
    ['ADD', 'REM', 'SEL', 'MISC'].map((text, at) => button(12 + at * 31, 272, 28, 18) + label(text, 26 + at * 31, 284, 8, '#23242e', 'middle')).join('') +
    screen(140, 272, 117, 18) + label(SONG === undefined ? '10:00 / 58:12' : `${clock(SONG.elapsed)} / ${clock(SONG.length)}`, 198, 284.5, 9.6, K.led, 'middle')
  )
}

function spectrum(isWin: boolean): string {
  let seed = 1997
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  let covers = ''

  for (let at = 0; at * PITCH < 1600; at += 1) {
    // Tall at the bass end, with a second swell on the right.
    const rest = Math.round(130 + 150 * Math.exp(-at / 12) + 90 * Math.exp(-(((at - 35) / 6) ** 2)) + next() * 70)
    const dance = Math.floor(next() * DANCES.length)
    // A loop of the dance is 4, 6 or 8 beats of the song's tempo; with no tempo known, its own easy pace.
    const pace = next()
    const bpm = SONG?.bpm ?? 0
    const loop = bpm >= 40 && bpm <= 240 ? ([4, 6, 8][Math.floor(pace * 3)] ?? 6) * 60 / bpm : 3.4 + pace * 2.6
    const cover = `<g transform="translate(${at * PITCH} ${FOOT - rest})"><g class="wa-${dance}" style="animation-duration:${loop.toFixed(2)}s;animation-delay:-${(next() * 6).toFixed(1)}s">` +
      `<path d="M0 ${isWin ? -1100 : -620}H${PITCH}V0H0Z" fill="${K.ground}"/><path d="M3 -24H${PITCH - 3}v5H3Z" fill="#aeb4c8"/></g></g>`
    covers += isWin ? `<g class="wj-climb" style="animation-delay:${(Math.abs(at - 24) * 0.022).toFixed(2)}s">${cover}</g>` : cover
  }

  return (
    (isWin ? `<path d="M0 0H1600V${FOOT - TALL + 1}H0Z" fill="#e8321e"/>` : '') + `<path d="M0 ${FOOT - TALL}H1600V${FOOT}H0Z" fill="url(#wa-heat)"/>${covers}` +
    // The gaps between cells, and the display's faint dots above them.
    `<path d="M0 0H1600V${FOOT}H0Z" fill="url(#wa-cells)"/>`
  )
}

// ---- The jackpot: the spectrum climbs to the top, drops, and leaves the word standing while a llama trots by. ----
/** How long the whole show takes, in milliseconds. */
export const JACKPOT_MS = 10_000
const FONT: Record<string, string> = {
  J: '00111 00010 00010 00010 00010 10010 01100', A: '01110 10001 10001 11111 10001 10001 10001', C: '01110 10001 10000 10000 10000 10001 01110',
  K: '10001 10010 10100 11000 10100 10010 10001', P: '11110 10001 10001 11110 10000 10000 10000', O: '01110 10001 10001 10001 10001 10001 01110',
  T: '11111 00100 00100 00100 00100 00100 00100',
}
const LLAMA = ['............#.#.', '............###.', '...........##.##', '...........#####', '............##..', '............##..', '#..........###..', '.#############..', '.#############..', '.#############..', '.#############..']
const LEGS = [['.##.##...##.##..', '.#...#...#...#..'], ['..###.....###...', '..#.#.....#.#...']]
const pixels = (rows: readonly string[], from: number): string =>
  rows.flatMap((row, y) => [...row].map((one, x) => (one === '#' ? `M${x * 7} ${(y + from) * 7}h7v7h-7Z` : ''))).join('')

const WIN_STYLE =
  '<style>.wj-climb{animation:wj-climb 2.6s cubic-bezier(.4,0,.3,1) both}@keyframes wj-climb{0%,100%{transform:translateY(0)}42%,58%{transform:translateY(-1000px)}}' +
  '.wj-in{opacity:0;animation:wj-in 7.6s ease-out 2.1s both}@keyframes wj-in{0%{opacity:0;transform:translateY(-60px)}5%{opacity:1;transform:translateY(8px)}8%,90%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(0)}}' +
  '.wj-bob{animation:wj-bob 1.8s ease-in-out infinite}@keyframes wj-bob{50%{transform:translateY(-12px)}}' +
  '.wj-walk{transform:translateX(120px);animation:wj-walk 6.6s linear 2.8s both}@keyframes wj-walk{0%{opacity:0;transform:translateX(230px)}6%,94%{opacity:1}100%{opacity:0;transform:translateX(1120px)}}' +
  '.wj-a{animation:wj-step .44s steps(1) infinite}.wj-b{animation:wj-step .44s steps(1) -.22s infinite}@keyframes wj-step{0%{opacity:1}50%{opacity:0}}' +
  '.wj-rain{opacity:0;animation:wj-rain 5s linear 2s both}@keyframes wj-rain{0%{opacity:0;transform:translateY(-900px)}10%,80%{opacity:.9}100%{opacity:0;transform:translateY(700px)}}</style>'

function jackpot(): string {
  let seed = 777
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const letters = [...'JACKPOT'].map((letter, at) => {
    const cells = (FONT[letter] ?? '').split(' ').flatMap((row, y) => [...row].map((one, x) => (one === '1' ? `M${x * 24} ${y * 34}h21v14h-21ZM${x * 24} ${y * 34 + 17}h21v14h-21Z` : ''))).join('')
    const x = 242 + at * 141
    return `<g class="wj-in" style="animation-delay:${(2.1 + at * 0.13).toFixed(2)}s"><g class="wj-bob" style="animation-delay:-${(at * 0.2).toFixed(1)}s"><path transform="translate(${x} 250)" d="${cells}" fill="url(#wj-gold)" opacity="${at === 0 || at === 6 ? 1 : 0.45}"/></g></g>`
  }).join('')
  const rain = [0, 1, 2].map(layer => {
    const coins = Array.from({ length: 16 }, () => `M${240 + Math.floor(next() * 980)} ${Math.floor(next() * 900)}h10v6h-10Z`).join('')
    return `<path class="wj-rain" style="animation-duration:${4.6 + layer}s" d="${coins}" fill="${['#ffd75a', '#f08a1c', '#57c81e'][layer]}"/>`
  }).join('')

  return (
    rain + letters +
    `<g class="wj-walk"><g transform="translate(0 606)" fill="#fff1c4"><path d="${pixels(LLAMA, 0)}"/><path class="wj-a" d="${pixels(LEGS[0] ?? [], LLAMA.length)}"/><path class="wj-b" d="${pixels(LEGS[1] ?? [], LLAMA.length)}"/></g></g>`
  )
}

const fade = (id: string, stops: readonly (readonly [number, string])[], units = ''): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"${units}>${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient>`
const heatOf = (): (readonly [number, string])[] => [0, 0.3, 0.52, 0.72, 1].map((at, i) => [at, K.heat[i] ?? '#fff'] as const)

/** The whole picture. Behind the Deck it is the spectrum alone, because the Deck is the player there. */
/** The clock, the seek bar and the dancing bars follow the song: set to where it is, and held still while it is paused. */
const songStyle = (): string => {
  if (SONG === undefined) return ''
  const e = Math.max(0, SONG.elapsed).toFixed(1)
  const seek = SONG.length > 0 ? `.wa-seek{animation-duration:${Math.round(SONG.length)}s;animation-delay:-${e}s}` : ''
  const held = SONG.isPlaying ? '' : '.wa-m,.wa-t,.wa-s,.wa-seek,.wa-0,.wa-1,.wa-2,.wa-3,.wa-4{animation-play-state:paused}.wa-blink{animation:wa-blink 1s steps(1) infinite}@keyframes wa-blink{50%{opacity:0}}'
  return `<style>.wa-m,.wa-t,.wa-s{animation-delay:-${e}s}${seek}${held}</style>`
}

/** What paints the picture: the skin and the song playing. */
export type DeckampLook = { skin?: DeckampSkin; song?: DeckampSong }

export function deckampScene(layout: Layout = 'edges', hasWindows = true, win?: string, look: DeckampLook = {}): string {
  K = PAINTS[look.skin ?? 'classic']
  SONG = look.song
  // The chat's words lie straight on the picture, so the spectrum is dimmer behind them.
  const [from, to] = layout === 'gaps' ? [390, 1072] : [500, 1200]
  const at = (y: number, window: string): string => `<g transform="translate(1234 ${y}) scale(${SIZE})">${window}</g>`
  const windows = `<g class="wa">${at(210, player(win))}${at(210 + 116 * SIZE, equalizer())}${at(210 + 232 * SIZE, playlist())}</g>`
  const shared =
    fade('wa-metal', [[0, K.metal[0]], [0.5, K.metal[1]], [1, K.metal[2]]]) +
    fade('wa-slot', [[0, '#d8421e'], [0.5, '#d6c424'], [1, '#1f9c34']]) +
    `<linearGradient id="wa-little" gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="63"><stop offset="0" stop-color="${K.heat[0]}"/><stop offset=".5" stop-color="${K.heat[2]}"/><stop offset="1" stop-color="${K.heat[4]}"/></linearGradient>` +
    `<linearGradient id="wa-curve" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="36"><stop offset="0" stop-color="${K.heat[1]}"/><stop offset=".5" stop-color="${K.heat[2]}"/><stop offset="1" stop-color="${K.led}"/></linearGradient>`

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' + STYLE + songStyle() + (win === undefined ? '' : WIN_STYLE) + '<defs>' +
    '<linearGradient id="wj-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="236"><stop offset="0" stop-color="#ff5a2e"/><stop offset=".45" stop-color="#ffd23c"/><stop offset="1" stop-color="#4fd62a"/></linearGradient>' +
    fade('wa-heat', heatOf()) + shared +
    `<pattern id="wa-cells" width="${PITCH}" height="${CELL}" patternUnits="userSpaceOnUse"><path d="M0 0H${PITCH}V4H0ZM0 0H3V${CELL}H0ZM${PITCH - 3} 0H${PITCH}V${CELL}H${PITCH - 3}Z" fill="${K.ground}"/><path d="M0 1h2v2H0ZM16 1h2v2H16Z" fill="#1d2338"/></pattern>` +
    `<linearGradient id="wa-calm" gradientUnits="userSpaceOnUse" x1="${from - 60}" y1="0" x2="${to + 60}" y2="0"><stop offset="0" stop-color="${K.ground}" stop-opacity="0"/><stop offset=".1" stop-color="${K.ground}" stop-opacity=".78"/><stop offset=".9" stop-color="${K.ground}" stop-opacity=".78"/><stop offset="1" stop-color="${K.ground}" stop-opacity="0"/></linearGradient>` +
    `</defs><rect width="1600" height="1000" fill="${K.ground}"/>` + spectrum(win !== undefined) +
    `<path d="M${from - 60} 0H${to + 60}V1000H${from - 60}Z" fill="url(#wa-calm)"/>` +
    (win === undefined ? '' : jackpot()) +
    (hasWindows ? windows : '') + '</svg>'
  )
}
