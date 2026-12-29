// DECKAMP's own kit: the Deck's pages staged in a music club, and the band that stands on the player. Everything takes its
// colours from the skin that is on, and signs are written in the skin's own letters. A skin's pictures are only shown as they
// are; nothing is drawn into them.

import type { Mood } from './claudes'
import type { Kit } from './kits'
import { C, HATS, MOVES, P, R, SANS, T, dice, fade, figure, n, span, stars, steps } from './scenes'
import type { Area, SkinPack } from './skinned'
import { cell, contrast, spelled } from './skinned'

/** What the club is painted with. `letters`: the skin's own, with the ink they are drawn in. */
export type Paint = { night: string; wall: string; body: string; glass: string; ink: string; bright: string; accent: string; second: string; bars: readonly string[]; letters?: { font: string; ink: string } }

// ---- colours
const rgb = (c: string): number[] => [1, 3, 5].map(at => Number.parseInt(c.slice(at, at + 2), 16))
const mix = (a: string, b: string, part: number): string => `#${rgb(a).map((v, i) => Math.round(v + ((rgb(b)[i] ?? 0) - v) * part).toString(16).padStart(2, '0')).join('')}`
const glow = (c: string): number => { const [r = 0, g = 0, b = 0] = rgb(c); return 0.3 * r + 0.59 * g + 0.11 * b }
const vivid = (c: string): number => Math.max(...rgb(c)) - Math.min(...rgb(c))
/** The colour, moved toward white or black no further than it takes to be read on `ground`. */
const readable = (c: string, ground: string, least = 4.5): string => {
  const to = contrast('#ffffff', ground) > contrast('#000000', ground) ? '#ffffff' : '#000000'
  for (let part = 0; part < 1; part += 0.1) if (contrast(mix(c, to, part), ground) >= least) return mix(c, to, part)

  return to
}

const HEAT = ['#2fb84a', '#3fc94a', '#5fd04a', '#8fd24a', '#bfd44a', '#e0cf4a', '#f0b43c', '#f0902f', '#ec6a2a', '#e8452a'] as const
/** DECKAMP's own look: navy metal, gold pinstripes, green on black. `ground` is the night of the scene it is on. */
const ownPaint = (ground: string): Paint => ({ night: ground, wall: mix(ground, '#4a4a68', 0.45), body: '#4a4a68', glass: '#050508', ink: '#8ce98c', bright: '#35e04a', accent: '#d9b45a', second: '#35e04a', bars: HEAT })
/** A skin's colours: its lists, its spectrum, and the metal of its main window. The rooms stay dark whatever the skin: the app is. */
const paintOf = ({ colors, paint, font, ink }: SkinPack): Paint => {
  const isLight = glow(colors.ground) > 128
  const night = isLight ? mix(colors.current, '#000000', 0.35) : glow(colors.ground) < 12 ? mix(paint.body, '#000000', 0.82) : mix(colors.ground, '#000000', 0.55)
  const dark = glow(night) > 60 ? mix(night, '#000000', 0.6) : night
  const lively = [...paint.bars, colors.current, colors.normal, colors.picked, paint.body].filter(one => glow(one) > 70).sort((one, two) => vivid(two) - vivid(one))[0] ?? '#c9ccd6'

  return {
    night: dark, wall: mix(dark, isLight ? colors.ground : paint.body, 0.35), body: mix(paint.body, '#ffffff', 0.12), glass: paint.paper,
    ink: readable(glow(paint.paper) > 128 ? colors.current : glow(colors.normal) > 90 ? colors.normal : colors.current, paint.paper), bright: readable(isLight ? colors.ground : colors.current, dark, 7),
    accent: lively, second: mix(lively, '#ffffff', 0.55), bars: paint.bars,
    // faint letters are fine on the player's small display and too weak for a sign
    ...(contrast(ink, paint.paper) >= 4 ? { letters: { font, ink } } : {}),
  }
}

/** What the backdrop and the band are told of a skin (`ampPaint`). Many skins paint every other row of their spectrum nearly black, for the gaps between the lights: those rows are left out. */
export const told = ({ night, accent, second, bright, glass, ink, bars }: Paint) => {
  const lit = bars.filter(one => contrast(one, night) >= 2.5)
  const at = (part: number): string => lit[Math.round(part * (lit.length - 1))] ?? accent

  return { night, accent, second, bright, glass, ink, bars: [at(0), at(0.5), at(1)] as const }
}

