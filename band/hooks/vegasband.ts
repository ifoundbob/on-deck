// The Vegas band. Above the message box on the Vegas theme, by the hour, as the backdrop's sky is:
//  - by day, the desert drive: Googie's desert in daylight, the Strip a haze on the horizon;
//  - at dusk, cruising the Strip: hotels and landmarks rolling past, palms and lamps nearer, cabs, a limo, a tour bus and
//    a convertible passing, the lane lines streaming;
//  - at night, Fremont Street: the canopy's light show overhead, old casino signs with chasing bulbs, a zipline rider now
//    and then, and people strolling by.
// All drawn here (the band is 1000 x 45) and moved by CSS, set on the wall clock so a redraw carries on where it was.
import { makeShow, pixels } from './flakes'
import type { Walker } from './flakes'
import { roadside } from './roadside'

const WIDE = 1000
const TALL = 45
export type VegasHour = 'day' | 'dusk' | 'night'
export const vegasHour = (now = new Date()): VegasHour => {
  const h = now.getHours() + now.getMinutes() / 60
  return h >= 7.5 && h < 17 ? 'day' : (h >= 5 && h < 7.5) || (h >= 17 && h < 19.5) ? 'dusk' : 'night'
}
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
/** How far into a loop of `period` seconds the wall clock is, as a negative delay. */
const into = (now: number, period: number): string => `-${((now / 1000) % period).toFixed(2)}s`
const SIDES = `<clipPath id="vbc"><rect x="14" y="0" width="${WIDE - 28}" height="${TALL}"/></clipPath>`

// A small pixel font, 3 x 5, for the signs.
const FONT: Readonly<Record<string, readonly string[]>> = {
  A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'], C: ['XXX', 'X..', 'X..', 'X..', 'XXX'],
  D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'], E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'], G: ['XXX', 'X..', 'X.X', 'X.X', 'XXX'],
  H: ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'], I: ['XXX', '.X.', '.X.', '.X.', 'XXX'], K: ['X.X', 'X.X', 'XX.', 'X.X', 'X.X'],
  L: ['X..', 'X..', 'X..', 'X..', 'XXX'], N: ['XX.', 'X.X', 'X.X', 'X.X', 'X.X'], O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
  P: ['XX.', 'X.X', 'XX.', 'X..', 'X..'], R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'], S: ['XXX', 'X..', 'XXX', '..X', 'XXX'],
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'], U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'], Y: ['X.X', 'X.X', '.X.', '.X.', '.X.'],
  '7': ['XXX', '..X', '.X.', '.X.', '.X.'], ' ': ['...', '...', '...', '...', '...'],
}
/** Neon lettering: across, or stacked down a pylon. `px` is the size of one dot. */
const sign = (text: string, x: number, y: number, px: number, color: string, isDown = false, cls = ''): string => {
  let d = ''
  ;[...text].forEach((ch, i) => (FONT[ch] ?? FONT[' '] ?? []).forEach((row, ry) => [...row].forEach((on, rx) => {
    if (on !== 'X') return
    const ox = isDown ? x : x + i * 4 * px
    const oy = isDown ? y + i * 6 * px : y
    d += `M${T(ox + rx * px)} ${T(oy + ry * px)}h${px}v${px}h-${px}z`
  })))
  return `<g${cls === '' ? '' : ` class="${cls}"`}><path d="${d}" fill="none" stroke="${color}" stroke-width="${T(px * 1.6)}" stroke-opacity=".28"/><path d="${d}" fill="${color}"/></g>`
}
/** A row of bulbs along a line, in three groups that take turns. */
const bulbRow = (x0: number, y0: number, x1: number, y1: number, n: number, r = 0.9): string => {
  const groups = ['', '', '']
  for (let k = 0; k <= n; k++) groups[k % 3] += `M${T(x0 + ((x1 - x0) * k) / n)} ${T(y0 + ((y1 - y0) * k) / n)}h0`
  return groups.map((d, g) => `<path class="vb${g}" d="${d}" stroke="#ffe9b0" stroke-width="${T(r * 2)}" stroke-linecap="round"/>`).join('')
}
const BULB_CSS = '.vb0,.vb1,.vb2{animation:vbc 1.2s steps(1) infinite}.vb1{animation-delay:-.4s}.vb2{animation-delay:-.8s}@keyframes vbc{0%{opacity:1}33%{opacity:.25}}'

