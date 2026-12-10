// The ant farm band: a strip of grass over soil above the message box, and a file of ants marching across it, each holding
// something over its head: a leaf, a stone, a crumb, or something sillier. Now and then three of them share a load far
// too big. While a win show runs, the lead ant carries a gold coin. It dims with the farm's hour.
const WIDE = 1000
const TALL = 45
const GROUND = 33
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number): string => `-${((now / 1000) % period).toFixed(2)}s`

export type FarmLight = 'day' | 'dusk' | 'night'

// What an ant can carry, each drawn about 10 across, centred on 0 0, resting on y 4.
const ITEMS: Readonly<Record<string, string>> = {
  leaf: '<path d="M-7 3Q-6 -6 6 -5Q5 4 -7 3Z" fill="#5fa83a"/><path d="M-7 3L5 -4" stroke="#3d7a22" stroke-width=".8"/>',
  stone: '<ellipse cy="0" rx="5.5" ry="4" fill="#9a9186"/><ellipse cx="-1.6" cy="-1.6" rx="2.2" ry="1.2" fill="#fff" opacity=".3"/>',
  crumb: '<path d="M-5 3L-4 -3L1 -4L5 -1L4 3Z" fill="#d9b27a"/><circle cx="-1" cy="-1" r=".8" fill="#a8783e"/><circle cx="2" cy="1" r=".7" fill="#a8783e"/>',
  sugar: '<rect x="-4" y="-4" width="8" height="8" rx="1" fill="#fbfbf6" stroke="#d8d6cc" stroke-width=".6"/>',
  seed: '<ellipse rx="3" ry="5" transform="rotate(30)" fill="#3a2c1e"/><ellipse rx="1.6" ry="3.6" transform="rotate(30)" fill="#e8dcc0"/>',
  blueberry: '<circle r="4.6" fill="#3b4a9a"/><path d="M-1.4 -3.6l1.4 1.2l1.4 -1.2" stroke="#1e2650" stroke-width=".8" fill="none"/><circle cx="-1.6" cy="-1" r="1" fill="#fff" opacity=".35"/>',
  umbrella: '<path d="M-7 0Q0 -9 7 0Q5.2 -1.6 3.5 0Q1.8 -1.6 0 0Q-1.8 -1.6 -3.5 0Q-5.2 -1.6 -7 0Z" fill="#e8483b"/><path d="M0 0V6Q0 7.6 -1.6 7.6" stroke="#3a2a1a" stroke-width=".9" fill="none"/>',
  pizza: '<path d="M-6 -4L6 -4L0 6Z" fill="#f0c35a"/><path d="M-6 -4L6 -4" stroke="#c98a3a" stroke-width="2"/><circle cx="-1.6" cy="-1.4" r="1.2" fill="#c83a2a"/><circle cx="1.6" cy=".6" r="1.1" fill="#c83a2a"/>',
  die: '<rect x="-4.5" y="-4.5" width="9" height="9" rx="1.6" fill="#ffffff" stroke="#bbb" stroke-width=".5"/><circle cx="-2" cy="-2" r=".9"/><circle r=".9"/><circle cx="2" cy="2" r=".9"/>',
  brick: '<rect x="-6" y="-2" width="12" height="6" rx=".8" fill="#e23b2e"/><rect x="-4.6" y="-4" width="3" height="2" rx=".5" fill="#e23b2e"/><rect x="1.6" y="-4" width="3" height="2" rx=".5" fill="#e23b2e"/>',
  clip: '<path d="M-6 1.5H4.5A2 2 0 0 0 4.5 -2.5H-4.5A1.4 1.4 0 0 0 -4.5 .3H3" fill="none" stroke="#b8c2cc" stroke-width="1.1"/>',
  cherry: '<circle cx="-2.6" cy="2" r="3" fill="#c8102e"/><circle cx="2.8" cy="2.4" r="3" fill="#b00d26"/><path d="M-2.6 -1Q0 -6 4 -6M2.8 -.6Q2 -4 4 -6" stroke="#4a7a22" stroke-width=".8" fill="none"/>',
  stamp: '<rect x="-5" y="-4" width="10" height="8" fill="#fff" stroke="#ccc" stroke-dasharray="1 .8" stroke-width=".8"/><rect x="-3.4" y="-2.4" width="6.8" height="4.8" fill="#4a90c8"/><circle cy="0" r="1.4" fill="#f4d03f"/>',
  donut: '<circle r="5" fill="#d9a35a"/><circle r="4.2" fill="#f28cb8"/><circle r="1.6" fill="none" stroke="#d9a35a" stroke-width="1"/><path d="M-2.6 -2l.8 .4M1.6 -3l.6 .8M2.6 1l.8 .4M-2 2.4l.6 .6" stroke="#fff" stroke-width=".6"/>',
  hat: '<rect x="-3.6" y="-6" width="7.2" height="7" rx=".8" fill="#222"/><rect x="-6" y="1" width="12" height="2" rx="1" fill="#222"/><rect x="-3.6" y="-1.6" width="7.2" height="1.4" fill="#c8102e"/>',
  match: '<path d="M-6 2L5 -2" stroke="#e8cc8a" stroke-width="1.6"/><circle cx="5.4" cy="-2.2" r="1.7" fill="#d23b2b"/>',
  acorn: '<ellipse cy="1.4" rx="3.6" ry="4" fill="#b8742e"/><path d="M-4.4 -1Q0 -5 4.4 -1Z" fill="#6b4a2c"/><path d="M0 -3.6V-5.4" stroke="#6b4a2c" stroke-width=".9"/>',
  ticket: '<rect x="-6" y="-3.5" width="12" height="7" rx="1" fill="#f4d03f"/><path d="M-3 -3.5V3.5" stroke="#c99a1a" stroke-dasharray="1 .8" stroke-width=".6"/>',
  weed: '<g transform="translate(0 1)" fill="#3f8f2e"><ellipse cx="0" cy="-3.75" rx="0.90" ry="3.75" transform="rotate(0)"/><ellipse cx="0" cy="-3.00" rx="0.72" ry="3.00" transform="rotate(-35)"/><ellipse cx="0" cy="-3.00" rx="0.72" ry="3.00" transform="rotate(35)"/><ellipse cx="0" cy="-2.30" rx="0.55" ry="2.30" transform="rotate(-65)"/><ellipse cx="0" cy="-2.30" rx="0.55" ry="2.30" transform="rotate(65)"/><ellipse cx="0" cy="-1.50" rx="0.36" ry="1.50" transform="rotate(-85)"/><ellipse cx="0" cy="-1.50" rx="0.36" ry="1.50" transform="rotate(85)"/></g><path d="M0 0V3.4" stroke="#2e6a20" stroke-width=".7"/>',
  coin: '<circle r="5" fill="#f2c230"/><circle r="3.6" fill="none" stroke="#c9961a" stroke-width=".8"/><path d="M-1.2 -2V2M1.2 -2V2" stroke="#c9961a" stroke-width=".8"/>',
}
const EVERYDAY = ['leaf', 'stone', 'crumb', 'sugar', 'seed', 'blueberry', 'leaf', 'crumb', 'acorn']
const SILLY = ['weed', 'umbrella', 'pizza', 'die', 'brick', 'clip', 'cherry', 'stamp', 'donut', 'hat', 'match', 'ticket']
// The big loads three ants share.
const BIG = ['<g transform="scale(1.8)"><path d="M-6 -4L6 -4L0 6Z" fill="#f0c35a"/><path d="M-6 -4L6 -4" stroke="#c98a3a" stroke-width="2"/><circle cx="-1.6" cy="-1.4" r="1.2" fill="#c83a2a"/><circle cx="1.6" cy=".6" r="1.1" fill="#c83a2a"/></g>',
  '<g transform="scale(1.7)"><path d="M0 5Q-6 0 -4 -3Q0 -5 4 -3Q6 0 0 5Z" fill="#e0303a"/><path d="M-3 -3.6Q0 -6 3 -3.6Q0 -2 -3 -3.6Z" fill="#4a8a2a"/><circle cx="-1.6" cy="0" r=".5" fill="#f6e08a"/><circle cx="1.4" cy="1.6" r=".5" fill="#f6e08a"/><circle cx=".4" cy="-1.2" r=".5" fill="#f6e08a"/></g>',
  '<g transform="scale(1.7)"><path d="M-7 3Q-6 -6 6 -5Q5 4 -7 3Z" fill="#5fa83a"/><path d="M-7 3L5 -4" stroke="#3d7a22" stroke-width=".8"/></g>']

