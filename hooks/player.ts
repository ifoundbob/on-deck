// The Deck as an old music player, shown with the DECKAMP theme. Drawn here as plain SVG; register.tsx lays the click areas over it.
import { BANDS, secondsIn } from './music'
import type { Mix, Song } from './music'

const GREEN = '#27e03c'
const GOLD = '#d8b45a'
const INK = '#23242e'
// Every part is this wide in pixels. The player's own drawing is 275 units wide.
export const WIDE = 340
const UNITS = 275
export const TOP_TALL = 104
export const KEYS_TALL = 34
export const HEAD_TALL = 20
export const ROW_TALL = 22

const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const box = (x: number, y: number, wide: number, tall: number, fill: string): string => `<path d="M${x} ${y}h${wide}v${tall}h${-wide}Z" fill="${fill}"/>`
/** A raised (or, with the colors swapped, a sunken) panel with thin edges. */
const bevel = (x: number, y: number, wide: number, tall: number, fill: string, light: string, dark: string): string =>
  box(x, y, wide, tall, dark) + box(x, y, wide - 1, tall - 1, light) + box(x + 1, y + 1, wide - 2, tall - 2, fill)
const screen = (x: number, y: number, wide: number, tall: number): string => bevel(x, y, wide, tall, '#000', '#12121d', '#62627f')
const button = (x: number, y: number, wide: number, tall: number): string => bevel(x, y, wide, tall, '#b4b9c6', '#f2f4f8', '#4b4e5e')
const label = (text: string, x: number, y: number, size: number, fill: string, anchor = 'start'): string =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(text)}</text>`

const svg = (wide: number, tall: number, pixels: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${tall}" width="${WIDE}" height="${pixels}" font-family="Menlo,monospace" font-weight="700">${body}</svg>`

/** A title bar with the gold pinstripes, `wide` units across. */
const title = (text: string, wide: number, y: number): string => {
  const half = text.length * 2.8 + 6
  const middle = wide / 2
  return (
    `<path d="${[y + 1.5, y + 4.5].map(at => `M8 ${at}H${middle - half}M${middle + half} ${at}H${wide - 8}`).join('')}" stroke="${GOLD}" stroke-width="1.4"/>` +
    label(text, middle, y + 6.4, 9, '#f4f0e2', 'middle')
  )
}

// Seven-segment digits, 10 wide and 17 tall: top, upper left, upper right, middle, lower left, lower right, bottom.
const BARS = ['M1.5 0H8.5', 'M0 1.5V7', 'M10 1.5V7', 'M1.5 8.5H8.5', 'M0 10V15.5', 'M10 10V15.5', 'M1.5 17H8.5']
const LIT = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011']
/** One place of the clock: its digits on a strip that steps past a window. */
const place = (x: number, count: number, name: string): string =>
  `<svg x="${x}" y="25" width="14" height="20" viewBox="0 0 14 20"><g class="${name}">` +
  Array.from({ length: count }, (_, at) => `<path transform="translate(2 ${at * 20 + 1.5})" d="${BARS.filter((_, bar) => LIT[at]?.[bar] === '1').join('')}"/>`).join('') + '</g></svg>'

/** The small spectrum under the clock. */
const dance = (): string =>
  Array.from({ length: 15 }, (_, at) => {
    const tall = [9, 12, 10, 13, 8, 11, 7, 9, 6, 8, 5, 6, 4, 5, 3][at] ?? 4
    return `<path class="pl-bar" style="animation-duration:${(1.5 + ((at * 7) % 5) * 0.28).toFixed(2)}s;animation-delay:-${((at * 11) % 7) * 0.31}s" d="M${24 + at * 5} 62v${-tall}" stroke="url(#pl-heat)" stroke-width="3.6"/>`
  }).join('')

/**
 * The display: the clock, and what is playing. With no song the clock counts from when the page was opened.
 * On a win it reads 7:77 and the title says so. `hasSkins`: a word in the title bar that puts on the first classic skin.
 */
