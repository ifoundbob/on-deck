// The pages of the Claude-Boy Deck: Radio, and the five of Data. Facts in, one picture out, in the slices of boy-art.ts.
import { BLINK, BOOK, C, CHAR, G, GOGGLES, L, LANTERN, MIDDLE, P, PHONES, R, T, WRIST, X0, X1, claude, clip, corners, dice, dimOf, each, fold, lin, mix, n, rad, slice, title } from './boy-art'
import type { HitArea, Phosphor, Slice } from './boy-art'
import type { Kind } from './weather'

export type Pressed = Slice & { areas: HitArea[] }
const WIDE = X1 - X0
const area = (key: string, x: number, y: number, wide: number, tall: number, isKey = true): HitArea => ({ key, x, y, wide, tall, isKey })

// ---- RADIO
export type RadioNow = { id: string; name: string; artist: string; isPlaying: boolean; at: number; length: number; volume: number; isShuffled: boolean; source: string; note: string }
const clock = (s: number): string => { const t = Math.max(0, Math.floor(s)); return t >= 3600 ? `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
/** Every song has a station of its own on the dial, the same one each time it plays. */
export const stationOf = (id: string): number => [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7) / 9973
export const dialArt = (p: Phosphor, now: RadioNow): Slice => {
  const cx = MIDDLE
  const next = dice(5 + Math.round(stationOf(now.id) * 900))
  const angle = (part: number): number => Math.PI * (1.12 + part * 0.76)
  const dial = each(41, i => {
    const a = angle(i / 40)
    const isBig = i % 5 === 0
    const reach = 176 - (isBig ? 15 : 8)

    return L(`M${n(cx + Math.cos(a) * 176)} ${n(190 + Math.sin(a) * 176)}L${n(cx + Math.cos(a) * reach)} ${n(190 + Math.sin(a) * reach)}`, isBig ? p.ink : p.mid, isBig ? 1.6 : 1) + (isBig ? T(cx + Math.cos(a) * 149, 194 + Math.sin(a) * 149, 10, String(88 + i / 2.5), dimOf(p), { anchor: 'middle' }) : '')
  })
  const wave = each(39, i => {
    const b = now.id === '' ? 2 : 6 + 34 * Math.abs(Math.sin(i * 0.61) * Math.cos(i * 0.23)) * next(0.6, 1.1)

    return R(X0 + 34 + i * 6.2, 132 - b, 4, b, i % 13 === 5 ? p.bright : p.ink, now.isPlaying ? `class="w${i % 5}"` : 'opacity=".6"')
  })
  const a = angle(0.06 + 0.88 * stationOf(now.id))
  const name = now.id === '' ? 'NOTHING PLAYING' : now.name.toUpperCase()
  const size = Math.max(10.5, Math.min(13.5, WIDE / (Math.max(1, name.length) * CHAR)))
  const under = now.note !== '' ? now.note : now.id === '' ? 'PRESS PLAY, OR PICK A LIST' : now.artist

  return slice(
    178,
    dial + (now.id === '' ? '' : L(`M${n(cx + Math.cos(a) * 88)} ${n(190 + Math.sin(a) * 88)}L${n(cx + Math.cos(a) * 180)} ${n(190 + Math.sin(a) * 180)}`, p.lamp, 2.4)) + wave + L(`M${X0 + 30} 133h248`, p.mid, 1.2) +
      G(cx, 154, Math.round(size * 10) / 10, clip(name, Math.floor(WIDE / (size * CHAR))), p.bright, { anchor: 'middle' }) + T(cx, 171, 10.5, clip(under.toUpperCase(), 48), now.note !== '' ? p.lamp : p.ink, { anchor: 'middle' }),
    '',
    now.isPlaying ? '[class^=w]{transform-box:fill-box;transform-origin:bottom;animation:w 2.4s ease-in-out infinite alternate}.w1{animation-duration:1.9s!important}.w2{animation-delay:-1.1s!important}.w3{animation-duration:2.9s!important}.w4{animation-delay:-.6s!important}@keyframes w{from{transform:scaleY(.45)}to{transform:scaleY(1)}}' : '',
  )
}
/** The keys under the dial: back, play, on; the place in the song; loudness, shuffle, and which app plays. In both styles, on the glass. */
export const keysArt = (p: Phosphor, now: RadioNow): Pressed => {
  const cx = MIDDLE
  const dim = dimOf(p)
  const key = (x: number, d: string, isMain = false): string => (isMain ? R(x - 26, 6, 52, 28, p.ink, 'opacity=".14"') + R(x - 24, 8, 48, 24, p.ink) : R(x - 21, 8, 42, 24, p.ground, `fill-opacity=".4" stroke="${p.mid}" stroke-width="1.3"`)) + `<g transform="translate(${n(x)} 20)">${P(d, isMain ? p.ground : p.ink)}</g>`
  const [from, long] = [X0 + 48, WIDE - 96]
  const part = now.length > 0 ? Math.min(1, now.at / now.length) : 0
  const isApple = now.source !== 'spotify'

  return {
    ...slice(
      90,
      key(cx - 72, 'M-9 -6h2.5v12h-2.5zM8 -6v12l-7 -6zM1 -6v12l-7 -6z') + key(cx, now.isPlaying ? 'M-6 -7h4.5v14h-4.5zM2 -7h4.5v14h-4.5z' : 'M-5 -8l12 8l-12 8z', true) + key(cx + 72, 'M6.5 -6h2.5v12h-2.5zM-8 -6v12l7 -6zM-1 -6v12l7 -6z') +
        T(X0, 54, 10, now.length > 0 ? clock(now.at) : '-:--', p.ink) + R(from, 46.5, long, 7, 'none', `stroke="${p.mid}"`) + R(from + 1, 47.5, Math.max(0, (long - 2) * part), 5, p.ink) + T(X1, 54, 10, now.length > 0 ? clock(now.length) : '-:--', p.ink, { anchor: 'end' }) +
        T(X0, 76, 10, 'VOL', dim) + each(12, i => R(X0 + 28 + i * 7.6, 68, 5.2, 9, i < Math.round((now.volume / 100) * 12) ? p.ink : 'none', `stroke="${p.mid}" stroke-width=".9"`)) +
        T(X0 + 134, 76, 10, 'SHUFFLE', now.isShuffled ? p.bright : dim) + (now.isShuffled ? L(`M${X0 + 134} 80h42`, p.bright, 1.4) : '') +
        T(X1 - 60, 76, 10, 'MUSIC', isApple ? p.bright : dim, { anchor: 'end' }) + T(X1, 76, 10, 'SPOTIFY', isApple ? dim : p.bright, { anchor: 'end' }) + L(isApple ? `M${X1 - 90} 80h30` : `M${X1 - 42} 80h42`, p.bright, 1.4),
    ),
    areas: [
      area('press-prev', cx - 96, 4, 48, 32), area(now.isPlaying ? 'press-pause' : 'press-play', cx - 26, 4, 52, 32), area('press-next', cx + 48, 4, 48, 32),
      area('press-seek', from, 40, long, 20, false),
      area('press-volume', X0 + 27, 62, 93, 22, false), area('press-shuffle', X0 + 130, 62, 52, 22), area('press-apple', X1 - 96, 62, 40, 22), area('press-spotify', X1 - 48, 62, 50, 22),
    ],
  }
}
export type ListRow = { id: string; name: string; note: string }
/** The list under the dial, a line for each song or playlist. The one that plays is lit. */
export const listArt = (p: Phosphor, rows: readonly ListRow[], now: string): Pressed => {
  const TALL = 22

  return {
    ...slice(rows.length * TALL + 6, rows.map((one, i) => {
      const isNow = one.id === now
      const note = clip(one.note, 16)
      const y = i * TALL
      const isNote = one.id === 'go-none'

      return (isNow ? R(X0 - 6, y + 1, WIDE + 12, 20, p.ink) : '') + T(X0 + 2, y + 15, 11.5, clip(one.name, 42 - (note === '' ? 0 : note.length + 1)), isNow ? p.ground : isNote ? dimOf(p) : p.ink, isNote ? { weight: 400 } : {}) + (note === '' ? '' : T(X1 - 2, y + 15, 10, note, isNow ? p.ground : dimOf(p), { anchor: 'end' }))
    }).join('')),
    areas: rows.flatMap((one, i) => (one.id === 'go-none' ? [] : [area(`track-${one.id}`, X0 - 6, i * TALL, WIDE + 12, TALL)])),
  }
}
/** The lines under the gauges of Status: what a page has to say today, and its name. A press opens that page. */
export type StatusLine = { page: string; text: string; name: string; isLoud: boolean }
export const linesArt = (p: Phosphor, rows: readonly StatusLine[]): Pressed => ({
  ...slice(rows.length * 24 + 4, rows.map((one, i) => C(X0 + 5, i * 24 + 12, 2.6, one.isLoud ? p.lamp : p.mid) + T(X0 + 16, i * 24 + 16, 11.5, clip(one.text, 38 - one.name.length), one.isLoud ? p.lamp : p.ink) + T(X1 - 2, i * 24 + 16, 10, one.name.toUpperCase(), dimOf(p), { anchor: 'end' }) + (i === 0 ? '' : L(`M${X0} ${i * 24}H${X1}`, p.line, 0.8, 'opacity=".7"'))).join('')),
  areas: rows.map((one, i) => area(`page-${one.page}`, X0 - 6, i * 24, WIDE + 12, 24)),
})
export const listTitle = (p: Phosphor, row: ListRow): Pressed => ({ ...slice(28, title(p, 16, row.name.replace(/^[▸◀▶]\s*/, '').toUpperCase(), row.note.toUpperCase())), areas: row.id === 'go-none' ? [] : [area(`track-${row.id}`, X0 - 6, 0, WIDE + 12, 24)] })
export const fieldArt = (p: Phosphor): Slice => slice(44, R(X0, 3, WIDE, 36, p.ground, `fill-opacity=".6" stroke="${p.mid}" stroke-width="1.2"`))

// ---- SKY
/** The moon at its phase, 0 new and .5 full: the lit side is the right one while it grows. */
const moonDisc = (p: Phosphor, x: number, y: number, r: number, phase: number): string => {
  const isGrowing = phase < 0.5
  const wide = Math.abs(Math.cos(phase * 2 * Math.PI)) * r
  const isPastHalf = phase > 0.25 && phase < 0.75

  return C(x, y, r, mix(p.ground, p.lit, 0.55), `stroke="${p.mid}" stroke-width="1.1"`) +
    P(`M${n(x)} ${n(y - r)}A${r} ${r} 0 0 ${isGrowing ? 1 : 0} ${n(x)} ${n(y + r)}A${n(wide)} ${r} 0 0 ${isGrowing === isPastHalf ? 1 : 0} ${n(x)} ${n(y - r)}Z`, p.bright) +
    C(x - r * 0.28, y - r * 0.3, r * 0.17, p.ink, 'opacity=".5"') + C(x + r * 0.3, y + r * 0.12, r * 0.22, p.ink, 'opacity=".45"') + C(x - r * 0.1, y + r * 0.48, r * 0.12, p.ink, 'opacity=".5"')
}
const CLOUD = 'M-10 6h19a5 5 0 0 0 0 -10a7 7 0 0 0 -13 -2a5 5 0 0 0 -6 12z'
const at = (x: number, y: number, inside: string, k = 1): string => `<g transform="translate(${n(x)} ${n(y)})${k === 1 ? '' : ` scale(${k})`}">${inside}</g>`
const sunIcon = (p: Phosphor, r = 5): string => C(0, 0, r, p.ink) + L(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M${n(Math.cos(a) * r * 1.5)} ${n(Math.sin(a) * r * 1.5)}L${n(Math.cos(a) * r * 2.2)} ${n(Math.sin(a) * r * 2.2)}` }).join(''), p.ink, 1.6)
const moonIcon = (p: Phosphor): string => P('M-3 -9A9.5 9.5 0 1 0 8 5A7.5 7.5 0 1 1 -3 -9Z', p.ink)
const icon = (p: Phosphor, x: number, y: number, kind: Kind, isDay: boolean): string => {
  const cloud = L(CLOUD, p.ink, 1.6)
  const star = isDay ? sunIcon(p) : moonIcon(p)
  const under = (draw: (i: number) => string): string => at(0, -3, cloud) + each(3, draw)

  return at(x, y,
    kind === 'clear' ? star
    : kind === 'partly' ? at(5, -5, star, 0.62) + P(CLOUD, mix(p.ground, p.lit, 0.7), `transform="translate(-1 1)" stroke="${p.ink}" stroke-width="1.6"`)
    : kind === 'rain' ? under(i => L(`M${-6 + i * 6} 6l-2 5`, p.ink, 1.5))
    : kind === 'snow' ? under(i => C(-6 + i * 6, 8 + (i % 2) * 2, 1.3, p.bright))
    : kind === 'storm' ? at(0, -3, cloud) + P('M1 3l-5 6h4l-2 5l6 -7h-4l2 -4z', p.lamp)
    : kind === 'fog' ? L('M-10 -5h17M-7 0h18M-10 5h16', p.ink, 1.7, 'stroke-linecap="round"')
    : kind === 'windy' ? L('M-10 -3h13a3.5 3.5 0 1 0 -3 -5M-8 2h17a3.5 3.5 0 1 1 -3 5', p.ink, 1.6, 'stroke-linecap="round"')
    : cloud)
}
export type SkyNow = { place: string; temp: number; word: string; feels: number; detail: string; kind: Kind; isDay: boolean; phase: number; rise: string; set: string; /** How far the day is: 0 at sunrise, 1 at sunset; null at night. */ sun: number | null; isWarm: boolean }
export const SKY_TALL = 262
export const skyArt = (p: Phosphor, s: SkyNow): Slice => {
  const cx = MIDDLE
  const next = dice(21)
  const dim = dimOf(p)
  const [a, b] = [X0 + 80, X1 - 80]
  const t = s.sun ?? 0
  const on = [(1 - t) ** 2 * a + 2 * t * (1 - t) * cx + t * t * b, (1 - t) ** 2 * 206 + 2 * t * (1 - t) * 84 + t * t * 206] as const
  const isClear = s.kind === 'clear' || s.kind === 'partly' || s.kind === 'windy'
  const cloud = (x: number, y: number, k: number, o: number): string => at(x, y, P(CLOUD, mix(p.ground, p.lit, 0.7), `stroke="${p.mid}" stroke-width="${n(1.4 / k)}" opacity="${o}"`), k)
  const fall = s.kind === 'rain' || s.kind === 'storm' ? each(34, () => { const [x, y] = [X0 + 120 + next() * 178, 60 + next() * 130]; return L(`M${n(x)} ${n(y)}l-4 11`, p.mid, 1.1) }) : s.kind === 'snow' ? each(36, () => C(X0 + 120 + next() * 180, 60 + next() * 135, 1 + next(), p.ink, 'opacity=".8"')) : s.kind === 'fog' ? each(6, i => L(`M${X0 + 12 + (i % 2) * 22} ${134 + i * 13}h${250 - (i % 3) * 30}`, p.mid, 2, 'opacity=".5" stroke-linecap="round"')) : ''
  const degrees = `${Math.round(s.temp)}°`

  return slice(
    SKY_TALL,
    corners(X0, 2, WIDE, 252, p.mid) +
      (s.isDay || !isClear ? '' : each(30, () => C(X0 + 156 + next() * 144, 12 + next() * 170, 0.6 + next() * 0.8, p.ink, `opacity="${n(next(0.3, 0.9))}"`))) +
      L(`M${X0} 238Q${X0 + 60} 238 ${a} 208Q${cx} 86 ${b} 208Q${X1 - 60} 238 ${X1} 238`, p.mid, 1.3, 'stroke-dasharray="3 4"') + L(`M${X0} 208H${X1}`, p.line, 1.2) +
      (s.isDay ? at(on[0], on[1] + 2, C(0, 0, 13, p.ink, 'opacity=".16"') + sunIcon(p, 7)) : `<ellipse cx="${X1 - 58}" cy="58" rx="54" ry="54" fill="url(#mh)"/>` + moonDisc(p, X1 - 58, 58, 29, s.phase) + C(s.sun === null ? X1 - 52 : on[0], 233, 5, p.ground, `stroke="${p.ink}" stroke-width="1.6"`)) +
      (s.kind === 'clear' || s.kind === 'windy' || s.kind === 'fog' ? '' : cloud(X1 - 92, 76, 2.5, 0.92) + (s.kind === 'partly' ? '' : cloud(X1 - 34, 50, 2.1, 0.85) + cloud(X1 - 128, 44, 1.7, 0.7))) + (s.kind === 'windy' ? each(5, i => L(`M${X0 + 150 + (i % 3) * 14} ${36 + i * 26}h${70 + (i % 2) * 34}q12 0 12 -8t-10 -5`, p.mid, 1.3, 'stroke-linecap="round"')) : '') + fall +
      (s.kind === 'storm' ? P(`M${X1 - 84} 92l-14 24h11l-7 22l20 -28h-11l8 -18z`, p.lamp) : '') +
      T(X0 + 14, 30, 11, clip(s.place.toUpperCase(), 20), dim) + G(X0 + 10, 86, 54, degrees, s.isWarm ? p.lamp : p.bright) + T(X0 + 14, 108, 12.5, clip(`${s.word.toUpperCase()} · FEELS ${Math.round(s.feels)}`, 36), p.ink) + T(X0 + 14, 125, 10.5, clip(s.detail.toUpperCase(), 44), dim) +
      claude(p, cx - 36.4, 208 - 20 * 2.6, 2.6, { look: s.isDay && isClear ? 'glad' : 'up', wears: [...GOGGLES, ...WRIST], isBlinking: true }) + (s.rise === '' ? '' : T(X0 + 70, 224, 10, `RISE ${s.rise}`, dim) + T(X1 - 70, 224, 10, `SET ${s.set}`, dim, { anchor: 'end' })),
    rad('mh', [[0, p.ink, 0.2], [1, p.ink, 0]], 'cx=".5" cy=".5" r=".5"'),
    BLINK,
  )
}
export const hoursStrip = (p: Phosphor, hours: readonly { name: string; kind: Kind; isDay: boolean; temp: number; rain: number }[]): Slice => {
  const w = WIDE / Math.max(1, hours.length)

  return slice(72, hours.map((h, i) => { const x = X0 + w * (i + 0.5); return T(x, 12, 10, h.name.replace(' ', '').toUpperCase(), dimOf(p), { anchor: 'middle' }) + icon(p, x, 32, h.kind, h.isDay) + G(x + 3, 60, 13, `${Math.round(h.temp)}°`, p.bright, { anchor: 'middle' }) + (h.rain >= 20 ? T(x, 71, 9, `${Math.round(h.rain)}%`, p.ink, { anchor: 'middle' }) : '') }).join(''))
}
export const daysList = (p: Phosphor, days: readonly { name: string; kind: Kind; hi: number; lo: number; rain: number }[]): Slice => {
  const [low, high] = [Math.min(...days.map(d => d.lo)), Math.max(...days.map(d => d.hi))]
  const place = (v: number): number => ((v - low) / Math.max(1, high - low)) * 138

  return slice(days.length * 28 + 6, days.map((d, i) => {
    const y = 16 + i * 28

    return T(X0 + 2, y + 4, 12, d.name.slice(0, 3).toUpperCase(), p.ink) + icon(p, X0 + 56, y, d.kind, true) + T(X0 + 110, y + 4, 11, `${Math.round(d.lo)}°`, dimOf(p), { anchor: 'end' }) + R(X0 + 122, y - 3, 142, 7, 'none', `stroke="${p.line}"`) + R(X0 + 124 + place(d.lo), y - 1.5, Math.max(3, place(d.hi) - place(d.lo)), 4, p.ink) + G(X1, y + 4, 12, `${Math.round(d.hi)}°`, p.bright, { anchor: 'end' }) + (d.rain >= 20 ? T(X0 + 193, y + 13, 8.5, `RAIN ${Math.round(d.rain)}%`, p.ink, { anchor: 'middle' }) : '')
  }).join(''))
}
export const moonStrip = (p: Phosphor, name: string, lit: number, phase: number, next: string, light: string): Slice =>
  slice(66, moonDisc(p, X0 + 28, 32, 24, phase) + G(X0 + 68, 22, 12.5, name.toUpperCase(), p.bright) + T(X0 + 68, 39, 10.5, `${lit}% LIT · ${next.toUpperCase()}`, p.ink) + (light === '' ? '' : T(X0 + 68, 55, 10, light.toUpperCase(), dimOf(p))))

