// Googie Signs, round 2. A desert road at dusk after rain,
// lined with neon: a marquee of scalloped tubes and hanging neon drops along the top, a DINER pylon and a CASINO
// pylon in the gaps beside the chat, the STARLITE MOTEL on the right, a martini sign far left, and
// the Strip glowing on the horizon behind the words.
//
// This is the still picture: no motion of its own. Where the app plays shaders, googie/scene.ts lays the life over it
// (bloom, flicker, letters dropping out, chasing bulbs, wet reflections, rain, cars, the time of day and the tap toy).
// Everything stands in one layout: an open Deck covers the motel, the CASINO pylon stays in the gap.
import { bulbs, glow, palm, pylon, spokes, stand, stars, tube, word } from './neon'
import type { Layout, Point } from './neon'

const T = (value: number): number => Math.round(value * 10) / 10

// The marquee along the top: two scalloped tubes, bulbs where they meet, and neon drops hanging from each scallop,
// long and short like icicles.
function marquee(): string {
  const span = 100
  let cyan = 'M-20 34'
  let pink = 'M-70 22'
  const pegs: Point[] = []
  let drops = ''
  const colors = ['#35dcea', '#ff4fa0', '#ffb02e', '#7fe04a', '#b07cff']
  for (let x = -20; x < 1640; x += span) {
    cyan += `Q${x + span / 2} 92 ${x + span} 34`
    pink += `Q${x + span / 2} 70 ${x + span} 22`
    pegs.push([x + span, 30])
    // three drops under each scallop, the middle one the longest
    const k = Math.round((x + 20) / span)
    for (const [dx, base] of [[-22, 0.55], [0, 1], [22, 0.62]] as const) {
      const at = x + span / 2 + dx
      const top = 62 + Math.abs(dx) * 0.6 * 0.9
      const long = T(base * (36 + ((k * 37 + dx * 3 + 400) % 41)))
      const color = colors[(k + (dx === 0 ? 0 : dx < 0 ? 2 : 4)) % colors.length] ?? '#35dcea'
      drops += tube(`M${T(at)} ${T(top)}V${T(top + long)}`, color, '#ffffff', 1.7)
      drops += `<circle cx="${T(at)}" cy="${T(top + long + 3)}" r="3.4" fill="${color}"/><circle cx="${T(at)}" cy="${T(top + long + 3)}" r="1.6" fill="#ffffff"/>`
    }
  }
  return (
    '<path d="M-20 0H1640V24Q800 46 -20 24Z" fill="#0b0a1c"/>' +
    tube(pink, '#ff4fa0', '#ffe3f1', 2.2) +
    tube(cyan, '#35dcea', '#effeff', 2.6) +
    drops +
    bulbs(pegs, 400, 3.4)
  )
}

// The Strip on the horizon, far off behind the chat: towers outlined in thin neon, soft under the glass.
function strip(): string {
  let seed = 11
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const inks = ['#ff4fa0', '#35dcea', '#ffb02e', '#b07cff', '#ff5a4a', '#7fe04a']
  let towers = ''
  let lines = ''
  // Office windows on one grid for every tower (cells 7 x 9), so the shader can switch each window on and off alone.
  let panes = ''
  for (let x = 430; x < 1130; x += 26 + next() * 22) {
    const wide = 14 + next() * 26
    const tall = 40 + next() ** 2 * 170
    const top = 862 - tall
    const ink = inks[Math.floor(next() * inks.length)] ?? '#35dcea'
    towers += `<path d="M${T(x)} 862V${T(top + 6)}L${T(x + wide / 2)} ${T(top)}L${T(x + wide)} ${T(top + 6)}V862Z" fill="#120f2a"/>`
    for (let gx = Math.ceil((x + 3) / 7); gx * 7 + 5 <= x + wide - 3; gx++) {
      for (let gy = Math.ceil((top + 14) / 9); gy * 9 + 6 <= 850; gy++) if (next() < 0.42) panes += `M${gx * 7 + 2} ${gy * 9 + 2}h3v4h-3z`
    }
    lines += `M${T(x + 1.5)} 860V${T(top + 8)}L${T(x + wide / 2)} ${T(top + 2)}L${T(x + wide - 1.5)} ${T(top + 8)}V860`
    if (next() < 0.5) towers += tube(`M${T(x + 3)} ${T(top + 18)}H${T(x + wide - 3)}`, ink, '#ffffff', 1.2)
    if (next() < 0.35) towers += `<circle cx="${T(x + wide / 2)}" cy="${T(top - 6)}" r="2.2" fill="#ff3048"/>`
  }
  return '<ellipse cx="780" cy="850" rx="420" ry="90" fill="url(#gs-strip)"/>' + towers + `<path d="${panes}" fill="#ffdc96"/>` + tube(lines, '#b07cff', '#f0e6ff', 0.9)
}