export function playerTop(playing: string, isHeld: boolean, waiting: number, isWin = false, song?: Song, now = 0, source = 'apple', hasSkins = false): string {
  const isLoaded = song !== undefined && song.id !== ''
  const at = isLoaded ? Math.max(0, secondsIn(song, now)) : 0
  // The time is put on the beat (calm.ts, 7.5 a second) once, so that every digit of the clock turns in the same frame.
  const beat = Math.floor(at * 7.5 + 0.500001)
  const from = (loop: number): string => `animation-delay:-${((beat % (loop * 7.5)) / 7.5).toFixed(4)}s`
  const knob = 110 + ((song?.volume ?? 80) / 100) * 55
  const line = isWin ? 'JACKPOT  ***  JACKPOT  ***  ' : `${playing.toUpperCase()}  ***  `
  const run = Math.max(line.length, 30) * 5.2

  return svg(
    UNITS, 84, TOP_TALL,
    '<style>.pl-tick{animation:pl-tick ' + Math.round(run / 14) + `s linear infinite}@keyframes pl-tick{to{transform:translateX(${-run}px)}}` +
      '.pl-s{animation:pl-s 10s steps(10) infinite}@keyframes pl-s{to{transform:translateY(-200px)}}.pl-t{animation:pl-t 60s steps(6) infinite}@keyframes pl-t{to{transform:translateY(-120px)}}.pl-m{animation:pl-s 600s steps(10) infinite}' +
      '.pl-bar{transform-box:view-box;transform-origin:0 62px;animation:pl-bar 2s ease-in-out infinite}@keyframes pl-bar{0%,100%{transform:scaleY(1)}30%{transform:scaleY(.35)}60%{transform:scaleY(.8)}80%{transform:scaleY(.5)}}' +
      `.pl-seek{animation:pl-seek ${isLoaded && song.length > 0 ? `${song.length.toFixed(0)}s linear both` : '600s linear infinite'}}@keyframes pl-seek{to{transform:translateX(227px)}}` +
      (isLoaded ? `.pl-s{${from(10)}}.pl-t{${from(60)}}.pl-m{${from(600)}}.pl-seek{${from(1e6)}}` + (song.isPlaying ? '' : '.pl-s,.pl-t,.pl-m,.pl-seek,.pl-bar{animation-play-state:paused}') : '') + '</style>' +
      '<defs><linearGradient id="pl-heat" gradientUnits="userSpaceOnUse" x1="0" y1="49" x2="0" y2="62"><stop offset="0" stop-color="#e8321e"/><stop offset=".5" stop-color="#e6d224"/><stop offset="1" stop-color="#1fb52e"/></linearGradient>' +
      '<linearGradient id="pl-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#42425e"/><stop offset="1" stop-color="#2e2e45"/></linearGradient></defs>' +
      box(0, 0, UNITS, 84, 'url(#pl-metal)') + box(0, 0, UNITS, 1, '#7a7a9c') + box(0, 0, 1, 84, '#7a7a9c') + box(UNITS - 1, 0, 1, 84, '#0c0c16') +
      title('DECKAMP', UNITS, 5) + (hasSkins ? box(226, 3, 42, 10, '#40405b') + label('SKINS', 230, 11.2, 7.4, '#f4f0e2') + `<path d="M258 5.6L263 8.6L258 11.6Z" fill="${GOLD}"/>` : '') +
      screen(9, 18, 96, 48) +
      `<path d="${isHeld ? 'M14 31h2.4v8h-2.4ZM18 31h2.4v8h-2.4Z' : 'M14 31L20 35L14 39Z'}" fill="${GREEN}"/><g fill="none" stroke="${GREEN}" stroke-width="2.2" stroke-linecap="square">` +
      (isWin
        ? `<g stroke="${GOLD}">${[40, 61, 77].map(x => `<path transform="translate(${x + 2} 26.5)" d="${BARS.filter((_, bar) => LIT[7]?.[bar] === '1').join('')}"/>`).join('')}</g>`
        : place(40, 10, 'pl-m') + place(61, 6, 'pl-t') + place(77, 10, 'pl-s')) + '</g>' + box(56.5, 30, 2.4, 2.4, GREEN) + box(56.5, 38, 2.4, 2.4, GREEN) +
      dance() +
      screen(110, 18, 156, 15) +
      `<svg x="112" y="19" width="152" height="13" viewBox="0 0 152 13"><g class="pl-tick">` +
      [0, run].map(x => `<text x="${x}" y="9.8" font-size="8.6" fill="${GREEN}">${esc(line)}</text>`).join('') + '</g></svg>' +
      screen(110, 37, 20, 12) + label('192', 112, 46, 8, GREEN) + label('kbps', 133, 46, 7.4, '#c9cbe0') +
      screen(156, 37, 15, 12) + label('44', 158, 46, 8, GREEN) + label('kHz', 174, 46, 7.4, '#c9cbe0') +
      label('APPLE', 195, 46, 7.4, source === 'apple' ? GREEN : '#8a8aa6') + label('SPOTIFY', 226, 46, 7.4, source === 'spotify' ? GREEN : '#8a8aa6') +
      bevel(110, 56, 68, 7, '#e08a1e', '#12121d', '#62627f') + button(knob, 54, 13, 11) +
      label(waiting === 0 ? 'nothing waiting' : `${waiting} waiting`, 265, 62.5, 7.8, waiting === 0 ? '#8a8aa6' : GOLD, 'end') +
      bevel(9, 72, 257, 9, '#15151f', '#0c0c16', '#62627f') + `<g class="pl-seek">${bevel(10, 72, 28, 9, GOLD, '#fff0bd', '#5c4716')}</g>`,
  )
}