// One ant, side on, facing right, about 14 long, standing on y 0; its legs swap as it walks. The item rides over its head.
const ant = (x: number, item: string, step: number) =>
  `<g transform="translate(${T(x)} 0)">` +
  `<g fill="#2a120a"><ellipse cx="-5" cy="-4.6" rx="4" ry="2.9"/><ellipse cx="0" cy="-4.4" rx="2.2" ry="1.6"/><ellipse cx="3.6" cy="-5" rx="2.1" ry="1.9"/></g>` +
  `<g stroke="#2a120a" stroke-width=".8" fill="none"><path class="ab-a" style="animation-delay:-${T(step)}s" d="M-1 -4L-4 0M0 -4L.6 0M1 -4L3.6 0"/><path class="ab-b" style="animation-delay:-${T(step)}s" d="M-1 -4L-2.6 0M0 -4L-.8 0M1 -4L2.2 0"/>` +
  // an arm up to the load, and the feelers
  `<path d="M3 -6L5.4 -10M5.2 -5.6L8.2 -7.4"/></g>` +
  `<g transform="translate(5.6 -14.6)">${item}</g></g>`

export function antBand(now: number, light: FarmLight, isWin: boolean): { svg: string; alt: string } {
  const round = Math.floor(now / 1000 / 600) // the loads change every ten minutes or so
  const pick = random(20261206 + round * 7919)
  // a file of ants, with a shared big load somewhere in it
  const n = 11
  const bigAt = pick() < 0.6 ? 3 + Math.floor(pick() * 5) : -1
  let file = ''
  let x = 0
  const named: string[] = []
  for (let k = 0; k < n; k++) {
    if (k === bigAt) {
      const big = BIG[Math.floor(pick() * BIG.length)] ?? ''
      file += ant(x, '', 0.1) + ant(x + 13, '', 0.25) + ant(x + 26, '', 0.05) + `<g transform="translate(${T(x + 18)} -21)">${big}</g>`
      x += 60
      named.push('something far too big')
      continue
    }
    const name = isWin && k === n - 1 ? 'coin' : pick() < 0.38 ? (SILLY[Math.floor(pick() * SILLY.length)] ?? 'leaf') : (EVERYDAY[Math.floor(pick() * EVERYDAY.length)] ?? 'leaf')
    file += ant(x, ITEMS[name] ?? '', pick() * 0.3)
    named.push(name)
    x += 26 + Math.floor(pick() * 10)
  }
  const span = x
  const cross = 95 // seconds for the file to march across: an ant's pace
  const style = '<style>' +
    `.ab-march{animation:ab-march ${cross}s linear infinite}@keyframes ab-march{from{transform:translate(${-span - 20}px,${GROUND}px)}to{transform:translate(${WIDE + 30}px,${GROUND}px)}}` +
    '.ab-a{animation:ab-step .5s steps(1) infinite}.ab-b{animation:ab-step .5s steps(1) infinite reverse;opacity:0}@keyframes ab-step{0%{opacity:1}50%{opacity:0}}' +
    '.ab-sway{animation:ab-sway 4s ease-in-out infinite;transform-origin:bottom}@keyframes ab-sway{50%{transform:skewX(4deg)}}</style>'
  // the ground: grass over a band of soil, with a few specks
  const next = random(4242)
  let grass = ''
  for (let gx = 0; gx < WIDE; gx += 5) grass += `M${gx} ${GROUND + 1}l${T((next() - 0.5) * 3)} -${T(2 + next() * 5)}`
  let specks = ''
  for (let i = 0; i < 70; i++) specks += `<circle cx="${T(next() * WIDE)}" cy="${T(GROUND + 3 + next() * 9)}" r="${T(0.5 + next() * 0.8)}" fill="${next() < 0.5 ? '#f2dcae' : '#2a170c'}" opacity=".4"/>`
  // on a win, the nuptial flight: winged ants lift off the grass and flutter up out of the strip, over and over
  let flyers = ''
  if (isWin) {
    const fly = random(777 + round)
    flyers = '<style>.ab-fly{animation:ab-fly 3.2s ease-in infinite;opacity:0}@keyframes ab-fly{0%{opacity:0;transform:translate(0,0)}10%{opacity:1}80%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-48px)}}' +
      '.ab-wing{animation:ab-wing .12s linear infinite alternate;transform-box:fill-box;transform-origin:center bottom}@keyframes ab-wing{to{transform:scaleY(.35)}}</style>'
    for (let k = 0; k < 7; k++) {
      const fx = 80 + fly() * (WIDE - 160)
      const dx = Math.round((fly() - 0.5) * 60)
      flyers += `<g transform="translate(${T(fx)} ${GROUND - 2})"><g class="ab-fly" style="--dx:${dx}px;animation-delay:${T(fly() * 3.2)}s">` +
        `<ellipse class="ab-wing" cx="-1" cy="-4" rx="5" ry="3" fill="#eef4ff" opacity=".8" stroke="#9fb3d1" stroke-width=".4"/>` +
        '<ellipse cx="-3.5" cy="0" rx="3" ry="1.8" fill="#2a120a"/><circle cx="0" cy="0" r="1.4" fill="#2a120a"/><circle cx="2.4" cy="-.3" r="1.5" fill="#2a120a"/></g></g>'
    }
  }
  const dim = light === 'night' ? '<rect width="1000" height="45" fill="#060a1c" opacity=".5"/>' : light === 'dusk' ? '<rect width="1000" height="45" fill="#3a2030" opacity=".18"/>' : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" preserveAspectRatio="xMidYMax slice">` + style +
    `<path d="M0 ${GROUND}H${WIDE}V${TALL}H0Z" fill="#a07246"/><path d="M0 ${GROUND + 6}Q250 ${GROUND + 4} 500 ${GROUND + 7}T${WIDE} ${GROUND + 6}V${TALL}H0Z" fill="#7a5233"/>` + specks +
    `<path class="ab-sway" d="${grass}" stroke="#5f8f3a" stroke-width="1.5" stroke-linecap="round"/><path d="M0 ${GROUND}H${WIDE}" stroke="#4d7a2e" stroke-width="2"/>` +
    `<g class="ab-march" style="animation-delay:${into(now, cross)}">${file}</g>` + flyers + dim + '</svg>'
  const things = [...new Set(named)].slice(0, 6).join(', ')
  const flying = isWin ? '; winged ants fly up out of the grass' : ''
  return { svg, alt: `A file of ants marching along a strip of grass above the message box, carrying ${things}${flying}` }
}
