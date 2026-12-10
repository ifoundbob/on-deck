// The Googie desert: on the
// Googie theme the drift above the message box becomes a strip of desert at dusk, mesas far off, saguaros (two of them
// in green neon), and its own cast crossing in shuffled rounds. A little saucer sneaks over now and then, looping and
// bobbing as it goes rather than flying straight.
import { makeShow, pixels } from './flakes'
import type { Walker } from './flakes'

const CAST: readonly Walker[] = [
  // a tumbleweed, rolling
  { body: ['....XX.X....', '..X..XX..X..', '.X.XX..XX.X.', 'X..X.XX.X..X', '.XX..X..XX..'], legs: [['X.X.XX.X..X.', '.X..X..X.X..', '..XX.XX.X...'], ['.X..X.XX.X.X', 'X.X..XX..X..', '...X.X.XX...']], sink: 0 },
  // a roadrunner at full tilt
  { body: ['............HH....', '...........DDDD...', '...........DKDDYY.', '...........DDD....', 'DD........DDD.....', '.DDD....DDDDD.....', '..DDDDDDDDDD......', '....DDDDDDD.......'], legs: [['.....Y...Y........', '....Y.....Y.......'], ['......Y.Y.........', '......YY..........']], sink: 0 },
  // a coyote trotting
  { body: ['............X.X...', '............XXX...', '...........XXKXX..', '............XXXXK.', 'X...........XX....', 'XX.........XXX....', '.XXXXXXXXXXXXX....', '..XXXXXXXXXXX.....'], legs: [['..X.X.....X.X.....', '..X.X.....X.X.....'], ['...X.X...X.X......', '...X.X...X.X......']], sink: 0 },
  // a jackrabbit, all ears, bounding
  { body: ['..........LL.L..', '..........LL.L..', '..........L..L..', '.........LLLLL..', '.........LLKLLL.', '..........LLLL..', 'W.....LLLLLLL...', '.LLLLLLLLLLLL...', '..LLLLLLLLLL....'], legs: [['.LL......LL.....', 'L..........L....'], ['...LL..LL.......', '....L..L........']], sink: 0 },
  // a gila monster, low and slow
  { body: ['..............OO..', 'KK..OKOKOKOKOOKOO.', '..KKOKOKOKOKOKOOOO'], legs: [['....O.......O.....', '...O.......O......'], ['.....O.......O....', '......O.......O...']], sink: 0 },
]
const SHOW = makeShow(CAST, 20261207, 'r')
const WIDE = 1000
const TALL = 45
const GROUND = 37

// The saucer: it crosses in SAUCER_CROSS seconds once every SAUCER_EVERY, on a looping path (a trochoid: it circles
// faster than it travels, so it throws little loops) with a slow bob and a tilt into each swing.
const SAUCER_EVERY = 97
const SAUCER_CROSS = 17
const SAUCER = ['........IIIIII........', '.......IITTTTII.......', '..EEEEEEEEEEEEEEEEEE..', 'EEMEEAEETEEMEEAEETEEEE', '..EEEEEEEEEEEEEEEEEE..']
const saucerCss = (): string => {
  const end = (SAUCER_CROSS / SAUCER_EVERY) * 100
  const stops: string[] = ['0%{transform:translate(-80px,10px);opacity:0}']
  const N = 60
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const w = 2 * Math.PI * 3.2 * t
    const x = -60 + 1120 * t + 64 * Math.sin(w)
    const y = 12 + 6 * Math.cos(w) + 3 * Math.sin(2 * Math.PI * 1.3 * t)
    const tilt = -14 * Math.cos(w)
    stops.push(`${(0.01 + t * (end - 0.02)).toFixed(3)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg);opacity:1}`)
  }
  stops.push(`${(end + 0.01).toFixed(3)}%{transform:translate(1080px,10px);opacity:0}`, '100%{transform:translate(1080px,10px);opacity:0}')
  return `.uf{opacity:0;animation:uf ${SAUCER_EVERY}s linear infinite}@keyframes uf{${stops.join('')}}` +
    '.ub{animation:ub .5s steps(1) infinite}@keyframes ub{0%{opacity:.9}50%{opacity:.35}}'
}
const saucer = (now: number): string => {
  const into = ((now / 1000) % SAUCER_EVERY).toFixed(2)
  return `<g class="uf" style="animation-delay:-${into}s"><g transform="translate(-22 -2)">` +
    '<path class="ub" d="M17 10L12 22H32L27 10Z" fill="#9ff6ff" opacity=".5"/>' + pixels(SAUCER, 0) + '</g></g>'
}

