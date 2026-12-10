// The shop behind the chat: a pink pastry shop's window, seen from the street, its front in painted pink panels.
// Painted pink pilasters stand at either side, a panelled riser with window boxes of roses below the sill, and the striped
// awning hung with little lights above. Through the glass, with its faint reflections: the window display (on the left a
// three-tier cake on a gold stand with a teacup; on the right a cupcake under a glass cloche and a tower of macarons), and
// behind it the shop, softened by the distance: shelves of ribboned boxes, sweet jars and cake stands, and a string of
// bunting. The middle stays quiet, where the words sit.
//
// It fits any window, so the counter is never cut off nor the sides cropped: the room is drawn in points across
// the whole window (wallpaper, awning, wainscot, the counter's top a little above the message box), and the two groups on
// the counter are pinned in boxes of their own at its left and right ends, scaled to fit, standing on the counter.
//
// It answers the session:
// - busy: a piping bag pipes a bead border round each tier in turn, then drops a cherry on top, and starts a fresh cake;
// - waiting (the next word is the person's): the cloche lifts off the cupcake, and a sparkle hangs over it;
// - trouble (a tool failed): the top macaron of the tower wobbles;
// - party (a long job done): sprinkles shower down the whole window.
// The hour (/patisserie clock, day or night): daylight beams by day; by night the room dims and the lamps and the awning's lights glow.
// With motion reduced it rests on a finished picture: the cake decorated, the bag on the counter, the cloche up if waiting.

export type Hour = 'app' | 'day' | 'night'
export type Fall = 'off' | 'gentle' | 'lively'
export type Mood = { hour?: Hour; fall?: Fall; busy: boolean; waitingSince: number; trouble: boolean; party: boolean; now: number }

const W = 1600
const H = 1000
const COUNTER = 880
// Where the counter's top falls, as a share of the window's height: above the message box and the band over it.
const FLOOR = 74
// How much of the window's width each end of the counter takes.
const SIDE = 30
// Below the display: its marble ledge's front to LEDGE, the painted sill to SILL, the panelled riser to the pavement.
const LEDGE = 79
const SILL = 81.5
// How wide each pilaster stands, in points.
const PIL = 64
// The parts of the drawing each end shows: from the lamp down to the counter's top.
const LEFT_BOX = '0 120 520 760'
const RIGHT_BOX = '1100 120 560 760'
// One end of the counter: its part of the drawing, scaled to fit and standing on the counter's top.
const end = (side: 'left' | 'right', body: string): string =>
  `<svg x="${side === 'left' ? 0 : 100 - SIDE}%" y="0" width="${SIDE}%" height="${FLOOR}%" viewBox="${side === 'left' ? LEFT_BOX : RIGHT_BOX}" ` +
  `preserveAspectRatio="${side === 'left' ? 'xMinYMax' : 'xMaxYMax'} meet" overflow="visible">${body}</svg>`
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// A negative delay, so an animation picks up where the clock says it is when the scene is redrawn.
const into = (now: number, period: number, shift = 0): string => `-${((((now / 1000) + shift) % period + period) % period).toFixed(2)}s`

// ---- The room ----
const STRIPE = 56
const AWNING = 70
const SCALLOP = 30
// Wider than any window, so the awning and the counter's veins never run out.
const ROOM = 4000

const defs = (): string =>
  '<defs>' +
  `<pattern id="pt-wall" width="${STRIPE}" height="40" patternUnits="userSpaceOnUse"><rect width="${STRIPE}" height="40" fill="#f8d6e2"/><rect width="${STRIPE / 2}" height="40" fill="#f4c9d8"/><circle cx="${STRIPE * 0.75}" cy="20" r="2.2" fill="#fbe7ee"/></pattern>` +
  '<linearGradient id="pt-marble" x2="0" y2="1"><stop offset="0" stop-color="#fdf3f6"/><stop offset="1" stop-color="#efd3de"/></linearGradient>' +
  '<linearGradient id="pt-gold" x2="0" y2="1"><stop offset="0" stop-color="#f6dd9e"/><stop offset=".5" stop-color="#d3a95c"/><stop offset="1" stop-color="#9c7334"/></linearGradient>' +
  '<linearGradient id="pt-goldside" x2="1"><stop offset="0" stop-color="#a87b3a"/><stop offset=".45" stop-color="#f2d697"/><stop offset="1" stop-color="#a87b3a"/></linearGradient>' +
  '<linearGradient id="pt-fondant" x2="1"><stop offset="0" stop-color="#ea8fb0"/><stop offset=".4" stop-color="#f8bcd0"/><stop offset="1" stop-color="#e687a9"/></linearGradient>' +
  '<linearGradient id="pt-shade" x2="0" y2="1"><stop offset="0" stop-color="#7a2443" stop-opacity=".28"/><stop offset="1" stop-color="#7a2443" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="pt-wains" x2="0" y2="1"><stop offset="0" stop-color="#eeb4c8"/><stop offset="1" stop-color="#e6a2ba"/></linearGradient>' +
  '<pattern id="pt-stile" width="150" height="20" patternUnits="userSpaceOnUse"><rect x="14" width="4" height="20" fill="#f9d3e0" opacity=".75"/><rect x="18" width="2" height="20" fill="#d98aa6" opacity=".55"/></pattern>' +
  '<linearGradient id="pt-paint" x2="1"><stop offset="0" stop-color="#e58fb0"/><stop offset=".5" stop-color="#f2adc5"/><stop offset="1" stop-color="#df85a8"/></linearGradient>' +
  '<linearGradient id="pt-edge-r" x1="1" x2="0"><stop offset="0" stop-color="#7a2443" stop-opacity=".22"/><stop offset=".62" stop-color="#7a2443" stop-opacity=".06"/><stop offset="1" stop-color="#7a2443" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="pt-edge" x2="1"><stop offset="0" stop-color="#7a2443" stop-opacity=".22"/><stop offset=".62" stop-color="#7a2443" stop-opacity=".06"/><stop offset="1" stop-color="#7a2443" stop-opacity="0"/></linearGradient>' +
  `<pattern id="pt-panels" width="${PANEL}" height="400" patternUnits="userSpaceOnUse"><rect x="16" y="6" width="${PANEL - 32}" height="110" rx="4" fill="#d97ba2" stroke="#f6dd9e" stroke-width="1.6"/><rect x="22" y="12" width="${PANEL - 44}" height="98" rx="3" fill="#e894b4"/><rect x="22" y="12" width="${PANEL - 44}" height="4" fill="#fbd3e0" opacity=".7"/></pattern>` +
  SHELF_DEFS +
  '<radialGradient id="pt-lamp"><stop offset="0" stop-color="#ffe2b8" stop-opacity=".45"/><stop offset=".4" stop-color="#ffc9a8" stop-opacity=".16"/><stop offset="1" stop-color="#ffb0c0" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="pt-bulb"><stop offset="0" stop-color="#fff6e0"/><stop offset=".3" stop-color="#ffe0a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffc0d0" stop-opacity="0"/></radialGradient>' +
  // a macaron, centred, its shells in the colour it is given
  '<symbol id="pt-mac" overflow="visible">' +
  '<path d="M-17 -3 Q-17 -14 0 -14 Q17 -14 17 -3 Z" fill="currentColor"/>' +
  '<path d="M-17 -3 Q-17 -14 0 -14 Q17 -14 17 -3 Z" fill="#000" opacity=".06" transform="translate(0 1.5) scale(1 .5)"/>' +
  '<rect x="-15.5" y="-3.5" width="31" height="6" rx="3" fill="#fff4e8"/>' +
  '<path d="M-17 3 Q-17 13 0 13 Q17 13 17 3 Z" fill="currentColor"/>' +
  '<path d="M-17 3 Q-17 13 0 13 Q17 13 17 3 Z" fill="#5a1a30" opacity=".12"/>' +
  '<path d="M-10 -10 Q-2 -13 6 -12" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>' +
  '</symbol>' +
  '</defs>'

