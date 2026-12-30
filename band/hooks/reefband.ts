// The reef's band: the floor of the tank along the message box,
// sand and coral, with who lives there passing by: a school of chromis, two tangs, a pair of clownfish at their anemone, a hermit
// crab, and now and then a turtle. It goes with the living tank behind the chat: more bubbles while Claude works, the fish hurry
// when they are fed, and it is night here when it is night there.
import { TALL, WIDE } from './flakes'

export type ReefNow = { isBusy: boolean; isFeeding: boolean; isNight: boolean }
const FLOOR = 39
const n = (v: number): string => String(Math.round(v * 100) / 100)
const R = (x: number, y: number, w: number, h: number, fill: string, more = ''): string => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${more === '' ? '' : ` ${more}`}/>`
const C = (x: number, y: number, r: number, fill: string, more = ''): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${more === '' ? '' : ` ${more}`}/>`
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
/** How far into a round of `period` seconds it is now, so a band drawn again goes on where it was. */
const into = (now: number, period: number): string => `-${((now / 1000) % period).toFixed(2)}s`
const line = (d: string, color: string, w: number, more = ''): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${more === '' ? '' : ` ${more}`}/>`
const put = (x: number, y: number, k: number, inside: string, more = ''): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})"${more === '' ? '' : ` ${more}`}>${inside}</g>`

// ---- what stands on the sand, its foot at (0, 0)
const branch = (color: string, tip: string): string =>
  line('M0 0V-12M0-12L-6-20M-6-20L-12-23M-6-20L-7-27M0-12L1-23M1-23L-3-29M1-23L5-29M0-12L6-20M6-20L5-28M6-20L12-24', color, 3.4) + [[-12, -23], [-7, -27], [-3, -29], [5, -29], [5, -28], [12, -24]].map(([x = 0, y = 0]) => C(x, y, 1.7, tip)).join('')
const tubes = [[-8, 12, 6], [0, 19, 7], [8, 9, 6]].map(([x = 0, h = 0, w = 0]) => R(x - w / 2, -h, w, h, '#ffc83c', 'rx="2"') + `<ellipse cx="${x}" cy="${-h + 1.2}" rx="${w / 2}" ry="1.600" fill="#a86a10"/>`).join('')
const brain = '<path d="M-13 0a13 10.500 0 0 1 26 0z" fill="#8fe07a"/>' + line('M-9-3q3-4 6 0t6 0 6 0M-6-6.500q3-3 6 0t6 0', '#3f7f52', 1.5)
const anemone = [-14, -9, -4, 1, 6, 11, 15].map((x, i) => { const h = 14 - Math.abs(x) * 0.25; return line(`M${n(x * 0.6)} 0q${n(x * 0.1 + (i % 2 === 0 ? -3 : 3))}-7 ${n(x * 0.55)}-${n(h)}`, '#c76ad0', 3) + C(x * 1.15, -h - 1, 1.9, '#ffd0f4') }).join('')
const weed = (h: number, color: string): string => {
  const parts = Array.from({ length: Math.ceil(h / 9) }, (_, i) => i)

  return line(`M0 0${parts.map(i => `q${i % 2 === 0 ? 3.4 : -3.4}-4.500 0-9`).join('')}`, color, 2) + parts.map(i => { const [y, side] = [-4.5 - i * 9, i % 2 === 0 ? 1 : -1]; return `<path d="M${side * 1.5} ${y}q${side * 6}-.600 ${side * 7.500}-6q${side * -6} 0-${side < 0 ? '-' : ''}7.500 6z" fill="${color}"/>` }).join('')
}
const star = (x: number, y: number, r: number, turn: number): string => `<path d="M${Array.from({ length: 10 }, (_, i) => { const [a, far] = [((i * 36 + turn) * Math.PI) / 180, i % 2 === 0 ? r : r * 0.42]; return `${n(x + far * Math.sin(a))} ${n(y - far * Math.cos(a) * 0.7)}` }).join('L')}z" fill="#ff7f50" stroke="#ff7f50" stroke-width="1" stroke-linejoin="round"/>`

