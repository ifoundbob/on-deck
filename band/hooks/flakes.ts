// Every layer is one group that slides down by its own height, drawn twice, so the fall never shows a seam.
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

function layer(name: string, wide: number, tall: number, count: number, sizes: readonly [number, number], seed: number): string {
  const next = random(seed)
  let dots = ''
  for (let at = 0; at < count; at += 1) {
    const size = sizes[0] + next() * (sizes[1] - sizes[0])
    const [x, y] = [Math.round(next() * wide), Math.round(next() * tall)]
    // A round dot, as a line of no length.
    dots += `<path d="M${x} ${y}h0M${x} ${y - tall}h0" stroke-width="${(size * 2).toFixed(1)}"/>`
  }

  return `<g class="${name}">${dots}</g>`
}

/** Snow over a whole theme, to go inside its drawing. Dimmer where the chat's words are. */
export const snowfall = (): string =>
  '<svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
  '<style>.sn-a{animation:sn-fall 44s linear infinite}.sn-b{animation:sn-fall 29s linear infinite}.sn-c{animation:sn-fall 19s linear infinite}' +
  '@keyframes sn-fall{from{transform:translate(0,0)}50%{transform:translate(22px,500px)}to{transform:translate(0,1000px)}}</style>' +
  '<defs><linearGradient id="sn-calm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0"><stop offset=".22" stop-color="#fff"/><stop offset=".28" stop-color="#555"/><stop offset=".66" stop-color="#555"/><stop offset=".72" stop-color="#fff"/></linearGradient>' +
  '<mask id="sn-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000"><path d="M0 0H1600V1000H0Z" fill="url(#sn-calm)"/></mask></defs>' +
  '<g mask="url(#sn-mask)" stroke="#f4f9ff" stroke-linecap="round" fill="none">' +
  `<g opacity=".45">${layer('sn-a', 1600, 1000, 90, [0.8, 1.6], 11)}</g><g opacity=".7">${layer('sn-b', 1600, 1000, 60, [1.5, 2.6], 23)}</g><g opacity=".9">${layer('sn-c', 1600, 1000, 28, [2.6, 4.2], 37)}</g></g></svg>`