const wall = (): string =>
  // the wallpaper; the wainscot below a chair rail, its stiles; all in points, whatever the window
  `<rect width="100%" height="100%" fill="url(#pt-wall)"/>` +
  `<rect y="54%" width="100%" height="${FLOOR - 54}%" fill="url(#pt-wains)"/><rect y="54%" width="100%" height="${FLOOR - 54}%" fill="url(#pt-stile)"/>` +
  `<rect y="54%" width="100%" height="13" fill="#d98aa6" opacity=".7"/><rect y="54%" width="100%" height="10" fill="#fbe3eb"/>`

// Daylight through the shop window, off to the left: two soft beams, breathing slowly, with sugar dust turning in them.
const beams = (now: number): string => {
  const pick = random(7)
  let motes = ''
  for (let k = 0; k < 14; k++) {
    const x = 120 + pick() * 700
    const y = 260 + pick() * 600
    const r = 1.4 + pick() * 1.8
    motes += `<circle class="pt-mote" cx="${T(x)}" cy="${T(y)}" r="${T(r)}" fill="#fff" style="animation-delay:${into(now, 22, k * 3.1)}"/>`
  }
  return `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMin slice"><g class="pt-day"><g class="pt-beam" style="animation-delay:${into(now, 12)}">` +
    '<path d="M0 130 L230 130 L980 1000 L520 1000 Z" fill="#fff" opacity=".13"/>' +
    '<path d="M260 130 L380 130 L1180 1000 L1010 1000 Z" fill="#fff" opacity=".09"/>' +
    `</g>${motes}</g></svg>`
}

// The awning: pink and white stripes, scalloped, with a little light at each scallop's point. By day each light twinkles
// slowly, softly and out of step with its neighbours; after dark they glow (awningGlow).
const awning = (now: number): string => {
  let stripes = ''
  let bulbs = ''
  const n = Math.ceil(ROOM / (SCALLOP * 2))
  for (let k = 0; k < n; k++) {
    const x = k * SCALLOP * 2
    const fill = k % 2 === 0 ? '#e9709c' : '#fff5f8'
    stripes += `<path d="M${x} 0H${x + SCALLOP * 2}V${AWNING}A${SCALLOP} ${SCALLOP} 0 0 1 ${x} ${AWNING}Z" fill="${fill}"/>`
    const bx = x + SCALLOP
    const by = AWNING + SCALLOP + 6
    bulbs += `<path d="M${bx} ${AWNING + SCALLOP - 2}v4" stroke="#7a5a3a" stroke-width="1.5"/><circle cx="${bx}" cy="${by}" r="4.5" fill="#fff3da" stroke="#d9b46a" stroke-width="1"/>` +
      `<circle class="pt-shine" cx="${bx}" cy="${by}" r="11" fill="url(#pt-bulb)" style="animation-duration:${T(5 + ((k * 37) % 7) * 0.5)}s;animation-delay:${into(now, 8, k * 1.37)}"/>`
  }
  return `<path d="M0 ${AWNING + SCALLOP}H${ROOM}V${AWNING + SCALLOP + 30}H0Z" fill="url(#pt-shade)"/>` +
    stripes +
    `<rect width="${ROOM}" height="${AWNING}" fill="url(#pt-shade)" transform="rotate(180 ${ROOM / 2} ${AWNING / 2})" opacity=".7"/>` +
    `<rect width="${ROOM}" height="8" fill="#c44f7b"/>` +
    bulbs
}
const awningGlow = (now: number): string => {
  let glows = ''
  const n = Math.ceil(ROOM / (SCALLOP * 2))
  for (let k = 0; k < n; k++) glows += `<circle class="pt-twinkle" cx="${k * SCALLOP * 2 + SCALLOP}" cy="${AWNING + SCALLOP + 6}" r="18" fill="url(#pt-bulb)" style="animation-delay:${into(now, 4.2, k * 0.73)}"/>`
  return glows
}

