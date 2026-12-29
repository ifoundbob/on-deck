// DECKAMP in a classic Winamp skin from your own folder. tools/skin-pack.mjs cuts the skin into the pieces drawn here;
// register.tsx lays the click areas over them. Every place is in the skin's own units, 275 across.
import { secondsIn } from './music'
import type { Mix, Song } from './music'
import { TABS, WIDE } from './player'
import type { Track } from './player'

/** A skin's pieces, each a PNG in base64. A pair is [off, on]. */
export type SkinPack = {
  file: string; name: string
  main: string; play: string; pause: string; volume: string[]; seek: string; digits: string; font: string; ink: string; cover: string
  shuffle: string[]; eqKey: string[]; listKey: string[]
  eq: string; eqOn: string[]; slider: string[]; curve: string[]
  top: string; left: string; right: string; foot: string; knob: string
  colors: { normal: string; current: string; ground: string; picked: string; font: string }
  /** What the club is painted with (club.ts): the window's average colour, the paper under the letters, the spectrum from the bottom up. */
  paint: { body: string; paper: string; bars: string[] }
}
/** A click area: its key, where it is, and whether it lights up under the pointer (a slider does not). */
export type Area = { key: string; x: number; y: number; wide: number; tall: number; isKey: boolean }

const W = 275
const TEXTS = ['play', 'pause', 'main', 'seek', 'digits', 'font', 'ink', 'cover', 'eq', 'top', 'left', 'right', 'foot', 'knob'] as const
const LISTS = [['volume', 28], ['shuffle', 2], ['eqKey', 2], ['listKey', 2], ['eqOn', 2], ['slider', 28], ['curve', 19]] as const
const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
/** What the packer printed, or undefined when a piece is missing: a skin is drawn whole or not at all. */
export function parsePack(text: string): SkinPack | undefined {
  try {
    const pack = JSON.parse(text) as Record<string, any>
    const isWhole =
      typeof pack.file === 'string' && typeof pack.name === 'string' && TEXTS.every(key => typeof pack[key] === 'string') &&
      LISTS.every(([key, many]) => Array.isArray(pack[key]) && pack[key].length === many && pack[key].every((one: unknown) => typeof one === 'string')) &&
      isColor(pack.ink) && pack.curve.every(isColor) && ['normal', 'current', 'ground', 'picked'].every(key => isColor(pack.colors?.[key])) &&
      isColor(pack.paint?.body) && isColor(pack.paint?.paper) && Array.isArray(pack.paint?.bars) && pack.paint.bars.length === 16 && pack.paint.bars.every(isColor)
    if (!isWhole) return undefined

    return { ...(pack as SkinPack), colors: { ...pack.colors, font: String(pack.colors.font ?? '').replace(/[^\w -]/g, '') || 'Arial' } as SkinPack['colors'] }
  } catch {
    return undefined
  }
}

const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const clip = (text: string, most: number): string => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text)
const image = (data: string, x: number, y: number, wide: number, tall: number, more = ''): string =>
  `<image${more} x="${x}" y="${y}" width="${wide}" height="${tall}" href="data:image/png;base64,${data}"/>`
const box = (x: number, y: number, wide: number, tall: number, fill: string): string => `<path d="M${x} ${y}h${wide}v${tall}h${-wide}Z" fill="${fill}"/>`
const word = (text: string, x: number, y: number, size: number, fill: string, anchor = 'start'): string =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(text)}</text>`
// The pieces come at three times their size, so the app can shrink them smoothly: every pixel of the skin is then equally wide.
const svg = (tall: number, pixels: number, body: string, font = 'Arial'): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${tall}" width="${WIDE}" height="${pixels}" preserveAspectRatio="none" font-family="${font},Arial,sans-serif">` +
  `${body}</svg>`

const light = (color: string): number =>
  [1, 3, 5].map(at => (Number.parseInt(color.slice(at, at + 2), 16) / 255) ** 2.2).reduce((sum, one, at) => sum + one * ([0.2126, 0.7152, 0.0722][at] ?? 0), 0)