// The walkers that take turns crossing the pile, as pixel art: each letter is a colour, a dot is nothing.
// Two rows of legs per walker swap back and forth while it walks.
const INK: Readonly<Record<string, string>> = {
  L: '#d9b98a', R: '#e0303c', K: '#151a24', W: '#f4f7fb', O: '#f39a1e', F: '#d8682a',
  H: '#2c4f8c', S: '#f0c8a0', C: '#c8282f', P: '#2a3042', B: '#b9c8d8', G: '#7a8696', N: '#e23b2e', D: '#8a5a32', Y: '#f2c230', A: '#ffb02e',
  J: '#3dff94', k: '#3b4d43', r: '#ff3b46',
  M: '#ff4fa0', T: '#35dcea', E: '#c9d3e0', V: '#b07cff', Q: '#ffd0ec', X: '#c89a5a', Z: '#0a0a12', U: '#fff3cf', I: '#9ff6ff',
}
export type Walker = { body: readonly string[]; legs: readonly [readonly string[], readonly string[]]; sink: number }
const WALKERS: readonly Walker[] = [
  // the llama, in a red scarf
  { body: ['............L.L.', '............LLL.', '...........LLKLL', '...........LLLLL', '...........RRRR.', '...........RLL..', 'L..........LLL..', '.LLLLLLLLLLLLL..', '.LLLLLLLLLLLLL..', '.LLLLLLLLLLLLL..', '.LLLLLLLLLLLLL..'],
    legs: [['.LL.LL...LL.LL..', '.L...L...L...L..'], ['..LLL.....LLL...', '..L.L.....L.L...']], sink: 3 },
  // a penguin, waddling
  { body: ['....KKKK....', '...KKKKKK...', '...KKKWKKO..', '...KKKKKKOO.', '..KKWWWWKK..', '..KKWWWWWKK.', '.KKKWWWWWKK.', '.KKKWWWWWKK.', '..KKWWWWWK..', '..KKWWWWKK..', '...KWWWWK...', '....KKKK....'],
    legs: [['...OO..OO...'], ['....OO.OO...']], sink: 2 },
  // a fox, its tail tipped white
  { body: ['............F.F.', '............FFF.', '...........FFKFF', '............FFFK', 'W...........WW..', 'FF.........FFW..', '.FFFFFFFFFFFFF..', '..FFFFFFFFFFFW..', '...FFFFFFFFFW...'],
    legs: [['...K.K....K.K...', '...K.K....K.K...'], ['....K.K..K.K....', '....K.K..K.K....']], sink: 2 },
  // a skater gliding along in a red coat and a blue hat with a bobble
  { body: ['....HWH...', '...HHHHH..', '....SSS...', '....SSS...', '...CCCC...', '..CCCCCCC.', '.C.CCCC..C', '...CCCC...', '...PPPP...'],
    legs: [['...P..P...', '..P....P..', '.P......P.', 'BBB....BBB'], ['...PP.P...', '...P..P...', '...P..P...', '..BBB.BBB.']], sink: 2 },
  // a reindeer with a red nose
  { body: ['.........D...D..', '.........DD.DD..', '..........DDD...', '..........DDDDK.', '...........DDDDN', 'G...........DD..', '.DDDDDDDDDDDDD..', '.DDDDDDDDDDDDD..', '..DDDDDDDDDDD...'],
    legs: [['..D.D.....D.D...', '..K.K.....K.K...'], ['...D.D...D.D....', '...K.K...K.K....']], sink: 2 },
  // a kid pulling a sled with a present on it
  { body: ['................HHH.....', '...............HHHHH....', '................SSS.....', '................SSS.....', '...............CCCC.....', '..............CCCCCC....', '.............K.CCCC.C...', '..NNN.......K..CCCC.....', '..NNN......K...PPPP.....', '.DDDDDDDDDK....P..P.....'],
    legs: [['DDDDDDDDDD.....P...P....', 'G........G.....K...K....'], ['DDDDDDDDDD......P.P.....', 'G........G......KK......']], sink: 2 },
  // a snowplow, its amber light on, pushing a wave of snow
  { body: ['........A...........', '.......YYYYY........', '.......YBBBY........', '.......YBBBY........', 'YYYYYYYYYYYYY.OO.W..', 'YYYYYYYYYYYYYOOOWWW.', 'YYYYYYYYYYYYY.OOWWWW'],
    legs: [['..KGK.....KGK..WWWWW', '..KKK.....KKK..WWWWW'], ['..KKK.....KKK..WWWWW', '..KGK.....KGK..WWWWW']], sink: 3 },
  // a cross-country skier seen from the side, leaning in: kick and stride with the poles pushing behind, then glide
  { body: ['...........HH...........', '..........HHHH..........', '...........SSS..........', '..........CCC...........', '..........CCCC..........'],
    legs: [['..........CCCCC.........', '.........GCCC..C........', '........G.CCC...C.......', '.......G..PPP....G......', '......G..P...P...G......', '.....G..P.....P...G.....', 'BBBBBBBBBBBBBBBBBBBBBBB.'],
      ['..........CCCC..........', '..........CCCC..........', '.........GCCCG..........', '........G.PPP.G.........', '.......G..PP...G........', '......G...PP....G.......', '.BBBBBBBBBBBBBBBBBBBBBBB']], sink: -2 },
  // someone shoveling, tossing snow off the blade
  { body: ['........HH......', '.......HHHH.....', '........SS......', '.......CCCC.....', '......CCCCCC....', '......CCCCDD....', '......CCCC..D...', '......PPPP...D..'],
    legs: [['......P..P...GGG', '......K..K...GGG'], ['......P..P..WGGG', '......K..K.WWGGG']], sink: 2 },
]
// Each walker is drawn colour by colour, two units to a pixel.
export const pixels = (rows: readonly string[], from: number): string => {
  const by: Record<string, string> = {}
  rows.forEach((row, y) => [...row].forEach((one, x) => {
    if (one !== '.') by[one] = (by[one] ?? '') + `M${x * 2} ${(y + from) * 2}h2v2h-2Z`
  }))
  return Object.entries(by).map(([one, d]) => `<path d="${d}" fill="${INK[one] ?? '#fff'}"/>`).join('')
}
// The show: one walker every 44 seconds, an unhurried 38 to cross. They go in rounds: each round every walker
// crosses once, in a shuffled order, so the llama comes back only after all the others have had their turn, and no one
// closes a round and opens the next. Each crossing goes left to right or right to left. A cast of its own (the Googie
// roadside) runs the same way under its own class names.
const GAP = 44
const CROSS = 38
const ROUNDS = 4
const WIDE_ = 1000
type Turn = { who: number; at: number; isLeftward: boolean }
// Off the stage at each side; a walker going right to left is mirrored, so its place is its right edge.
const enter = (isLeftward: boolean): string => (isLeftward ? `translateX(${WIDE_ + 70}px) scaleX(-1)` : 'translateX(-60px) scaleX(1)')
const leave = (isLeftward: boolean): string => (isLeftward ? 'translateX(-10px) scaleX(-1)' : `translateX(${WIDE_ + 40}px) scaleX(1)`)
export type Show = { css: string; draw: (ground: number, now: number) => string }
export function makeShow(cast: readonly Walker[], seed: number, tag: string): Show {
  const next = random(seed)
  const plan: Turn[] = []
  let last = -1
  for (let round = 0; round < ROUNDS; round += 1) {
    const order = cast.map((_, k) => k)
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1))
      ;[order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0]
    }
    // The first of the round may not be the last of the one before; the first round answers to the last round.
    if (order[0] === last) [order[0], order[1]] = [order[1] ?? 0, order[0] ?? 0]
    for (const who of order) plan.push({ who, at: plan.length * GAP, isLeftward: next() < 0.5 })
    last = order[order.length - 1] ?? -1
  }
  const period = plan.length * GAP
  const pc = (seconds: number): string => `${Math.min(100, Math.max(0, (seconds / period) * 100)).toFixed(3)}%`
  /** Each walker's own keyframes: hidden off stage, shown only while it crosses. */
  const timeline = (k: number): string => {
    const stops = plan.filter(t => t.who === k).flatMap(t => [
      `${pc(t.at - 0.05)}{transform:${enter(t.isLeftward)};opacity:0}`,
      `${pc(t.at)}{transform:${enter(t.isLeftward)};opacity:1}`,
      `${pc(t.at + CROSS)}{transform:${leave(t.isLeftward)};opacity:1}`,
      `${pc(t.at + CROSS + 0.05)}{transform:${leave(t.isLeftward)};opacity:0}`,
    ])
    return `@keyframes ${tag}${k}{0%{transform:${enter(false)};opacity:0}${stops.join('')}100%{transform:${enter(false)};opacity:0}}`
  }
  const css = cast.map((_, k) => `.${tag}${k}{opacity:0;animation:${tag}${k} ${period}s linear infinite}${timeline(k)}`).join('')
  // Set on the wall clock, so a redraw picks up the show where it was instead of starting it over.
  const draw = (ground: number, now: number): string => {
    const into = ((now / 1000) % period).toFixed(2)
    return cast.map((one, k) => {
      const tall = (one.body.length + one.legs[0].length) * 2
      const y = (ground - tall + one.sink).toFixed(1)
      return `<g class="${tag}${k}" style="animation-delay:-${into}s"><g transform="translate(0 ${y})">${pixels(one.body, 0)}` +
        `<g class="s">${pixels(one.legs[0], one.body.length)}</g><g class="t">${pixels(one.legs[1], one.body.length)}</g></g></g>`
    }).join('')
  }
  return { css, draw }
}
const SNOW_SHOW = makeShow(WALKERS, 20261206, 'w')
const walkers = (deep: number, now: number): string => SNOW_SHOW.draw(TALL - deep * 0.8, now)