// The shop's name on a gold-edged plaque under the awning.
const plaque = (): string =>
  `<svg x="50%" y="${AWNING + SCALLOP + 50}" overflow="visible">` +
  '<path d="M0 -24V-46" stroke="#b58a46" stroke-width="2"/>' +
  '<ellipse rx="132" ry="36" fill="url(#pt-gold)"/><ellipse rx="125" ry="30" fill="#fff6f9"/><ellipse rx="119" ry="25" fill="none" stroke="#e9a3bc" stroke-width="1.5"/>' +
  '<text y="10" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-style="italic" font-size="30" fill="#c4416f" letter-spacing="1">P\u00e2tisserie</text>' +
  '</svg>'

// A pendant lamp hanging from the awning, and the pool of light it throws after dark.
const lamp = (x: number): string =>
  `<path d="M${x} -3000V292" stroke="#9c7334" stroke-width="2"/>` +
  `<path d="M${x - 46} 330Q${x - 46} 292 ${x} 290Q${x + 46} 292 ${x + 46} 330Z" fill="url(#pt-gold)"/>` +
  `<path d="M${x - 46} 330H${x + 46}" stroke="#f6dd9e" stroke-width="2"/>` +
  `<ellipse cx="${x}" cy="333" rx="14" ry="5" fill="#fff3da"/>`
const lampGlow = (x: number): string =>
  `<ellipse cx="${x}" cy="520" rx="260" ry="330" fill="url(#pt-lamp)"/><circle cx="${x}" cy="336" r="34" fill="url(#pt-bulb)"/>`

// ---- The left of the counter: the cake ----
const CAKE_X = 250
type Tier = { x: number; w: number; top: number; h: number; ry: number }
const TIERS: readonly Tier[] = [
  { x: 130, w: 240, top: 600, h: 104, ry: 14 },
  { x: 160, w: 180, top: 515, h: 85, ry: 11 },
  { x: 192, w: 116, top: 440, h: 75, ry: 8 },
]
// A bead border along the front edge of a tier's top, left to right.
const beadPath = (t: Tier): string => {
  const y = t.top + t.ry - 2
  let d = `M${t.x + 2} ${y}`
  const n = Math.round((t.w - 4) / 14)
  const step = (t.w - 4) / n
  for (let k = 0; k < n; k++) d += `q${T(step / 2)} -9 ${T(step)} 0`
  return d
}
const cake = (busy: boolean, now: number): string => {
  const style = busy ? ` style="animation-delay:${into(now, PIPE)}"` : ''
  let tiers = ''
  TIERS.forEach((t, k) => {
    // swags of icing round each tier's side, and dots where they meet
    let swags = ''
    const n = 4 + (2 - k)
    for (let j = 0; j < n; j++) {
      const a = t.x + (t.w * j) / n
      const b = t.x + (t.w * (j + 1)) / n
      swags += `<path d="M${T(a)} ${t.top + t.ry + 10}Q${T((a + b) / 2)} ${t.top + t.ry + 34} ${T(b)} ${t.top + t.ry + 10}" stroke="#fff4f7" stroke-width="2.4" fill="none" opacity=".9"/><circle cx="${T(a)}" cy="${t.top + t.ry + 10}" r="3.4" fill="#fff4f7"/>`
    }
    tiers += `<rect x="${t.x}" y="${t.top}" width="${t.w}" height="${t.h}" fill="url(#pt-fondant)"/>` +
      `<ellipse cx="${CAKE_X}" cy="${t.top + t.h}" rx="${t.w / 2}" ry="${t.ry}" fill="#e47fa3"/>` +
      `<rect x="${t.x}" y="${t.top}" width="${t.w}" height="${t.h}" fill="url(#pt-fondant)"/>` +
      `<ellipse cx="${CAKE_X}" cy="${t.top}" rx="${t.w / 2}" ry="${t.ry}" fill="#fbd3e0"/>` + swags +
      `<path class="pt-border pt-b${k}"${style} d="${beadPath(t)}" pathLength="100" stroke="#fffaf3" stroke-width="7" stroke-linecap="round" fill="none"/>` +
      `<path class="pt-border pt-b${k}"${style} d="${beadPath(t)}" pathLength="100" stroke="#e9a0b9" stroke-width="1.4" stroke-linecap="round" fill="none" transform="translate(0 2.5)" opacity=".6"/>`
  })
  // the bottom tier sits on a piped base, always there
  const base = TIERS[0]!
  let baseBeads = ''
  for (let x = base.x + 6; x <= base.x + base.w - 6; x += 12) baseBeads += `<circle cx="${x}" cy="${base.top + base.h + 4}" r="5.5" fill="#fffaf3"/>`
  const stand = `<ellipse cx="${CAKE_X}" cy="${COUNTER - 2}" rx="62" ry="9" fill="url(#pt-goldside)"/>` +
    `<path d="M${CAKE_X - 12} ${COUNTER - 4}L${CAKE_X - 9} 722H${CAKE_X + 9}L${CAKE_X + 12} ${COUNTER - 4}Z" fill="url(#pt-goldside)"/>` +
    `<ellipse cx="${CAKE_X}" cy="718" rx="152" ry="15" fill="url(#pt-goldside)"/><ellipse cx="${CAKE_X}" cy="714" rx="146" ry="11" fill="#fff8fa"/>`
  const cherry = `<g class="pt-cherry"><path d="M${CAKE_X} 424Q${CAKE_X + 4} 404 ${CAKE_X + 16} 398" stroke="#5f7d36" stroke-width="2.4" fill="none"/>` +
    `<circle cx="${CAKE_X}" cy="430" r="11" fill="#d2304e"/><circle cx="${CAKE_X - 4}" cy="426" r="3.4" fill="#fff" opacity=".7"/></g>`
  const shadow = `<ellipse cx="${CAKE_X + 18}" cy="${COUNTER + 6}" rx="120" ry="10" fill="#7a2443" opacity=".14"/>`
  return shadow + stand + tiers + baseBeads + cherry.replace('class="pt-cherry"', `class="pt-cherry"${style}`)
}