// ---- costumes, on the figures' 28-unit grid (the head's top is at 8, the eyes at 11 to 13.6)
const cups = (c: string): string => R(6.2, 9.4, 2.4, 4.4, c, 'rx=".8"') + R(19.4, 9.4, 2.4, 4.4, c, 'rx=".8"')
const phones = (c: string): string => R(9, 6.2, 10, 1.5, '#1b1c22') + R(7.4, 7, 1.8, 3, '#1b1c22') + R(18.8, 7, 1.8, 3, '#1b1c22') + cups(c)
const rocker = (c: string): string => P('M7 11C5 4 10 1.600 14 2.200c4-.6 9 1.800 7 8.800l1 5h-2.600l-.6-7-3-1.600-5.600.4-1.400 1.600-.4 6.600H6z', '#2a1a14') + P('M9 11l1.500-.9 1.500.9-.5 1.700h-2zM15 11l1.500-.9 1.500.9-.5 1.700h-2z', c) + R(12, 11.2, 3, 0.6, c)
const djCap = (c: string): string => P('M8.200 8.400c0-3.400 2.400-4.800 5.800-4.800s5.800 1.400 5.800 4.800z', c) + R(4.4, 7.6, 7, 1.4, c) + phones('#e8eaf0')
const beanie = (c: string): string => HATS.pal + cups(c)

// ---- the club's furniture
const row = (from: number, to: number, by: number, draw: (x: number, i: number) => string): string => steps(from, to, by).map(draw).join('')
const barColor = (p: Paint, part: number): string => p.bars[Math.max(0, Math.min(p.bars.length - 1, Math.floor(part * p.bars.length)))] ?? p.accent
const cone = (p: Paint, x: number, y: number, r: number): string => C(x, y, r, '#0c0c10') + C(x, y, r * 0.82, '#24242c') + C(x, y, r * 0.36, p.body, 'class="glow"') + C(x, y, r, 'none', `stroke="${p.bright}" stroke-opacity=".5" stroke-width="1"`)
const speaker = (p: Paint, x: number, base: number, w = 54, h = 118): string =>
  R(x, base - h, w, h, p.body, 'rx="3"') + R(x + 2, base - h + 2, w - 4, h - 4, p.night, 'rx="2" opacity=".55"') + cone(p, x + w / 2, base - h + h * 0.2, w * 0.2) + cone(p, x + w / 2, base - h * 0.35, w * 0.37) + R(x + 5, base - 6, 7, 2, p.accent, 'class="tw"')
const bar = (p: Paint, x: number, base: number, w: number, high: number): string => span(Math.floor(high / 7)).map(i => R(x, base - (i + 1) * 7, w, 5, barColor(p, (i * 7) / 150))).join('')
const wallOfBars = (p: Paint, base: number, seed: number, light: number, most = 150): string => {
  const roll = dice(seed)

  return `<g opacity="${light}">${row(8, 334, 18, (x, i) => bar(p, x, base, 14, most * (0.3 + 0.7 * Math.abs(Math.sin(i * 0.55 + seed))) * roll(0.7, 1)))}</g>`
}
const skyline = (p: Paint, floor: number): string => {
  const roll = dice(11)

  return row(-4, 344, 24, (x, i) => {
    const h = (34 + 62 * Math.abs(Math.sin(i * 0.8 + 1))) * roll(0.8, 1)

    return R(x, floor - h, 21, h, i % 2 === 0 ? p.wall : p.night) + R(x, floor - h, 21, 2, p.accent, 'opacity=".7"') + steps(floor - h + 7, floor - 5, 8).flatMap(y => [4, 10, 15].filter(() => roll(0, 1) < 0.5).map(a => R(x + a, y, 2.6, 3.6, barColor(p, roll(0, 0.99)), 'opacity=".85"'))).join('')
  })
}
const dancefloor = (p: Paint, h: number, floor: number): string => R(0, floor, 340, h - floor, p.night) + R(0, floor, 340, 2, p.accent) + row(-6, 340, 34, (x, i) => P(`M${x} ${floor + 2}h17l-9 ${h - floor}h-22z`, p.wall, `opacity="${i % 2 === 0 ? 0.5 : 0.25}"`))