// The STARLITE MOTEL: a boomerang band of bulbs, the name on a tilted cyan panel, MOTEL in red, and NO VACANCY in pink
// with its NO on a tube of its own (the shader lets letters drop out).
function motel(): string {
  const band: readonly Point[] = [[1262, 318], [1548, 212], [1462, 640]]
  return (
    '<ellipse cx="1400" cy="420" rx="330" ry="330" fill="url(#gs-warm)"/>' +
    '<path d="M1330 520V880M1424 520V880" stroke="#1d2238" stroke-width="15"/><path d="M1330 700H1424" stroke="#1d2238" stroke-width="8"/>' +
    '<path d="M1332 330V190" stroke="#2a3050" stroke-width="7"/>' +
    '<path d="M1262 318L1548 212L1462 640" fill="none" stroke="#6b430c" stroke-width="38" stroke-linejoin="round"/>' +
    '<path d="M1418 618L1506 636L1446 722Z" fill="#6b430c"/>' +
    tube('M1418 618L1506 636L1446 722Z', '#ffa827', '#fff0c4', 3) +
    bulbs(band, 21, 3.6) +
    '<path d="M1244 322L1506 280L1494 396H1256Z" fill="#0c4650"/>' +
    tube('M1244 322L1506 280L1494 396H1256Z', '#1fc7d4', '#d5fbff', 2.2) +
    `<g transform="rotate(-5 1374 340)">${tube(word('STARLITE', 1374, 323, 5.6), '#35dcea', '#f2feff', 4)}</g>` +
    '<path d="M1226 392H1526V488H1226Z" fill="#5c0d1b"/>' +
    tube('M1226 392H1526V488H1226Z', '#ff3048', '#ffd9d4', 2.2) +
    tube(word('MOTEL', 1376, 411, 9.6), '#ff5a4a', '#fff4e6', 6) +
    '<path d="M1236 500H1478L1468 548H1246Z" fill="#101a38"/>' +
    tube(word('NO', 1268, 512, 3.9), '#ff3048', '#ffd9d4', 2.8) +
    tube(word('VACANCY', 1390, 512, 3.9), '#ff4fa0', '#ffe3f1', 2.8) +
    tube(spokes(1332, 176, 74), '#ffb02e', '#fff3cf', 3) +
    '<circle cx="1332" cy="176" r="9" fill="#ff4a3a"/>'
  )
}

// A martini glass and COCKTAILS, far left, where an open sidebar usually covers it.
function cocktails(): string {
  return (
    '<ellipse cx="140" cy="330" rx="270" ry="290" fill="url(#gs-pink)"/>' +
    '<path d="M206 400V880" stroke="#1d2238" stroke-width="14"/>' +
    '<path d="M58 196H226L142 326Z" fill="#12352c"/>' +
    tube('M142 330L48 186H236L142 330M142 400V486M92 490Q142 470 192 490', '#58cfff', '#effbff', 4) +
    tube('M74 218H210', '#58e08a', '#eafff0', 2.6) +
    tube('M186 136L122 262', '#ffb02e', '#fff3cf', 2.6) +
    tube('M160 240A18 18 0 1 1 124 240A18 18 0 1 1 160 240', '#7fe04a', '#f2ffe4', 3) +
    '<circle cx="142" cy="240" r="5" fill="#ff4a3a"/>' +
    tube(spokes(188, 132, 26), '#ffb02e', '#fff3cf', 1.8) +
    '<g transform="rotate(-5 142 366)"><path d="M26 332H258V400H26Z" fill="#5c0c3c"/>' +
    tube('M26 332H258V400H26Z', '#ff3f9a', '#ffd9ec', 2.2) +
    tube(word('COCKTAILS', 142, 352, 4.6), '#ff5fae', '#fff0f7', 3.4) +
    '</g>'
  )
}

// The DINER pylon in the left gap: a starburst on top, the letters stacked, and an arrow of bulbs
// that points down to the door.
function diner(): string {
  const x = 340
  const arrow: readonly Point[] = [[x + 66, 370], [x + 118, 540], [x + 88, 540], [x + 104, 640]]
  return (
    '<ellipse cx="340" cy="470" rx="200" ry="330" fill="url(#gs-cyan)"/>' +
    pylon('DINER', x, 360, '#35dcea', '#0c3040') +
    `<path d="M${x + 66} 370L${x + 118} 540L${x + 88} 540L${x + 104} 640" fill="none" stroke="#6b430c" stroke-width="14" stroke-linejoin="round"/>` +
    bulbs(arrow, 18, 2.8) +
    tube(`M${x + 84} 628L${x + 104} 652L${x + 120} 622`, '#ffb02e', '#fff3cf', 2.4) +
    tube(word('EAT', x + 2, 790, 4.4), '#7fe04a', '#f2ffe4', 3)
  )
}

// DINER and CASINO stand back on the horizon at FAR.scale, behind the near hill and the palms, a little hazed by the
// distance; COCKTAILS and the MOTEL stand in front. googie/scene.ts keeps the same numbers (FAR).
export const FAR = { scale: 0.6, lift: 28, haze: 0.82 } as const
const far = (x: number, art: string): string =>
  `<g opacity="${FAR.haze}" transform="translate(${x} ${880 - FAR.lift}) scale(${FAR.scale}) translate(${-x} -880)">${art}</g>`