// The piping bag: its tip at the origin, leaning to the left as a right hand holds it.
const BAG = '<g transform="rotate(28)">' +
  '<path d="M0 0L-19 -78Q-6 -86 19 -80Z" fill="#fffafc" stroke="#e7a9bf" stroke-width="1.6"/>' +
  '<path d="M-14 -58L13 -60" stroke="#f2c4d3" stroke-width="2"/>' +
  '<path d="M-19 -78Q-6 -86 19 -80L23 -92Q-2 -100 -21 -90Z" fill="#f6b8cc"/>' +
  '<path d="M-3 -12L3 -12L1.6 -1H-1.6Z" fill="#c9c3c6"/>' +
  '<path d="M-6 -70Q-4 -40 -1 -14" stroke="#fff" stroke-width="3" opacity=".7" fill="none"/>' +
  '</g>'
// How long one cake takes to pipe, in seconds.
const PIPE = 24
const bag = (busy: boolean, now: number): string =>
  busy
    ? `<g class="pt-pipe" style="animation-delay:${into(now, PIPE)}"><g class="pt-squeeze">${BAG}</g></g>`
    // at rest: lying on the counter beside the cake
    : `<g transform="translate(372 ${COUNTER - 8}) rotate(-62)">${BAG}</g>`

// A teacup on its saucer, its tea steaming.
const teacup = (now: number): string => {
  const x = 436
  let steam = ''
  for (let k = 0; k < 3; k++) {
    steam += `<path class="pt-steam" d="M${x - 10 + k * 10} 830q-8 -14 0 -28t0 -28" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none" style="animation-delay:${into(now, 6, k * 2)}"/>`
  }
  return `<ellipse cx="${x}" cy="${COUNTER - 3}" rx="44" ry="7" fill="#fff8fa" stroke="#e9a3bc" stroke-width="1.5"/>` +
    `<path d="M${x + 22} 846q18 -2 16 12t-18 10" stroke="#fff8fa" stroke-width="5" fill="none"/>` +
    `<path d="M${x - 27} 838H${x + 27}Q${x + 25} 872 ${x} 874Q${x - 25} 872 ${x - 27} 838Z" fill="#fff8fa" stroke="#e9a3bc" stroke-width="1.5"/>` +
    `<ellipse cx="${x}" cy="838" rx="27" ry="5" fill="#b77a52"/>` +
    `<path d="M${x - 20} 852Q${x} 860 ${x + 20} 852" stroke="#f08fb2" stroke-width="2.4" fill="none"/>` +
    steam
}

// ---- The right of the counter: the cloche and the macarons ----
const CLOCHE_X = 1180
const cupcake = (): string => {
  const x = CLOCHE_X
  let pleats = ''
  for (let k = 0; k < 6; k++) pleats += `<path d="M${x - 20 + k * 8} 840L${x - 16 + k * 6.4} 870" stroke="#d65d8a" stroke-width="1.6"/>`
  const pick = random(31)
  let sprinkles = ''
  const COLS = ['#fff', '#7fc6e8', '#f6d55c', '#9ad06b', '#c79be6']
  for (let k = 0; k < 9; k++) {
    sprinkles += `<rect x="${T(x - 18 + pick() * 36)}" y="${T(806 + pick() * 26)}" width="2.4" height="6" rx="1.2" fill="${COLS[k % COLS.length]}" transform="rotate(${T(pick() * 180)} ${T(x)} 820)"/>`
  }
  return `<ellipse cx="${x}" cy="${COUNTER - 3}" rx="64" ry="8" fill="url(#pt-goldside)"/><ellipse cx="${x}" cy="${COUNTER - 6}" rx="58" ry="5" fill="#fff8fa"/>` +
    `<path d="M${x - 24} 838H${x + 24}L${x + 18} 872H${x - 18}Z" fill="#f08fb2"/>${pleats}` +
    `<ellipse cx="${x}" cy="836" rx="30" ry="10" fill="#fde3ec"/>` +
    `<ellipse cx="${x}" cy="824" rx="25" ry="10" fill="#fbd0df"/>` +
    `<ellipse cx="${x}" cy="811" rx="18" ry="9" fill="#fde3ec"/>` +
    `<path d="M${x - 8} 803Q${x} 788 ${x + 6} 800Z" fill="#fbd0df"/>${sprinkles}` +
    `<circle cx="${x + 2}" cy="792" r="7" fill="#d2304e"/><circle cx="${x}" cy="790" r="2.2" fill="#fff" opacity=".7"/>`
}
const cloche = (lifted: boolean, fresh: boolean): string => {
  const x = CLOCHE_X
  const dome = `<path d="M${x - 58} ${COUNTER - 6}Q${x - 60} 752 ${x} 748Q${x + 60} 752 ${x + 58} ${COUNTER - 6}Z" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>` +
    `<path d="M${x - 40} 846Q${x - 44} 784 ${x - 12} 766" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".5"/>` +
    `<circle cx="${x}" cy="742" r="8" fill="url(#pt-gold)"/>`
  // lifted, it hangs above the cupcake (the rest it settles to); a fresh lift rises to it
  return lifted
    ? `<g transform="translate(0 -96)"><g${fresh ? ' class="pt-lift"' : ''}>${dome}</g></g>` +
      `<g class="pt-sparkle"><path d="M${x} 760l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3Z" fill="#fff6c8"/><path d="M${x + 26} 774l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff6c8"/></g>`
    : dome
}
const MAC_COLS = ['#f4a3bf', '#b9d9a0', '#cdb6e6', '#f6e3a1', '#e5658f', '#f7eedd', '#a9d4e8']
const tower = (trouble: boolean, now: number): string => {
  const cx = 1410
  let macs = ''
  let top = ''
  const pick = random(53)
  const ROWS = 7
  for (let r = 0; r < ROWS; r++) {
    const n = ROWS - r
    const y = COUNTER - 22 - r * 25
    for (let j = 0; j < n; j++) {
      const x = cx + (j - (n - 1) / 2) * 33
      const use = `<use href="#pt-mac" x="${T(x)}" y="${y}" style="color:${MAC_COLS[Math.floor(pick() * MAC_COLS.length)]}"/>`
      if (r === ROWS - 1) top = use
      else macs += use
    }
  }
  const topY = COUNTER - 22 - (ROWS - 1) * 25
  const wobble = trouble ? ` class="pt-wobble" style="transform-origin:${cx}px ${topY + 13}px;animation-delay:${into(now, 1.6)}"` : ''
  return `<ellipse cx="${cx + 14}" cy="${COUNTER + 6}" rx="130" ry="10" fill="#7a2443" opacity=".14"/>` +
    `<ellipse cx="${cx}" cy="${COUNTER - 3}" rx="134" ry="9" fill="url(#pt-goldside)"/><ellipse cx="${cx}" cy="${COUNTER - 6}" rx="128" ry="5" fill="#fff8fa"/>` +
    macs + `<g${wobble}>${top}</g>`
}