const LETTERS_WIDE = 217 // the skin's letters on one sheet, 7 by 8 each with their edges (tools/skin-pack.mjs)
/** Words in the skin's own letters, 5 by 6. Where it has none, or no likeness for one of them, in plain type. */
const lettered = (p: Paint, x: number, y: number, size: number, text: string, anchor: 'start' | 'middle' | 'end'): string => {
  const parts = [...text].map(one => (one === '°' ? '°' : spelled(one)?.[0]))
  if (p.letters === undefined || parts.some(one => one === undefined)) return T(x, y, size * 0.86, text.toUpperCase(), glow(p.glass) > 128 ? p.ink : readable(p.bright, p.glass), anchor, 'Menlo, Monaco, monospace', 700)
  const { ink } = p.letters
  const unit = size / 7.4
  const wide = parts.length * 5 * unit
  const from = anchor === 'middle' ? x - wide / 2 : anchor === 'end' ? x - wide : x

  return parts.map((one = ' ', i) => {
    const at = from + i * 5 * unit
    // no skin has a degree sign
    if (one === '°') return C(at + 1.6 * unit, y - 4.6 * unit, unit, 'none', `stroke="${ink}" stroke-width="${n(unit * 0.8)}"`)
    const [line, column] = cell(one) ?? [0, 30]

    return one === ' ' ? '' : `<svg x="${n(at)}" y="${n(y - 6 * unit)}" width="${n(5 * unit)}" height="${n(6 * unit)}" viewBox="${column * 7 + 1} ${line * 8 + 1} 5 6"><use href="#ft"/></svg>`
  }).join('')
}