// Something that crosses now and then on a straight line: `cross` seconds over, once every `every`.
const crossing = (cls: string, every: number, cross: number, fromX: number, toX: number): string => {
  const end = (cross / every) * 100
  return `.${cls}{opacity:0;animation:${cls} ${every}s linear infinite}@keyframes ${cls}{0%{transform:translateX(${fromX}px);opacity:0}` +
    `.01%{transform:translateX(${fromX}px);opacity:1}${end.toFixed(3)}%{transform:translateX(${toX}px);opacity:1}${(end + 0.01).toFixed(3)}%{transform:translateX(${toX}px);opacity:0}100%{opacity:0}}`
}

// ---- dusk: cruising the Strip ----
// Facing left, as they come past.
const CAB = ['...KKKKK....', '..YIIYIIY...', 'AYYYYYYYYYYY', 'YYYKYYYYKYYN', '.KGK....KGK.']
const LIMO = ['.....KKKKKKKKKKKKK......', '....WIIWIIIWIIIWIIIW....', 'UWWWWWWWWWWWWWWWWWWWWWWN', 'WWWWWWWWWWWWWWWWWWWWWWWW', '..KGK...............KGK.']
const BUS = ['.CCCCCCCCCCCCCCCCC', 'CIICIICIICIICIICIC', 'CCCCCCCCCCCCCCCCCC', 'CIICIICIICIICIICCC', 'UCCCCCCCCCCCCCCCCN', '.KGK.........KGK..']
const VERT = ['.......SH...', '.....I.SS...', 'UMMMMMMMMMMM', 'MMMMMMMMMMMN', '.KGK....KGK.']