// ---- The counter, marble with a gold edge ----
const counter = (): string => {
  const pick = random(91)
  let veins = ''
  for (let k = 0; k < 30; k++) {
    const x = pick() * ROOM
    veins += `<path d="M${T(x)} ${T(10 + pick() * 30)}q${T(40 + pick() * 60)} ${T(20 + pick() * 30)} ${T(120 + pick() * 140)} ${T(60 + pick() * 60)}" stroke="#d9a9bb" stroke-width="${T(0.8 + pick() * 1.4)}" fill="none" opacity=".55"/>`
  }
  return `<rect y="${FLOOR}%" width="100%" height="${LEDGE - FLOOR}%" fill="url(#pt-marble)"/>` +
    `<svg y="${FLOOR}%" width="100%" height="${LEDGE - FLOOR}%">${veins}</svg>` +
    `<rect y="${LEDGE - 1.2}%" width="100%" height="1.2%" fill="#e6b9c9"/>` +
    `<rect y="${FLOOR}%" width="100%" height="6" fill="url(#pt-gold)"/><rect y="${FLOOR}%" width="100%" height="16" fill="#7a2443" opacity=".07"/>`
}


// ---- Behind the display: the shop, softened by the distance ----
// Things on the back shelves, each standing on its foot at 0 and about 60 wide.
const SHELF_DEFS =
  // a pastry box tied with ribbon
  '<symbol id="pt-box" overflow="visible"><rect x="-26" y="-34" width="52" height="34" rx="2" fill="#fff5f8" stroke="#e9a3bc" stroke-width="1.4"/>' +
  '<rect x="-26" y="-34" width="52" height="7" fill="#f4c9d8"/><path d="M-3 -34V0M3 -34V0" stroke="#e5658f" stroke-width="2.4"/>' +
  '<path d="M0 -36q-12 -10 -14 -2t14 2q12 -10 14 -2t-14 2" fill="none" stroke="#e5658f" stroke-width="2.4"/></symbol>' +
  // a sweet jar of pink and white bonbons
  '<symbol id="pt-jar" overflow="visible"><rect x="-17" y="-50" width="34" height="50" rx="9" fill="#fff" fill-opacity=".35" stroke="#e7c6d3" stroke-width="1.6"/>' +
  '<circle cx="-8" cy="-9" r="6" fill="#f4a3bf"/><circle cx="5" cy="-8" r="6" fill="#fff8fa"/><circle cx="-2" cy="-19" r="6" fill="#e5658f"/><circle cx="9" cy="-20" r="5.5" fill="#f8bcd0"/><circle cx="-9" cy="-28" r="5.5" fill="#fff8fa"/><circle cx="3" cy="-30" r="6" fill="#f4a3bf"/>' +
  '<rect x="-13" y="-58" width="26" height="9" rx="3" fill="url(#pt-gold)"/><path d="M-10 -44v26" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></symbol>' +
  // a little cake on a stand under a glass dome
  '<symbol id="pt-stand" overflow="visible"><path d="M-4 0L-3 -14H3L4 0Z" fill="url(#pt-goldside)"/><ellipse cy="-15" rx="26" ry="4" fill="url(#pt-goldside)"/>' +
  '<rect x="-16" y="-36" width="32" height="20" fill="#f8bcd0"/><ellipse cy="-36" rx="16" ry="3.4" fill="#fde3ec"/><circle cy="-42" r="4" fill="#d2304e"/>' +
  '<path d="M-23 -16Q-24 -62 0 -63Q24 -62 23 -16" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/><circle cy="-66" r="3.4" fill="url(#pt-gold)"/></symbol>' +
  // a stack of round tins
  '<symbol id="pt-tins" overflow="visible"><rect x="-22" y="-22" width="44" height="22" rx="3" fill="#f08fb2"/><rect x="-22" y="-22" width="44" height="5" fill="#e5658f"/>' +
  '<rect x="-18" y="-40" width="36" height="18" rx="3" fill="#cdb6e6"/><rect x="-18" y="-40" width="36" height="4" fill="#b59ad6"/><circle cy="-11" r="5" fill="#fff5f8"/></symbol>' +
  // a vase of roses
  '<symbol id="pt-vase" overflow="visible"><path d="M-10 0Q-16 -14 -8 -26H8Q16 -14 10 0Z" fill="#fff8fa" stroke="#e9a3bc" stroke-width="1.2"/>' +
  '<path d="M-4 -26l-8 -16M0 -26v-22M4 -26l9 -15" stroke="#7a9a52" stroke-width="2"/>' +
  '<circle cx="-12" cy="-44" r="7" fill="#e5658f"/><circle cx="0" cy="-51" r="7.5" fill="#f4a3bf"/><circle cx="13" cy="-43" r="7" fill="#fff5f8"/><circle cx="-12" cy="-44" r="3" fill="#c94b78"/><circle cx="0" cy="-51" r="3" fill="#e5658f"/></symbol>'