// ---- who passes by, facing right around (0, 0)
const TAIL = 'M-9 0L-17-7L-15 0L-17 7Z'
const eye = C(8, -2, 1.7, '#0b1420') + C(8.5, -2.5, 0.5, '#fff')
const clown = `<path d="${TAIL}" fill="#ff8a1c"/><ellipse rx="12" ry="7" fill="#ff8a1c"/>${line('M4-6.500q-2 6.500 0 13M-4-6.500q2 6.500 0 13', '#fff', 2.6)}${eye}`
const yellow = `<path d="${TAIL}" fill="#ffd726"/><ellipse rx="12" ry="8" fill="#ffd726"/>${eye}`
const blue = `<path d="${TAIL}" fill="#ffd726"/><ellipse rx="12" ry="8" fill="#2f66f0"/><path d="M5-3q-7-5-13 1q6 0 9 4q5 0 4-5z" fill="#101a3c"/>${eye}`
const chromis = '<path d="M-7 0L-13-5L-11 0L-13 5Z" fill="#62dcd6"/><ellipse rx="9" ry="4.600" fill="#62dcd6"/><circle cx="5.500" cy="-1.200" r="1.300" fill="#0b1420"/>'
const turtle = '<path class="rb-f" d="M4 3Q10 12 2 15Q-2 9-3 4z" fill="#6fae62"/><path d="M-13 1L-20 5L-13 5z" fill="#6fae62"/><path d="M12-2q9-5 12 0t-11 5z" fill="#7fbf70"/><circle cx="20" cy="-2" r="1.200" fill="#0b1420"/><path d="M-15 3Q-12-10 1-10T15 3Q0 7-15 3z" fill="#8a6a34"/><path d="M-8-1L-3-6H4L8-1L4 3H-4zM-3-6L-5-9M4-6L6-9M8-1L13 0M-8-1L-13 0" fill="none" stroke="#5a4420" stroke-width="1.200"/>'
const crab = '<g stroke="#e8512e" stroke-width="2.200" stroke-linecap="round"><path class="rb-a" d="M2-3L5 0M7-3L11 0"/><path class="rb-b" d="M4-3L4 0M9-3L9 0"/></g><ellipse cx="10" cy="-5" rx="5.500" ry="3.600" fill="#ee5a36"/><path d="M8-8V-11M12-8V-11" stroke="#ee5a36" stroke-width="1.200"/><circle cx="8" cy="-11.500" r="1.400" fill="#0b1420"/><circle cx="12" cy="-11.500" r="1.400" fill="#0b1420"/><path d="M-10-2Q-11-13-1-13T7-3Q-1 0-10-2z" fill="#e9b06a"/><path d="M-1-4a3.500 3.500 0 1 1 3-4a5.500 5.500 0 1 1-6 5" fill="none" stroke="#a8683a" stroke-width="1.300"/>'

/** Someone who crosses in `period` seconds; `at` is where in its round it starts, so they do not all come at once. */
const crosser = (art: string, y: number, k: number, period: number, at: number, now: number, isLeft = false): string =>
  `<g transform="translate(0 ${n(y)})"><g class="${isLeft ? 'rb-l' : 'rb-r'}" style="animation-duration:${period}s;animation-delay:${into(now + at * period * 1000, period)}"><g transform="scale(${isLeft ? -k : k} ${k})">${art}</g></g></g>`