function stripFar(seed: number): string {
  const next = random(seed)
  const ink = '#2b1f3d'
  let s = ''
  let lit = ''
  const block = (x: number, w: number, top: number, marquee: string): void => {
    s += `<path d="M${x} 34V${top}H${x + w}V34Z" fill="${ink}"/>`
    for (let wx = x + 2; wx < x + w - 2; wx += 3) for (let wy = top + 3; wy < 31; wy += 3) if (next() < 0.45) lit += `M${wx} ${wy}h1.4v1.6h-1.4z`
    if (marquee !== '') s += `<path d="M${x + 2} ${top + 1.5}H${x + w - 2}" stroke="${marquee}" stroke-width="1.6" stroke-opacity=".9"/><path d="M${x + 2} ${top + 1.5}H${x + w - 2}" stroke="${marquee}" stroke-width="4" stroke-opacity=".2"/>`
  }
  // the pyramid and its beam
  s += '<path d="M30 34L58 7L86 34Z" fill="#1c1626"/><path d="M30 34L58 7L86 34" fill="none" stroke="#e7b392" stroke-width=".7"/><path d="M58 7V0" stroke="#eef4ff" stroke-width="1.6" stroke-opacity=".55"/>'
  block(96, 26, 14, '#ff3048')
  // the twin spires
  s += `<path d="M130 34V12H134V8H137L139 2L141 8H144V12H148V34ZM148 34V15H151L153 7L155 15H158V34Z" fill="${ink}"/>`
  // the Eiffel, in gold
  s += '<path d="M168 34L178 14L179 4L180 14L190 34M172 26H186M175 19H183M171 34Q179 28 187 34" fill="none" stroke="#e8a640" stroke-width=".9"/>'
  block(200, 24, 10, '')
  s += '<path d="M200 10Q212 7 224 4V10Z" fill="#3a2a22"/>' // the curved tower's top
  // the Sphere: its face cycles colour
  s += '<circle cx="246" cy="25" r="13" fill="#ff9a6a" opacity=".18"/><circle class="vsph" cx="246" cy="25" r="8.5" fill="#3b5fc8"/>'
  // the wheel, its rim in bulbs
  let rim = ''
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2
    rim += `M${T(282 + Math.cos(a) * 11)} ${T(19 + Math.sin(a) * 11)}h0`
  }
  s += `<path d="M282 19L276 34M282 19L288 34" stroke="${ink}" stroke-width="1.6"/><circle cx="282" cy="19" r="11" fill="none" stroke="#ff1f3d" stroke-width=".6"/><path class="vb1" d="${rim}" stroke="#ffe9b0" stroke-width="1.4" stroke-linecap="round"/>`
  block(302, 30, 16, '#35dcea')
  block(336, 22, 20, '#ffb02e')
  block(362, 34, 9, '#ff4fa0')
  // the tower at the north end, its beacon blinking
  s += `<path d="M402 34L404 9H408L410 34ZM399 9Q406 3 413 9ZM406 4V-2" fill="${ink}" stroke="${ink}" stroke-width=".6"/><circle class="vbk" cx="406" cy="-1" r="1.3" fill="#ff3048"/>`
  block(420, 28, 13, '#ff3048')
  block(452, 20, 18, '')
  block(476, 36, 11, '#ffb02e')
  block(516, 24, 16, '#7fe04a')
  block(544, 30, 8, '#ff4fa0')
  block(578, 22, 19, '#35dcea')
  block(604, 40, 12, '#ff3048')
  block(648, 24, 17, '')
  block(676, 32, 10, '#b07cff')
  block(712, 26, 15, '#ffb02e')
  block(742, 36, 9, '#ff4fa0')
  block(782, 20, 18, '#35dcea')
  block(806, 30, 12, '#ff3048')
  block(840, 26, 16, '#7fe04a')
  block(870, 34, 10, '#ffb02e')
  block(908, 24, 17, '#ff4fa0')
  block(936, 30, 13, '')
  block(970, 26, 15, '#ff3048')
  return s + `<path d="${lit}" fill="#ffcf7a"/>`
}
function stripNear(): string {
  let s = ''
  for (let x = 20; x < 1000; x += 100) {
    // a palm
    s += `<path d="M${x} 36Q${x + 1} 26 ${x} 16" stroke="#1a1020" stroke-width="1.6" fill="none"/>` +
      `<path d="M${x} 16Q${x - 7} 13 ${x - 11} 17M${x} 16Q${x + 7} 13 ${x + 11} 17M${x} 16Q${x - 4} 10 ${x - 9} 11M${x} 16Q${x + 4} 10 ${x + 9} 11M${x} 16Q${x + 1} 11 ${x} 9" stroke="#1a1020" stroke-width="1.4" fill="none" stroke-linecap="round"/>`
    // a street lamp, lit
    s += `<path d="M${x + 50} 36V20Q${x + 50} 18 ${x + 54} 18" stroke="#2a2030" stroke-width="1" fill="none"/><circle cx="${x + 54}" cy="19" r="4" fill="#ffd890" opacity=".25"/><circle cx="${x + 54}" cy="19" r="1.2" fill="#fff3cf"/>`
  }
  return s
}
function cruise(now: number): string {
  const car = (cls: string, rows: readonly string[]) => `<g class="${cls}" style="animation-delay:${into(now, Number(cls === 'vc0' ? 23 : cls === 'vc1' ? 41 : cls === 'vc2' ? 59 : 31))}"><g transform="translate(0 ${45 - rows.length * 2 - 1})">${pixels(rows, 0)}</g></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}">` +
    '<style>' + BULB_CSS +
    '.vfar{animation:vfar 90s linear infinite}@keyframes vfar{to{transform:translateX(-1000px)}}' +
    '.vnear{animation:vnear 22s linear infinite}@keyframes vnear{to{transform:translateX(-1000px)}}' +
    '.vlane{animation:vlane .45s linear infinite}@keyframes vlane{to{stroke-dashoffset:30}}' +
    '.vsph{animation:vsph 12s steps(1) infinite}@keyframes vsph{0%{fill:#3b5fc8}25%{fill:#ff3048}50%{fill:#ffb02e}75%{fill:#b07cff}}' +
    '.vbk{animation:vbk 1.6s steps(1) infinite}@keyframes vbk{50%{opacity:.15}}' +
    crossing('vc0', 23, 6, 1010, -60) + crossing('vc1', 41, 8, 1010, -60) + crossing('vc2', 59, 9, 1010, -60) + crossing('vc3', 31, 5, 1010, -60) +
    '</style>' +
    `<defs>${SIDES}<linearGradient id="vsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a5a" stop-opacity="0"/><stop offset="1" stop-color="#ff8a5a" stop-opacity=".45"/></linearGradient></defs>` +
    `<g clip-path="url(#vbc)"><path d="M0 0H${WIDE}V36H0Z" fill="url(#vsk)"/>` +
    `<g class="vfar" style="animation-delay:${into(now, 90)}">${stripFar(31)}<g transform="translate(1000 0)">${stripFar(31)}</g></g>` +
    `<path d="M0 34H${WIDE}V37H0Z" fill="#3a2c3a"/><path d="M0 37H${WIDE}V${TALL}H0Z" fill="#15111c"/>` +
    `<g class="vnear" style="animation-delay:${into(now, 22)}">${stripNear()}<g transform="translate(1000 0)">${stripNear()}</g></g>` +
    `<path class="vlane" d="M0 41.5H${WIDE}" stroke="#f2c230" stroke-width="1" stroke-dasharray="14 16" opacity=".7"/>` +
    car('vc0', CAB) + car('vc1', LIMO) + car('vc2', BUS) + car('vc3', VERT) +
    '</g></svg>'
}