export const contrast = (one: string, two: string): number => (Math.max(light(one), light(two)) + 0.05) / (Math.min(light(one), light(two)) + 0.05)
/** The skin's ink that reads best on its picked row. */
export const pickedInk = ({ colors }: SkinPack): string =>
  contrast(colors.current, colors.picked) >= Math.min(4.5, contrast(colors.normal, colors.picked)) ? colors.current : colors.normal

// ---- The skin's own letters: 5 by 6, no lower case, few accents ----
const LETTERS = ['abcdefghijklmnopqrstuvwxyz"@   ', "0123456789….:()-'!_+\\/[]^&%,=$#", 'åöä?*']
const ALIKE: Readonly<Record<string, string>> = { '’': "'", '‘': "'", '`': "'", '“': '"', '”': '"', '–': '-', '—': '-', ';': ':', '{': '[', '}': ']', '<': '(', '>': ')', '|': '/', '~': '-', '·': '.', '•': '*' }
export const cell = (letter: string): [number, number] | undefined => {
  const row = LETTERS.findIndex(line => line.includes(letter))
  return row < 0 ? undefined : [row, LETTERS[row]!.indexOf(letter)]
}
/** The line in letters the skin has; undefined when one has no likeness there, as in Greek or Japanese. */
export const spelled = (line: string): string[] | undefined => {
  const letters = [...line.toLowerCase()].map(one => {
    const like = ALIKE[one] ?? one
    return cell(like) !== undefined ? like : like.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  })
  return letters.every(one => one.length === 1 && cell(one) !== undefined) ? letters : undefined
}

export const MAIN_TALL = 143
// Everything here moves on the Deck's beat (calm.ts): a picture that changes 60 times a second keeps the graphics chip busy.
const BEAT = 1 / 15
const BARS = [9, 12, 14, 10, 13, 15, 8, 11, 7, 9, 12, 6, 8, 5, 6, 4, 5, 3, 2]
/** A bar's way in 18 steps of two beats: where each stretch starts, how high the bar is there, and its steps. */
const bounce = (name: string, stops: readonly (readonly [number, number, number])[]): string =>
  `@keyframes ${name}{${stops.map(([at, high, steps]) => `${((at / 18) * 100).toFixed(6)}%{transform:translateY(calc(var(--h)*-${high}px));animation-timing-function:steps(${steps})}`).join('')}}`