// ---- THIS DAY: the year, and the years between it and now on one line
export const timeArt = (p: Phosphor, year: number, place: string, date: string, years: readonly number[], isGrave: boolean, now: number): Slice => {
  const from = Math.min(...years, year)
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(one => (now - from) / one <= 9) ?? 1000
  const start = Math.floor(from / step) * step
  const xOf = (y: number): number => X0 + 16 + ((y - start) / Math.max(1, now - start)) * (WIDE - 56)
  const label = year < 0 ? `${-year} BCE` : String(year)
  const size = Math.min(58, 250 / (label.length * CHAR))
  const ticks = Array.from({ length: Math.floor((now - start) / step) + 1 }, (_, i) => start + i * step)

  return slice(
    208,
    corners(X0, 2, WIDE, 196, p.mid) + T(X0 + 14, 26, 10.5, `ON THIS DAY · ${date}`, dimOf(p)) + `<ellipse cx="${MIDDLE - 30}" cy="72" rx="150" ry="46" fill="url(#th)"/>` + G(X0 + 12, 90, Math.round(size), label, p.bright) + (place === '' ? '' : T(X0 + 15, 112, 11.5, clip(place.toUpperCase(), 40), p.ink)) +
      L(`M${X0 + 10} 168H${X1 - 10}`, p.mid, 1.4) + ticks.map((t, i) => L(`M${n(xOf(t))} 168v${i % 2 === 0 ? 8 : 5}`, p.mid, 1.1) + (i % 2 === 0 && xOf(t) < X1 - 58 ? T(Math.max(X0 + 24, xOf(t)), 187, 9, String(t), dimOf(p), { anchor: 'middle' }) : '')).join('') +
      years.filter(one => one !== year).map(one => L(`M${n(xOf(one))} 168v-12`, p.ink, 1.4) + C(xOf(one), 154, 2.4, p.ink)).join('') + L(`M${n(xOf(year))} 168v-26`, p.lamp, 2) + P(`M${n(xOf(year))} 134l5 6l-5 6l-5 -6z`, p.lamp) +
      claude(p, X1 - 66, 168 - 20 * 2, 2, { look: isGrave ? 'shut' : 'side', wears: isGrave ? [] : LANTERN, r: isGrave ? 11.6 : 10.4, isBlinking: !isGrave }) + T(X1 - 38, 187, 9, 'NOW', p.ink, { anchor: 'middle' }),
    rad('th', [[0, p.ink, 0.13], [1, p.ink, 0]], 'cx=".5" cy=".5" r=".5"'),
    BLINK,
  )
}

