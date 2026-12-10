// The DECKAMP band: a strip of player display above the message box. A little
// spectrum dances on the left, the song playing scrolls by on an LED marquee, the play or pause sign and the song's
// length sit on the right, and now and then the llama trots across. Paused, the bars lie down and the marquee holds.
// It wears the skin picked with /deckamp.
import { makeShow } from './flakes'
import type { Walker } from './flakes'

const WIDE = 1000
const TALL = 45
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const into = (now: number, period: number): string => `-${((now / 1000) % period).toFixed(2)}s`
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

export type BandSkin = 'classic' | 'sunset' | 'glacier' | 'ember'
type Paint = { led: string; dim: string; ground: string; edge: string; heat: readonly [string, string, string] }
const PAINTS: Record<BandSkin, Paint> = {
  classic: { led: '#27e03c', dim: '#0f4a1a', ground: '#07070f', edge: '#d8b45a', heat: ['#e8321e', '#e6d224', '#128a22'] },
  sunset: { led: '#ff9a4a', dim: '#5a2a18', ground: '#0d0610', edge: '#ff5fae', heat: ['#fff1a8', '#ff5a6e', '#4b1d7a'] },
  glacier: { led: '#86ecff', dim: '#1a4a5a', ground: '#040911', edge: '#d6ecf8', heat: ['#ffffff', '#4fd0f0', '#1a3a8a'] },
  ember: { led: '#ffb43a', dim: '#5a3410', ground: '#0c0704', edge: '#ec5a32', heat: ['#fff2b0', '#ff7a1e', '#6a1408'] },
}
export const isBandSkin = (v: unknown): v is BandSkin => typeof v === 'string' && Object.hasOwn(PAINTS, v)

export type BandSong = { title: string; artist: string; isPlaying: boolean; length: number } | null

// The llama, in its red scarf, trotting by alone.
const LLAMA: Walker = {
  body: ['............L.L.', '............LLL.', '...........LLKLL', '...........LLLLL', '...........RRRR.', '...........RLL..', 'L..........LLL..', '.LLLLLLLLLLLLL..', '.LLLLLLLLLLLLL..', '.LLLLLLLLLLLLL..', '.LLLLLLLLLLLLL..'],
  legs: [['.LL.LL...LL.LL..', '.L...L...L...L..'], ['..LLL.....LLL...', '..L.L.....L.L...']],
  sink: 3,
}
const SHOW = makeShow([LLAMA], 19970423, 'wl')