export function reefBand(now: number, { isBusy, isFeeding, isNight }: ReefNow): { svg: string; alt: string } {
  const roll = random(20261229)
  const hurry = isFeeding ? 0.55 : 1
  const school = [[-14, -5], [2, -8], [16, -2], [-4, 3], [-24, 2], [9, 5]].map(([x = 0, y = 0]) => put(x, y, 0.62, chromis)).join('')
  const spots = isBusy ? [96, 214, 318, 436, 548, 664, 772, 884] : [214, 548, 884]
  const bubbles = spots.flatMap((x, i) => [0, 1, 2].map(j => {
    const [r, late] = [0.9 + roll() * 1.5, (j * 5) / 3 + roll()]

    return `<g class="rb-u" style="animation-delay:${into(now + late * 1000, 5)}">${C(x + (roll() - 0.5) * 12, FLOOR - 3, r, '#e9fbff', `fill-opacity=".25" stroke="#f2fdff" stroke-width=".700"${i % 2 === 0 ? '' : ' opacity=".8"'}`)}</g>`
  })).join('')
  const sway = (x: number, h: number, color: string, isLate = false): string => `<g transform="translate(${x} ${FLOOR + 2})"><g class="rb-s"${isLate ? ' style="animation-delay:-2.400s"' : ''}>${weed(h, color)}</g></g>`
  const garden =
    put(58, FLOOR + 2, 1, branch('#e77ad4', '#ffe0f7')) + put(92, FLOOR + 2, 0.8, brain) + sway(122, 30, '#58b04e') + sway(131, 20, '#3f9048', true) + put(262, FLOOR + 2, 0.9, tubes) + sway(286, 24, '#58b04e', true) +
    put(392, FLOOR + 2, 0.86, branch('#f5a93f', '#fff2c8')) + put(500, FLOOR + 2, 1, anemone) + sway(596, 32, '#58b04e') + sway(606, 22, '#3f9048', true) + put(640, FLOOR + 2, 0.7, brain) + put(724, FLOOR + 2, 0.9, branch('#74c8f2', '#f0ffff')) +
    put(812, FLOOR + 2, 0.8, tubes) + sway(846, 27, '#3f9048') + put(934, FLOOR + 2, 1, branch('#e77ad4', '#ffe0f7')) + sway(968, 32, '#58b04e', true)
  const sand = `<path d="M0 ${FLOOR + 1}Q120 ${FLOOR - 3} 250 ${FLOOR}T500 ${FLOOR}T750 ${FLOOR}T1000 ${FLOOR}V${TALL}H0Z" fill="${isNight ? '#8c8aa0' : '#ecd3a2'}"/>` + Array.from({ length: 34 }, () => C(roll() * WIDE, FLOOR + 2 + roll() * 3.4, 0.5 + roll() * 0.5, isNight ? '#6d6c86' : '#c9a468')).join('') + star(176, FLOOR + 3, 4, 14) + star(690, FLOOR + 3, 3.4, 40)
  const style = '<style>' +
    `.rb-r{animation:rbr 40s linear infinite}@keyframes rbr{from{transform:translateX(-60px)}to{transform:translateX(${WIDE + 60}px)}}.rb-l{animation:rbl 40s linear infinite}@keyframes rbl{from{transform:translateX(${WIDE + 60}px)}to{transform:translateX(-60px)}}` +
    '.rb-u{opacity:0;animation:rbu 5s linear infinite}@keyframes rbu{0%{transform:translateY(0px);opacity:0}15%{opacity:.9}80%{opacity:.8}100%{transform:translateY(-36px);opacity:0}}' +
    '.rb-s{animation:rbs 4.800s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes rbs{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
    '.rb-n{animation:rbn 6s ease-in-out infinite}@keyframes rbn{0%,100%{transform:translate(0px,0px)}50%{transform:translate(9px,-3px)}}' +
    '.rb-a,.rb-b{animation:rba .8s steps(1) infinite}.rb-b{animation-delay:-.4s}@keyframes rba{50%{opacity:0}}.rb-f{animation:rbf 2.400s ease-in-out infinite;transform-origin:2px 3px}@keyframes rbf{0%,100%{transform:rotate(0deg)}50%{transform:rotate(34deg)}}' +
    '@media(prefers-reduced-motion:reduce){.rb-r,.rb-l,.rb-u,.rb-s,.rb-n,.rb-a,.rb-b,.rb-f{animation:none!important}}</style>'
  const [top, deep] = isNight ? ['#1b5a96', '#082148'] : ['#1fa7d8', '#0a4a78']
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" preserveAspectRatio="xMidYMax slice">${style}` +
    `<defs><linearGradient id="rb-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}" stop-opacity="0"/><stop offset=".450" stop-color="${top}" stop-opacity=".420"/><stop offset="1" stop-color="${deep}" stop-opacity=".900"/></linearGradient></defs>` +
    `<path d="M0 0H${WIDE}V${TALL}H0z" fill="url(#rb-w)"/>` + garden +
    crosser(school, 14, 1, 46 * hurry, 0.3, now) + crosser(yellow, 19, 0.72, 62 * hurry, 0.55, now, true) + crosser(blue, 25, 0.68, 74 * hurry, 0.1, now) + crosser(turtle, 17, 0.95, 118, 0.7, now, true) +
    `<g transform="translate(488 19)"><g class="rb-n">${put(0, 0, 0.72, clown)}</g></g><g transform="translate(522 25)"><g class="rb-n" style="animation-delay:-3s">${put(0, 0, 0.56, `<g transform="scale(-1 1)">${clown}</g>`)}</g></g>` +
    bubbles + sand + crosser(crab, FLOOR + 3, 0.72, 210, 0.42, now) + '</svg>'

  return { svg, alt: `The floor of the reef tank above the message box${isNight ? ' by night' : ''}: coral, weed and a pair of clownfish at their anemone, with a school of chromis, two tangs, a turtle and a hermit crab passing by${isBusy ? ', and bubbles pouring' : ''}` }
}