/** The main window: the skin's face, with the clock, the title, the bars and the song's place moving on it by themselves. */
export function skinMain(pack: SkinPack, look: { playing: string; isHeld: boolean; isWin: boolean; song?: Song; now: number; isListShown: boolean; isMixerShown: boolean }): string {
  const { playing, isHeld, isWin, song, now, isListShown, isMixerShown } = look
  const isLoaded = song !== undefined && song.id !== ''
  const at = isLoaded ? Math.max(0, secondsIn(song, now)) : 0
  // The time is put on the beat once, so that every digit of the clock turns in the same frame.
  const beat = Math.floor(at / BEAT + 0.500001)
  const from = (loop: number): string => `animation-delay:-${((beat % (loop / BEAT)) * BEAT).toFixed(6)}s`
  const line = isWin ? 'JACKPOT  ***  JACKPOT  ***  ' : `${clip(playing, 90)}  ***  `
  const letters = spelled(line)
  const run = Math.max([...line].length, 31) * 5
  const title =
    letters === undefined
      ? word(line, 0, 5.4, 7, pack.ink)
      : letters.map((one, place) => {
          const [row, column] = cell(one) ?? [0, 30]
          return one === ' ' ? '' : `<svg x="${place * 5}" width="5" height="6" viewBox="${column * 7 + 1} ${row * 8 + 1} 5 6"><use href="#f"/></svg>`
        }).join('')
  const place = (x: number, name: string): string => `<svg x="${x}" y="26" width="9" height="13" viewBox="0 0 9 13"><g class="${name}"><use href="#d"/></g></svg>`
  const still = (x: number, digit: number): string => `<svg x="${x}" y="26" width="9" height="13" viewBox="0 ${digit * 20} 9 13"><use href="#d"/></svg>`
  // The song's knob goes about a pixel at a time, each step a whole number of beats, and arrives with the song.
  const length = isLoaded && song.length > 0 ? song.length : 600
  const beats = Math.max(1, Math.round(length / 219 / BEAT))
  const steps = Math.max(1, Math.round(length / (beats * BEAT)))
  const seconds = `${(steps * beats * BEAT).toFixed(6)}s steps(${steps}) ${isLoaded && song.length > 0 ? 'both' : 'infinite'}`

  return svg(
    116, MAIN_TALL,
    `<style>.t{animation:t ${(run * BEAT).toFixed(6)}s steps(${run}) infinite}@keyframes t{to{transform:translateX(${-run}px)}}` +
      '.s{animation:s 10s steps(10) infinite}@keyframes s{to{transform:translateY(-200px)}}.k{animation:k 60s steps(6) infinite}@keyframes k{to{transform:translateY(-120px)}}.m{animation:s 600s steps(10) infinite}.h{animation:s 6000s steps(10) infinite}' +
      '.b{animation:b 2.4s infinite}.c{animation:c 2.4s infinite}' +
      bounce('b', [[0, 1, 6], [6, 0.35, 6], [12, 0.8, 3], [15, 0.5, 3], [18, 1, 1]]) + bounce('c', [[0, 0.7, 3], [3, 1, 6], [9, 0.45, 3], [12, 0.9, 6], [18, 0.7, 1]]) +
      `.p{animation:p ${seconds}}@keyframes p{to{transform:translateX(219px)}}` +
      (isLoaded ? `.s{${from(10)}}.k{${from(60)}}.m{${from(600)}}.h{${from(6000)}}.p{${from(1e6)}}` + (song.isPlaying ? '' : '.s,.k,.m,.h,.p,.b,.c{animation-play-state:paused}') : '') + '</style>' +
      `<defs>${image(pack.digits, 0, 0, 9, 200, ' id="d"')}${image(pack.font, 0, 0, 217, 24, ' id="f"')}${image(pack.cover, 0, 0, 3, 18, ' id="c"')}<g id="l">${title}</g></defs>` +
      image(pack.main, 0, 0, W, 116) +
      image(isHeld ? pack.pause : pack.play, 24, 28, 11, 9) +
      (isWin ? still(48, 0) + still(60, 7) + still(78, 7) + still(90, 7) : place(48, 'h') + place(60, 'm') + place(78, 'k') + place(90, 's')) +
      '<svg x="24" y="43" width="76" height="16" viewBox="0 0 76 16">' +
      BARS.map((tall, bar) => `<g transform="translate(${bar * 4} -2)"><g class="${bar % 2 === 0 ? 'b' : 'c'}" style="--h:${tall};animation-delay:-${(((bar * 11) % 18) * 2 * BEAT).toFixed(6)}s"><use href="#c"/></g></g>`).join('') + '</svg>' +
      `<svg x="111" y="27" width="154" height="6" viewBox="0 0 154 6"><g class="t"><use href="#l"/><use href="#l" x="${run}"/></g></svg>` +
      image(pack.volume[Math.round(Math.min(1, Math.max(0, (song?.volume ?? 80) / 100)) * 27)] ?? '', 107, 57, 68, 13) +
      image(pack.eqKey[isMixerShown ? 1 : 0] ?? '', 219, 58, 23, 12) + image(pack.listKey[isListShown ? 1 : 0] ?? '', 242, 58, 23, 12) +
      image(pack.shuffle[song?.isShuffled === true ? 1 : 0] ?? '', 164, 89, 47, 15) +
      `<g class="p">${image(pack.seek, 16, 72, 29, 10)}</g>`,
  )
}
const key = (id: string, x: number, y: number, wide: number, tall: number, isKey = true): Area => ({ key: id, x, y, wide, tall, isKey })
export const MAIN_AREAS: readonly Area[] = [
  key('press-volume', 107, 57, 68, 13, false), key('press-mixer', 219, 57, 23, 13), key('press-list', 242, 57, 23, 13), key('press-seek', 16, 71, 248, 12, false),
  key('press-prev', 16, 88, 23, 18), key('press-play', 39, 88, 23, 18), key('press-pause', 62, 88, 23, 18), key('press-stop', 85, 88, 23, 18), key('press-next', 108, 88, 22, 18),
  key('press-eject', 136, 88, 22, 18), key('press-shuffle', 164, 88, 47, 18),
]