// The buttons, left to right: what each does, where it starts and how wide it is (in hundredths of the player), and its sign (a shape, or a word).
export const KEYS = [
  { id: 'prev', alt: 'Previous song', x: 3, wide: 10, sign: 'M7 5V13M18 5L10 9L18 13Z' },
  { id: 'play', alt: 'Play', x: 13, wide: 10, sign: 'M9 4.5L18 9L9 13.5Z' },
  { id: 'pause', alt: 'Pause', x: 23, wide: 10, sign: 'M10 5V13M16 5V13' },
  { id: 'stop', alt: 'Stop', x: 33, wide: 10, sign: 'M9 5H17V13H9Z' },
  { id: 'next', alt: 'Next song', x: 43, wide: 10, sign: 'M8 5L16 9L8 13ZM19 5V13' },
  { id: 'eject', alt: 'Pick a playlist', x: 54, wide: 10, sign: 'M8 10L13 5L18 10ZM8 13H18' },
  { id: 'shuffle', alt: 'Shuffle', x: 65, wide: 13, sign: 'SHUF' },
  { id: 'mixer', alt: 'Show or hide the equalizer', x: 79, wide: 9, sign: 'EQ' },
  { id: 'list', alt: 'Show or hide the playlist', x: 88, wide: 9, sign: 'PL' },
] as const

export function playerKeys(isListShown: boolean, isShuffled = false, isMixerShown = false): string {
  return svg(
    UNITS, 27.5, KEYS_TALL,
    box(0, 0, UNITS, 27.5, '#2e2e45') + box(0, 0, 1, 27.5, '#7a7a9c') + box(UNITS - 1, 0, 1, 27.5, '#0c0c16') + box(0, 26.5, UNITS, 1, '#0c0c16') +
      KEYS.map(key => ({ ...key, x: key.x * 2.75, wide: key.wide * 2.75 })).map(({ id, x, wide, sign }) =>
        sign.startsWith('M')
          ? button(x, 4, wide, 18) + `<path transform="translate(${x} 4)" d="${sign}" fill="${id === 'pause' ? 'none' : INK}" stroke="${INK}" stroke-width="${id === 'pause' ? 3 : 1.4}"/>`
          : button(x, 4, wide, 18) + box(x + 5, 11, 4, 4, (id === 'list' ? isListShown : id === 'mixer' ? isMixerShown : isShuffled) ? '#1fb52e' : '#6d7080') + label(sign, x + wide / 2 + 4, 16, 7.8, INK, 'middle'),
      ).join(''),
  )
}