export const WIDE = 1000
export const TALL = 45
export const DEEPEST = 8

/** Snow falling onto the message box, and what has piled up there. `depth` runs from 0 to DEEPEST. */
export function drift(depth: number, now = Date.now()): string {
  const deep = 7 + Math.min(depth, DEEPEST) * 2.2
  // The pile thins out at both ends, where the box's corners are round.
  const top = (x: number): number => {
    const edge = Math.min(1, (x - 14) / 60, (WIDE - 14 - x) / 60)
    return TALL - deep * Math.sqrt(Math.max(0, edge)) * (0.8 + 0.13 * Math.sin(x / 47) + 0.07 * Math.sin(x / 19 + 2))
  }
  let edge = ''
  for (let x = 14; x <= WIDE - 14; x += 6) edge += `L${x} ${top(x).toFixed(1)}`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}">` +
    '<style>.a{animation:f 11s linear infinite}.b{animation:f 7s linear infinite}@keyframes f{to{transform:translateY(120px)}}' +
    SNOW_SHOW.css +
    '.s{animation:s .6s steps(1) infinite}.t{animation:s .6s steps(1) -.3s infinite}@keyframes s{0%{opacity:1}50%{opacity:0}}</style>' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c3d8ee"/></linearGradient>' +
    '<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="#fff"/></linearGradient>' +
    `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDE}" height="${TALL}"><path d="M0 0H${WIDE}V${TALL}H0Z" fill="url(#h)"/></mask></defs>` +
    `<g mask="url(#m)" stroke="#eaf3fd" stroke-linecap="round" fill="none"><g opacity=".6">${layer('a', WIDE, 120, 34, [0.8, 1.5], 5)}</g>${layer('b', WIDE, 120, 20, [1.3, 2.3], 9)}</g>` +
    // The walkers wade along the top of the pile, one at a time.
    walkers(deep, now) +
    `<path d="M14 ${TALL}${edge}L${WIDE - 14} ${TALL}Z" fill="url(#g)"/></svg>`
  )
}