/** Areas as rows from top to bottom; those that share a `y` stand side by side, left to right. */
export const areaRows = (areas: readonly Area[]): Area[][] => {
  const rows = new Map<number, Area[]>()
  for (const one of areas) rows.set(one.y, [...(rows.get(one.y) ?? []), one])
  return [...rows].sort(([one], [two]) => one - two).map(([, row]) => [...row].sort((one, two) => one.x - two.x))
}

/** The app takes whole percentages alone, so a click area's edges are the nearest ones. */
export const percent = (at: number, of: number): number => Math.round((at / of) * 100)

/** Where a click on one of the skin's sliders sets it: the knob's middle comes to the pointer. Any other place is left as it is. */
export const skinPlace = (element: string, x: number, y: number): [number, number] => {
  // From the share of the click area to the skin's own units, and from there to the share of the knob's run.
  const set = (at: number, from: number, size: number, of: number, start: number, run: number): number => {
    const [low, high] = [percent(from, of), percent(from + size, of)]
    return Math.min(1, Math.max(0, (((low + at * (high - low)) / 100) * of - start) / run))
  }
  const area = [...MAIN_AREAS, ...MIXER_AREAS].find(one => one.key === element)
  if (area === undefined) return [x, y]
  if (element === 'press-volume') return [set(x, area.x, area.wide, W, 114, 54), y]
  if (element === 'press-seek') return [set(x, area.x, area.wide, W, 30.5, 219), y]
  return [x, element.startsWith('band-') ? set(y, area.y, area.tall, 116, 43.5, 52) : y]
}

// ---- What a classic skin has no place for, on plain strips in the skin's playlist colours ----
export const STRIP_TALL = 21
const strip = ({ colors }: SkinPack, body: string): string => svg(17, STRIP_TALL, box(0, 0, W, 17, colors.ground) + `<g font-weight="700">${body}</g>`, colors.font)
/** Which app plays, which skin is on, and what is waiting. */
export function appStrip(pack: SkinPack, source: string, waiting: number): string {
  const { colors } = pack
  const app = (id: string, name: string, x: number, wide: number): string =>
    (id === source ? box(x, 2, wide, 13, colors.picked) : '') + word(name, x + wide / 2, 11.6, 8, id === source ? pickedInk(pack) : colors.normal, 'middle')

  return strip(pack,
    app('apple', 'APPLE', 8, 34) + app('spotify', 'SPOTIFY', 44, 44) +
      `<path d="M101 5.5V11.5L97 8.5ZM213 5.5V11.5L217 8.5Z" fill="${colors.normal}"/>` + word(clip(pack.name, 24), 157, 11.4, 7.6, colors.normal, 'middle') +
      (waiting === 0 ? '' : word(`${waiting} waiting`, 266, 11.4, 7.6, colors.normal, 'end')))
}
export const STRIP_AREAS: readonly Area[] = [key('press-apple', 8, 1, 34, 15), key('press-spotify', 44, 1, 44, 15), key('press-skin', 93, 1, 128, 15)]