export const MIX_TALL = 104
const FLOOR = 25.2 // where the sliders start, and how far they run
const RUN = 47
/** The equalizer: the preamp, the ten bands, and the curve they make. Each slider's middle, in units, is where register.tsx lays its click area. */
export function mixer(mix: Mix): string {
  const levels = mix.bands
  const middle = (band: number): number => (band === 0 ? 7 : 25 + band * 6) * 2.75
  const at = (level: number): number => FLOOR + 4 + ((12 - level) / 24) * (RUN - 8)
  const curve = levels.slice(1).map((level, band) => `${band === 0 ? 'M' : 'L'}${100 + band * 9} ${(14.5 - level * 0.4).toFixed(1)}`).join('')

  return svg(
    UNITS, 84, MIX_TALL,
    '<defs><linearGradient id="mx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8421e"/><stop offset=".5" stop-color="#d6c424"/><stop offset="1" stop-color="#1f9c34"/></linearGradient></defs>' +
      box(0, 0, UNITS, 84, '#2e2e45') + box(0, 0, UNITS, 1, '#7a7a9c') + box(0, 0, 1, 84, '#7a7a9c') + box(UNITS - 1, 0, 1, 84, '#0c0c16') + box(0, 83, UNITS, 1, '#0c0c16') +
      button(8.25, 8, 33, 13) + box(13, 12.5, 4, 4, mix.isOn ? '#1fb52e' : '#6d7080') + label('ON', 27, 17.2, 7.8, INK, 'middle') +
      screen(96, 7, 90, 15) + `<path d="${curve}" fill="none" stroke="#e6d224" stroke-width="1.4"/>` +
      button(203.5, 8, 63.25, 13) + label('PRESETS', 235, 17.2, 7.8, INK, 'middle') +
      levels.map((level, band) => {
        const x = middle(band)
        return `<rect x="${x - 2.5}" y="${FLOOR}" width="5" height="${RUN}" fill="url(#mx)" stroke="#0c0c16"/>` + button(x - 5, at(level) - 3.5, 10, 7) + label(BANDS[band] ?? '', x, 80.5, 6.6, '#c9cbe0', 'middle')
      }).join(''),
  )
}

/** What the list shows, as tabs. */
export const TABS = [['songs', 'SONGS'], ['lists', 'PLAYLISTS'], ['search', 'SEARCH']] as const
export const tabStrip = (now: string): string =>
  svg(WIDE, 26, 26, box(0, 0, WIDE, 26, '#2e2e45') + box(0, 0, 1, 26, '#7a7a9c') + box(WIDE - 1, 0, 1, 26, '#0c0c16') +
    TABS.map(([id, name], at) => {
      const x = WIDE * (0.02 + at * 0.32)
      return (id === now ? screen(x, 3, WIDE * 0.32 - 3, 20) : button(x, 3, WIDE * 0.32 - 3, 20)) + label(name, x + WIDE * 0.16 - 1.5, 17, 10.5, id === now ? GREEN : INK, 'middle')
    }).join(''))

/** The bar the search field sits on. */
export const searchBar = (): string => svg(WIDE, 42, 42, box(0, 0, WIDE, 42, '#2e2e45') + box(0, 0, 1, 42, '#7a7a9c') + box(WIDE - 1, 0, 1, 42, '#0c0c16'))

