// Googie roadside signs at dusk, after rain. Everything lit stands at the edges; the middle stays calm for the words.
import { MOTION, bulbs, glow, palm, pylon, spokes, stand, stars, tube, wet, word } from './neon'
import type { Layout, Point } from './neon'

const STYLE =
  '<style>' +
  MOTION +
  '.gs-buzz{animation:gs-buzz 13s linear infinite}@keyframes gs-buzz{0%,70%,82%,100%{opacity:1}74%,78%{opacity:.35}}' +
  '.gs-car{animation:gs-drive 48s linear infinite}@keyframes gs-drive{0%{transform:translateX(0)}60%,100%{transform:translateX(1900px)}}' +
  '</style>'

function motel(): string {
  const band: readonly Point[] = [[1262, 318], [1548, 212], [1462, 640]]
  const bandPath = 'M1262 318L1548 212L1462 640'
  return (
    '<ellipse cx="1400" cy="400" rx="330" ry="330" fill="url(#gs-warm)"/>' +
    '<path d="M1330 520V880M1424 520V880" stroke="#1d2238" stroke-width="15"/><path d="M1330 700H1424" stroke="#1d2238" stroke-width="8"/>' +
    '<path d="M1332 330V190" stroke="#2a3050" stroke-width="7"/>' +
    `<path d="${bandPath}" fill="none" stroke="#6b430c" stroke-width="38" stroke-linejoin="round"/>` +
    '<path d="M1418 618L1506 636L1446 722Z" fill="#6b430c"/>' +
    tube('M1418 618L1506 636L1446 722Z', '#ffa827', '#fff0c4', 3) +
    bulbs(band, 21, 3.6) +
    '<path d="M1244 322L1506 280L1494 396H1256Z" fill="#0c4650"/>' +
    tube('M1244 322L1506 280L1494 396H1256Z', '#1fc7d4', '#d5fbff', 2.2) +
    `<g transform="rotate(-5 1374 340)">${tube(word('STARLITE', 1374, 323, 5.6), '#35dcea', '#f2feff', 4)}</g>` +
    '<path d="M1226 392H1526V488H1226Z" fill="#5c0d1b"/>' +
    tube('M1226 392H1526V488H1226Z', '#ff3048', '#ffd9d4', 2.2) +
    tube(word('MOTEL', 1376, 411, 9.6), '#ff5a4a', '#fff4e6', 6) +
    '<path d="M1270 500H1446L1436 548H1280Z" fill="#101a38"/>' +
    tube(word('VACANCY', 1358, 512, 3.9), '#ff4fa0', '#ffe3f1', 2.8, 'gs-buzz') +
    tube(spokes(1332, 176, 74), '#ffb02e', '#fff3cf', 3, 'gs-burst') +
    '<circle cx="1332" cy="176" r="9" fill="#ff4a3a"/>'
  )
}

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
    tube(spokes(188, 132, 26), '#ffb02e', '#fff3cf', 1.8, 'gs-burst') +
    '<g transform="rotate(-5 142 366)"><path d="M26 332H258V400H26Z" fill="#5c0c3c"/>' +
    tube('M26 332H258V400H26Z', '#ff3f9a', '#ffd9ec', 2.2) +
    tube(word('COCKTAILS', 142, 352, 4.6), '#ff5fae', '#fff0f7', 3.4) +
    '</g>'
  )
}

/** The whole picture. */
export function googieScene(layout: Layout = 'edges'): string {
  const right =
    wet(1300, 'gs-wetcyan') + wet(1346, 'gs-wet') + wet(1392, 'gs-wet') + wet(1440, 'gs-wetpink') + wet(1488, 'gs-wetgold') + motel()
  const left = wet(92, 'gs-wetpink') + wet(142, 'gs-wetcyan') + wet(196, 'gs-wetpink') + cocktails()

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">' +
    STYLE +
    '<defs><linearGradient id="gs-sky" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#070a1e"/><stop offset=".45" stop-color="#191542"/><stop offset=".76" stop-color="#4b2156"/><stop offset="1" stop-color="#a5474c"/></linearGradient>' +
    '<linearGradient id="gs-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1430"/><stop offset="1" stop-color="#070712"/></linearGradient>' +
    glow('gs-warm', '#ff7a3a', 0.3) + glow('gs-pink', '#ff3f9a', 0.26) + glow('gs-wet', '#ff6a4a', 0.5) + glow('gs-wetpink', '#ff4fa8', 0.45) + glow('gs-wetcyan', '#35dcea', 0.4) + glow('gs-wetgold', '#ffb02e', 0.42) + glow('gs-lamp', '#fff0c8', 0.9) +
    '</defs><rect width="1600" height="880" fill="url(#gs-sky)"/>' +
    stars() +
    '<path d="M0 880V812H90L118 776H262L300 818H520L560 838H800L836 800H856L872 762H1010L1030 806H1080L1130 838H1600V880Z" fill="#1d1236"/>' +
    '<path d="M0 880V850Q300 836 620 856T1180 850T1600 846V880Z" fill="#0d0a20"/>' +
    palm(300, 880, 250, 22) + palm(352, 880, 180, -14) + palm(1180, 880, 210, -18) + palm(1566, 880, 290, 12) +
    '<rect y="876" width="1600" height="124" fill="url(#gs-road)"/>' +
    '<g class="gs-car"><ellipse cx="-120" cy="884" rx="60" ry="9" fill="url(#gs-lamp)"/><path d="M-128 881h0M-116 881h0" stroke="#fffbe8" stroke-width="5" stroke-linecap="round"/></g>' +
    (layout === 'gaps' ? pylon('CASINO', 1155, 330, '#35dcea', '#0c3040') + stand(right, 1396, 1412, 0.84) + stand(left, 142, 307, 0.52) : right + left) +
    '</svg>'
  )
}