// A saguaro: a trunk and two arms, drawn as round-capped strokes. `isNeon` draws it as a green neon tube.
const saguaro = (x: number, tall: number, isNeon: boolean): string => {
  const g = GROUND + 1
  const d = `M${x} ${g}V${g - tall}M${x} ${(g - tall * 0.42).toFixed(1)}H${x - 7}V${(g - tall * 0.78).toFixed(1)}M${x} ${(g - tall * 0.3).toFixed(1)}H${x + 7}V${(g - tall * 0.64).toFixed(1)}`
  return isNeon
    ? `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#7fe04a" stroke-width="6" opacity=".22"/><path d="${d}" stroke="#7fe04a" stroke-width="2"/><path d="${d}" stroke="#f2ffe4" stroke-width=".7"/></g>`
    : `<path d="${d}" fill="none" stroke="#163527" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
}
const barrel = (x: number): string => `<ellipse cx="${x}" cy="${GROUND - 2}" rx="4.5" ry="3.6" fill="#1b3d2b"/><circle cx="${x}" cy="${GROUND - 5.4}" r="1.3" fill="#ff4fa0"/>`
const rock = (x: number, w: number, fill = '#2a1630'): string => `<path d="M${x} ${GROUND + 1}Q${x + 2} ${GROUND - 4} ${x + w * 0.45} ${GROUND - 4.5}Q${x + w} ${GROUND - 3} ${x + w} ${GROUND + 1}Z" fill="${fill}"/>`

/** The desert band: dusk glow, mesas, dunes, cacti, the cast on the sand and the saucer over it. In daylight (the Vegas band
 * by day) the sand is warm, the neon is off, and the Strip stands far off on the horizon. */
export function roadside(now = Date.now(), isDay = false): string {
  const G = GROUND
  const ink = isDay
    ? { glow: '#ffe2b0', glowA: '.45', mesa: '#b0745a', top: '#e2ad72', foot: '#b98650', rock: '#7a4a36' }
    : { glow: '#ff7a5a', glowA: '.32', mesa: '#33183f', top: '#5a2a48', foot: '#1a0d22', rock: '#2a1630' }
  const strip = isDay
    ? `<g fill="#9a8ea8" opacity=".55"><path d="M700 ${G - 9}V${G - 15}H706V${G - 9}ZM708 ${G - 9}L716 ${G - 18}L724 ${G - 9}ZM728 ${G - 9}V${G - 20}H731V${G - 9}ZM733 ${G - 9}L736 ${G - 24}L739 ${G - 9}ZM742 ${G - 9}V${G - 17}H748V${G - 9}Z"/>` +
      `<circle cx="756" cy="${G - 15}" r="5" fill="none" stroke="#9a8ea8" stroke-width=".8"/><circle cx="766" cy="${G - 12}" r="3"/><path d="M772 ${G - 9}V${G - 27}H774V${G - 9}ZM770 ${G - 25}H776V${G - 23}H770Z"/><path d="M778 ${G - 9}V${G - 16}H786V${G - 9}Z"/></g>`
    : ''
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}">` +
    '<style>' + SHOW.css + saucerCss() +
    '.s{animation:s .6s steps(1) infinite}.t{animation:s .6s steps(1) -.3s infinite}@keyframes s{0%{opacity:1}50%{opacity:0}}' +
    '.z{animation:z 7s linear infinite}@keyframes z{0%,58%,64%,100%{opacity:1}60%,62%{opacity:.35}}</style>' +
    `<defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ink.glow}" stop-opacity="0"/><stop offset="1" stop-color="${ink.glow}" stop-opacity="${ink.glowA}"/></linearGradient>` +
    `<linearGradient id="ds" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ink.top}"/><stop offset="1" stop-color="${ink.foot}"/></linearGradient></defs>` +
    `<path d="M14 ${G - 22}H${WIDE - 14}V${G}H14Z" fill="url(#dg)"/>` +
    // mesas far off
    strip +
    `<path d="M14 ${G}V${G - 9}H60L66 ${G - 13}H130L138 ${G - 8}H300L306 ${G - 6}H520L528 ${G - 14}H580L586 ${G - 10}H640L646 ${G - 6}H820L828 ${G - 12}H900L908 ${G - 7}H${WIDE - 14}V${G}Z" fill="${ink.mesa}"/>` +
    // dunes and the sand
    `<path d="M14 ${TALL}V${G - 2}Q120 ${G - 6} 240 ${G - 1}T480 ${G - 2}T720 ${G - 1}T${WIDE - 14} ${G - 3}V${TALL}Z" fill="url(#ds)"/>` +
    (isDay ? '' : `<g class="z" fill="none" stroke-linecap="round"><path d="M20 ${G}H${WIDE - 20}" stroke="#ff4fa0" stroke-width="4" opacity=".18"/><path d="M20 ${G}H${WIDE - 20}" stroke="#ff4fa0" stroke-width=".9" opacity=".75"/></g>`) +
    rock(150, 14, ink.rock) + rock(560, 10, ink.rock) + rock(870, 16, ink.rock) +
    saguaro(70, 26, false) + saguaro(232, 30, !isDay) + saguaro(398, 20, false) + saguaro(655, 24, false) + saguaro(812, 32, !isDay) + saguaro(955, 22, false) +
    barrel(112) + barrel(470) + barrel(720) + barrel(905) +
    saucer(now) +
    SHOW.draw(G, now) +
    '</svg>'
  )
}