// ---- WORD: the word, and the sound of it on a scope
export const wordArt = (p: Phosphor, word: string, part: string): Slice => {
  const size = Math.round(Math.min(40, (WIDE - 28) / (Math.max(3, word.length) * CHAR)))
  const letters = [...word.toLowerCase()].map(c => c.charCodeAt(0) - 96)
  const trace = Array.from({ length: 154 }, (_, i) => {
    const at = (i / 153) * letters.length
    const c = letters[Math.min(letters.length - 1, Math.floor(at))] ?? 0
    const isVowel = [1, 5, 9, 15, 21, 25].includes(c)
    const swell = Math.sin((at % 1) * Math.PI) ** 0.7 * Math.sin((i / 153) * Math.PI) ** 0.35

    return `${i === 0 ? 'M' : 'L'}${n(X0 + 10 + i * 1.88)} ${n(140 - swell * (isVowel ? 25 : 8 + (c % 7) * 1.6) * Math.sin(i * (isVowel ? 0.95 : 2.1) + c))}`
  }).join('')

  return slice(
    196,
    corners(X0, 2, WIDE, 184, p.mid) + T(X0 + 14, 26, 10.5, 'WORD OF THE DAY', dimOf(p)) + T(X1 - 14, 26, 10.5, clip(part.toUpperCase(), 18), p.ink, { anchor: 'end' }) + `<ellipse cx="${MIDDLE}" cy="66" rx="150" ry="44" fill="url(#wh)"/>` + G(MIDDLE, 76, size, word, p.bright, { anchor: 'middle' }) +
      each(9, i => L(`M${X0 + 10} ${110 + i * 7.5}H${X1 - 10}`, p.line, 0.7, `opacity="${i === 4 ? 0.9 : 0.4}"`)) + each(15, i => L(`M${n(X0 + 10 + i * 20.5)} 110v60`, p.line, 0.7, 'opacity=".4"')) + L(trace, p.ink, 5, 'opacity=".14" stroke-linejoin="round"') + L(trace, p.bright, 1.5, 'stroke-linejoin="round"') +
      claude(p, X1 - 58, 186 - 20 * 1.9, 1.9, { look: 'glad', wears: BOOK, r: 11.8, isBlinking: true }),
    rad('wh', [[0, p.ink, 0.13], [1, p.ink, 0]], 'cx=".5" cy=".5" r=".5"'),
    BLINK,
  )
}