export type Track = { id: string; name: string; note: string }

const clip = (text: string, most: number): string => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text)

export const listFoot = (): string => svg(WIDE, 8, 8, box(0, 0, WIDE, 8, '#2e2e45') + box(0, 0, 1, 8, '#7a7a9c') + box(WIDE - 1, 0, 1, 8, '#0c0c16') + box(0, 7, WIDE, 1, '#0c0c16'))

/** The playlist's rows. */
export function listRows(tracks: readonly Track[], now: string): string {
  const tall = tracks.length * ROW_TALL
  return svg(
    WIDE, tall, tall,
    box(0, 0, WIDE, tall, '#2e2e45') + box(0, 0, 1, tall, '#7a7a9c') + box(WIDE - 1, 0, 1, tall, '#0c0c16') + box(9, 0, WIDE - 18, tall, '#000') +
      '<g font-family="Arial,Helvetica,sans-serif" font-weight="400">' +
      tracks.map(({ id, name, note }, at) => {
        const isNow = id === now
        const y = at * ROW_TALL
        return (
          (isNow ? box(9, y, WIDE - 18, ROW_TALL, '#1526b8') : '') +
          label(clip(name, note === '' ? 44 : 28), 15, y + 15.5, 13, isNow ? '#fff' : GREEN) +
          label(clip(note, 17), WIDE - 15, y + 15.5, 11.5, isNow ? '#dfe3ff' : '#1a9c2b', 'end')
        )
      }).join('') + '</g>',
  )
}

const hue = (red: number, green: number, blue: number): number => {
  const most = Math.max(red, green, blue)
  const span = most - Math.min(red, green, blue)
  if (span === 0) return 0
  const at = most === red ? ((green - blue) / span + 6) % 6 : most === green ? (blue - red) / span + 2 : (red - green) / span + 4
  return at * 60
}
const hex = (value: number): string => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0')

/** A page in the player's colors: green on black, with its warm accents kept as gold and red. `isPaper`: dark ink on a pale page. */
const recolor = (color: string, isPaper: boolean): string => {
  const full = color.length === 4 ? [...color.slice(1)].map(one => one + one).join('') : color.slice(1, 7)
  const [red, green, blue] = [0, 2, 4].map(at => Number.parseInt(full.slice(at, at + 2), 16)) as [number, number, number]
  const plain = (red * 0.3 + green * 0.59 + blue * 0.11) / 255
  const light = isPaper ? 1 - plain : plain
  const vivid = (Math.max(red, green, blue) - Math.min(red, green, blue)) / 255
  const turn = hue(red, green, blue)

  if (light < 0.26) return `#${hex(light * 50)}${hex(light * 90)}${hex(light * 70)}`
  if (vivid > 0.35 && (turn < 18 || turn > 335)) return '#ff5a3c'
  if (vivid > 0.35 && turn < 62) return '#e6c534'
  const strong = 0.45 + light * 0.6
  return `#${hex(light > 0.85 ? 150 : 39 * strong)}${hex(232 * strong)}${hex(light > 0.85 ? 160 : 60 * strong)}`
}

export function onScreen(source: string): string {
  const card = /<rect[^>]*rx="(?:16|10)"[^>]*fill="(#[0-9a-fA-F]{6})/.exec(source)?.[1] ?? '#000000'
  const isPaper = Number.parseInt(card.slice(3, 5), 16) > 150

  return source
    .replace(/((?:fill|stroke|stop-color|flood-color)(?:="|:))(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?=["';])/g, (_, name: string, color: string) => name + recolor(color, isPaper))
    .replace(/font-family="[^"]*"/g, 'font-family="Arial,Helvetica,sans-serif"')
    .replace(/<rect width="(\d+)" height="(\d+)" rx="(?:16|10)" fill="[^"]+"/g, '<rect width="$1" height="$2" fill="#000" stroke="#62627f" stroke-width="3"')
}
