// The band above the message box on the Pâtisserie: the bakery's conveyor belt of pink treats.
// A pink rubber belt runs between two gold rollers, carrying a line of pink treats along: strawberry macarons, frosted
// donuts with sprinkles, cupcakes, cake slices, éclairs, meringue kisses, cake pops and chocolate-dipped strawberries.
// - always: the belt creeps along and the rollers turn;
// - busy: the belt runs faster;
// - waiting (the next word is the person's): the service bell at the end rings, and a sparkle hangs over it; the belt runs on;
// - party: sprinkles fall over the belt.
// By the hour (/patisserie clock, day or night): day pink, or dimmed after hours with a string of little lights along the top.

export type BandMood = { hour?: 'app' | 'day' | 'night'; fall?: 'off' | 'gentle' | 'lively'; busy: boolean; waitingSince: number; party: boolean; now: number }

export const BAND_WIDE = 1000
export const BAND_TALL = 45
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${((((now / 1000) + shift) % period + period) % period).toFixed(2)}s`

// The belt's top runs at y 35; every treat sits on it with its foot at y 0, about 26 wide.
const BELT = 35
const MAC = (c: string): string =>
  `<path d="M-12 -10Q-12 -17 0 -17Q12 -17 12 -10Z" fill="${c}"/><rect x="-11" y="-10.5" width="22" height="4" rx="2" fill="#fff4e8"/>` +
  `<path d="M-12 -6.5Q-12 0 0 0Q12 0 12 -6.5Z" fill="${c}"/><path d="M-12 -6.5Q-12 0 0 0Q12 0 12 -6.5Z" fill="#5a1a30" opacity=".12"/>` +
  '<path d="M-6 -14.5Q-1 -16 3 -15.5" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".55"/>'
const DONUT = (c: string): string => {
  const pick = random(c.length * 97 + c.charCodeAt(2))
  const COLS = ['#fff', '#7fc6e8', '#f6d55c', '#c79be6', '#9ad06b']
  let bits = ''
  for (let k = 0; k < 7; k++) bits += `<rect x="${T(-9 + pick() * 18)}" y="${T(-11 + pick() * 5)}" width="1.4" height="3.4" rx=".7" fill="${COLS[k % COLS.length]}" transform="rotate(${T(pick() * 180)} 0 -8)"/>`
  return '<ellipse cy="-5.5" rx="13" ry="5.5" fill="#e0a66c"/>' +
    `<path d="M-12 -7Q-12 -12 0 -12Q12 -12 12 -7Q8 -4 4 -6Q0 -3 -4 -6Q-8 -4 -12 -7Z" fill="${c}"/>` +
    '<ellipse cy="-8.5" rx="3.6" ry="1.4" fill="#b0784a"/>' + bits
}
const CUPCAKE = (c: string): string =>
  '<path d="M-8 -9H8L6.5 0H-6.5Z" fill="#f08fb2"/><path d="M-5 -9L-4.5 0M-1.5 -9V0M1.5 -9V0M5 -9L4.5 0" stroke="#d65d8a" stroke-width=".9"/>' +
  `<ellipse cy="-11" rx="10" ry="4" fill="${c}"/><ellipse cy="-15.5" rx="7.4" ry="3.6" fill="${c}"/><path d="M-3 -18Q0 -24 3 -18Z" fill="${c}"/>` +
  '<circle cx="1" cy="-22.5" r="2.6" fill="#d2304e"/>'
const SLICE = (): string =>
  '<path d="M-12 0V-14L12 -9V0Z" fill="#fde7ee"/><path d="M-12 -4.5L12 -3M-12 -9.5L12 -6.2" stroke="#f08fb2" stroke-width="2.2"/>' +
  '<path d="M-12 -14L12 -9L12 -10.5L-12 -16Z" fill="#f6a6c2"/><circle cx="-7" cy="-17" r="2.4" fill="#d2304e"/>'
const ECLAIR = (): string =>
  '<rect x="-14" y="-8" width="28" height="8" rx="4" fill="#e4b07a"/>' +
  '<rect x="-13" y="-10" width="26" height="4.6" rx="2.3" fill="#f6a6c2"/><path d="M-9 -8.6H8" stroke="#fff" stroke-width=".9" opacity=".5"/>' +
  '<path d="M-8 -11l2 -1M-2 -11l2 -1M4 -11l2 -1" stroke="#fff" stroke-width=".8"/>'
const KISS = (c: string): string =>
  `<path d="M-8 0Q-9 -5 -4 -7Q-6 -11 -1 -12Q0 -17 1 -12Q6 -11 4 -7Q9 -5 8 0Z" fill="${c}"/>` +
  '<path d="M-5 -3Q0 -6 5 -3M-2.5 -8.5Q0 -10 2.5 -8.5" stroke="#fff" stroke-width=".9" fill="none" opacity=".6"/>'
const POP = (c: string): string =>
  '<rect x="-.9" y="-14" width="1.8" height="14" fill="#fff8f0"/>' +
  `<circle cy="-19" r="7" fill="${c}"/><path d="M-6 -21Q0 -26 6 -21" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/>` +
  '<circle cx="-2.5" cy="-21.5" r="1.4" fill="#fff" opacity=".7"/>'
const BERRY = (): string =>
  '<path d="M0 0Q-8 -4 -7 -11Q-6 -16 0 -15Q6 -16 7 -11Q8 -4 0 0Z" fill="#e2344f"/>' +
  '<path d="M-7 -11Q-6 -16 0 -15Q6 -16 7 -11Q3 -9 0 -11Q-3 -9 -7 -11Z" fill="#f6a6c2"/>' +
  '<path d="M-3 -15l-2 -3M3 -15l2 -3M0 -15v-3" stroke="#5f7d36" stroke-width="1.3"/><circle cx="-2" cy="-5" r=".7" fill="#ffe08a"/><circle cx="2" cy="-7" r=".7" fill="#ffe08a"/>'
const PINKS = ['#f4a3bf', '#e5658f', '#f8bcd0', '#f06a9a', '#fbd0df']
const treat = (k: number, pick: () => number): string => {
  const c = PINKS[Math.floor(pick() * PINKS.length)] ?? '#f4a3bf'
  switch (k % 8) {
    case 0: return MAC(c)
    case 1: return DONUT(c)
    case 2: return CUPCAKE(pick() < 0.5 ? '#fbd0df' : '#f8bcd0')
    case 3: return SLICE()
    case 4: return KISS(c)
    case 5: return ECLAIR()
    case 6: return POP(c)
    default: return BERRY()
  }
}
// One length of belt with its treats; the belt is two lengths side by side, so it runs on without a seam.
const LENGTH = 1000
const length = (): string => {
  const pick = random(5151)
  let out = ''
  // the belt's cleats, a little raised line every 20
  out += `<rect y="${BELT + 0.6}" width="${LENGTH}" height="3.6" fill="url(#pb-cleat)"/>`
  for (let x = 24, k = 0; x < LENGTH - 12; x += 44 + Math.round(pick() * 12), k++) {
    out += `<g transform="translate(${x} ${BELT})">${treat(k, pick)}</g>`
  }
  return out
}
const RUN = length()
// How long the belt takes to bring one length past, idle and busy.
const SLOW = 80
const FAST = 30
// Where the service bell stands, in from the end that a narrow window crops.
const BELL = 905

// A shower of sprinkles over the belt.
const sprinkles = (isGentle: boolean): string => {
  const pick = random(77)
  const COLS = ['#ff7eb0', '#fff', '#7fc6e8', '#f6d55c', '#9ad06b', '#c79be6']
  let out = ''
  for (let k = 0; k < (isGentle ? 24 : 40); k++) {
    const dur = (1.6 + pick() * 1.4) * (isGentle ? 2.6 : 1)
    out += `<g transform="translate(${T(pick() * BAND_WIDE)} 0)"><rect class="pb-fall ${pick() < 0.5 ? 'pb-cw' : 'pb-ccw'}" x="-1.3" y="-4" width="2.6" height="8" rx="1.3" fill="${COLS[k % COLS.length]}" style="animation-duration:${T(dur)}s;animation-delay:-${T(pick() * dur)}s"/></g>`
  }
  return out
}

// A roller at the belt's end, its spokes turning with it.
const roller = (x: number, spin: string): string =>
  `<g transform="translate(${x} ${BELT + 3})"><circle r="6" fill="url(#pb-gold)" stroke="#8a6630" stroke-width=".8"/>` +
  `<g ${spin}><path d="M-4.5 0H4.5M0 -4.5V4.5" stroke="#8a6630" stroke-width="1.2"/></g><circle r="1.6" fill="#fff3da"/></g>`

const NIGHT = '.pb-night{opacity:1}.pb-dim{opacity:.5}'
const STYLE = '<style>' +
  '.pb-night{opacity:0}.pb-dim{opacity:0}' +
  'HOUR' +
  '.pb-run{animation-name:pb-run;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes pb-run{to{transform:translate(-1000px,0)}}' +
  '.pb-spin{animation-name:pb-spin;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes pb-spin{to{transform:rotate(-360deg)}}' +
  `.pb-ring{animation:pb-ring .35s ease-in-out 4 alternate;transform-origin:${BELL}px 26px}@keyframes pb-ring{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}` +
  '.pb-sparkle{animation:pb-sparkle 3s ease-in-out infinite alternate}@keyframes pb-sparkle{from{opacity:.4}to{opacity:1}}' +
  '.pb-twinkle{animation:pb-twinkle 4s ease-in-out infinite alternate}@keyframes pb-twinkle{from{opacity:.6}to{opacity:1}}' +
  '.pb-fall{animation-timing-function:linear;animation-iteration-count:infinite}.pb-cw{animation-name:pb-cw}.pb-ccw{animation-name:pb-ccw}' +
  '@keyframes pb-cw{from{transform:translate(0,-8px) rotate(0)}to{transform:translate(0,52px) rotate(360deg)}}@keyframes pb-ccw{from{transform:translate(0,-8px) rotate(0)}to{transform:translate(0,52px) rotate(-360deg)}}' +
  '</style>'

export function pastryBand(mood: BandMood): { svg: string; alt: string } {
  const { now } = mood
  const waiting = mood.waitingSince > 0
  const ringing = waiting && now - mood.waitingSince < 2500
  // the belt always runs, faster while Claude works
  const isRunning = true
  const period = mood.busy ? FAST : SLOW
  // the belt runs right to left; stopped, it rests where the clock says it is
  const belt = isRunning
    ? `<g class="pb-run" style="animation-duration:${period}s;animation-delay:${into(now, period)}">${RUN}<g transform="translate(${LENGTH} 0)">${RUN}</g></g>`
    : `<g transform="translate(${T(-((now / 1000 / SLOW) % 1) * LENGTH)} 0)">${RUN}<g transform="translate(${LENGTH} 0)">${RUN}</g></g>`
  // a roller of radius 6 turns once for every 37.7 of belt
  const turn = (period * 37.7) / LENGTH
  const spin = isRunning ? `class="pb-spin" style="animation-duration:${T(turn)}s;animation-delay:${into(now, turn)}"` : ''
  let stripes = ''
  for (let x = 0; x < BAND_WIDE; x += 28) stripes += `<rect x="${x}" y="4" width="14" height="${BAND_TALL - 4}" fill="#f4c9d8"/>`
  let bulbs = ''
  for (let x = 20, k = 0; x < BAND_WIDE; x += 40, k++) bulbs += `<circle class="pb-twinkle" cx="${x}" cy="6.5" r="5" fill="url(#pb-bulb)" style="animation-delay:${into(now, 4, k * 0.61)}"/><circle cx="${x}" cy="6.5" r="1.6" fill="#fff3da"/>`
  const bell = `<g${ringing ? ' class="pb-ring"' : ''}><path d="M${BELL - 8} 33Q${BELL - 8} 22 ${BELL} 21Q${BELL + 8} 22 ${BELL + 8} 33Z" fill="url(#pb-gold)"/><rect x="${BELL - 11}" y="32.5" width="22" height="2.6" rx="1.3" fill="#b58a46"/><circle cx="${BELL}" cy="19.5" r="1.8" fill="#d3a95c"/><path d="M${BELL - 4.5} 27Q${BELL - 3.5} 24 ${BELL - 1} 23.5" stroke="#fff6d8" stroke-width="1.1" fill="none"/></g>`
  const sparkle = waiting ? `<path class="pb-sparkle" d="M${BELL + 16} 11l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6Z" fill="#fff6c8"/>` : ''
  const hour = mood.hour ?? 'app'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BAND_WIDE} ${BAND_TALL}" preserveAspectRatio="xMidYMax slice">` +
    STYLE.replace('HOUR', hour === 'night' ? NIGHT : hour === 'day' ? '' : `@media (prefers-color-scheme: dark){${NIGHT}}`) +
    '<defs><linearGradient id="pb-gold" x2="0" y2="1"><stop offset="0" stop-color="#f6dd9e"/><stop offset=".5" stop-color="#d3a95c"/><stop offset="1" stop-color="#9c7334"/></linearGradient>' +
    '<radialGradient id="pb-bulb"><stop offset="0" stop-color="#fff6e0"/><stop offset=".35" stop-color="#ffe0a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffc0d0" stop-opacity="0"/></radialGradient>' +
    '<pattern id="pb-cleat" width="20" height="4" patternUnits="userSpaceOnUse"><rect width="1.4" height="4" fill="#b8466f"/></pattern>' +
    '<linearGradient id="pb-belt" x2="0" y2="1"><stop offset="0" stop-color="#e86a98"/><stop offset="1" stop-color="#a83a62"/></linearGradient></defs>' +
    // the wall behind, its stripes, the scalloped pink edge along the top
    `<rect y="4" width="${BAND_WIDE}" height="${BAND_TALL - 4}" fill="#f8d6e2"/>${stripes}` +
    `<rect width="${BAND_WIDE}" height="4" fill="#e9709c"/><path d="M0 4${Array.from({ length: BAND_WIDE / 20 }, () => 'a10 5 0 0 0 20 0').join('')}" fill="#e9709c"/>` +
    // the belt: its frame, the rubber, the rollers at either end
    `<rect y="${BELT + 7}" width="${BAND_WIDE}" height="${BAND_TALL - BELT - 7}" fill="#c9a0b1"/>` +
    `<rect y="${BELT}" width="${BAND_WIDE}" height="7" fill="url(#pb-belt)"/><rect y="${BELT}" width="${BAND_WIDE}" height="1" fill="#ffb3cf" opacity=".7"/>` +
    `<g>${belt}</g>` +
    roller(6, spin) + roller(BAND_WIDE - 6, spin) +
    `<rect y="${BELT + 7}" width="${BAND_WIDE}" height="2" fill="url(#pb-gold)"/>` +
    bell + sparkle +
    `<rect class="pb-dim" width="${BAND_WIDE}" height="${BAND_TALL}" fill="#2a0f1c"/><g class="pb-night">${bulbs}</g>` +
    (mood.party && mood.fall !== 'off' ? sprinkles(mood.fall !== 'lively') : '') +
    '</svg>'
  const doing = [mood.busy ? 'running fast' : 'creeping along', ringing ? 'the bell ringing' : waiting ? 'a sparkle over the bell' : '', mood.party ? 'sprinkles falling' : ''].filter(Boolean).join(', ')
  return { svg, alt: `A bakery conveyor belt above the message box carrying pink treats: macarons, frosted donuts, cupcakes, cake slices, éclairs, meringue kisses, cake pops and dipped strawberries; ${doing}` }
}