// ---- QUOTE: read out over the air
export const quoteArt = (p: Phosphor, text: string, who: string, source: string): Slice => {
  const size = text.length > 190 ? 12 : text.length > 110 ? 13.5 : 15.5
  const lines = fold(text, Math.floor((WIDE - 32) / (size * CHAR)), 16)
  const step = size * 1.52
  const foot = 40 + lines.length * step
  const by = fold(source === '' ? '' : source, 30, 2)
  const h = foot + 108
  const mast = X1 - 44

  return slice(
    h + 8,
    corners(X0, 2, WIDE, h - 4, p.mid) + T(X0 + 14, 24, 10.5, 'ON THE AIR', dimOf(p)) + C(X0 + 88, 20.5, 3.2, p.lamp) + lines.map((one, i) => G(X0 + 16, 50 + i * step, size, `${i === 0 ? '“' : ''}${one}${i === lines.length - 1 ? '”' : ''}`, p.bright, { weight: 400 })).join('') +
      G(X0 + 16, foot + 34, 12, clip(who.toUpperCase(), 28), p.ink) + by.map((one, i) => T(X0 + 16, foot + 50 + i * 14, 10, one.toUpperCase(), dimOf(p))).join('') +
      L(`M${mast - 14} ${n(h - 8)}L${mast} ${n(foot + 20)}L${mast + 14} ${n(h - 8)}M${mast - 10.5} ${n(h - 26)}h21l-17.5 -18h14l-10 -16h6M${mast - 10.5} ${n(h - 26)}L${mast + 14} ${n(h - 8)}M${mast + 10.5} ${n(h - 26)}L${mast - 14} ${n(h - 8)}`, p.ink, 1.3, 'stroke-linejoin="round"') + C(mast, foot + 17, 3.4, p.lamp) +
      each(3, i => { const r = 11 + i * 8; return L(`M${n(mast - r * 0.8)} ${n(foot + 17 - r * 0.6)}A${r} ${r} 0 0 0 ${n(mast - r * 0.8)} ${n(foot + 17 + r * 0.6)}M${n(mast + r * 0.8)} ${n(foot + 17 - r * 0.6)}A${r} ${r} 0 0 1 ${n(mast + r * 0.8)} ${n(foot + 17 + r * 0.6)}`, p.mid, 1.4, `class="o${i}"`) }) +
      claude(p, mast - 96, h - 8 - 20 * 2.1, 2.1, { look: 'glad', wears: PHONES, isBlinking: true }) + L(`M${X0 + 8} ${n(h - 8)}H${X1 - 8}`, p.line, 1.2),
    '',
    `${BLINK}.o1{animation:o 4s steps(6) infinite}.o2{animation:o 4s steps(6) -1s infinite}@keyframes o{50%{opacity:.35}}`,
  )
}

