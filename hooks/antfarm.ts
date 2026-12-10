// The Ant Farm, with fresh tunnels dug in real time. A
// glass ant farm filling the window: a wooden frame, a strip of air and grass along the top with a little barn and a
// windmill, and below it the soil in bands, sand over loam over dark earth over clay, with pebbles, roots and a buried
// stone or two. This is the still picture: no tunnels and no ants. antfarm/scene.ts digs the tunnels live over it and
// walks the colony through them. Keep SURFACE and the bands in step with the shader.

/** Where the soil starts, in the drawing's own 1600 x 1000. */
export const SURFACE = 236
/** The frame's inner edge. */
export const FRAME = 26

const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const T = (v: number): string => (Math.round(v * 10) / 10).toString()

// The bands' lower edges, gently wavy: sand, loam, dark earth; clay below to the frame.
const BANDS: readonly { color: string; to: number; wave: number; seed: number }[] = [
  { color: '#c9a46c', to: 410, wave: 14, seed: 11 },
  { color: '#a07246', to: 610, wave: 18, seed: 23 },
  { color: '#7a5233', to: 820, wave: 16, seed: 37 },
  { color: '#5f3a26', to: 1000, wave: 0, seed: 41 },
]

function band(top: string, to: number, wave: number, seed: number): { d: string; edge: string } {
  const next = random(seed)
  const pts: string[] = []
  for (let x = 0; x <= 1600; x += 80) pts.push(`${x} ${T(to + (wave === 0 ? 0 : (next() - 0.5) * wave * 2))}`)
  const edge = `M${pts.join('L')}`
  return { d: `${top}L${[...pts].reverse().join('L')}Z`, edge: wave === 0 ? '' : edge }
}

function soil(): string {
  let out = ''
  let top = `M0 ${SURFACE}L1600 ${SURFACE}`
  for (const b of BANDS) {
    const { d, edge } = band(top, b.to, b.wave, b.seed)
    out += `<path d="${d}" fill="${b.color}"/>`
    if (edge !== '') out += `<path d="${edge}" fill="none" stroke="#00000022" stroke-width="3"/>`
    top = edge === '' ? top : edge
  }
  // grains: light and dark specks through every band
  const next = random(1997)
  let light = ''
  let dark = ''
  for (let i = 0; i < 900; i++) {
    const x = T(FRAME + next() * (1600 - 2 * FRAME))
    const y = T(SURFACE + 6 + next() * (1000 - SURFACE - FRAME - 6))
    const r = T(0.8 + next() * 1.8)
    if (next() < 0.5) light += `M${x} ${y}m-${r} 0a${r} ${r} 0 1 0 ${Number(r) * 2} 0a${r} ${r} 0 1 0 -${Number(r) * 2} 0`
    else dark += `M${x} ${y}m-${r} 0a${r} ${r} 0 1 0 ${Number(r) * 2} 0a${r} ${r} 0 1 0 -${Number(r) * 2} 0`
  }
  out += `<path d="${light}" fill="#f2dcae" opacity=".35"/><path d="${dark}" fill="#2a170c" opacity=".3"/>`
  // pebbles: rounded, a highlight on top
  for (let i = 0; i < 46; i++) {
    const x = FRAME + 20 + next() * (1600 - 2 * FRAME - 40)
    const y = SURFACE + 40 + next() * (1000 - SURFACE - FRAME - 60)
    const rx = 4 + next() * 9
    const ry = rx * (0.55 + next() * 0.3)
    const shade = ['#8d8478', '#a39784', '#6e6559', '#b5a58a'][Math.floor(next() * 4)]
    out += `<ellipse cx="${T(x)}" cy="${T(y)}" rx="${T(rx)}" ry="${T(ry)}" fill="${shade}"/><ellipse cx="${T(x - rx * 0.25)}" cy="${T(y - ry * 0.35)}" rx="${T(rx * 0.45)}" ry="${T(ry * 0.3)}" fill="#ffffff" opacity=".25"/>`
  }
  // two buried stones
  out += '<path d="M318 702Q300 668 342 654Q398 640 430 664Q452 690 428 714Q390 734 346 726Q324 720 318 702Z" fill="#7d7468"/><path d="M338 666Q372 652 410 664" fill="none" stroke="#ffffff33" stroke-width="5" stroke-linecap="round"/>'
  out += '<path d="M1188 868Q1172 840 1204 826Q1250 812 1282 832Q1300 856 1278 876Q1244 892 1210 886Q1192 880 1188 868Z" fill="#6f665b"/><path d="M1206 836Q1238 824 1268 834" fill="none" stroke="#ffffff2a" stroke-width="5" stroke-linecap="round"/>'
  // roots from the grass, thin and wandering
  const roots = [[210, 0.6], [520, -0.4], [905, 0.3], [1330, -0.5], [1460, 0.2]] as const
  for (const [x0, lean] of roots) {
    let x = x0
    let y = SURFACE
    let d = `M${x} ${y}`
    for (let s = 0; s < 7; s++) {
      x += lean * 14 + (next() - 0.5) * 22
      y += 14 + next() * 12
      d += `L${T(x)} ${T(y)}`
    }
    out += `<path d="${d}" fill="none" stroke="#3b2414" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`
  }
  return out
}