const SHELF_ITEMS = ['pt-box', 'pt-jar', 'pt-stand', 'pt-vase', 'pt-tins', 'pt-jar', 'pt-box', 'pt-stand']
const shelves = (): string => {
  const pick = random(404)
  let out = ''
  for (const [y, seed] of [[31, 0], [46, 3]] as const) {
    // the board, its lip, its shadow on the wall; brackets beneath
    out += `<rect y="${y}%" width="100%" height="16" fill="#7a2443" opacity=".08" transform="translate(0 8)"/>` +
      `<rect y="${y}%" width="100%" height="9" fill="#f6cddb"/><rect y="${y}%" width="100%" height="2.5" fill="#fff5f8"/>`
    for (let x = 4; x < 100; x += 6.5) {
      const kind = SHELF_ITEMS[(Math.round(x * 7) + seed) % SHELF_ITEMS.length] ?? 'pt-box'
      const s = (0.8 + pick() * 0.35).toFixed(2)
      out += `<svg x="${T(x)}%" y="${y}%" overflow="visible"><use href="#${kind}" transform="scale(${s})"/>` +
        (Math.round(x * 10) % 3 === 0 ? '<path d="M-14 9v10h10" stroke="#e7b7c8" stroke-width="3" fill="none"/>' : '') + '</svg>'
    }
  }
  return out
}
// A string of bunting across the shop, sagging between its pins.
const bunting = (): string => {
  const SPAN = 260
  const COLS = ['#e9709c', '#fff5f8', '#f6dd9e', '#f4a3bf']
  let out = ''
  for (let x = -SPAN / 2, k = 0; x < ROOM; x += SPAN) {
    const y0 = 128
    out += `<path d="M${x} ${y0}Q${x + SPAN / 2} ${y0 + 44} ${x + SPAN} ${y0}" stroke="#c9a06a" stroke-width="1.4" fill="none"/>`
    for (let j = 1; j < 8; j++, k++) {
      const t = j / 8
      const px = x + SPAN * t
      const py = y0 + 44 * 2 * t * (1 - t)
      out += `<path d="M${T(px - 10)} ${T(py)}L${T(px + 10)} ${T(py)}L${T(px)} ${T(py + 22)}Z" fill="${COLS[k % COLS.length]}" stroke="#e7a9bf" stroke-width=".8"/>`
    }
  }
  return out
}
// The distance: a pale haze over the back of the shop, so the display stands forward and the words read.
const haze = (): string => `<rect width="100%" height="${FLOOR}%" fill="#fbe7ee" opacity=".42"/>`

// ---- The window glass: faint reflections of the street, a shadow where it meets the frame ----
const glassPane = (): string =>
  `<svg width="100%" height="${LEDGE}%" viewBox="0 0 1600 1000" preserveAspectRatio="none">` +
  '<path d="M180 0H330L40 1000H-110Z" fill="#fff" opacity=".10"/><path d="M380 0H430L140 1000H90Z" fill="#fff" opacity=".07"/>' +
  '<path d="M1180 0H1360L1070 1000H890Z" fill="#fff" opacity=".07"/><path d="M1420 0H1460L1170 1000H1130Z" fill="#fff" opacity=".08"/></svg>' +
  `<rect width="${PIL + 40}" height="${LEDGE}%" fill="url(#pt-edge)"/>` +
  `<svg x="100%" overflow="visible"><rect x="${-PIL - 40}" width="${PIL + 40}" height="${LEDGE}%" fill="url(#pt-edge-r)"/></svg>`

// ---- The shopfront: pink painted pilasters, the sill, the panelled riser, window boxes of roses ----
const pilaster = (): string =>
  `<rect width="${PIL}" height="100%" fill="url(#pt-paint)"/>` +
  `<rect x="${PIL - 5}" width="5" height="100%" fill="#b9577f" opacity=".5"/><rect x="3" width="3" height="100%" fill="#ffd9e6" opacity=".7"/>` +
  // two long recessed panels, gold-lined
  `<rect x="13" y="16%" width="${PIL - 26}" height="27%" rx="3" fill="#d4729a" stroke="#f6dd9e" stroke-width="1.4"/><rect x="17" y="17%" width="${PIL - 34}" height="25%" rx="2" fill="none" stroke="#f6b6cb" stroke-width="1"/>` +
  `<rect x="13" y="48%" width="${PIL - 26}" height="27%" rx="3" fill="#d4729a" stroke="#f6dd9e" stroke-width="1.4"/><rect x="17" y="49%" width="${PIL - 34}" height="25%" rx="2" fill="none" stroke="#f6b6cb" stroke-width="1"/>` +
  // a gold rosette between them, and a capital under the awning
  `<svg x="${PIL / 2}" y="45.5%" overflow="visible"><circle r="9" fill="url(#pt-gold)"/><circle r="4" fill="#fff3da"/></svg>` +
  `<rect y="${AWNING + SCALLOP + 2}" width="${PIL}" height="14" fill="url(#pt-gold)"/><rect y="${AWNING + SCALLOP + 16}" width="${PIL}" height="5" fill="#b9577f" opacity=".5"/>`