const build = (key: string, p: Paint): Kit => {
  const card = mix(p.night, p.body, 0.14) // the cards are dark in every skin: the app writes its links in light ink
  const words = readable(p.bright, card, 7)
  const nowText = contrast(p.night, p.accent) >= contrast('#ffffff', p.accent) ? readable(p.night, p.accent) : '#ffffff'
  const plate = readable(p.ink, p.glass)
  // the page you are on: in the accent, or where that is much like the signs' own colour, the other way round
  const [strong, usual] = [contrast(p.accent, p.glass), contrast(plate, p.glass)]
  const [lit, litText] = strong >= 3 && strong >= usual * 0.4 ? [p.accent, nowText] : [plate, p.glass]

  return {
    key,
    tone: { card, edge: mix(p.body, p.night, 0.25), head: readable(p.second, card), ink: mix(words, '#ffffff', 0.35), dim: readable(mix(words, card, 0.3), card), line: p.accent },
    menu: { tile: p.glass, edge: p.body, now: lit, nowEdge: p.bright, text: plate, nowText: litText, pageNow: lit, rx: 3, font: SANS, ground: () => '' },
    bubble: { fill: '#fbfbf6', ink: '#1d2027', edge: '' },
    wears: { lead: phones(p.accent), pilot: djCap(p.accent), painter: djCap(p.accent), guide: phones(p.accent), singer: rocker(p.accent), chef: djCap(p.accent), gazer: phones(p.accent), sun: HATS.shades + phones(p.accent), fan: phones(p.second), curator: djCap(p.accent) },
    pal: beanie(p.second),
    defs: fade('n', [[0, p.night], [1, p.wall]]) + fade('sh', [[0, '#000', 0], [1, '#000', 0.45]]) + (p.letters === undefined ? '' : `<image id="ft" width="${LETTERS_WIDE}" height="24" href="data:image/png;base64,${p.letters.font}"/>`),
    out: (h, floor, behind = '') => R(0, 0, 340, h, 'url(#n)') + stars(26, 336, floor * 0.5, 6) + behind + skyline(p, floor) + dancefloor(p, h, floor),
    room: (h, floor) => R(0, 0, 340, h, 'url(#n)') + wallOfBars(p, floor, 2, 0.22, 110) + R(0, 0, 340, floor, 'url(#sh)') + dancefloor(p, h, floor),
    // a serious day: the lights are down and nobody plays
    hush: { room: (h, floor) => R(0, 0, 340, h, 'url(#n)') + R(0, 0, 340, floor, 'url(#sh)') + R(0, floor, 340, h - floor, p.night) + R(0, floor, 340, 1.4, p.body), wear: HATS.lead, pal: HATS.pal },
    ground: (h, floor) => dancefloor(p, h, floor),
    board: (x, y, w, h) =>
      R(x, y, w, h, p.body, 'rx="4"') + R(x + 1, y + 1, w - 2, 1.6, '#fff', 'opacity=".45"') + R(x + 6, y + 6, w - 12, h - 12, '#000', 'opacity=".55"') + R(x + 7, y + 7, w - 14, h - 14, p.glass) +
      [[x + 3.4, y + 3.4], [x + w - 3.4, y + 3.4], [x + 3.4, y + h - 3.4], [x + w - 3.4, y + h - 3.4]].map(([a = 0, b = 0]) => C(a, b, 1.2, '#000', 'opacity=".5"')).join(''),
    // a page's name stands on the sky, not on a sign; the skin's letters bring their own paper, so there it is plain type
    big: (x, y, size, text, anchor = 'start') => (y <= 30 ? T(x, y, size * 0.9, text, p.bright, anchor, SANS, 700) : lettered(p, x, y, size, text, anchor)),
    small: (x, y, size, text, anchor = 'start') => T(x, y, size, text, plate, anchor, SANS, 600),
    faint: (x, y, size, text, anchor = 'start') => T(x, y, size, text, plate, anchor, SANS, 600),
    wide: 0.68, isCaps: true, accent: p.accent, second: p.second, wood: p.body, light: p.bright, post: p.body,
    header: readable(p.accent, '#ffffff'),
    counter: [p.bright, p.body, p.wall],
    stage: (h, down) =>
      R(0, 0, 340, h, 'url(#n)') + `<g transform="translate(0 ${n(down)})">${wallOfBars(p, 258, 5, 0.38, 112)}</g>` + R(0, 0, 340, 9, p.body) + R(0, 9, 340, 1.4, '#000', 'opacity=".5"') + row(26, 330, 48, (x, i) => R(x - 6, 9, 12, 8, '#15161b', 'rx="2"') + C(x, 19, 4, barColor(p, ((i * 3) % 10) / 10), 'class="tw"')) +
      `<g transform="translate(0 ${n(down)})">${speaker(p, 0, 262)}${speaker(p, 286, 262)}${R(0, 258, 340, 64, p.wall)}${R(0, 258, 340, 3, p.accent)}${row(0, 340, 20, x => R(x, 262, 1, 60, '#000', 'opacity=".25"'))}</g>`,
    frame: [p.body, p.night],
    says: {
      next: stop => `Rewind to ${stop}!`, roof: ['Who dimmed it?', 'What a spotlight!', 'Quiet track, this.'],
      gallery: ['Album cover!', 'B-side.', 'Louder.', 'Frame that one.'],
      order: { 'Usual table?': 'Usual tune?', 'Pancakes?': 'Free day! Request?', 'Coffee and a call?': 'Coffee, then a call?', 'Coffee to go?': 'One more song?', 'Quiet day. Pie?': 'Slow song day. Pie?' },
    },
  }
}

export type Club = { paint: Paint; kit: Kit }
const made = new Map<string, Club>()
/** The club in the colours of the skin that is on; without one, in DECKAMP's own on the scene's `ground`. */
export const clubOf = (pack: SkinPack | undefined, ground: string): Club => {
  // The scenes are kept by the kit's key (sets.ts), so each skin has its own.
  const paint = pack === undefined ? ownPaint(ground) : paintOf(pack)
  const key = `club-${[paint.night, paint.body, paint.glass, paint.accent, paint.bright].join('')}${pack === undefined ? '' : `-${pack.file}`}`
  const kept = made.get(key) ?? { paint, kit: build(key, paint) }
  made.set(key, kept)

  return kept
}