export const skinTabs = (pack: SkinPack, now: string): string =>
  strip(pack, TABS.map(([id, name], at) => (id === now ? box(8 + at * 87.5, 2, 84, 13, pack.colors.picked) : '') + word(name, 50 + at * 87.5, 11.6, 8, id === now ? pickedInk(pack) : pack.colors.normal, 'middle')).join(''))
export const TAB_AREAS: readonly Area[] = TABS.map(([id], at) => key(`tab-${id}`, 8 + at * 87.5, 1, 84, 15))

/** The equalizer: the preamp, the ten bands, and the curve they make in the colours the skin gives each height. */
export function skinMixer(pack: SkinPack, mix: Mix): string {
  const levels = mix.bands.map(level => Math.min(1, Math.max(0, (level + 12) / 24)))
  const rows = new Map<number, string>()
  let last: number | undefined
  for (let x = 0; x < 109; x += 1) {
    const at = (x / 108) * 9
    const band = Math.min(8, Math.floor(at))
    const ease = (1 - Math.cos((at - band) * Math.PI)) / 2
    const y = Math.round((1 - ((levels[band + 1] ?? 0) * (1 - ease) + (levels[band + 2] ?? 0) * ease)) * 18)
    for (let step = Math.min(y, last ?? y); step <= Math.max(y, last ?? y); step += 1) rows.set(step, `${rows.get(step) ?? ''}M${88 + x} ${17 + step}h1v1h-1Z`)
    last = y
  }

  return svg(
    116, MAIN_TALL,
    image(pack.eq, 0, 0, W, 116) + image(pack.eqOn[mix.isOn ? 1 : 0] ?? '', 14, 18, 26, 12) +
      [...rows].map(([y, path]) => `<path d="${path}" fill="${pack.curve[y] ?? pack.colors.current}"/>`).join('') +
      levels.map((level, band) => image(pack.slider[Math.round(level * 27)] ?? '', band === 0 ? 21 : 60 + band * 18, 38, 14, 63)).join(''),
  )
}
export const MIXER_AREAS: readonly Area[] = [
  key('press-mixon', 14, 18, 26, 12), key('press-presets', 217, 18, 44, 12),
  ...Array.from({ length: 11 }, (_, band) => key(`band-${band}`, band === 0 ? 19 : 58 + band * 18, 38, 18, 63, false)),
]

// ---- The playlist ----
const side = (pack: SkinPack, tall: number): string =>
  box(12, 0, 243, tall, pack.colors.ground) + image(pack.left, 0, 0, 12, 406) + image(pack.right, 255, 0, 20, 406)
export const skinListTop = (pack: SkinPack): string => svg(20, 25, image(pack.top, 0, 0, W, 20))
export const skinListFoot = (pack: SkinPack): string => svg(38, 47, image(pack.foot, 0, 0, W, 38))
export const skinSearch = (pack: SkinPack): string => svg(34, 42, side(pack, 34))
/** `row`: how tall each row is, in pixels. */
export function skinRows(pack: SkinPack, tracks: readonly Track[], now: string, row: number): string {
  const { colors } = pack
  const each = (row * W) / WIDE
  const tall = tracks.length * each

  return svg(
    Number(tall.toFixed(3)), tracks.length * row,
    side(pack, tall) +
      tracks.map(({ id, name, note }, at) => {
        const isNow = id === now
        const y = at * each
        const ink = isNow ? pickedInk(pack) : colors.normal
        return (isNow ? box(12, Number(y.toFixed(2)), 243, Number(each.toFixed(2)), colors.picked) : '') +
          word(clip(name, note === '' ? 42 : 27), 16, Number((y + each * 0.7).toFixed(2)), 9.8, ink) +
          word(clip(note, 16), 251, Number((y + each * 0.7).toFixed(2)), 9, ink, 'end')
      }).join('') +
      image(pack.knob, 260, 0, 8, 18),
    colors.font,
  )
}