const PANEL = 210
const shopfront = (): string =>
  // the sill: a cream ledge with a gold nosing and its shadow
  `<rect y="${LEDGE}%" width="100%" height="${SILL - LEDGE}%" fill="#fbeef3"/><rect y="${LEDGE}%" width="100%" height="3" fill="url(#pt-gold)"/>` +
  `<rect y="${SILL}%" width="100%" height="10" fill="#7a2443" opacity=".18"/>` +
  // the riser, painted pink and panelled
  `<rect y="${SILL}%" width="100%" height="${100 - SILL}%" fill="url(#pt-paint)"/>` +
  `<svg y="${SILL}%" width="100%" height="${100 - SILL}%"><rect y="10" width="100%" height="100%" fill="url(#pt-panels)"/></svg>` +
  pilaster() + `<svg x="100%" overflow="visible"><g transform="translate(${-PIL} 0)">${pilaster()}</g></svg>`
// A window box of roses hanging under the sill at either end.
const roses = (seed: number): string => {
  const pick = random(seed)
  const COLS = ['#e5658f', '#f4a3bf', '#fff5f8', '#f8bcd0', '#d94c7e']
  let leaves = ''
  let blooms = ''
  for (let k = 0; k < 22; k++) {
    const x = 16 + pick() * 268
    const y = 4 + pick() * 30
    leaves += `<ellipse cx="${T(x)}" cy="${T(y + 8)}" rx="14" ry="7" fill="${k % 2 === 0 ? '#6f9a4e' : '#88b062'}" transform="rotate(${T(pick() * 60 - 30)} ${T(x)} ${T(y + 8)})"/>`
    const c = COLS[k % COLS.length] ?? '#e5658f'
    const r = 10 + pick() * 5
    blooms += `<circle cx="${T(x)}" cy="${T(y)}" r="${T(r)}" fill="${c}"/><path d="M${T(x - r * 0.45)} ${T(y)}a${T(r * 0.45)} ${T(r * 0.45)} 0 1 1 ${T(r * 0.7)} ${T(r * 0.25)}M${T(x - r * 0.7)} ${T(y + r * 0.2)}a${T(r * 0.7)} ${T(r * 0.7)} 0 0 0 ${T(r * 1.3)} 0" stroke="#000" stroke-opacity=".14" stroke-width="1.4" fill="none"/>`
  }
  return `<g transform="translate(0 -20)">${leaves}${blooms}</g>` +
    '<rect y="22" width="300" height="46" rx="4" fill="#fff5f8" stroke="#e9a3bc" stroke-width="2"/><rect y="30" width="300" height="5" fill="url(#pt-gold)"/>' +
    '<path d="M20 68v12M280 68v12" stroke="#c9a06a" stroke-width="4"/>'
}
const windowBoxes = (): string =>
  `<svg x="${PIL}" y="${SILL}%" width="21%" height="${100 - SILL}%" viewBox="0 -40 300 130" preserveAspectRatio="xMinYMin meet" overflow="visible">${roses(61)}</svg>` +
  `<svg x="100%" overflow="visible"><g transform="translate(${-PIL} 0)"><svg x="-21%" y="${SILL}%" width="21%" height="${100 - SILL}%" viewBox="0 -40 300 130" preserveAspectRatio="xMaxYMin meet" overflow="visible">${roses(83)}</svg></g></svg>`

// ---- A party: sprinkles showering down the whole window ----
// gentle (the default): fewer, drifting down slowly; lively: the full shower
const sprinkles = (now: number, fall: Fall): string => {
  const pick = random(17)
  const COLS = ['#ff7eb0', '#fff', '#7fc6e8', '#f6d55c', '#9ad06b', '#c79be6', '#ff9a76']
  const isGentle = fall === 'gentle'
  let out = ''
  for (let k = 0; k < (isGentle ? 50 : 90); k++) {
    const x = pick() * W
    const dur = (3.2 + pick() * 2.4) * (isGentle ? 2.6 : 1)
    const spin = pick() < 0.5 ? 'pt-fall pt-cw' : 'pt-fall pt-ccw'
    out += `<svg x="${T((x / W) * 100)}%" overflow="visible"><use href="#pt-sp" class="${spin}" fill="${COLS[k % COLS.length]}" ` +
      `style="animation-duration:${T(dur)}s;animation-delay:-${T(pick() * dur)}s"/></svg>`
  }
  return `<defs><rect id="pt-sp" x="-1.8" y="-6" width="3.6" height="12" rx="1.8"/></defs><g>${out}</g>`
}