// Low buildings in front, dark against the dusk:
// the cocktail bar under COCKTAILS, a boomerang roof over a glass front, and the motel's row of rooms under its sign,
// a flat roof on thin posts, doors and a few lit windows. Their lamps stay under the chase's warm (red below .85).
const BODY = '#110b24'
const EDGE = '#2a1e4a'
function bar(): string {
  return (
    // the glass front, lit low and warm, then the walls and the slanted roof over it
    '<path d="M18 804H262V878H18Z" fill="#3a2418"/>' +
    '<path d="M30 812H118V878H30ZM132 812H222V878H132Z" fill="#b06a34" opacity=".42"/>' +
    '<path d="M30 812H118V878H30ZM132 812H222V878H132Z" fill="none" stroke="' + BODY + '" stroke-width="4"/>' +
    '<path d="M59 812V878M89 812V878M162 812V878M192 812V878M30 840H222" stroke="' + BODY + '" stroke-width="3"/>' +
    '<path d="M0 878V802H18V878ZM222 878V806H300V878Z" fill="' + BODY + '"/>' +
    '<path d="M-20 804L150 764L320 796L318 808L150 778L-20 816Z" fill="' + BODY + '"/>' +
    '<path d="M-20 804L150 764L320 796" fill="none" stroke="' + EDGE + '" stroke-width="2"/>' +
    // a round window in the end wall, and the door
    '<circle cx="262" cy="836" r="10" fill="#b9733a" opacity=".6"/><circle cx="262" cy="836" r="10" fill="none" stroke="' + EDGE + '" stroke-width="2"/>' +
    '<path d="M280 878V838H296V878Z" fill="#07050f"/>'
  )
}
function rooms(): string {
  let doors = ''
  for (let i = 0; i < 9; i++) {
    const x = 1262 + i * 38
    const lit = i % 3 === 1 || i === 7
    doors += `<path d="M${x} 878V838H${x + 13}V878Z" fill="#07050f"/>` +
      `<path d="M${x + 18} 844H${x + 32}V858H${x + 18}Z" fill="${lit ? '#c98a4a' : '#1c1533'}" opacity="${lit ? 0.7 : 1}"/>`
  }
  return (
    `<path d="M1244 878V820H1612V878Z" fill="${BODY}"/>` +
    doors +
    // the flat roof, overhanging on thin posts, with a lighter edge
    `<path d="M1232 810H1620V822H1232Z" fill="${BODY}"/><path d="M1232 810H1620" stroke="${EDGE}" stroke-width="2"/>` +
    `<path d="M1240 822V878M1440 822V878M1606 822V878" stroke="${BODY}" stroke-width="4"/>` +
    // the office at the near end, taller, its window lit
    `<path d="M1180 878V796H1246V878Z" fill="${BODY}"/><path d="M1172 790H1254V798H1172Z" fill="${EDGE}"/>` +
    `<path d="M1192 814H1234V840H1192Z" fill="#c98a4a" opacity=".6"/><path d="M1213 814V840" stroke="${BODY}" stroke-width="3"/><path d="M1200 878V852H1216V878Z" fill="#07050f"/>`
  )
}

/** The whole picture. The layout is kept for the caller's sake: the signs stand where both layouts show them. */
export function googieScene(_layout: Layout = 'edges'): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="gs-sky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#05071a"/><stop offset=".45" stop-color="#181442"/><stop offset=".76" stop-color="#4b2156"/><stop offset="1" stop-color="#b0504a"/></linearGradient>' +
    '<linearGradient id="gs-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1330"/><stop offset="1" stop-color="#05050d"/></linearGradient>' +
    glow('gs-warm', '#ff7a3a', 0.28) + glow('gs-pink', '#ff3f9a', 0.24) + glow('gs-cyan', '#35dcea', 0.16) + glow('gs-strip', '#ff6ab0', 0.3) +
    '</defs><rect width="1600" height="880" fill="url(#gs-sky)"/>' +
    stars() +
    '<path d="M0 880V812H90L118 776H262L300 818H520L560 838H800L836 800H856L872 762H1010L1030 806H1080L1130 838H1600V880Z" fill="#1d1236"/>' +
    strip() +
    far(340, diner()) + far(1195, pylon('CASINO', 1195, 300, '#ff4fa0', '#3a0c2c')) +
    '<path d="M0 880V850Q300 836 620 856T1180 850T1600 846V880Z" fill="#0d0a20"/>' +
    palm(250, 880, 250, 22) + palm(470, 880, 150, -14) + palm(1110, 880, 190, -18) + palm(1600, 880, 290, 12) +
    '<rect y="876" width="1600" height="124" fill="url(#gs-road)"/>' +
    '<path d="M0 936H1600" stroke="#e8c070" stroke-width="2" stroke-dasharray="34 30" opacity=".35"/>' +
    bar() + rooms() +
    cocktails() + stand(motel(), 1396, 1440, 0.86) +
    marquee() +
    '</svg>'
  )
}