// ---- The band on the player: Claude with the sign, the two DJs, the rocker. Each stands over the pages it opens; the names are the menu's (register.tsx).
export const CREW_TALL = 62
export const NAMES_TALL = 20
const FLOOR = 44
export type Crew = { mood: Mood; isPlaying: boolean; isWin: boolean; bpm: number }
export type Member = { id: string; name: string; to: string; pages: readonly { k: string; name: string; count: number; isOff: boolean }[] }
const countOf = (one: Member): number => one.pages.reduce((sum, page) => sum + page.count, 0)
/** A name and what waits there, in brackets, so the number does not read as part of the name. */
const counted = (name: string, count: number): string => (count > 0 ? `${name} (${count})` : name)
const MIDDLES = [57, 170, 283] as const

/** One turn of the dance, in whole beats of the Deck's clock: two beats of the song, or about a second where its tempo is not known. */
const danceSeconds = (bpm: number): string => ((bpm >= 60 && bpm <= 200 ? Math.max(8, Math.round((120 / bpm) * 15)) : 16) / 15).toFixed(4)
export const crewArt = ({ paint: p, kit }: Club, members: readonly Member[], now: string, crew: Crew): string => {
  const { mood, isPlaying, isWin, bpm } = crew
  const isAwake = isPlaying || isWin
  const { tile, text, now: lit, nowText } = kit.menu
  const waiting = members[0] === undefined ? 0 : countOf(members[0])
  const asks = mood === 'asks'
  const dances = (inside: string, late = 0): string => (isAwake ? `<g class="dj"${late === 0 ? '' : ` style="animation-delay:-${late}s"`}>${inside}</g>` : inside)
  const face = isAwake ? 'done' : 'rests'
  const sign = R(23.2, 2, 0.9, 11, '#8a5a30') + R(19.4, -3, 8.4, 7.4, '#ffc94a', 'rx=".9"') + (waiting > 0 ? T(23.6, 2.6, 5.8, waiting > 9 ? '9+' : String(waiting), '#3a2408', 'middle') : R(23, -1.8, 1.2, 3.2, '#3a2408') + R(23, 2, 1.2, 1.2, '#3a2408'))
  const guitar = P('M9 12.600q3.600-2.200 5.400.4 1 1.400-.2 3-1.800 2.800-5.400 1.200-3-1.800.2-4.600z', p.accent) + C(11.4, 15.2, 1, p.night) + `<path d="M13.500 14.200L24.500 9.600" stroke="#8a5a30" stroke-width="1.300"/>` + R(23.8, 8.4, 2.6, 1.8, '#5b3a1e')
  const note = (x: number, y: number, late: number): string => `<g class="rise" style="animation-delay:-${late}s"><path d="M${x} ${y}v-9l6-1.500v9" fill="none" stroke="${p.bright}" stroke-width="1.400"/>${C(x - 1.6, y, 2, p.bright)}${C(x + 4.4, y - 1.5, 2, p.bright)}</g>`
  const doze = (x: number, y: number, size: number, late: number): string => `<g class="rise" style="animation-delay:-${late}s">${T(x, y, size, 'z', p.bright, 'middle')}</g>`
  const record = (x: number): string => C(x, 38, 4.6, '#0c0c10', `stroke="${p.bright}" stroke-opacity=".6" stroke-width=".8"`) + C(x, 38, 1.7, p.accent) + `<g${isAwake ? ' class="turn"' : ''}>${C(x, 38, 4.6, 'none')}${R(x - 0.4, 34, 0.8, 2.2, '#fff', 'opacity=".75"')}</g>`
  const levels = [5, 8, 6, 9, 4].map((high, i) => `<g${isAwake ? ` class="jump" style="animation-delay:-${((i * 4) / 15).toFixed(4)}s"` : ''}>${R(160.5 + i * 4, 42.5 - (isAwake ? high : 1.6), 3, isAwake ? high : 1.6, barColor(p, high / 10))}</g>`).join('')
  const group = members.findIndex(one => one.pages.some(page => page.k === now))

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${CREW_TALL}" width="340" height="${CREW_TALL}">${MOVES}` +
    `<style>.dj{animation:dj ${danceSeconds(bpm)}s steps(1) infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes dj{0%{transform:translateY(0px) rotate(0deg)}25%{transform:translateY(-1.8px) rotate(-5deg)}50%{transform:translateY(0px) rotate(0deg)}75%{transform:translateY(-1.8px) rotate(5deg)}}` +
    `.jump{animation:jump ${danceSeconds(bpm)}s steps(1) infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes jump{0%{transform:scaleY(1)}25%{transform:scaleY(.45)}50%{transform:scaleY(.8)}75%{transform:scaleY(.3)}}` +
    '.turn{animation:turn 1.6s steps(12) infinite;transform-box:fill-box;transform-origin:center}@keyframes turn{to{transform:rotate(360deg)}}</style>' +
    // the backline
    speaker(p, 6, FLOOR, 24, 36) + speaker(p, 310, FLOOR, 24, 36) + `<g opacity=".3">${row(36, 306, 9, (x, i) => R(x, FLOOR - 3 - 9 * Math.abs(Math.sin(i * 0.7 + 1)), 6, 3 + 9 * Math.abs(Math.sin(i * 0.7 + 1)), barColor(p, Math.abs(Math.sin(i * 0.7 + 1)) * 0.9)))}</g>` +
    figure('claude', MIDDLES[0], FLOOR, { k: 1.75, wear: kit.wears.lead, face: isWin ? 'done' : asks ? 'oh' : mood === 'rests' ? 'rests' : mood === 'done' ? 'done' : 'busy', up: asks || isWin ? 'r' : '', holds: asks ? sign : '' }) +
    dances(figure('claude', 150, FLOOR - 4, { k: 1.75, wear: kit.wears.painter ?? kit.wears.lead, face, up: isWin ? 'lr' : isAwake ? 'l' : '' })) + dances(figure('pal', 190, FLOOR - 4, { k: 1.75, wear: kit.pal, face, up: isWin ? 'lr' : isAwake ? 'r' : '' }), 0.2667) +
    R(128, 32.5, 84, FLOOR - 32.5, p.body, 'rx="1.5"') + R(128, 32.5, 84, 1.2, '#fff', 'opacity=".5"') + R(157, 34.5, 26, 9, '#0c0c10') + levels + record(142) + record(198) +
    dances(figure('claude', MIDDLES[2], FLOOR, { k: 1.75, wear: kit.wears.singer ?? kit.wears.lead, face: isAwake ? 'done' : 'busy', holds: guitar }), 0.1333) +
    (isAwake ? note(116, 26, 0) + note(222, 22, 1.4) + note(256, 20, 2.4) : doze(170, 20, 9, 0) + doze(177, 13, 7, 1.6)) +
    // the front of the stage, with a name under each
    R(0, FLOOR, 340, CREW_TALL - FLOOR, p.body) + R(0, FLOOR, 340, 1.4, '#fff', 'opacity=".45"') +
    members.slice(0, 3).map((one, i) => {
      const [x, isHere] = [3 + i * 113, i === group]
      const count = countOf(one)

      return R(x, FLOOR + 3, 108, CREW_TALL - FLOOR - 5, isHere ? lit : tile, 'rx="2"') + T(x + 54, FLOOR + 13.4, 10.5, counted(one.name, count), isHere ? nowText : text, 'middle', SANS, 700)
    }).join('') + '</svg>'
  )
}
/** The pages of the one you are with, along the stage's foot. */
export const namesArt = ({ kit }: Club, member: Member, now: string): string => {
  const { tile, text, now: lit, nowText } = kit.menu
  const wide = 340 / member.pages.length

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${NAMES_TALL}" width="340" height="${NAMES_TALL}">` + R(0, 0, 340, NAMES_TALL, tile) +
    member.pages.map((page, i) => {
      const isHere = page.k === now

      return `<g${page.isOff ? ' opacity=".4"' : ''}>${isHere ? R(i * wide + 2, 2, wide - 4, NAMES_TALL - 4, lit, 'rx="2"') : ''}${T((i + 0.5) * wide, 13.8, 10.5, counted(page.name, page.count), isHere ? nowText : text, 'middle', SANS, isHere ? 700 : 600)}</g>`
    }).join('') + '</svg>'
  )
}
export const crewAreas = (members: readonly Member[]): Area[] => members.slice(0, 3).map((one, i) => ({ key: `crew-${one.to}`, x: [0, 113, 227][i] ?? 0, y: 0, wide: i === 1 ? 114 : 113, tall: CREW_TALL, isKey: true }))
export const nameAreas = (member: Member): Area[] => {
  const edge = (i: number): number => Math.round((i * 340) / member.pages.length)

  return member.pages.flatMap((page, i) => (page.isOff ? [] : [{ key: `page-${page.k}`, x: edge(i), y: 1, wide: edge(i + 1) - edge(i), tall: NAMES_TALL - 2, isKey: true }]))
}