// The air above: a summer sky with a sun and clouds, hills rolling away with a line of trees, and the farm along the
// surface: a farmhouse with its mailbox and an oak, the windmill, round hay bales, a silo and the barn, the fence, a
// tractor out on the hill, and grass with flowers in it.
function cloud(x: number, y: number, w: number): string {
  const h = w * 0.32
  return `<g fill="#ffffff" opacity=".9"><ellipse cx="${x}" cy="${y}" rx="${T(w * 0.5)}" ry="${T(h * 0.5)}"/><circle cx="${T(x - w * 0.18)}" cy="${T(y - h * 0.35)}" r="${T(h * 0.55)}"/><circle cx="${T(x + w * 0.1)}" cy="${T(y - h * 0.55)}" r="${T(h * 0.7)}"/><circle cx="${T(x + w * 0.3)}" cy="${T(y - h * 0.2)}" r="${T(h * 0.45)}"/></g>` +
    `<ellipse cx="${x}" cy="${T(y + h * 0.22)}" rx="${T(w * 0.46)}" ry="${T(h * 0.2)}" fill="#dbe6ec" opacity=".8"/>`
}
function tree(x: number, base: number, r: number, leaf: string): string {
  return `<path d="M${T(x - r * 0.12)} ${base}L${T(x - r * 0.08)} ${T(base - r * 1.3)}H${T(x + r * 0.08)}L${T(x + r * 0.12)} ${base}Z" fill="#5a3b22"/>` +
    `<g fill="${leaf}"><circle cx="${x}" cy="${T(base - r * 1.75)}" r="${r}"/><circle cx="${T(x - r * 0.7)}" cy="${T(base - r * 1.35)}" r="${T(r * 0.72)}"/><circle cx="${T(x + r * 0.72)}" cy="${T(base - r * 1.4)}" r="${T(r * 0.75)}"/></g>` +
    `<circle cx="${T(x - r * 0.3)}" cy="${T(base - r * 2.05)}" r="${T(r * 0.45)}" fill="#ffffff" opacity=".12"/>`
}
function bale(x: number, r: number): string {
  const y = SURFACE - r
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="#d6ad55"/><circle cx="${x}" cy="${y}" r="${T(r * 0.62)}" fill="none" stroke="#b58a3a" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${T(r * 0.28)}" fill="none" stroke="#b58a3a" stroke-width="2"/>`
}
function above(): string {
  const next = random(77)
  let grass = ''
  for (let x = FRAME; x < 1600 - FRAME; x += 7) {
    const h = 8 + next() * 16
    const lean = (next() - 0.5) * 8
    grass += `M${x} ${SURFACE + 2}Q${T(x + lean * 0.4)} ${T(SURFACE - h * 0.6)} ${T(x + lean)} ${T(SURFACE - h)}`
  }
  let flowers = ''
  for (let i = 0; i < 70; i++) {
    const x = FRAME + 10 + next() * (1600 - 2 * FRAME - 20)
    const y = SURFACE - 6 - next() * 12
    const c = ['#e8483b', '#f4d03f', '#ffffff', '#c86dd7'][Math.floor(next() * 4)]
    flowers += `<circle cx="${T(x)}" cy="${T(y)}" r="${T(1.8 + next() * 1.4)}" fill="${c}"/>`
  }
  // a line of trees along the far hill
  let far = ''
  for (let x = 60; x < 1560; x += 26 + next() * 40) {
    const r = 7 + next() * 7
    far += `<circle cx="${T(x)}" cy="${T(176 - r * 0.6 + Math.sin(x / 210) * 8)}" r="${T(r)}"/>`
  }
  return (
    `<rect width="1600" height="${SURFACE}" fill="url(#af-air)"/>` +
    // the sun, high on the right
    '<circle cx="1390" cy="86" r="58" fill="#fff6d0" opacity=".45"/><circle cx="1390" cy="86" r="30" fill="#fff1b8"/>' +
    cloud(250, 78, 150) + cloud(820, 60, 190) + cloud(1150, 104, 120) + cloud(1530, 66, 110) +
    // two birds
    '<path d="M700 96q7 -6 14 0q7 -6 14 0M742 112q5 -4 10 0q5 -4 10 0" fill="none" stroke="#3d4650" stroke-width="2" stroke-linecap="round"/>' +
    // far hills and their trees, then the near hills
    '<path d="M0 182Q160 140 340 166T720 160T1100 150T1600 168V236H0Z" fill="#a8c4a4"/>' +
    `<g fill="#86a98a" opacity=".9">${far}</g>` +
    '<path d="M0 206Q220 174 470 198T980 190T1400 186T1600 196V236H0Z" fill="#8db86a"/>' +
    // a tractor out on the hill, far right
    '<g transform="translate(1440 193)"><path d="M0 0H18V-9H26V0H32V6H0Z" fill="#c43c2c"/><path d="M18 -9V-15H25V-9" fill="none" stroke="#3d2b22" stroke-width="1.6"/><circle cx="7" cy="7" r="5" fill="#2e2622"/><circle cx="27" cy="9" r="3" fill="#2e2622"/></g>' +
    // the farmhouse, left, with a chimney, windows, a door and a porch
    '<path d="M168 236V176H292V236Z" fill="#f1ebdd"/><path d="M156 180L230 132L304 180Z" fill="#6c7580"/><path d="M262 150V122H276V160Z" fill="#9b4a33"/>' +
    '<path d="M184 194H206V214H184ZM254 194H276V214H254ZM218 140H242V160H218Z" fill="#8fb3c9" stroke="#ffffff" stroke-width="2.5"/>' +
    '<path d="M219 204H241V236H219Z" fill="#7a4b2c"/><path d="M160 200H300V204H160Z" fill="#b8ad98"/><path d="M164 204V236M296 204V236" stroke="#b8ad98" stroke-width="3"/>' +
    // smoke from the chimney
    '<g fill="#ffffff" opacity=".45"><circle cx="270" cy="112" r="6"/><circle cx="280" cy="98" r="8"/><circle cx="294" cy="82" r="10"/></g>' +
    // the mailbox and the oak
    '<path d="M330 236V212" stroke="#6b4a2c" stroke-width="3"/><path d="M322 212V202Q322 196 330 196Q338 196 338 202V212Z" fill="#4c6a8a"/><path d="M338 200V194H344" stroke="#d23b2b" stroke-width="2"/>' +
    tree(420, 236, 34, '#4f7f36') + tree(110, 236, 22, '#5b8b3e') +
    // the windmill, far left of middle
    '<path d="M600 236L612 150H624L636 236Z" fill="#b8562f"/><path d="M606 190H630M603 214H633" stroke="#8e3f22" stroke-width="3"/>' +
    '<g transform="translate(618 146)"><path d="M0 0L-6 -46H6ZM0 0L46 -6V6ZM0 0L6 46H-6ZM0 0L-46 6V-6Z" fill="#efe6d2" stroke="#8e3f22" stroke-width="2"/><circle r="5" fill="#8e3f22"/></g>' +
    // round hay bales
    bale(740, 17) + bale(778, 15) + bale(812, 18) +
    // the silo by the barn
    '<path d="M920 236V150H958V236Z" fill="#cfc7b4"/><path d="M920 150Q939 124 958 150Z" fill="#8a929a"/><path d="M920 172H958M920 196H958M920 220H958" stroke="#b3ab98" stroke-width="2"/>' +
    // the barn, right of middle
    '<path d="M980 236V178L1022 148L1064 178V236Z" fill="#b2372b"/><path d="M972 182L1022 142L1072 182" fill="none" stroke="#efe6d2" stroke-width="6" stroke-linejoin="round"/>' +
    '<path d="M1006 236V196H1038V236Z" fill="#7d241c"/><path d="M1006 196L1038 236M1038 196L1006 236" stroke="#efe6d2" stroke-width="3"/><path d="M1014 166H1030V180H1014Z" fill="#efe6d2"/>' +
    // a fence along the surface
    '<path d="M1090 236V206M1130 236V206M1170 236V206M1210 236V206M1086 214H1214M1086 226H1214" stroke="#d9c7a4" stroke-width="4"/>' +
    // a scatter of bushes on the right
    '<g fill="#4f7f36"><circle cx="1262" cy="228" r="12"/><circle cx="1280" cy="224" r="15"/><circle cx="1298" cy="230" r="10"/><circle cx="1352" cy="228" r="11"/><circle cx="1366" cy="224" r="13"/></g>' +
    tree(1520, 236, 26, '#4a7a33') +
    `<path d="${grass}" fill="none" stroke="#5f8f3a" stroke-width="2.4" stroke-linecap="round"/>` +
    flowers +
    `<path d="M0 ${SURFACE}H1600" stroke="#4d7a2e" stroke-width="5"/>`
  )
}