const xml = (text: string): string => text.replace(/[\u0000-\u001f]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

// The marquee's window, and one character's width at its size.
const SCREEN_X = 236
const SCREEN_W = 560
const CHAR = 8.43

/** The band: `song` is what the Deck hears playing (null: nothing), `skin` the one picked with /deckamp. */
export function ampBand(song: BandSong, skin: BandSkin = 'classic', now = Date.now()): { svg: string; alt: string } {
  const k = PAINTS[skin]
  const isHeld = song !== null && !song.isPlaying
  const words = (song === null ? 'NOTHING PLAYING  ***  PICK A SONG ON THE DECK' : `${song.artist === '' ? '' : `${song.artist} - `}${song.title}`).toUpperCase()
  // the line, said again until it fills the window, so the loop has no gap
  let line = `${words}  ***  `
  while (line.length * CHAR < SCREEN_W) line += `${words}  ***  `
  const run = line.length * CHAR
  const scroll = run / 40

  // the little spectrum: 26 bars, each on its own dance
  const next = random(1997)
  let bars = ''
  let css = ''
  for (let i = 0; i < 26; i += 1) {
    const rest = 0.35 + 0.5 * Math.exp(-i / 9) + next() * 0.2
    const name = `wb${i}`
    const steps = Array.from({ length: 6 }, () => (0.15 + next() * 0.85).toFixed(2))
    css += `@keyframes ${name}{${steps.map((s, at) => `${Math.round((at / 5) * 100)}%{transform:scaleY(${at === 5 ? steps[0] : s})}`).join('')}}`
    const tall = 30 * rest
    bars += `<rect x="${18 + i * 7.6}" y="${T(38 - tall)}" width="5.4" height="${T(tall)}" fill="url(#wbh)" style="transform-origin:0 38px;transform-box:view-box;animation:${name} ${(0.9 + next() * 0.7).toFixed(2)}s ease-in-out infinite;animation-delay:-${(next() * 2).toFixed(2)}s"/>`
  }

  const marquee = [0, run].map(x => `<text x="${T(SCREEN_X + 8 + x)}" y="28" class="wm">${xml(line)}</text>`).join('')
  const sign = song === null ? '' : song.isPlaying ? `<path d="M824 15L836 22L824 29Z" fill="${k.led}"/>` : `<path d="M823 15h4v14h-4ZM831 15h4v14h-4Z" fill="${k.led}" class="wbk"/>`
  const length = song === null || song.length <= 0 ? '' : `<text x="846" y="28" class="wt">${clock(song.length)}</text>`

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}">` +
    '<style>text{font-family:Menlo,monospace;font-weight:700}' +
    `.wm{font-size:14px;fill:${k.led};white-space:pre}.wt{font-size:13px;fill:${k.led}}` +
    `.wr{animation:wr ${scroll.toFixed(1)}s linear infinite;animation-delay:${into(now, scroll)}}@keyframes wr{to{transform:translateX(-${T(run)}px)}}` +
    '.wbk{animation:wbk 1s steps(1) infinite}@keyframes wbk{50%{opacity:0}}' +
    css + (isHeld ? '.wsp rect{animation-play-state:paused!important;transform:scaleY(.12)!important}.wr{animation-play-state:paused}' : '') +
    SHOW.css + '.s{animation:s .6s steps(1) infinite}.t{animation:s .6s steps(1) -.3s infinite}@keyframes s{0%{opacity:1}50%{opacity:0}}</style>' +
    `<defs><linearGradient id="wbh" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="38"><stop offset="0" stop-color="${k.heat[0]}"/><stop offset=".5" stop-color="${k.heat[1]}"/><stop offset="1" stop-color="${k.heat[2]}"/></linearGradient>` +
    `<clipPath id="wbc"><rect x="${SCREEN_X}" y="8" width="${SCREEN_W}" height="28" rx="2"/></clipPath>` +
    `<pattern id="wbd" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="1.4" height="1.4" fill="${k.dim}"/></pattern></defs>` +
    // the panel: dark, with the skin's pinstripe along the top
    `<rect x="10" y="3" width="${WIDE - 20}" height="40" rx="3" fill="${k.ground}" opacity=".92"/>` +
    `<path d="M14 5.5H${WIDE - 14}" stroke="${k.edge}" stroke-width="1" opacity=".6"/>` +
    `<g class="wsp">${bars}</g>` +
    `<rect x="${SCREEN_X}" y="8" width="${SCREEN_W}" height="28" rx="2" fill="#000"/><rect x="${SCREEN_X}" y="8" width="${SCREEN_W}" height="28" fill="url(#wbd)" opacity=".5"/>` +
    `<g clip-path="url(#wbc)"><g class="wr">${marquee}</g></g>` +
    `<rect x="${SCREEN_X}" y="8" width="${SCREEN_W}" height="28" rx="2" fill="none" stroke="${k.dim}"/>` +
    sign + length +
    SHOW.draw(TALL - 2, now) + '</svg>'

  return {
    svg,
    alt: song === null
      ? 'A music player display above the message box: a little dancing spectrum and an LED marquee with nothing playing, and a llama trotting by now and then'
      : `A music player display above the message box: a little spectrum, and ${xml(words)} scrolling on an LED marquee${isHeld ? ', paused' : ''}, with a llama trotting by now and then`,
  }
}