// ---- CALENDAR: the day as a ring of 24 hours, with what comes next on it
export type NextUp = { name: string; when: string; time: string; /** Hours of the day, 16.5 for half past four; null for a whole day or another day. */ from: number | null; to: number | null }
export const dayArt = (p: Phosphor, next: NextUp | null, wait: string, hour: number, date: string): Slice => {
  const [cx, cy, r] = [X0 + 82, 116, 62]
  const spot = (h: number, reach: number): readonly [number, number] => { const a = ((h - 6) / 24) * Math.PI * 2 + 0; return [cx + Math.cos(a) * reach, cy + Math.sin(a) * reach] }
  const line = (h: number, a: number, b: number): string => { const [x, y] = spot(h, a); const [u, v] = spot(h, b); return `M${n(x)} ${n(y)}L${n(u)} ${n(v)}` }
  const arc = (a: number, b: number): string => { const [x, y] = spot(a, r); const [u, v] = spot(b, r); return `M${n(x)} ${n(y)}A${r} ${r} 0 ${b - a > 12 ? 1 : 0} 1 ${n(u)} ${n(v)}` }
  const x = cx + r + 26
  const names = next === null ? ['Nothing booked'] : fold(next.name, 17, 3)

  return slice(
    216,
    corners(X0, 2, WIDE, 204, p.mid) + T(X0 + 14, 26, 10.5, date, dimOf(p)) + (wait === '' ? '' : T(X1 - 14, 26, 10.5, wait.toUpperCase(), p.ink, { anchor: 'end' })) +
      C(cx, cy, r, mix(p.ground, p.lit, 0.5), `stroke="${p.mid}" stroke-width="1.4"`) + C(cx, cy, r + 9, 'none', `stroke="${p.line}" stroke-width="1" stroke-dasharray="2 4"`) + each(24, i => L(line(i, r, r - (i % 6 === 0 ? 11 : 6)), i % 6 === 0 ? p.ink : p.mid, i % 6 === 0 ? 1.8 : 1)) + [0, 6, 12, 18].map(h => { const [a, b] = spot(h, r - 20); return T(a, b + 3.4, 9.5, String(h).padStart(2, '0'), dimOf(p), { anchor: 'middle' }) }).join('') +
      (next === null || next.from === null ? '' : L(arc(next.from, Math.max(next.from + 0.4, next.to ?? next.from + 0.5)), p.lamp, 6)) + L(line(hour, 0, r - 8), p.bright, 2.2, 'stroke-linecap="round"') + C(cx, cy, 4, p.bright) +
      T(x, 66, 10, next === null ? 'NEXT' : `NEXT · ${next.when.toUpperCase()}`, dimOf(p)) + G(x, 88, next !== null && next.time.length > 8 ? 15 : 18, next === null ? 'FREE' : next.time.toUpperCase(), next === null ? p.bright : p.lamp) + names.map((one, i) => T(x, 108 + i * 16, 12, one, p.bright)).join('') +
      claude(p, X1 - 62, 206 - 20 * 2, 2, { look: next === null ? 'glad' : 'side', wears: [...GOGGLES, ...WRIST], isBlinking: true }),
    '',
    BLINK,
  )
}