// ---- the line between the player and its equalizer, the same in every look: which app plays, and the skins
export const LINE_TALL = 26
// how wide bold letters come out, in sizes of the letter: the drawing cannot measure them
const BOLD: readonly (readonly [RegExp, number])[] = [
  [/\p{Extended_Pictographic}/u, 1.5], [/[MWm@%…]|[^\u0000-\u2e7f]/u, 1.02], [/[A-Zw&+]/, 0.75], [/[ijlI.,'!:| ]/, 0.32], [/[ftr()[\]]/, 0.44], [/-/, 0.5], [/[acekxyzsv]/, 0.6],
]
const boldWide = (text: string): number => [...text].reduce((sum, ch) => sum + (BOLD.find(([kind]) => kind.test(ch))?.[1] ?? 0.66), 0)
/** The skin's name between the arrows. A long one takes the room of the word SKIN too, and only a longer one is cut. */
const skinName = (name: string, text: string): string => {
  const size = [10.8, 9.6].find(one => boldWide(name) * one <= 128)
  if (size !== undefined) return `<g opacity=".7">${T(148, 16.4, 8, 'SKIN', text, 'start', SANS, 700)}</g>` + T(238, 16.8, size, name, text, 'middle', SANS, 700)
  const fits = (one: string): boolean => boldWide(one) * 9.6 <= 158
  const letters = [...name]
  while (letters.length > 0 && !fits(`${letters.join('').trimEnd()}…`)) letters.pop()

  return T(224.5, 16.8, 9.6, fits(name) ? name : `${letters.join('').trimEnd()}…`, text, 'middle', SANS, 700)
}
export const skinLine = ({ kit }: Club, name: string, source: string, hasSkins: boolean): string => {
  const { tile, text, now: lit, nowText } = kit.menu
  const app = (id: string, title: string, x: number, wide: number): string =>
    (id === source ? R(x, 4, wide, LINE_TALL - 8, lit, 'rx="2" opacity=".28"') : '') + `<g${id === source ? '' : ' opacity=".7"'}>${T(x + wide / 2, 16.6, 9.8, title, text, 'middle', SANS, 700)}</g>`
  const arrow = (x: number, d: string): string => R(x, 4, 24, LINE_TALL - 8, lit, 'rx="2"') + P(d, nowText)

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${LINE_TALL}" width="340" height="${LINE_TALL}">` + R(0, 0, 340, LINE_TALL, tile) +
    app('apple', 'APPLE', 8, 44) + app('spotify', 'SPOTIFY', 54, 56) +
    (hasSkins
      ? R(116.6, 3.6, 215.8, LINE_TALL - 7.2, 'none', `rx="2.500" stroke="${lit}" stroke-width="1.2"`) + arrow(117, 'M132.500 8.500V17.500L125 13Z') + arrow(308, 'M316.500 8.500V17.500L324 13Z') +
        skinName(name, text)
      : `<g opacity=".7">${T(225, 16.4, 9, 'Skins go in Music/Winamp Skins', text, 'middle', SANS, 600)}</g>`) + '</svg>'
  )
}
export const lineAreas = (hasSkins: boolean): Area[] => [
  { key: 'press-apple', x: 8, y: 2, wide: 44, tall: LINE_TALL - 4, isKey: true }, { key: 'press-spotify', x: 54, y: 2, wide: 56, tall: LINE_TALL - 4, isKey: true },
  ...(hasSkins ? [{ key: 'press-skin', x: 116, y: 2, wide: 217, tall: LINE_TALL - 4, isKey: true }] : []),
]