// The glass: two soft diagonal glints. The frame: wood with screws at the corners.
function glassAndFrame(): string {
  return (
    '<path d="M120 0L330 0L-60 1000L-270 1000Z" fill="#ffffff" opacity=".05"/><path d="M1250 0L1310 0L920 1000L860 1000Z" fill="#ffffff" opacity=".06"/>' +
    `<path d="M0 0H1600V1000H0ZM${FRAME} ${FRAME}V${1000 - FRAME}H${1600 - FRAME}V${FRAME}Z" fill="url(#af-wood)" fill-rule="evenodd"/>` +
    `<path d="M${FRAME} ${FRAME}H${1600 - FRAME}V${1000 - FRAME}H${FRAME}Z" fill="none" stroke="#3a2212" stroke-width="3"/>` +
    [[13, 13], [1587, 13], [13, 987], [1587, 987], [800, 13], [800, 987]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#c9b48a"/><path d="M${(x ?? 0) - 3} ${y}H${(x ?? 0) + 3}" stroke="#6b5434" stroke-width="1.4"/>`).join('')
  )
}

/** The whole picture. */
export function antfarmScene(): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="af-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc3e6"/><stop offset=".7" stop-color="#cfe6ef"/><stop offset="1" stop-color="#eef3e2"/></linearGradient>' +
    '<linearGradient id="af-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a6a3c"/><stop offset=".5" stop-color="#7d5230"/><stop offset="1" stop-color="#94643a"/></linearGradient></defs>' +
    above() + soil() + glassAndFrame() +
    '</svg>'
  )
}