// ---- LOOK, Scene: the glass with nothing on it but the valley
export const valleyArt = (p: Phosphor): Slice => {
  const next = dice(33)
  const far = Array.from({ length: 40 }, (_, i) => `${i === 0 ? 'M' : 'L'}${n(i * 9.6 - 4)} ${n(300 - (Math.abs(i / 20 - 1) ** 1.3 * 64 + 14 + Math.sin(i * 1.7) * 8 + Math.sin(i * 0.63) * 10))}`).join('')
  const stars = each(56, () => C(X0 + next() * WIDE, 12 + next() * 180, 0.5 + next() * 0.9, p.ink, `opacity="${n(next(0.25, 0.9))}"`))
  const road = each(8, i => { const t = (i + 1) / 9; return L(`M${n(MIDDLE - 2 - 88 * t)} ${n(300 + 74 * t)}h${n(4 + 176 * t)}`, p.mid, 0.9, 'opacity=".35"') })

  return slice(400, `<g clip-path="url(#vc)">${stars}${P(`M${X1 - 66} 36a30 30 0 1 0 22 50a24 24 0 1 1 -22 -50z`, p.bright)}${P(`${far}V400H-4Z`, 'url(#vg)')}${L(far, p.ink, 1.5, 'opacity=".75" stroke-linejoin="round"')}</g>${road}${L(`M${MIDDLE - 2} 300L${X0 + 40} 392M${MIDDLE + 2} 300L${X1 - 40} 392`, p.ink, 1.2, 'opacity=".6"')}${L(`M${MIDDLE} 306v80`, p.lamp, 1.4, 'stroke-dasharray="5 9" opacity=".7"')}${claude(p, X0 + 30, 372 - 20 * 2.6, 2.6, { look: 'up', wears: [...GOGGLES, ...WRIST], isBlinking: true })}${T(MIDDLE, 210, 10.5, 'NOTHING BUT THE VALLEY', dimOf(p), { anchor: 'middle', gap: 0.6 })}`,
    `<clipPath id="vc"><rect x="13" y="0" width="341" height="400"/></clipPath>${lin('vg', [[0, p.ground, 0.75], [1, p.ground, 0]])}`, BLINK)
}
