// What some of the themes are made of: their places, signs, lettering, colours and costumes. sets.ts stages the pages with
// them, so that the Deck is in the theme's own style. A theme that is not here keeps the plain scenes.

import type { Mood } from './claudes'
import { C, HATS, P, R, SANS, SERIF, T, dice, fade, n, span, stars, steps } from './scenes'
import { onIce, sideline } from './sideline'
import type { Play } from './sideline'
import { RAINING, RUNNING, STARRY, fallingCode, googieAct, play, rainAct, runningBulbs, vegasAct } from './acts'
import { reefKit } from './reef/kit'

export type Role = 'guide' | 'pilot' | 'painter' | 'singer' | 'chef' | 'gazer' | 'sun' | 'fan' | 'curator' | 'lead'
type Anchor = 'start' | 'middle' | 'end'
type Letters = (x: number, y: number, size: number, text: string, anchor?: Anchor) => string
export type Kit = {
  key: string
  tone: { card: string; edge: string; head: string; ink: string; dim: string; line: string }
  menu: { tile: string; edge: string; now: string; nowEdge: string; text: string; nowText: string; pageNow: string; rx: number; font: string; ground: (w: number, isNow: boolean) => string; over?: (w: number, h: number, isNow: boolean) => string; hero?: (id: string, isNow: boolean, mood: Mood) => string; heroText?: string }
  bubble: { fill: string; ink: string; edge: string }
  /** What little Claude wears for each part, and their friend for every one of them. */
  wears: Partial<Record<Role, string>> & { lead: string }
  pal: string
  defs: string
  /** Outdoors at night, down to the floor line; `behind` goes between the sky and what stands in front of it. */
  out: (h: number, floor: number, behind?: string) => string
  room: (h: number, floor: number) => string
  /** For a serious day, where the theme's own room and clothes would not do. */
  hush?: { room: (h: number, floor: number) => string; wear: string; pal: string }
  /** In front of the real weather: the ground they stand on, from the floor line down. */
  ground: (h: number, floor: number) => string
  board: (x: number, y: number, w: number, h: number) => string
  big: Letters
  small: Letters
  faint: Letters
  /** How wide a big letter is for each unit of its size, and whether big words are in capitals. */
  wide: number
  isCaps: boolean
  accent: string
  second: string
  /** Behind white words, where the accent is too light for them. */
  header?: string
  wood: string
  light: string
  post: string
  counter: readonly [string, string, string]
  stage: (h: number, down: number) => string
  frame: readonly [string, string]
  says: { next: (stop: string) => string; roof: readonly [string, string, string]; gallery: readonly string[]; order: Record<string, string> }
  /** Puts a drawing of many colours into the theme's one, where it has only one. */
  tint?: (art: string) => string
  /** What a theme stages its own way: the year's machine, what the painter stands on, the meal, the dawn's near and far land. */
  own?: { machine?: (digits: readonly string[], label: string) => string; lift?: (foot: number) => string; meal?: string; land?: readonly [string, string] }
}