// ---- Motion, and the hour from the app's mode ----
// The hour: the app's mode by default, or held at day or night from the settings.
const NIGHT = '.pt-day{display:none}.pt-glow{opacity:1}.pt-dim{opacity:.45}'
const hourRules = (hour: Hour): string => hour === 'night' ? NIGHT : hour === 'day' ? '' : `@media (prefers-color-scheme: dark){${NIGHT}}`
const STYLE = '<style>' +
  '.pt-glow{opacity:0}.pt-dim{opacity:0}' + 'HOUR' +
  '.pt-beam{animation:pt-breathe 12s ease-in-out infinite alternate}@keyframes pt-breathe{from{opacity:.75}to{opacity:1}}' +
  '.pt-mote{animation:pt-drift 22s linear infinite}@keyframes pt-drift{0%{transform:translate(0,0);opacity:0}15%{opacity:.7}85%{opacity:.7}100%{transform:translate(60px,-160px);opacity:0}}' +
  '.pt-shine{animation-name:pt-shine;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes pt-shine{from{opacity:.1}to{opacity:.95}}' +
  '.pt-twinkle{animation:pt-twinkle 4.2s ease-in-out infinite alternate}@keyframes pt-twinkle{from{opacity:.7}to{opacity:1}}' +
  '.pt-steam{animation:pt-steam 6s ease-in-out infinite;opacity:0}@keyframes pt-steam{0%{transform:translate(0,8px);opacity:0}30%{opacity:.55}100%{transform:translate(4px,-26px);opacity:0}}' +
  // the piping: the bag runs each tier's border left to right, then drops the cherry; borders draw as it goes
  `.pt-pipe{animation:pt-pipe ${PIPE}s linear infinite}` +
  '@keyframes pt-pipe{' +
  '0%{transform:translate(132px,604px)}24%{transform:translate(368px,604px)}' +
  '25%{transform:translate(162px,519px)}49%{transform:translate(338px,519px)}' +
  '50%{transform:translate(194px,442px)}72%{transform:translate(306px,442px)}' +
  '78%{transform:translate(254px,392px)}82%{transform:translate(254px,392px)}' +
  '92%{transform:translate(430px,520px)}100%{transform:translate(132px,604px)}}' +
  '.pt-squeeze{animation:pt-squeeze .5s ease-in-out infinite alternate}@keyframes pt-squeeze{to{transform:translate(0,-5px)}}' +
  '.pt-busy .pt-border{stroke-dasharray:100 100;animation-duration:' + PIPE + 's;animation-timing-function:linear;animation-iteration-count:infinite}' +
  '.pt-busy .pt-b0{animation-name:pt-b0}.pt-busy .pt-b1{animation-name:pt-b1}.pt-busy .pt-b2{animation-name:pt-b2}' +
  '@keyframes pt-b0{0%{stroke-dashoffset:100;opacity:1}24%{stroke-dashoffset:0}95%{stroke-dashoffset:0;opacity:1}99.9%{stroke-dashoffset:0;opacity:0}}' +
  '@keyframes pt-b1{0%,25%{stroke-dashoffset:100;opacity:1}49%{stroke-dashoffset:0}95%{stroke-dashoffset:0;opacity:1}99.9%{stroke-dashoffset:0;opacity:0}}' +
  '@keyframes pt-b2{0%,50%{stroke-dashoffset:100;opacity:1}72%{stroke-dashoffset:0}95%{stroke-dashoffset:0;opacity:1}99.9%{stroke-dashoffset:0;opacity:0}}' +
  `.pt-busy .pt-cherry{animation:pt-cherry ${PIPE}s linear infinite}` +
  '@keyframes pt-cherry{0%,79%{transform:translate(0,-40px);opacity:0}80%{transform:translate(0,-40px);opacity:1}83%{transform:translate(0,0)}95%{opacity:1}99.9%{opacity:0}}' +
  '.pt-lift{animation:pt-lift 1.4s ease-out}@keyframes pt-lift{from{transform:translate(0,96px)}to{transform:translate(0,0)}}' +
  '.pt-sparkle{animation:pt-sparkle 3s ease-in-out infinite alternate}@keyframes pt-sparkle{from{opacity:.45}to{opacity:1}}' +
  '.pt-wobble{animation:pt-wobble 1.6s ease-in-out infinite}@keyframes pt-wobble{0%,100%{transform:rotate(0)}30%{transform:rotate(-9deg)}60%{transform:rotate(7deg)}}' +
  '.pt-fall{animation-timing-function:linear;animation-iteration-count:infinite}.pt-cw{animation-name:pt-fall-cw}.pt-ccw{animation-name:pt-fall-ccw}@keyframes pt-fall-cw{from{transform:translate(0,-30px) rotate(0)}to{transform:translate(0,2400px) rotate(900deg)}}@keyframes pt-fall-ccw{from{transform:translate(0,-30px) rotate(0)}to{transform:translate(0,2400px) rotate(-900deg)}}' +
  '</style>'

export function shopWindow(mood: Mood): { svg: string; alt: string } {
  const { now } = mood
  const waiting = mood.waitingSince > 0
  const fresh = waiting && now - mood.waitingSince < 1500
  const left = `${lamp(CAKE_X)}<g class="${mood.busy ? 'pt-busy' : ''}">${cake(mood.busy, now)}</g>${teacup(now)}${bag(mood.busy, now)}`
  const right = `${lamp(1410)}${cupcake()}${tower(mood.trouble, now)}${cloche(waiting, fresh)}`
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">' +
    STYLE.replace('HOUR', hourRules(mood.hour ?? 'app')) + defs() +
    wall() + shelves() + bunting() + haze() + beams(now) + counter() +
    end('left', left) + end('right', right) +
    glassPane() + shopfront() + windowBoxes() +
    awning(now) + plaque() +
    // night: the room dims, and the lights shine on over it
    '<rect class="pt-dim" width="100%" height="100%" fill="#2a0f1c"/>' +
    `<g class="pt-glow">${end('left', lampGlow(CAKE_X))}${end('right', lampGlow(1410))}${awningGlow(now)}</g>` +
    (mood.party && mood.fall !== 'off' ? sprinkles(now, mood.fall ?? 'gentle') : '') +
    '</svg>'
  const doing = [
    mood.busy ? 'a piping bag piping a border round the cake' : '',
    waiting ? 'the cloche lifted off the cupcake' : '',
    mood.trouble ? 'the top macaron wobbling' : '',
    mood.party ? 'sprinkles showering down' : '',
  ].filter(Boolean).join(', ')
  return {
    svg,
    alt: `A pink pastry shop window seen from the street, between pink pilasters with window boxes of roses, under a striped awning; behind the glass, shelves of boxes and sweet jars, and on display a three-tier cake on a gold stand, a teacup, a cupcake under a glass cloche and a tower of macarons on a marble counter${doing === '' ? '' : `; ${doing}`}`,
  }
}