// ---- night: Fremont Street ----
const STROLLERS: readonly Walker[] = [
  // a tourist in a sun hat with a camera
  { body: ['..YYYY..', '.YYYYYY.', '..SSSS..', '..SSKS..', '.TTTTTT.', 'T.TTTT.T', '..TTTTK.', '..PPPP..'], legs: [['..P..P..', '..K..K..'], ['...PP...', '...KK...']], sink: 0 },
  // a showgirl in a feather headdress
  { body: ['M.Q.M.Q.M', '.QMQMQMQ.', '..QSSSQ..', '...SSS...', '...AAA...', '..SAAAS..', '...MMM...', '...SSS...'], legs: [['...S.S...', '...A.A...'], ['..S...S..', '..A...A..']], sink: 0 },
  // a performer in a white jumpsuit with gold trim
  { body: ['...KKK...', '..KKKKK..', '...SSS...', '..WWAWW..', '.W.WAW.W.', '...WWW...', '...WAW...'], legs: [['...W.W...', '..WW.WW..'], ['..W...W..', '.WW...WW.']], sink: 0 },
  // someone with a yard-long drink
  { body: ['..CC.....', '..SS...I.', '.HHHH..I.', 'HHHHHH.I.', '.HHHHHSI.', '.HHHH....', '.PPPP....'], legs: [['.P..P....', '.K..K....'], ['..PP.....', '..KK.....']], sink: 0 },
]
const STROLL = makeShow(STROLLERS, 20261206, 'fw')
// A second round of the same cast, on its own shuffle, so someone is nearly
// always strolling through.
const STROLL2 = makeShow(STROLLERS, 20261207, 'fx')
// The crowd: small figures in two streams, one each way, looping under the canopy. Each is a head, a body and legs in
// one-unit dots; the streams bob a little as they walk.
function crowd(seed: number, ground: number): string {
  const next = random(seed)
  const coats = ['#3a2f4a', '#4a2430', '#24384a', '#3d3a26', '#2f2f38', '#5a2a48', '#1f4040']
  const skins = ['#f0c8a0', '#c8946a', '#8a5a3a', '#e8b890']
  let d = ''
  for (let x = 6; x < WIDE; x += 9 + next() * 26) {
    const coat = coats[Math.floor(next() * coats.length)] ?? '#3a2f4a'
    const skin = skins[Math.floor(next() * skins.length)] ?? '#f0c8a0'
    const tall = 8 + Math.floor(next() * 3)
    const top = ground - tall
    d += `<rect x="${T(x)}" y="${top}" width="2" height="2" fill="${skin}"/>` +
      `<rect x="${T(x - 0.5)}" y="${top + 2}" width="3" height="${tall - 5}" fill="${coat}"/>` +
      `<rect x="${T(x - 0.2)}" y="${ground - 3}" width="1" height="3" fill="#15121c"/><rect x="${T(x + 1.2)}" y="${ground - 3}" width="1" height="3" fill="#15121c"/>`
    if (next() < 0.25) d += `<rect x="${T(x + 2.5)}" y="${top + 3}" width="1" height="${T(2 + next() * 2)}" fill="${['#ff4fa0', '#35dcea', '#ffb02e'][Math.floor(next() * 3)]}"/>` // a glow stick or a yard drink
  }
  return d
}
// A busker in front of LUCKY 7: a silver-painted statue who comes to life now and then, arms up.
const BUSKER = ['..EEE..', '..EEE..', '.EEEEE.', 'E.EEE.E', '..EEE..', '..E.E..', '..E.E..']
const BUSKER_UP = ['E.EEE.E', 'E.EEE.E', '.EEEEE.', '..EEE..', '..EEE..', '..E.E..', '..E.E..']
const RIDER = ['..K..', '.SSS.', '.HHH.', 'HHHHH', '.P.P.']
function fremont(now: number): string {
  const G = 41
  const posts: number[] = []
  for (let x = 14; x <= 986; x += 108) posts.push(x)
  // the storefronts between the canopy's posts, each with its old sign
  const fronts =
    `<path d="M24 ${G}V15H118V${G}Z" fill="#1c1426"/>` + bulbRow(28, 17, 114, 17, 28) + sign('CASINO', 47, 20, 1.5, '#ff3048', false, 'vsq') +
    `<path d="M130 ${G}V14H226V${G}Z" fill="#161a2a"/>` + sign('BINGO', 190, 21, 1.2, '#35dcea', false, 'vfl') +
    `<path d="M168 30L172 23L176 30L184 24L180 32L186 37H162Z" fill="none" stroke="#ffb02e" stroke-width=".9"/>` + bulbRow(150, 37, 222, 37, 24) +
    `<path d="M238 ${G}V16H334V${G}Z" fill="#1e1222"/>` + sign('LUCKY 7', 252, 19, 1.4, '#7fe04a', false, 'vhue') + bulbRow(242, 28, 330, 28, 30) +
    `<path d="M282 31Q282 38 288 38Q294 38 294 31" fill="none" stroke="#ffd890" stroke-width="1.6"/>` +
    `<path d="M346 ${G}V13H442V${G}Z" fill="#141c24"/>` + sign('HOTEL', 406, 23, 1.2, '#35dcea') +
    `<path d="M384 22H402L393 31ZM393 31V37M387 37H399" fill="none" stroke="#ff4fa0" stroke-width="1"/><circle cx="397" cy="23.5" r="1.4" fill="#7fe04a"/>` + bulbRow(370, 15, 438, 15, 22) +
    `<path d="M454 ${G}V15H550V${G}Z" fill="#221420"/>` + sign('CASINO', 469, 18, 1.6, '#ffb02e', false, 'vfl2') + bulbRow(458, 28, 546, 28, 30) +
    `<rect x="486" y="31" width="7" height="7" rx="1" fill="#f4f7fb"/><rect x="496" y="31" width="7" height="7" rx="1" fill="#f4f7fb"/><path d="M488.5 33.5h0M491 36h0M498.5 33.5h0M501 36h0M499.8 34.8h0" stroke="#151a24" stroke-width="1.2" stroke-linecap="round"/>` +
    `<path d="M562 ${G}V14H658V${G}Z" fill="#18121e"/>` + sign('EAT', 600, 17, 1.8, '#ff3048', false, 'veat') +
    `<path d="M578 34Q578 27 584 24Q590 27 590 34Q586 32 584 34Q582 32 578 34ZM584 34V38" fill="#e9e4da"/>` + bulbRow(566, 30, 654, 30, 30) +
    `<path d="M670 ${G}V12H766V${G}Z" fill="#141826"/>` + sign('SLOTS', 690, 16, 1.5, '#b07cff') + bulbRow(674, 25, 762, 25, 30) +
    `<path d="M700 29H736V38H700Z" fill="#2a0e1a"/>` + sign('777', 707, 31, 1.1, '#ff3048', false, 'vfl') +
    `<path d="M778 ${G}V15H874V${G}Z" fill="#1e1426"/>` + sign('BAR', 800, 18, 1.6, '#35dcea', false, 'vbuzz') + bulbRow(782, 27, 870, 27, 30) +
    `<path d="M844 18V30" stroke="#ff4fa0" stroke-width="1"/>` +
    `<path d="M886 ${G}V13H982V${G}Z" fill="#221422"/>` + sign('POKER', 898, 16, 1.4, '#ffb02e', false, 'vhue2') + bulbRow(890, 25, 978, 25, 30) +
    `<path d="M934 28L938 34L934 38L930 34ZM944 28Q948 28 948 32Q948 35 944 38Q940 35 940 32Q940 28 944 28Z" fill="#ff3048"/>`
  const canopy =
    `<path d="M0 0H${WIDE}V10H0Z" fill="#0e0a18"/>` +
    `<g mask="url(#vcm)"><path d="M0 0H${WIDE}V10H0Z" fill="#1a1028"/>` +
    `<g class="vshow" style="animation-delay:${into(now, 14)}"><path d="M0 0H2000V10H0Z" fill="url(#vsg)"/></g>` +
    `<g class="vsweep" style="animation-delay:${into(now, 5)}"><path d="M-160 0H0V10H-160Z" fill="url(#vsw)"/></g>` +
    `<g class="vsweep2" style="animation-delay:${into(now, 7.3)}"><path d="M-160 0H0V10H-160Z" fill="url(#vsw2)"/></g>` +
    `<path class="vtw" d="M0 0H${WIDE}V10H0Z" fill="url(#vtwp)"/><path class="vtw2" d="M0 0H${WIDE}V10H0Z" fill="url(#vtwp2)"/>` +
    `<path class="vflash" style="animation-delay:${into(now, 11)}" d="M0 0H${WIDE}V10H0Z" fill="#ffffff"/></g>` +
    `<path d="M0 10H${WIDE}V18H0Z" fill="url(#vglow)"/>` +
    posts.map(x => `<path d="M${x} 10V${G}" stroke="#2a2438" stroke-width="2"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}">` +
    '<style>' + BULB_CSS + STROLL.css +
    '.s{animation:s .6s steps(1) infinite}.t{animation:s .6s steps(1) -.3s infinite}@keyframes s{0%{opacity:1}50%{opacity:0}}' +
    '.vshow{animation:vshow 14s linear infinite}@keyframes vshow{to{transform:translateX(-1000px)}}' +
    '.vflash{opacity:0;animation:vflash 23s steps(1) infinite}@keyframes vflash{0%,88%{opacity:0}89%{opacity:.6}90%{opacity:0}91%{opacity:.5}92%,100%{opacity:0}}' +
    '.vfl{animation:vfl 3s steps(1) infinite}@keyframes vfl{60%{opacity:.25}70%{opacity:1}}' +
    '.vfl2{animation:vfl 4.4s steps(1) -1.7s infinite}' +
    crossing('vzip', 37, 4.5, -20, 1010) + crossing('vzip2', 23, 3.6, -20, 1010) + STROLL2.css +
    '.vsq{animation:vsq 6s steps(1) infinite}@keyframes vsq{0%{opacity:1}70%{opacity:.15}74%{opacity:1}78%{opacity:.15}82%{opacity:1}}' +
    '.vhue{animation:vhue 5s linear infinite}@keyframes vhue{to{filter:hue-rotate(360deg)}}' +
    '.vhue2{animation:vhue 9s linear -3s infinite}' +
    '.veat{animation:veat 1.8s steps(1) infinite}@keyframes veat{50%{opacity:.2}}' +
    '.vbuzz{animation:vbuzz 7s steps(1) infinite}@keyframes vbuzz{0%{opacity:1}40%{opacity:.4}41%{opacity:1}43%{opacity:.3}45%{opacity:1}}' +
    '.vsweep{animation:vsweep 5s linear infinite}@keyframes vsweep{to{transform:translateX(1160px)}}' +
    '.vsweep2{animation:vsweep2 7.3s linear infinite}@keyframes vsweep2{from{transform:translateX(1160px)}to{transform:translateX(0)}}' +
    '.vtw{animation:vtw 1.4s steps(1) infinite}.vtw2{animation:vtw 1.4s steps(1) -.7s infinite}@keyframes vtw{50%{opacity:0}}' +
    '.vcl{animation:vcl 80s linear infinite}@keyframes vcl{to{transform:translateX(-1000px)}}' +
    '.vcr{animation:vcr 95s linear infinite}@keyframes vcr{from{transform:translateX(-1000px)}to{transform:translateX(0)}}' +
    '.vbob{animation:vbob .5s steps(1) infinite}.vbob2{animation:vbob .5s steps(1) -.25s infinite}@keyframes vbob{50%{transform:translateY(-.5px)}}' +
    '.vbu{animation:vbu 12s steps(1) infinite}.vbd{animation:vbd 12s steps(1) infinite}@keyframes vbu{0%,80%{opacity:0}81%,92%{opacity:1}93%{opacity:0}}@keyframes vbd{0%,80%{opacity:1}81%,92%{opacity:0}93%{opacity:1}}' +
    '</style>' +
    `<defs>${SIDES}<g id="vcra">${crowd(41, G + 2)}</g><g id="vcrb">${crowd(77, G)}</g><pattern id="vled" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="2" height="2" fill="#fff"/></pattern>` +
    `<mask id="vcm" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDE}" height="10"><path d="M0 0H${WIDE}V10H0Z" fill="url(#vled)"/></mask>` +
    '<linearGradient id="vsg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0" spreadMethod="repeat"><stop offset="0" stop-color="#ff1f3d"/><stop offset=".25" stop-color="#ffb02e"/><stop offset=".5" stop-color="#35dcea"/><stop offset=".75" stop-color="#b07cff"/><stop offset="1" stop-color="#ff1f3d"/></linearGradient>' +
    '<linearGradient id="vsw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff6c8" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="vsw2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#35dcea" stop-opacity="0"/><stop offset=".5" stop-color="#9ff6ff" stop-opacity=".7"/><stop offset="1" stop-color="#35dcea" stop-opacity="0"/></linearGradient>' +
    '<pattern id="vtwp" width="37" height="10" patternUnits="userSpaceOnUse"><rect x="4" y="1" width="2" height="2" fill="#fff"/><rect x="22" y="6" width="2" height="2" fill="#ffe6a0"/></pattern>' +
    '<pattern id="vtwp2" width="29" height="10" patternUnits="userSpaceOnUse"><rect x="13" y="4" width="2" height="2" fill="#ffd0ec"/><rect x="25" y="0" width="2" height="2" fill="#fff"/></pattern>' +
    '<linearGradient id="vglow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7ab0" stop-opacity=".28"/><stop offset="1" stop-color="#ff7ab0" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="vfloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a34"/><stop offset="1" stop-color="#0e0a14"/></linearGradient></defs>' +
    `<g clip-path="url(#vbc)"><path d="M0 0H${WIDE}V${TALL}H0Z" fill="#0a0812"/>` + fronts +
    `<path d="M0 ${G}H${WIDE}V${TALL}H0Z" fill="url(#vfloor)"/>` + canopy +
    // the zipline: its cable under the canopy, and a rider now and then
    `<path d="M0 11.5H${WIDE}" stroke="#4a4458" stroke-width=".5"/>` +
    `<g class="vzip" style="animation-delay:${into(now, 37)}"><g transform="translate(0 11)">${pixels(RIDER, 0)}</g></g>` +
    `<g class="vzip2" style="animation-delay:${into(now, 23)}"><g transform="translate(0 11)">${pixels(RIDER, 0)}</g></g>` +
    `<g class="vcr" style="animation-delay:${into(now, 95)}"><g class="vbob2"><use href="#vcrb"/><use href="#vcrb" x="1000"/></g></g>` +
    `<g transform="translate(296 ${G - 14})"><g class="vbd" style="animation-delay:${into(now, 12)}">${pixels(BUSKER, 0)}</g><g class="vbu" style="animation-delay:${into(now, 12)}">${pixels(BUSKER_UP, 0)}</g></g>` +
    `<g class="vcl" style="animation-delay:${into(now, 80)}"><g class="vbob"><use href="#vcra"/><use href="#vcra" x="1000"/></g></g>` +
    STROLL.draw(G + 1, now) + STROLL2.draw(G + 1, now + 22000) +
    '</g></svg>'
}

/** The band for the hour, and its words for a screen reader. */
export function vegasBand(now = Date.now(), hour: VegasHour = vegasHour(new Date(now))): { svg: string; alt: string } {
  if (hour === 'day') return { svg: roadside(now, true), alt: 'The desert outside Las Vegas by day, saguaros and all, the Strip a haze on the horizon, crossed now and then by a tumbleweed, a roadrunner, a coyote, a jackrabbit or a gila monster' }
  if (hour === 'dusk') return { svg: cruise(now), alt: 'Cruising the Las Vegas Strip at dusk: hotels, the pyramid, the Eiffel tower, the Sphere and the wheel rolling past, with cabs, a limo, a tour bus and a convertible going by' }
  return { svg: fremont(now), alt: 'Fremont Street at night: the canopy\'s light show overhead, old casino signs with chasing bulbs, a zipline rider now and then, and people strolling by' }
}