const row = (from: number, to: number, by: number, draw: (x: number, i: number) => string): string => steps(from, to, by).map(draw).join('')
const L = (d: string, color: string, w = 2, o = ''): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${o === '' ? '' : ` ${o}`}/>`

/** A big menu button when you are somewhere else, as menu.tsx draws it for a kit without buttons of its own. */
const awayTile = (m: Kit['menu']): string => R(1, 1, 106, 80, m.tile, `fill-opacity=".95" stroke="${m.edge}" stroke-opacity=".65" stroke-width="1.4" rx="${m.rx}"`) + m.ground(108, false) + (m.over?.(108, 82, false) ?? '')

// ---- costumes, on the figures' own 28-unit grid (the head's top is at 8, the eyes at 11 to 13.6, the collar at 14.6)
const helm = (c: string, stripe: string, m = '#e7ecef'): string =>
  R(9.4, 3.2, 9.2, 1.4, c) + R(7.6, 4.4, 12.8, 5.2, c) + R(6.8, 6.4, 1.9, 6.8, c) + R(19.3, 6.4, 1.9, 6.8, c) + R(13, 3.2, 2, 6.4, stripe) + R(7.2, 9.6, 1.1, 1.4, m) + R(19.7, 9.6, 1.1, 1.4, m) +
  R(7.4, 14.9, 13.2, 0.8, m) + R(7.4, 12.6, 0.8, 2.6, m) + R(19.8, 12.6, 0.8, 2.6, m) + R(10.4, 14.9, 0.7, 2, m) + R(16.9, 14.9, 0.7, 2, m)
const COACH = R(9, 5, 10, 3.2, '#f4f8f5') + R(8.6, 7.6, 14, 1.1, '#d5ddd7') + R(12.6, 5.6, 2.8, 1.6, '#ff8a1f') + R(6.9, 9.4, 1.5, 3.4, '#1c2420') + R(7.4, 13.4, 3.4, 0.7, '#1c2420') + R(10.4, 13.1, 1.4, 1.3, '#1c2420')
const REFEREE = R(9, 5.2, 10, 2.9, '#15181c') + R(8.6, 7.6, 12.6, 1, '#15181c') + R(11.4, 5.2, 0.6, 2.4, '#fff') + R(16, 5.2, 0.6, 2.4, '#fff') + R(8, 14.8, 12, 2.4, '#fff') + [8.6, 11, 13.4, 15.8, 18.2].map(x => R(x, 14.8, 1.2, 2.4, '#15181c')).join('')
const finger = (c: string): string => R(20.6, 3, 4.6, 6.4, c) + R(21.6, -1.6, 2, 5, c) + R(19.4, 5.4, 1.4, 2.6, c)
const scarf = (a: string, b: string): string => span(6).map(i => R(8 + i * 2, 15, 2, 2.1, i % 2 === 1 ? a : b)).join('') + R(17, 16.6, 2.2, 3.2, a)
const chefIn = (band: string): string => HATS.chef + R(8.6, 7, 10.8, 1.1, band)
const headband = (c: string, jersey: string): string => R(7.9, 9, 12.2, 1.3, c) + R(8, 14.8, 12, 2.4, jersey) + R(13.2, 15.2, 1.6, 1.6, '#fff')
const hockey = (c: string, d: string): string => R(9, 4, 10, 1.4, c) + R(7.8, 5, 12.4, 4.2, c) + R(7, 7, 1.7, 5.4, c) + R(19.3, 7, 1.7, 5.4, c) + R(11, 5.4, 1, 2, d) + R(16, 5.4, 1, 2, d) + R(8.2, 9.4, 11.6, 1.9, '#d8f1ff', 'opacity=".55"')
const scrum = (c: string, d: string): string => R(8.8, 5.6, 10.4, 3.2, c) + R(7.2, 7.4, 1.7, 5.2, c) + R(19.1, 7.4, 1.7, 5.2, c) + R(10.6, 5.6, 0.8, 3.2, d) + R(13.6, 5.6, 0.8, 3.2, d) + R(16.6, 5.6, 0.8, 3.2, d)

// ---- Stadium Deck: the ground it is on (football, hoops, rink, pitch, rugby) sets the floor, the lines and the headgear
type Field = { wall: string; mortar: string; seat: readonly [string, string]; floor: string; stripe: string; line: string; card: string; edge: string; night: string; wear: string; pal: string; ball: string; play: Play; glow: string; marks: (h: number, floor: number) => string }
const converge = (h: number, floor: number, color: string, xs: readonly number[]): string => xs.map(x => P(`M${x} ${floor + 2}l${n((x - 170) * 0.16)} ${h - floor - 2}h2.4l${n(-(x - 170) * 0.16)} -${h - floor - 2}z`, color, 'opacity=".5"')).join('')
const YARDS = [42, 127, 212, 297] as const
const FIELDS: Record<string, Field> = {
  stadium: { wall: '#1f4a35', mortar: '#153626', seat: ['#1d5c39', '#26784a'], floor: '#1c6b38', stripe: '#1f7740', line: '#eef5ee', card: '#123322', edge: '#eef5ee', night: '#17402a', wear: helm('#ff8a1f', '#fff'), pal: helm('#2f7fd0', '#ffffff'), ball: '<ellipse rx="3.4" ry="2.1" fill="#8a4a24"/><path d="M-1.6 0h3.2M-.8-.7v1.4M.8-.7v1.4" stroke="#fff" stroke-width=".5"/>', play: 'toss', glow: '#2c7a50', marks: (h, floor) => converge(h, floor, '#eef5ee', YARDS) },
  'stadium-hoops': { wall: '#5a3819', mortar: '#472a11', seat: ['#7a4a1f', '#95602c'], floor: '#b9763a', stripe: '#c07f42', line: '#fff3dd', card: '#33200f', edge: '#fff3dd', night: '#4a2c14', wear: headband('#ff8a1f', '#ff8a1f'), pal: headband('#2f7fd0', '#2f7fd0'), ball: `${C(0, 0, 2.9, '#e8772e')}<path d="M-2.9 0h5.8M0-2.9v5.8" stroke="#5a2a0c" stroke-width=".5"/>`, play: 'dribble', glow: '#2f5f78', marks: (h, floor) => L(`M120 ${h}a50 ${h - floor - 8} 0 0 1 100 0`, '#fff3dd', 2.4, 'opacity=".7"') },
  'stadium-rink': { wall: '#1f4a60', mortar: '#163a4d', seat: ['#1d5f86', '#2a79a6'], floor: '#dcecf5', stripe: '#e6f2f9', line: '#d8343f', card: '#12303f', edge: '#e6f4fb', night: '#1d4356', wear: hockey('#ff8a1f', '#fff'), pal: hockey('#d99a2b', '#2f3540'), ball: R(-3, -1, 6, 2.2, '#15181c', 'rx="1"'), play: 'puck', glow: '#2f7391', marks: (h, floor) => R(84, floor, 5, h - floor, '#2f6fc4', 'opacity=".6"') + R(251, floor, 5, h - floor, '#2f6fc4', 'opacity=".6"') + `<ellipse cx="170" cy="${n((h + floor) / 2 + 2)}" rx="44" ry="${n((h - floor) / 3)}" fill="none" stroke="#d8343f" stroke-width="2" opacity=".6"/>` },
  'stadium-pitch': { wall: '#1f5a38', mortar: '#164429', seat: ['#1d5c39', '#26784a'], floor: '#2a8a48', stripe: '#319a52', line: '#f2fbf4', card: '#14452a', edge: '#f2fbf4', night: '#1a4a30', wear: scarf('#e9f45c', '#14452a'), pal: `${HATS.pal}${scarf('#e2574c', '#fff4dc')}`, ball: `${C(0, 0, 2.7, '#fff')}${C(0, 0, 1, '#15181c')}${R(-2.6, -0.5, 1, 1, '#15181c')}${R(1.6, -0.5, 1, 1, '#15181c')}`, play: 'juggle', glow: '#2c7f55', marks: (h, floor) => L(`M124 ${h}a46 ${h - floor - 6} 0 0 1 92 0`, '#f2fbf4', 2, 'opacity=".7"') },
  'stadium-rugby': { wall: '#35552c', mortar: '#284320', seat: ['#3f6b2f', '#52893b'], floor: '#4a7d34', stripe: '#52893b', line: '#f3f7ec', card: '#24401f', edge: '#f3f7ec', night: '#2e4a26', wear: scrum('#ffb81c', '#7a4a00'), pal: scrum('#2f7fd0', '#ffffff'), ball: '<ellipse rx="3.6" ry="2.4" fill="#f1ead8"/><path d="M-3.4 0h6.8" stroke="#0c5c3f" stroke-width=".7"/>', play: 'toss', glow: '#2c7a50', marks: (h, floor) => converge(h, floor, '#f3f7ec', YARDS) },
}
const HEAVY = "'Avenir Next Condensed', 'Helvetica Neue', Impact, sans-serif"
const stadium = (key: string): Kit => {
  const f = FIELDS[key] ?? FIELDS.stadium
  if (f === undefined) throw new Error('no field') // the list above has it
  const [ORANGE, GOLD, STEEL] = ['#ff8a1f', '#ffc933', '#39443e']
  const bank = (x: number, y = 14, to = 150): string => R(x + 13, y + 30, 4, to - y - 30, STEEL) + C(x + 15, y + 15, 30, '#fff6d8', 'opacity=".10"') + R(x, y, 30, 30, '#2a332e', 'rx="3"') + [0, 1, 2].flatMap(a => [0, 1, 2].map(b => C(x + 6 + a * 9, y + 6 + b * 9, 3.2, '#fff6d8', (a + b) % 3 === 0 ? 'class="glow"' : ''))).join('')
  const crowd = (floor: number, tall = 42): string => {
    const roll = dice(12)

    return R(0, floor - tall, 340, tall, '#1b2420') + span(tall * 3.4).map(() => C(roll(2, 338), roll(floor - tall + 5, floor - 4), 1.9, [ORANGE, '#f4f8f5', '#2f7fd0', GOLD, '#7d8f85'][Math.floor(roll(0, 5))] ?? '#fff', 'opacity=".6"')).join('') + R(0, floor - tall, 340, 2, '#53625a')
  }
  const ground = (h: number, floor: number): string => R(0, floor, 340, h - floor, f.floor) + [0, 1, 2, 3].map(i => R(i * 85, floor, 42.5, h - floor, f.stripe)).join('') + f.marks(h, floor) + R(0, floor, 340, 2.4, f.line, 'opacity=".9"')

  return {
    key,
    tone: { card: `${f.card}e6`, edge: `${f.edge}99`, head: GOLD, ink: '#f4f8f5', dim: '#bccbc2', line: ORANGE },
    menu: {
      tile: f.card, edge: f.edge, now: ORANGE, nowEdge: f.edge, text: '#f4f8f5', nowText: '#231002', pageNow: ORANGE, rx: 6, font: SANS,
      ground: () => '',
      hero: (id, isNow, mood) => sideline({ tile: f.card, edge: f.edge, floor: f.floor, stripe: f.stripe, glow: f.glow, player: f.wear, ball: f.ball, play: f.play, coach: COACH, scarf: scarf('#d99a2b', '#2f3540'), finger: finger(GOLD) }, id, isNow, mood),
    },
    bubble: { fill: '#fff8ea', ink: '#33241c', edge: '' },
    wears: { lead: COACH, pilot: REFEREE, painter: f.wear, guide: f.wear, singer: f.wear, chef: chefIn(ORANGE), gazer: COACH, sun: HATS.shades, fan: finger(GOLD) + scarf('#d99a2b', '#2f3540'), curator: COACH },
    pal: f.pal,
    defs: fade('n', [[0, '#050b08'], [1, f.night]]) + fade('sh', [[0, '#000', 0], [1, '#000', 0.4]]),
    out: (h, floor, behind = '') => R(0, 0, 340, h, 'url(#n)') + stars(22, 336, floor * 0.55, 8) + behind + bank(4, 14, floor - 20) + bank(306, 14, floor - 20) + crowd(floor) + ground(h, floor),
    // the concourse: painted block, a stripe in the team's colour, a swept floor
    room: (h, floor) => R(0, 0, 340, floor, f.wall) + span(Math.ceil(floor / 14)).flatMap(i => [R(0, i * 14, 340, 1, f.mortar)].concat(steps(i % 2 === 1 ? -20 : 0, 340, 40).map(x => R(x, i * 14, 1, 14, f.mortar)))).join('') + R(0, floor - 40, 340, 7, ORANGE) + R(0, floor - 30, 340, 2, '#f4f8f5') + R(0, 0, 340, floor, 'url(#sh)') + R(0, floor, 340, h - floor, '#38443d') + R(0, floor, 340, 2, '#55645b') + row(30, 340, 70, x => R(x, floor, 1.5, h - floor, '#2b352f')),
    ground,
    board: (x, y, w, h) => R(x, y, w, h, STEEL, 'rx="6"') + R(x + 6, y + 6, w - 12, h - 12, '#070a08', 'rx="3"') + span((h - 16) / 4).map(i => R(x + 6, y + 9 + i * 4, w - 12, 0.8, '#1b231f')).join(''),
    big: (x, y, size, text, anchor = 'start') => T(x, y, size, text.toUpperCase(), GOLD, anchor, HEAVY, 800),
    small: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#f4f8f5', anchor, SANS, 700),
    faint: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#ffb067', anchor, SANS, 700),
    wide: 0.53, isCaps: true,
    accent: ORANGE, second: '#2f7fd0', wood: GOLD, light: '#fff6d8', post: STEEL,
    counter: ['#f4f8f5', ORANGE, '#e07411'],
    stage: (h, down) => R(0, 0, 340, h, 'url(#n)') + stars(26, 336, 130 + down, 8) + bank(4, 8, 222 + down) + bank(306, 8, 222 + down) + `<g transform="translate(0 ${n(down)})">${crowd(254, 34)}${ground(322, 254)}</g>` + row(10, 340, 23, (x, i) => R(x, 18 + ((i * 37) % 34), 3, 5, [ORANGE, GOLD, '#2f7fd0', '#fff'][i % 4] ?? '#fff', `opacity=".8" class="fall" style="animation-delay:-${(i * 0.37).toFixed(1)}s"`)),
    frame: ['#c6d0ca', '#6d7a73'],
    says: {
      next: stop => `Replay: ${stop}!`, roof: ['Lights out?', 'That is a big one!', 'Best seat in the house.'],
      gallery: ['Hang the banner!', 'Home colors.', 'Go team.', 'Retire that jersey!'],
      order: { 'Usual table?': 'Hot dog?', 'Pancakes?': 'Off season!', 'Coffee and a call?': 'What is the call?', 'Coffee to go?': 'One for the road?', 'Quiet day. Pie?': 'Bye week. Pie?' },
    },
  }
}

// ---- Vegas: the Strip at night, marquees with running bulbs, a slot machine for a time machine
const NEON_FONT = "'Avenir Next', Futura, 'Helvetica Neue', sans-serif"
/** A line of neon: the tube is a thin pale letter, the glow two wider ones under it. */
const neon = (x: number, y: number, size: number, text: string, tube: string, glow: string, anchor: Anchor = 'start', font = NEON_FONT, weight = 500): string =>
  `<g font-family="${font}" font-weight="${weight}" font-size="${n(size)}" text-anchor="${anchor}" stroke-linejoin="round">${[[size * 0.2, 0.16], [size * 0.1, 0.4]].map(([w = 1, o]) => `<text x="${n(x)}" y="${n(y)}" fill="none" stroke="${glow}" stroke-width="${n(w)}" opacity="${o}">${esc(text)}</text>`).join('')}<text x="${n(x)}" y="${n(y)}" fill="${tube}">${esc(text)}</text></g>`
const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const bulbs = (x: number, y: number, w: number, h: number, colors: readonly [string, string]): string => {
  const [across, up] = [Math.max(2, Math.round(w / 13.5)), Math.max(2, Math.round(h / 13.5))]
  const at = [...span(across + 1).flatMap(i => [[x + (i * w) / across, y], [x + (i * w) / across, y + h]]), ...span(up - 1).flatMap(i => [[x, y + ((i + 1) * h) / up], [x + w, y + ((i + 1) * h) / up]])]

  return at.map(([a = 0, b = 0], i) => C(a, b, 2.1, colors[i % 2] ?? '#fff', i % 3 === 0 ? 'class="tw"' : '')).join('')
}
const POMPADOUR = P('M7.6 9.4C6.8 4.4 10.6 2.2 14.6 2.8c4.4-.8 6.8 2 5.8 6.4h-1.6l-1.2-2.2-6.8.6-1.2 1.6z', '#1d1420') + P('M9.6 5.4c2-1.8 5.6-2 8-.6', 'none', 'stroke="#4b3a56" stroke-width=".8"') + R(7.8, 8.8, 1, 3.6, '#1d1420') + R(19.2, 8.8, 1, 3.6, '#1d1420')
const ELVIS = POMPADOUR + R(9.8, 10.6, 3.8, 2.7, '#3b2708') + R(14.6, 10.6, 3.8, 2.7, '#3b2708') + `<path d="M9.8 10.6h3.8v2.7H9.8zM14.6 10.6h3.8v2.7h-3.8zM13.6 11.4h1" fill="none" stroke="#ffc83d" stroke-width=".6"/>` + P('M7.6 14.2h4.6l1.8 2.9H7.6zM20.4 14.2h-4.6L14 17.1h6.4z', '#fff') + R(13.1, 16.2, 1.8, 1.2, '#ffc83d')
const DEALER = R(8.2, 7, 11.6, 1.3, '#125c36') + P('M7.8 8.3h12.4l2 2H5.8z', '#35c77f', 'opacity=".85"') + R(8, 14.7, 12, 2.4, '#241019') + P('M12 14.7h4v2.4h-4z', '#fff') + P('M12 14.6l2 .9 2-.9v2l-2-.9-2 .9z', '#ff2b4e')
const TOPHAT = R(9.8, 1.2, 8.4, 6.2, '#1a1522') + R(7.2, 7, 13.6, 1.3, '#1a1522') + R(9.8, 5.4, 8.4, 1.5, '#ff2b4e') + P('M12 14.8l2 .9 2-.9v2l-2-.9-2 .9z', '#ff2b4e')
const SHOWGIRL = [-52, -26, 0, 26, 52].map((deg, i) => `<g transform="rotate(${deg} 14 8)"><ellipse cx="14" cy="${i === 2 ? 1 : 2}" rx="2" ry="5.4" fill="${i % 2 === 0 ? '#ff4f9a' : '#ff9ac6'}"/>${C(14, i === 2 ? -2 : -1, 0.9, '#ffe27a')}</g>`).join('') + R(8.8, 6.8, 10.4, 1.6, '#ffc83d') + C(14, 7.4, 0.9, '#fff')
const COWBOY = P('M4.6 7.6c1.8 1.5 17 1.5 18.8 0l-1.6 1.7H6.2z', '#a5713c') + P('M9.2 8c0-3.8 1.4-5.4 3.4-4.8l1.4.8 1.4-.8c2-.6 3.4 1 3.4 4.8z', '#c48d4e') + R(9.2, 6.6, 9.6, 1.1, '#5a2c14') + P('M12 14.8l2 1 2-1v2.2l-2-1-2 1z', '#ff2b4e')
const vegas = (): Kit => {
  const [RED, GOLD, PINK] = ['#ff2b4e', '#ffc83d', '#ff5fa8']
  const strip = (floor: number, lit = 1): string => {
    const win = (x: number, y: number, w: number, h: number, c: string, seed: number): string => { const roll = dice(seed); return steps(x + 3, x + w - 3, 6).flatMap(a => steps(y + 5, y + h - 4, 8).filter(() => roll(0, 1) < 0.55).map(b => R(a, b, 2.4, 3.4, c, `opacity="${n(0.75 * lit)}"`))).join('') }
    const tower = (x: number, w: number, h: number, body: string, c: string, seed: number): string => R(x, floor - h, w, h, body) + win(x, floor - h, w, h, c, seed)

    return (
      P(`M0 ${floor}l34-58 34 58z`, '#241447') + P(`M34 ${floor - 58}l34 58H34z`, '#2f1b59') + P(`M31 ${floor - 58}L22 ${floor - 190}h24l-9 132z`, '#fff4c4', `opacity="${n(0.16 * lit)}" class="glow"`) +
      tower(66, 26, 74, '#2a1648', '#ffd98a', 3) + tower(95, 34, 52, '#35194f', '#ff9ac6', 5) + tower(196, 30, 80, '#2a1648', '#7fe0ff', 7) + tower(229, 38, 56, '#35194f', '#ffd98a', 9) +
      `<g class="spin">${L(`M142 ${floor - 62}v52M116 ${floor - 36}h52M123.600 ${floor - 54.4}l36.800 36.800M123.600 ${floor - 17.6}l36.800-36.800`, '#8a4a9a', 1)}${C(142, floor - 36, 26, 'none', `stroke="${PINK}" stroke-width="2"`)}${span(8).map(i => C(142 + 26 * Math.cos(i * 0.7854), floor - 36 + 26 * Math.sin(i * 0.7854), 2, i % 2 === 0 ? GOLD : '#7fe0ff')).join('')}</g>` + L(`M142 ${floor - 36}l-14 36M142 ${floor - 36}l14 36`, '#8a4a9a', 2) +
      P(`M176 ${floor}c4-30 5-54 6-84h2c1 30 2 54 6 84h-4c-1-8-5-8-6 0z`, '#4a2a66') + R(180, floor - 44, 6, 2, GOLD) +
      C(284, floor - 18, 22, '#5b2f86') + L(`M263 ${floor - 24}a22 8 0 0 0 42 0M262 ${floor - 14}a22 8 0 0 0 44 0`, '#ff9ac6', 1.4, 'opacity=".7"') + L(`M284 ${floor - 40}v40`, '#7fe0ff', 1.2, 'opacity=".5"') +
      R(314, floor - 104, 5, 104, '#4a2a66') + P(`M306 ${floor - 104}h21l-4-9h-13z`, '#6a3d8f') + R(315.6, floor - 128, 1.8, 16, '#4a2a66') + C(316.5, floor - 128, 2, RED, 'class="tw"') + R(308, floor - 101, 17, 1.6, GOLD)
    )
  }
  const ground = (h: number, floor: number): string => R(0, floor, 340, h - floor, '#1c1230') + R(0, floor, 340, 2, PINK, 'opacity=".8"') + row(-6, 340, 46, x => P(`M${x} ${n(floor + (h - floor) * 0.6)}h24l-3 3h-24z`, '#ffe27a', 'opacity=".55"')) + ([[34, GOLD], [80, '#ff9ac6'], [142, PINK], [210, '#7fe0ff'], [284, '#b47cff']] as const).map(([x, c]) => R(x - 5, floor + 3, 10, (h - floor) * 0.42, c, 'opacity=".16"')).join('')

  return {
    key: 'vegas',
    tone: { card: '#1c0a18e6', edge: '#ff4a68aa', head: GOLD, ink: '#fff1ec', dim: '#d9b7c2', line: RED },
    menu: {
      tile: '#1c0a18', edge: RED, now: '#5a0c22', nowEdge: GOLD, text: '#ffe1de', nowText: '#fff3c4', pageNow: GOLD, rx: 14, font: NEON_FONT,
      ground: (w, isNow) => R(12, 57.6, w - 24, 1.4, isNow ? GOLD : RED, 'opacity=".55"'),
      over: (w, h, isNow) => (isNow ? bulbs(5, 5, w - 10, h - 10, ['#ffe27a', '#fff6d2']) : L(`M14 4.500h${w - 28}a9.500 9.500 0 0 1 9.500 9.500`, '#ffb0bc', 0.8, 'opacity=".7"')),
      heroText: '#fff3c4',
      hero(id, isNow, mood) {
        const isAsking = id === 'today' && mood === 'asks'
        const back = `${R(0, 0, 108, 64, 'url(#n)')}<g transform="translate(-37 -25) scale(.4)">${stars(16, 336, 130, 6)}${strip(190)}</g>${R(0, 51, 108, 14, '#1c1230')}${R(0, 51, 108, 1, PINK)}${runningBulbs()}`

        return play({ away: awayTile(this), back, defs: fade('n', [[0, '#120828'], [0.62, '#3c1650'], [1, '#7a2a5c']]), plate: R(0, 61.5, 108, 21, '#b3122f') + R(0, 61.5, 108, 1.4, GOLD), line: GOLD, rx: 14, moves: RUNNING }, vegasAct(id, isAsking, DEALER, SHOWGIRL, ELVIS), isNow, mood, isAsking)
      },
    },
    bubble: { fill: '#fff8ea', ink: '#3a1420', edge: '' },
    wears: { lead: DEALER, pilot: TOPHAT, painter: SHOWGIRL, guide: HATS.shades + TOPHAT, singer: ELVIS, chef: chefIn(RED), gazer: ELVIS, sun: HATS.shades, fan: ELVIS, curator: SHOWGIRL },
    pal: COWBOY,
    defs: fade('n', [[0, '#120828'], [0.62, '#4a1a5e'], [1, '#b8406a']]) + fade('sh', [[0, '#000', 0], [1, '#12020a', 0.55]]),
    out: (h, floor, behind = '') => R(0, 0, 340, h, 'url(#n)') + stars(30, 336, floor * 0.5, 6) + behind + strip(floor) + ground(h, floor),
    // the casino floor: damask, a gold rail, that carpet
    room: (h, floor) => R(0, 0, 340, floor, '#5c1230') + span(Math.ceil(floor / 26)).flatMap(j => steps(j % 2 === 1 ? 0 : 17, 350, 34).map(x => P(`M${x} ${j * 26}l8 11-8 11-8-11z`, '#7a1c40') + C(x, j * 26 + 11, 1.6, '#c8963a', 'opacity=".7"'))).join('') + R(0, 0, 340, floor, 'url(#sh)') + R(0, floor - 5, 340, 5, '#c8963a') + R(0, floor - 5, 340, 1.4, '#ffe09a') + R(0, floor, 340, h - floor, '#3a1340') + steps(8, 350, 40).map((x, i) => C(x, floor + 14 + (i % 2) * 12, 8, 'none', 'stroke="#ff8a3d" stroke-width="2" opacity=".6"') + C(x + 20, floor + 26 - (i % 2) * 12, 4, '#3fc9c0', 'opacity=".6"')).join(''),
    ground,
    board: (x, y, w, h) => R(x, y, w, h, '#b3122f', 'rx="10"') + R(x + 1.5, y + 1.5, w - 3, h - 3, 'none', `rx="9" stroke="#ff7a8e" stroke-width="1"`) + R(x + 11, y + 11, w - 22, h - 22, '#16060f', 'rx="5"') + bulbs(x + 5.6, y + 5.6, w - 11.2, h - 11.2, ['#ffe27a', '#fff6d2']),
    big: (x, y, size, text, anchor = 'start') => neon(x, y, size, text, '#ffe3e6', RED, anchor),
    small: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#ffe9b8', anchor, NEON_FONT, 600),
    faint: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#ff9ac6', anchor, NEON_FONT, 600),
    wide: 0.58, isCaps: false,
    accent: RED, second: GOLD, wood: '#c8963a', light: '#ffe9b8', post: '#6d4a7a',
    counter: ['#ffe09a', '#8a1230', '#6f0d26'],
    stage: (h, down) => {
      const swag = (from: number, side: 1 | -1): string => span(4).map(i => R(from + side * i * 13 - (side < 0 ? 13 : 0), 0, 13, 262 + down - i * 10, ['#b98a1e', '#dba92f', '#96700f'][i % 3] ?? '#b98a1e')).join('')

      return R(0, 0, 340, h, '#2a0a24') + row(-10, 350, 30, (x, i) => R(x, 0, 15, h, i % 2 === 0 ? '#350d2e' : '#2a0a24')) + `<g transform="translate(0 ${n(down)})">${R(0, 258, 340, 64, '#6a1230')}${R(0, 258, 340, 3, GOLD)}${row(8, 340, 18, (x, i) => C(x, 266, 3.2, i % 2 === 0 ? '#ffe27a' : '#fff6d2', i % 3 === 0 ? 'class="tw"' : ''))}</g>` + swag(0, 1) + swag(340, -1) + row(-2, 340, 43, (x, i) => P(`M${x} 0h43v14a21.500 16 0 0 1-43 0z`, i % 2 === 0 ? '#dba92f' : '#b98a1e'))
    },
    frame: ['#ffc83d', '#8a5a10'],
    says: {
      next: stop => `Spin it: ${stop}!`, roof: ['House took it?', 'Jackpot!', 'Best seat in Vegas.'],
      gallery: ['More neon.', 'Needs feathers.', 'Bigger bulbs!', 'Viva that one.'],
      order: { 'Usual table?': 'Buffet?', 'Pancakes?': 'Double down on fun.', 'Coffee and a call?': 'Call or fold?', 'Coffee to go?': 'Hit me? Coffee?', 'Quiet day. Pie?': 'All clear. Pie?' },
    },
  }
}

// ---- Googie: the coffee shop of tomorrow. Starbursts, boomerangs, a canopy of neon, everyone off to the moon.
const SCRIPT = "SignPainter, 'Brush Script MT', 'Snell Roundhand', cursive"
const burst = (x: number, y: number, r: number, color: string, core: string, o = ''): string =>
  `<g${o === '' ? '' : ` ${o}`}>${span(8).map(i => { const a = (i * Math.PI) / 8; const k = i % 2 === 0 ? r : r * 0.6; return L(`M${n(x - Math.cos(a) * k)} ${n(y - Math.sin(a) * k)}L${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`, color, 1.5) }).join('')}${C(x, y, r * 0.24, core)}</g>`
const SPACE_HELMET = `<circle cx="14" cy="11.600" r="9.200" fill="#cfeeff" opacity=".2"/><circle cx="14" cy="11.600" r="9.200" fill="none" stroke="#e9f7ff" stroke-width=".8"/><path d="M8.400 6.800a8 8 0 0 1 4-2.600" fill="none" stroke="#fff" stroke-width="1.100"/>` + R(8.6, 16.6, 10.8, 2, '#ff4fa0') + R(13.6, -1, 0.8, 3.6, '#e9f7ff') + C(14, -1.4, 1.2, '#35dcea', 'class="tw"')
const CARHOP = P('M9 8.400l1.200-3.600h7.600L19 8.400z', '#fff') + R(8.6, 7, 10.8, 1.5, '#ff4fa0') + P('M12 14.800l2 .9 2-.9v2l-2-.9-2 .9z', '#ff4fa0')
const CATEYE = P('M8.600 9.800l5 .7v1.700c0 1.500-3.800 1.500-4.200-.2zM19.600 9.800l-5 .7v1.700c0 1.500 3.800 1.500 4.200-.2z', '#ff4fa0') + R(10.4, 11.1, 2.4, 1.1, '#2a1030') + R(15.2, 11.1, 2.4, 1.1, '#2a1030') + R(8.2, 6.6, 11.6, 1.8, '#35dcea') + R(18.6, 5.4, 2.2, 1.8, '#35dcea')
const LOUNGE = POMPADOUR.replaceAll('#1d1420', '#5a2f1a').replaceAll('#4b3a56', '#8f5a34') + R(8, 14.6, 12, 2.5, '#35dcea') + P('M12 14.600h4l-2 2.500z', '#fff') + P('M12.200 14.800l1.800.8 1.800-.8v1.800l-1.800-.8-1.800.8z', '#ff4fa0')
const PORKPIE = R(9.4, 4, 9.2, 3.4, '#efe0b8') + R(9.4, 6.2, 9.2, 1.4, '#ff7a4a') + R(6.8, 7.4, 14.4, 1.1, '#efe0b8') + R(8, 14.5, 12, 2.6, '#ff7a9a') + [9.4, 12, 14.6, 17.4].map((x, i) => R(x, 15 + (i % 2) * 0.9, 1, 0.9, i % 2 === 0 ? '#fff' : '#ffe27a')).join('')
const googie = (): Kit => {
  const [PINK, CYAN, GOLD] = ['#ff4fa0', '#35dcea', '#ffd447']
  const palm = (x: number, base: number, k: number): string => `<g transform="translate(${x} ${base}) scale(${k})">${L('M0 0q4-34 -2-70', '#150d2c', 4.500)}${[[-30, 6], [-24, -12], [-6, -20], [14, -18], [28, -8], [30, 10]].map(([dx = 0, dy = 0]) => P(`M-2-70q${n(dx * 0.5)} ${n(dy - 8)} ${dx} ${dy + 6}q${n(-dx * 0.4)}-6 ${n(-dx)} ${n(-dy - 6)}z`, '#150d2c')).join('')}</g>`
  const ground = (h: number, floor: number): string => R(0, floor, 340, h - floor, '#1a1238') + span(3).flatMap(r => steps(-20, 360, 40).map((x, i) => ((i + r) % 2 === 0 ? P(`M${x} ${n(floor + 3 + (r * (h - floor)) / 3)}h20l${n((x - 160) * 0.05)} ${n((h - floor) / 3)}h-20z`, '#2b1d58') : ''))).join('') + R(0, floor, 340, 2.2, CYAN) + R(0, floor + 4, 340, 1, PINK, 'opacity=".8"')
  // the coffee shop on the corner: a roof that takes off, glass, a sign on a pole
  const shop = (floor: number): string => P(`M196 ${floor - 44}L330 ${floor - 78}l10 3v12L206 ${floor - 34}z`, '#3a1f66') + L(`M196 ${floor - 44}L330 ${floor - 78}`, PINK, 2.200) + L(`M206 ${floor - 34}L340 ${floor - 63}`, CYAN, 1.600) + R(222, floor - 38, 118, 38, '#ffcf8a', 'opacity=".85"') + row(222, 340, 20, x => R(x, floor - 44, 2.4, 44, '#3a1f66')) + P(`M222 ${floor - 38}l118-25v-4L222 ${floor - 42}z`, '#1a1238') + R(316, floor - 100, 4, 60, '#4a2f7a') + P(`M300 ${floor - 126}q18 14 36 0l-6 28q-12 8-24 0z`, '#ff7a4a') + burst(318, floor - 112, 13, GOLD, '#fff', 'class="glow"')

  return {
    key: 'googie',
    tone: { card: '#120e2ce6', edge: '#35dcea99', head: '#ff8ac0', ink: '#f2fbff', dim: '#b3bfe0', line: CYAN },
    menu: {
      tile: '#0d0b22', edge: CYAN, now: '#4a1040', nowEdge: PINK, text: '#dffaff', nowText: '#fff', pageNow: PINK, rx: 16, font: NEON_FONT,
      ground: (w, isNow) => L(`M10 58.500q${w / 2 - 10}-6 ${w - 20} 0`, isNow ? PINK : CYAN, 1.400, 'opacity=".6"'),
      over: (w, _h, isNow) => (isNow ? burst(w - 13, 13, 8, GOLD, '#fff') : L(`M16 4.500h${w - 32}a11 11 0 0 1 11 11`, '#c9fbff', 0.800, 'opacity=".7"')),
      heroText: '#2b0620',
      hero(id, isNow, mood) {
        const isAsking = id === 'today' && mood === 'asks'
        const back = `<g transform="translate(-10 -14.500) scale(.348)">${R(0, 0, 340, 230, 'url(#n)')}${stars(18, 336, 100, 4)}${burst(40, 74, 16, CYAN, '#fff', 'class="glow"')}${burst(150, 56, 11, GOLD, '#fff')}${shop(190)}${palm(24, 190, 1.2)}${palm(78, 190, 0.8)}${ground(250, 190)}</g>`

        return play({ away: awayTile(this), back, defs: fade('n', [[0, '#0c0a2c'], [0.6, '#2c1758'], [1, '#6a2a78']]), plate: P('M0 63.500L108 59.500V82H0z', PINK) + L('M0 63.500L108 59.500', '#ffd447', 1.500), line: PINK, rx: 16, moves: STARRY }, googieAct(id, isAsking, CARHOP, CATEYE, LOUNGE), isNow, mood, isAsking)
      },
    },
    bubble: { fill: '#fff8ea', ink: '#2a1240', edge: '' },
    wears: { lead: CARHOP, pilot: SPACE_HELMET, painter: CATEYE, guide: SPACE_HELMET, singer: LOUNGE, chef: CARHOP, gazer: SPACE_HELMET, sun: CATEYE, fan: LOUNGE, curator: CATEYE },
    pal: PORKPIE,
    defs: fade('n', [[0, '#0c0a2c'], [0.6, '#3a1c6a'], [1, '#c23c7e']]) + fade('sh', [[0, '#000', 0], [1, '#06121a', 0.5]]),
    out: (h, floor, behind = '') => R(0, 0, 340, h, 'url(#n)') + stars(26, 336, floor * 0.5, 4) + burst(17, 104, 9, CYAN, '#fff') + burst(312, 62, 8, PINK, '#fff', 'class="glow"') + behind + shop(floor) + palm(26, floor, 0.95) + palm(64, floor, 0.7) + ground(h, floor),
    // inside: turquoise, a coral wainscot, boomerangs, a checkered floor
    room: (h, floor) => R(0, 0, 340, floor, '#12606b') + ([[250, 30, 0, CYAN], [30, 92, 40, GOLD], [318, 104, 200, PINK], [168, 20, 150, '#ff7a4a']] as const).map(([x, y, turn, c]) => `<g transform="translate(${x} ${y}) rotate(${turn})" opacity=".38">${P('M-15 9Q0-17 15 9 0-3-15 9z', c)}</g>`).join('') + R(0, 0, 340, floor, 'url(#sh)') + R(0, floor - 34, 340, 34, '#c94f62') + R(0, floor - 36, 340, 3, '#fff1d6') + row(12, 340, 24, x => R(x, floor - 33, 2, 33, '#a93e51')) + R(0, floor, 340, h - floor, '#f1e8d2') + span(Math.ceil((h - floor) / 14)).flatMap(r => steps(r % 2 === 1 ? 14 : 0, 340, 28).map(x => R(x, floor + r * 14, 14, 14, '#23203a'))).join(''),
    ground,
    board: (x, y, w, h) => P(`M${x + 10} ${y}H${x + w}l-8 ${h}H${x}z`, '#ff7a4a') + P(`M${x + 14} ${y + 5}H${x + w - 6}l-7 ${h - 10}H${x + 7}z`, '#0f0b26') + L(`M${x + 17} ${y + 8.500}H${x + w - 10}l-6.500 ${h - 17}H${x + 11}z`, CYAN, 1.800) + L(`M${x + 17} ${y + 8.500}H${x + w - 10}l-6.500 ${h - 17}H${x + 11}z`, CYAN, 5, 'opacity=".22"') + burst(x + w - 6, y + 5, 15, GOLD, '#fff', 'class="glow"'),
    big: (x, y, size, text, anchor = 'start') => neon(x, y, size * 1.12, text, '#ffe6f2', PINK, anchor, SCRIPT, 400),
    small: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#c9fbff', anchor, NEON_FONT, 600),
    faint: (x, y, size, text, anchor = 'start') => T(x, y, size, text, GOLD, anchor, NEON_FONT, 600),
    wide: 0.42, isCaps: false,
    accent: PINK, second: CYAN, wood: '#ff7a4a', light: '#fff1d6', post: '#4a2f7a',
    counter: ['#fff1d6', '#17808c', '#126a75'],
    stage: (h, down) => R(0, 0, 340, h, '#170d38') + P(`M0 0h340v${n(150 + down)}Q170 ${n(230 + down)} 0 ${n(150 + down)}z`, '#241453') + ([[34, 60, 14, CYAN], [306, 74, 16, GOLD], [22, 168, 9, PINK], [318, 190, 10, CYAN]] as const).map(([x, y, r, c]) => burst(x, y, r, c, '#fff')).join('') + `<g transform="translate(0 ${n(down)})">${ground(322, 256)}</g>` + row(-8, 340, 34.800, (x, i) => L(`M${x} 0q17.400 26 34.800 0`, i % 2 === 0 ? PINK : CYAN, 2.400)),
    frame: ['#ff7a4a', '#a8412a'],
    says: {
      next: stop => `Blast off: ${stop}!`, roof: ['Did we land on it?', 'Set a course!', 'Next stop, up there.'],
      gallery: ['More angles.', 'Add a starburst.', 'Very tomorrow.', 'Needs a boomerang.'],
      order: { 'Usual table?': 'Usual booth?', 'Pancakes?': 'Flapjacks?', 'Coffee and a call?': 'Coffee and a call?', 'Coffee to go?': 'Cup of rocket fuel?', 'Quiet day. Pie?': 'Clear skies. Pie?' },
    },
  }
}

// ---- Frozen Lake: the cabin on the shore, northern lights, planks with snow on top
const TOQUE = C(14, 2.4, 1.9, '#fff') + R(9, 3.8, 10, 3.4, '#d8343f') + R(8.2, 6.8, 11.6, 2, '#fff') + R(7.8, 15.4, 12.4, 1.9, '#d8343f') + R(16.4, 16.8, 2.2, 3.2, '#d8343f') + R(16.4, 19.2, 2.2, 0.7, '#fff')
const TRAPPER = R(8.6, 4.2, 10.8, 3.4, '#7a4a2c') + R(8, 6.2, 12, 2.3, '#efe3d0') + R(6, 7.4, 2.6, 5.8, '#efe3d0') + R(19.4, 7.4, 2.6, 5.8, '#efe3d0')
const EARMUFFS = L('M7.400 11.400C7 4.400 21 4.400 20.600 11.400', '#e8f3ff', 1.300) + C(7.2, 12, 2.3, '#4fa8d8') + C(20.8, 12, 2.3, '#4fa8d8') + R(7.8, 15.4, 12.4, 1.9, '#4fa8d8') + R(9.4, 16.8, 2.2, 3.2, '#4fa8d8')
const frozen = (): Kit => {
  const [ICE, FIRE, SNOW] = ['#a9d8f2', '#ffb35a', '#f3f9ff']
  const pine = (x: number, base: number, k: number, dark = '#12303a'): string => `<g transform="translate(${n(x)} ${n(base)}) scale(${k})">${R(-1.5, -6, 3, 6, '#3b2a22')}${[[-6, 16, 15], [-15, 13, 14], [-24, 9, 13]].map(([y = 0, w = 0, h = 0]) => P(`M${-w} ${y}h${w * 2}L0 ${y - h}z`, dark) + P(`M${-w * 0.55} ${n(y - h * 0.45)}h${w * 1.1}L0 ${y - h}z`, SNOW, 'opacity=".9"')).join('')}</g>`
  const lights = (y: number): string => ([['#5dffb5', 0, 0.3], ['#7fd4ff', 22, 0.22], ['#b07cff', 40, 0.16]] as const).map(([c, dy, o]) => P(`M-10 ${y + dy}c60-34 110 22 180-4s110-30 180 2v-36c-60-30-120 14-180 22s-130-34-180-6z`, c, `opacity="${o}" class="glow"`)).join('')
  const ground = (h: number, floor: number): string => R(0, floor, 340, h - floor, '#9cc6de') + P(`M0 ${floor}h340v5q-40 8-90 3t-120 2-130-2z`, SNOW) + L(`M20 ${floor + 14}l38 6 22-4 30 9M190 ${floor + 12}l26 9 44-3 34 8M260 ${floor + 18}l-10 12M58 ${floor + 20}l-8 12`, '#e8f6ff', 1.400)
  const cabin = (x: number, base: number, k: number): string => `<g transform="translate(${x} ${base}) scale(${k})">${C(14, -10, 34, FIRE, 'opacity=".16" class="glow"')}${R(-20, -22, 40, 22, '#5a3822')}${[-17, -12, -7, -2].map(y => R(-20, y, 40, 1, '#3f2616')).join('')}${R(10, -42, 6, 14, '#6d4a34')}${P('M-26-20L0-40l26 20z', '#3f2616')}${P('M-27-20L0-42l27 22-5 1L0-35l-22 16z', SNOW)}${R(-13, -16, 9, 8, FIRE)}${R(4, -16, 9, 8, FIRE)}${R(-9, -16, 1, 8, '#5a3822')}${R(8, -16, 1, 8, '#5a3822')}</g>`
  const hills = (floor: number): string => P(`M0 ${floor - 26}q50-26 104-8t96-10 140 4v40H0z`, '#2f5876') + P(`M0 ${floor - 10}q70-18 150-4t190-6v20H0z`, '#5f8dab')
  // the three big menu buttons: snow on the sill of the two you are not on, the lake at a third of its size behind the one you are
  const w = 108
  const buttonAway = R(1, 1, w - 2, 80, '#16324a', 'fill-opacity=".95" stroke="#cfe6f6" stroke-opacity=".65" stroke-width="1.4" rx="9"') + R(8, 56.6, w - 16, 3, SNOW, 'rx="1.500" opacity=".85"') + P(`M3 8Q3 1.500 12 1.500H${w - 12}Q${w - 3} 1.500 ${w - 3} 8Q${n(w * 0.86)} 11 ${n(w * 0.72)} 7T${n(w * 0.44)} 8T${n(w * 0.18)} 7T3 8z`, SNOW) + [0.16, 0.6, 0.84].map(at => P(`M${n(w * at)} 7h4l-2 8z`, '#dff1fb')).join('')
  const buttonSky = `<g transform="scale(.318)">${R(0, 0, 340, 210, 'url(#n)')}${stars(16, 336, 90, 5)}${lights(34)}${hills(166)}${pine(30, 164, 1.5)}${pine(312, 164, 1.6)}${pine(276, 160, 1, '#1b3f4a')}</g>`
  const flakes = (h: number, seed: number): string => { const roll = dice(seed); return span(20).map(() => C(roll(4, 336), roll(20, h - 20), 1.5, '#fff', `opacity=".8" class="fall" style="animation-delay:-${roll(0, 2.4).toFixed(1)}s"`)).join('') }

  return {
    key: 'frozen',
    tone: { card: '#12283ae6', edge: '#cfe6f6aa', head: '#ffc98a', ink: '#f2f8fd', dim: '#b2c8d8', line: ICE },
    menu: {
      tile: '#16324a', edge: '#cfe6f6', now: FIRE, nowEdge: '#ffe0b4', text: '#eef6fc', nowText: '#3a1c06', pageNow: FIRE, rx: 9, font: SANS,
      ground: () => '',
      hero: (id, isNow, mood) => onIce({ plain: buttonAway, back: buttonSky, defs: fade('n', [[0, '#071425'], [0.65, '#17395a'], [1, '#4d7fa3']]), lead: TOQUE, skater: TOQUE, fan: HATS.cap + scarf('#d99a2b', '#2f3540') }, id, isNow, mood),
    },
    bubble: { fill: '#f8fcff', ink: '#17324a', edge: '' },
    wears: { lead: TOQUE, pilot: HATS.pilot, painter: TOQUE, guide: TRAPPER, singer: EARMUFFS, chef: chefIn('#4fa8d8'), gazer: TRAPPER, sun: HATS.shades + scarf('#d8343f', '#fff'), fan: HATS.cap + scarf('#d99a2b', '#2f3540'), curator: EARMUFFS },
    pal: HATS.pal + scarf('#2f7fd0', '#ffffff'),
    defs: fade('n', [[0, '#071425'], [0.65, '#17395a'], [1, '#4d7fa3']]) + fade('sh', [[0, '#000', 0], [1, '#1a0c04', 0.5]]),
    out: (h, floor, behind = '') => R(0, 0, 340, h, 'url(#n)') + stars(34, 336, floor * 0.6, 5) + lights(62) + behind + hills(floor) + pine(20, floor - 2, 1.15) + pine(48, floor - 6, 0.8, '#1b3f4a') + pine(322, floor - 2, 1.2) + pine(296, floor - 6, 0.85, '#1b3f4a') + cabin(118, floor - 4, 0.95) + ground(h, floor) + flakes(h, 7),
    // inside the cabin: logs, a plank floor, warm light
    room: (h, floor) => R(0, 0, 340, floor, '#7a4e2e') + steps(0, floor, 18).map(y => R(0, y, 340, 3, '#5a3720') + R(0, y + 4, 340, 2, '#93623c', 'opacity=".6"')).join('') + R(0, 0, 340, floor, 'url(#sh)') + R(0, floor, 340, h - floor, '#5b3a24') + span(4).map(i => R(0, floor + i * 13, 340, 1.6, '#432818')).join('') + row(26, 340, 62, (x, i) => R(x, floor + (i % 2) * 13, 1.6, 13, '#432818')) + R(0, floor, 340, 2, '#8a5c3a'),
    ground,
    board: (x, y, w, h) => R(x, y, w, h, '#8a5c38', 'rx="4"') + span(Math.ceil(h / 24)).map(i => R(x, y + i * 24, w, 1.6, '#5a3720') + L(`M${x + 14} ${y + i * 24 + 9}h${n(w * 0.32)}M${n(x + w * 0.58)} ${y + i * 24 + 15}h${n(w * 0.3)}`, '#75492a', 1)).join('') + R(x, y, w, h, 'none', 'rx="4" stroke="#4d2f1b" stroke-width="2.500"') + P(`M${x - 5} ${y + 5}q-2-12 10-12h${w - 10}q12 0 10 12Q${n(x + w * 0.85)} ${y + 11} ${n(x + w * 0.7)} ${y + 5}T${n(x + w * 0.42)} ${y + 7}T${n(x + w * 0.16)} ${y + 5}T${x - 5} ${y + 5}z`, SNOW) + [0.08, 0.3, 0.52, 0.9].map((at, i) => P(`M${n(x + w * at)} ${y + 6}h6l-3 ${n(Math.min(1, h / 70) * (8 + (i % 2) * 4))}z`, '#d3ecfa')).join(''),
    big: (x, y, size, text, anchor = 'start') => T(x + 1.2, y + 1.6, size, text, '#3f2413', anchor, SERIF, 700) + T(x, y, size, text, '#fff6e2', anchor, SERIF, 700),
    small: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#fff1d8', anchor, SANS, 600),
    faint: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#ffd9a4', anchor, SANS, 600),
    wide: 0.54, isCaps: false,
    accent: '#d8343f', second: '#4fa8d8', wood: '#a8794e', light: '#ffe3b4', post: '#5a3822',
    counter: [SNOW, '#8a5c38', '#6d4527'],
    stage: (h, down) => R(0, 0, 340, h, 'url(#n)') + stars(40, 336, 150 + down, 5) + lights(40) + `<g transform="translate(0 ${n(down)})">${hills(258)}${[[16, 1.500], [44, 1.100], [326, 1.500], [300, 1.050]].map(([x = 0, k = 1]) => pine(x, 262, k)).join('')}${ground(322, 262)}${`<g transform="translate(252 306)">${R(-14, -4, 28, 5, '#5a3822', 'rx="2"')}${P('M-9-4C-12-16-3-18-3-26c6 4 4 8 7 10 1-3 0-5 0-6 6 6 8 12 4 18z', '#ff8a2a', 'class="glow"')}${P('M-4-4c-2-7 3-8 3-13 4 5 6 8 4 13z', '#ffe27a')}</g>`}</g>` + flakes(h, 3),
    frame: ['#a8794e', '#5a3720'],
    says: {
      next: stop => `Thaw out: ${stop}!`, roof: ['Clouds ate it?', 'Bright as the snow!', 'So quiet out here.'],
      gallery: ['Straighten it. Left.', 'Cozy.', 'More snow?', 'Over the fireplace!'],
      order: { 'Usual table?': 'Soup is on.', 'Pancakes?': 'Snow day! Pancakes?', 'Coffee and a call?': 'Cocoa and a call?', 'Coffee to go?': 'Cocoa to go?', 'Quiet day. Pie?': 'Snowed in. Pie?' },
    },
  }
}

// ---- Code Rain, in whichever ink it runs: one colour on black, a terminal for a sign, dark glasses
const INKS: Record<string, readonly [string, string, string, string]> = {
  // bright, pale, deep, and the ink as three parts of one for the tint
  codeRain: ['#1aff6a', '#a8ffc6', '#0a4a22', '.1 1 .42'], 'code-rain-red': ['#ff3b3b', '#ffb0b0', '#4a1010', '1 .25 .25'], 'code-rain-cyan': ['#33d9ff', '#b8f1ff', '#0c3f4d', '.2 .85 1'],
  'code-rain-amber': ['#ffad26', '#ffe0a8', '#4d3208', '1 .68 .15'], 'code-rain-violet': ['#b366ff', '#e2c9ff', '#331a4d', '.7 .4 1'], 'code-rain-pink': ['#ff5fa8', '#ffc4de', '#4d1a32', '1 .37 .66'],
}
const MONO = 'Menlo, Monaco, monospace'
const COAT = R(8, 14.3, 12, 2.9, '#0a0d0b') + P('M8 14.300l4.200-.6 1.800 3.500H8zM20 14.300l-4.200-.6-1.800 3.500h6z', '#161c18') + R(7, 14.8, 1.5, 4.8, '#0a0d0b') + R(19.5, 14.8, 1.5, 4.8, '#0a0d0b')
const codeRain = (key: string): Kit => {
  const [INK, PALE, DEEP, mix] = INKS[key] ?? INKS.codeRain ?? ['#1aff6a', '#a8ffc6', '#0a4a22', '.1 1 .42']
  const rim = (inside: string): string => `<g stroke="${INK}" stroke-width=".35" stroke-opacity=".75">${inside}</g>`
  const NIGHT_OWL = rim(COAT) + R(9.4, 10.8, 4.2, 2.1, '#050806') + R(14.4, 10.8, 4.2, 2.1, '#050806') + R(13, 11.1, 2, 0.7, '#050806') + R(10, 11.2, 1.4, 0.5, INK) + R(15, 11.2, 1.4, 0.5, INK)
  const READER = rim(COAT) + C(11.8, 12, 1.9, '#050806') + C(16.2, 12, 1.9, '#050806') + R(11.1, 11.3, 0.9, 0.7, INK) + R(15.5, 11.3, 0.9, 0.7, INK)
  const HAIR = rim(P('M7.600 9.800V6.400L9.600 5l2-1.200h5l2 1.400 1.800 1.400v3.200l-1.600-2-9.400.2z', '#2c3831'))
  const HEADSET = rim(COAT) + L('M7.600 11.400C7.200 4.800 20.800 4.800 20.400 11.400', INK, 1.200) + R(6.4, 10.6, 2, 3.2, INK) + R(19.6, 10.6, 2, 3.2, INK) + L('M7.600 13.600l2.600 1.800', INK, 0.800)
  const SUIT = HAIR + R(9.4, 10.8, 4.2, 1.9, '#050806') + R(14.4, 10.8, 4.2, 1.9, '#050806') + R(13, 11, 2, 0.6, '#050806') + rim(R(8, 14.4, 12, 2.7, '#1a211d')) + P('M12 14.400h4l-2 2.700z', '#e9f5ec') + R(13.6, 14.6, 0.8, 2.4, '#050806')
  // columns of code: one text element for a column, each letter with a place of its own
  const code = (h: number, seed: number, light: number, from = 0): string => {
    const roll = dice(seed)
    const glyphs = [...'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛ0123456789']

    return `<g font-family="${MONO}" font-size="11" fill="${INK}">${steps(4, 338, 14).map(x => {
      const [top, long] = [from + roll(-40, (h - from) * 0.55), Math.round(roll(6, 15))]
      const at = span(long).map(i => Math.round(top + i * 12)).filter(y => y > from + 6 && y < h)
      if (at.length === 0) return ''
      const word = at.map(() => glyphs[Math.floor(roll(0, glyphs.length))] ?? '0')

      return `<text opacity="${n(roll(0.35, 1) * light)}"${roll(0, 1) < 0.3 ? ` class="tw" style="animation-delay:-${roll(0, 4).toFixed(1)}s"` : ''} x="${at.map(() => x).join(' ')}" y="${at.join(' ')}">${word.join('')}</text><text x="${x}" y="${at[at.length - 1]}" fill="${PALE}" opacity="${n(light)}">${word[word.length - 1]}</text>`
    }).join('')}</g>`
  }
  const ground = (h: number, floor: number): string => R(0, floor, 340, h - floor, '#020805') + [0.12, 0.34, 0.66].map(at => R(0, floor + (h - floor) * at, 340, 1, INK, 'opacity=".45"')).join('') + steps(-60, 420, 32).map(x => L(`M${x} ${floor}L${n(170 + (x - 170) * 1.7)} ${h}`, INK, 1, 'opacity=".4"')).join('') + R(0, floor, 340, 1.6, INK)
  const city = (floor: number): string => ([[0, 34, 46], [36, 22, 70], [60, 36, 38], [98, 18, 88], [118, 30, 52], [196, 26, 60], [224, 20, 96], [246, 34, 44], [282, 24, 74], [308, 32, 50]] as const).map(([x, w, h], i) => R(x, floor - h, w, h, '#031008', `stroke="${DEEP}" stroke-width="1"`) + steps(x + 4, x + w - 4, 6).flatMap((a, j) => steps(floor - h + 6, floor - 5, 9).filter((_, r) => (i * 7 + j * 3 + r * 5) % 4 < 2).map(b => R(a, b, 2.4, 4, INK, 'opacity=".5"'))).join('')).join('')
  const letters = (color: string, weight: number): Letters => (x, y, size, text, anchor = 'start') => T(x, y, size * 0.94, text, color, anchor, MONO, weight)

  return {
    key,
    tone: { card: '#020805e0', edge: `${INK}80`, head: INK, ink: '#e4f7ea', dim: '#93b5a0', line: INK },
    menu: {
      tile: '#020805', edge: INK, now: DEEP, nowEdge: INK, text: PALE, nowText: '#fff', pageNow: INK, rx: 2, font: MONO,
      ground: w => R(8, 57.6, w - 16, 1, INK, 'opacity=".5"'),
      over: (w, h, isNow) => [[5, 5, 1, 1], [w - 5, 5, -1, 1], [5, h - 5, 1, -1], [w - 5, h - 5, -1, -1]].map(([x = 0, y = 0, a = 1, b = 1]) => L(`M${x + 7 * a} ${y}H${x}V${y + 7 * b}`, INK, isNow ? 1.600 : 0.900, `opacity="${isNow ? 1 : 0.6}"`)).join(''),
      heroText: '#000d05',
      hero(id, isNow, mood) {
        const isAsking = id === 'today' && mood === 'asks'
        const back = `${R(0, 0, 108, 82, '#010503')}${fallingCode(INK, PALE)}${R(0, 56, 108, 8, '#020805')}${R(0, 56, 108, 1, INK, 'opacity=".7"')}${[20, 37, 54, 71, 88].map(x => L(`M${x} 57L${n(54 + (x - 54) * 1.4)} 63`, INK, 0.8, 'opacity=".5"')).join('')}`
        // the name is the line that is picked in a terminal, with its cursor
        const plate = R(0, 62, 108, 20, INK) + R(54 + (id === 'today' ? 5 : 4) * 3.92 + 2, 64.6, 5.5, 11, '#000d05', 'class="tw"')

        return play({ away: awayTile(this), back, plate, line: INK, rx: 3, moves: RAINING }, rainAct(id, isAsking, NIGHT_OWL, SUIT, INK), isNow, mood, isAsking)
      },
    },
    bubble: { fill: '#03110a', ink: PALE, edge: INK },
    wears: { lead: NIGHT_OWL, pilot: HEADSET, painter: NIGHT_OWL, guide: NIGHT_OWL, singer: NIGHT_OWL + HAIR, chef: HATS.chef + rim(COAT), gazer: HEADSET, sun: NIGHT_OWL, fan: SUIT, curator: SUIT },
    pal: READER,
    defs: `<filter id="tint" color-interpolation-filters="sRGB"><feColorMatrix values="${mix.split(' ').map(k => { const v = Number(k.startsWith('.') ? `0${k}` : k); return `${n(v * 0.28)} ${n(v * 0.58)} ${n(v * 0.14)} 0 0` }).join(' ')} 0 0 0 1 0"/></filter>`,
    out: (h, floor, behind = '') => R(0, 0, 340, h, '#010503') + code(floor, 5, 0.42) + behind + city(floor) + ground(h, floor),
    room: (h, floor) => R(0, 0, 340, h, '#010503') + code(floor, 9, 0.3) + ground(h, floor),
    ground,
    board: (x, y, w, h) => R(x, y, w, h, '#020a05', `rx="3" stroke="${INK}" stroke-width="1.600"`) + R(x, y, w, 11, INK, 'rx="2" opacity=".28"') + [0, 1, 2].map(i => C(x + 7 + i * 7, y + 5.6, 1.9, INK, `opacity="${n(1 - i * 0.28)}"`)).join('') + T(x + w - 6, y + 8.6, 7.5, 'tty1', PALE, 'end', MONO, 500),
    big: (x, y, size, text, anchor = 'start') => letters(INK, 700)(x, y, size, text, anchor),
    small: letters(PALE, 500),
    faint: letters(INK, 500),
    wide: 0.585, isCaps: false,
    accent: INK, second: PALE, wood: DEEP, light: PALE, post: DEEP,
    counter: [INK, '#04150b', '#0a2a16'],
    stage: (h, down) => R(0, 0, 340, h, '#010503') + code(256 + down, 3, 0.3) + `<g transform="translate(0 ${n(down)})">${ground(322, 256)}</g>`,
    frame: [INK, DEEP],
    says: {
      next: stop => `Loading ${stop}...`, roof: ['No signal up there?', 'All pixels lit!', 'Looks sharp tonight.'],
      gallery: ['More glyphs.', 'Compiles. Good.', 'I can read that.', 'Ship it.'],
      order: { 'Usual table?': 'Lunch break. Go!', 'Pancakes?': 'Out of office. Yes!', 'Coffee and a call?': 'Line is open. Go!', 'Coffee to go?': 'Coffee, compiled.', 'Quiet day. Pie?': 'Empty queue. Pie?' },
    },
    tint: art => `<g filter="url(#tint)">${art}</g>`,
  }
}

const made = new Map<string, Kit>()
/** The kit of a theme, by the id and the key of its skin; none where the theme keeps its own old look. */
export const kitOf = (id: string, key: string): Kit | undefined => {
  const name = id === 'stadium' ? (key in FIELDS ? key : 'stadium') : id.startsWith('code-rain') ? (key in INKS ? key : 'code-rain') : id
  const kept = made.get(name)
  if (kept !== undefined) return kept
  const kit = id === 'stadium' ? stadium(name) : id === 'vegas' ? vegas() : id === 'googie' ? googie() : id === 'frozen' ? frozen() : id.startsWith('code-rain') ? codeRain(name) : id === 'reef' ? reefKit() : undefined
  if (kit !== undefined) made.set(name, kit)

  return kit
}
export const ballOf = (key: string): string => FIELDS[key]?.ball ?? ''
