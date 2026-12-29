// The field from overhead, running up and down the window so the line of scrimmage crosses the whole of it and shows
// beside the chat whatever is open. The home goal line is at the bottom. The camera rides with the ball.
import type { GameView, Side, Step, Team } from '../types'

const S = 22 // units a yard
const CX = 800
const HALF = 586 // half the field's width
// The middles of the two strips of field left open between the chat and the sidebars (the left
// strip runs 241 to 400 in the picture, the right one 1145 to 1310).
const LEFT = 318
const RIGHT = 1228
const MID = 520 // where the ball sits in the 1600 x 1000 picture
export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const r1 = (n: number): number => Math.round(n * 10) / 10
const Y = (yard: number): number => r1(-yard * S)
const camera = (yard: number): number => r1(MID + Math.min(94, Math.max(6, yard)) * S)
const FONT = `font-family="Impact, 'Arial Narrow', sans-serif"`

/** A team colour made light enough (or left alone) to read on a dark ground. */
export function lift(hex: string, floor = 0.42): string {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lum = 0.3 * v[0]! + 0.59 * v[1]! + 0.11 * v[2]!
  const t = lum >= floor ? 0 : (floor - lum) / (1 - lum)
  return `#${v.map(c => Math.round((c + (1 - c) * t) * 255).toString(16).padStart(2, '0')).join('')}`
}
const ORD = ['', '1st', '2nd', '3rd', '4th']
export function downText(s: Step | null): string {
  if (s === null || s.down < 1 || s.down > 4) return ''
  const toGo = s.poss === 'home' ? 100 - s.spot : s.spot
  return `${ORD[s.down]} & ${s.dist >= toGo ? 'Goal' : s.dist}`
}
export const toGoal = (s: Step): number => (s.poss === 'home' ? 100 - s.spot : s.spot)

// ---- the ground, the same for a whole game ----
function ground(home: Team, away: Team): string {
  const L = CX - HALF
  const R = CX + HALF
  let o = `<rect x="0" y="${Y(125)}" width="1600" height="${150 * S}" fill="#0c1512"/>`
  // the apron and its white border
  o += `<rect x="${L - 34}" y="${Y(112)}" width="${2 * HALF + 68}" height="${124 * S}" fill="#17382a"/><rect x="${L - 7}" y="${Y(110) - 7}" width="${2 * HALF + 14}" height="${120 * S + 14}" fill="none" stroke="#e9f1ea" stroke-width="14"/>`
  for (let y = 0; y < 100; y += 5) o += `<rect x="${L}" y="${Y(y + 5)}" width="${2 * HALF}" height="${5 * S}" fill="${(y / 5) % 2 === 0 ? '#1c6337' : '#277c49'}"/>`
  const zone = (t: Team, y0: number, turn: string): string => {
    const cy = Y(y0 + 5)
    const size = Math.min(170, Math.round(1900 / Math.max(6, t.city.length)))
    return `<rect x="${L}" y="${Y(y0 + 10)}" width="${2 * HALF}" height="${10 * S}" fill="${t.color}"/><g transform="translate(${CX} ${cy})${turn}"><text text-anchor="middle" y="${Math.round(size * 0.36)}" ${FONT} font-size="${size}" letter-spacing="14" fill="#f4f6f4" fill-opacity="0.92">${esc(t.city.toUpperCase())}</text></g>`
  }
  o += zone(home, -10, '') + zone(away, 100, '')
  for (let y = 0; y <= 100; y += 5) o += `<rect x="${L}" y="${Y(y) - (y % 100 === 0 ? 4 : 1.5)}" width="${2 * HALF}" height="${y % 100 === 0 ? 8 : 3}" fill="#eef5ee" fill-opacity="${y % 10 === 0 ? 0.85 : 0.6}"/>`
  // a hash each yard, four columns, each one dashed line
  for (const x of [L + 14, CX - 68, CX + 68, R - 14]) o += `<line x1="${x}" x2="${x}" y1="${Y(100) + 21}" y2="${Y(0)}" stroke="#eef5ee" stroke-opacity="0.6" stroke-width="15" stroke-dasharray="2 ${S - 2}"/>`
  for (let y = 10; y <= 90; y += 10) {
    const n = y <= 50 ? y : 100 - y
    const digits = `<text text-anchor="middle" y="18" ${FONT} font-size="54" letter-spacing="10" fill="#eef5ee" fill-opacity="0.75">${String(n).split('').join(' ')}</text>`
    o += `<g transform="translate(${LEFT + 58} ${Y(y)}) rotate(90)">${digits}</g><g transform="translate(${RIGHT - 58} ${Y(y)}) rotate(-90)">${digits}</g>`
  }
  o += `<circle cx="${CX}" cy="${Y(50)}" r="62" fill="${home.color}" fill-opacity="0.75" stroke="#eef5ee" stroke-opacity="0.7" stroke-width="4"/><text x="${CX}" y="${Y(50) + 17}" text-anchor="middle" ${FONT} font-size="46" fill="#f4f6f4" fill-opacity="0.9">${esc(home.abbr)}</text>`
  // goalposts, seen from above
  for (const [y, d] of [[-10, 1], [110, -1]] as const) o += `<path d="M${CX - 34} ${Y(y)}H${CX + 34}M${CX} ${Y(y)}v${d * 30}" stroke="#f3d23b" stroke-width="7" stroke-linecap="round" fill="none"/>`
  // the stands: rows of dots, mostly the home side's colours
  const dots = [home.color, lift(home.color), home.alt, '#d9d2c5', away.color, '#8c7a68', home.color]
  let tile = ''
  for (let i = 0; i < 42; i++) tile += `<circle cx="${(i % 6) * 22 + 11 + (Math.floor(i / 6) % 2) * 8}" cy="${Math.floor(i / 6) * 22 + 11}" r="7" fill="${dots[(i * 5 + Math.floor(i / 6) * 3) % dots.length]}" fill-opacity="${0.4 + ((i * 7) % 5) * 0.09}"/>`
  o = `<defs><pattern id="crowd" width="140" height="154" patternUnits="userSpaceOnUse">${tile}</pattern></defs>${o}`
  for (const x of [0, R + 62]) o += `<rect x="${x}" y="${Y(125)}" width="152" height="${150 * S}" fill="url(#crowd)"/>`
  o += `<rect x="152" y="${Y(125)}" width="${2 * HALF + 124}" height="${12 * S}" fill="url(#crowd)"/><rect x="152" y="${Y(-13)}" width="${2 * HALF + 124}" height="${12 * S}" fill="url(#crowd)"/>`
  return o
}

const kept = new Map<string, string>()
function groundOf(home: Team, away: Team): string {
  const key = `${home.id}-${away.id}`
  let g = kept.get(key)
  if (g === undefined) {
    g = ground(home, away)
    kept.clear()
    kept.set(key, g)
  }
  return g
}

// ---- the drive ----
/** Where across the field a play ended: its side as the offence sees it, so it flips for a team coming down. */
export const acrossOf = (s: Step): number => s.lane * (s.off === 'home' ? 1 : -1) * (s.kind === 'rush' ? 130 : 330)
const hash = (x: number): number => Math.max(-68, Math.min(68, x))

export function pathOf(s: Step, fromX: number): { x0: number; y0: number; x1: number; y1: number; qx: number; qy: number } {
  const x0 = CX + hash(fromX)
  const x1 = CX + acrossOf(s)
  const y0 = Y(s.from)
  const y1 = Y(s.to)
  const bow = s.kind === 'pass' || s.kind === 'kick' ? (x1 >= x0 ? 1 : -1) * Math.min(90, Math.abs(y1 - y0) * 0.22) : 0
  return { x0, y0, x1, y1, qx: (x0 + x1) / 2 + bow, qy: (y0 + y1) / 2 }
}

function trail(view: GameView, ink: string): string {
  let fromX = 0
  let o = ''
  view.drive.forEach((s, i) => {
    if (s.kind === 'pause') return
    const isLast = i === view.drive.length - 1
    const p = pathOf(s, fromX)
    const isFlat = s.kind === 'incomplete'
    const stroke = s.kind === 'sack' ? '#ff6b57' : s.kind === 'penalty' ? '#ffd84a' : s.kind === 'kick' ? '#e6ece8' : ink
    const dash = s.kind === 'kick' ? ' stroke-dasharray="4 16"' : s.kind === 'penalty' ? ' stroke-dasharray="14 10"' : ''
    if (isFlat) {
      // thrown and dropped: a short faded line to a cross
      const y = p.y0 + (s.off === 'home' ? -1 : 1) * 7 * S
      o += `<g opacity="0.55" stroke="${ink}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M${p.x0} ${p.y0}L${p.x1} ${y}" stroke-dasharray="3 14"/><path d="M${p.x1 - 10} ${y - 10}l20 20m0 -20l-20 20"/></g>`
      return
    }
    o += `<path${isLast && view.isFresh ? ' class="draw" pathLength="1"' : ''} d="M${r1(p.x0)} ${p.y0}Q${r1(p.qx)} ${r1(p.qy)} ${r1(p.x1)} ${p.y1}" fill="none" stroke="${stroke}" stroke-width="${isLast ? 11 : 8}" stroke-opacity="${isLast ? 0.95 : 0.6}" stroke-linecap="round"${isLast && view.isFresh ? '' : dash}/><circle cx="${r1(p.x1)}" cy="${p.y1}" r="${isLast ? 10 : 7}" fill="${stroke}" fill-opacity="0.9"/>`
    fromX = acrossOf(s)
  })
  return o
}

const KIND: Record<string, string> = { rush: 'RUN', pass: 'PASS', sack: 'SACK', penalty: 'FLAG' }
/** Left strip: what each play gained, where it ended. Right strip: the line of every first down the drive has earned. */
export function strips(view: GameView): string {
  const s = view.last
  if (s === null) return ''
  const spotNow = s.spot
  const isShown = (yard: number, used: number[], room: number): boolean => used.every(u => Math.abs(u - yard) >= room)
  let o = ''
  let lines = '' // under every tag
  const plays = view.drive.filter(p => p.kind in KIND && p.scored === null)
  const left: number[] = view.phase === 'live' ? [spotNow] : []
  // the newest first, so where two would overlap the newer one stands
  for (const p of [...plays].reverse()) {
    if (!isShown(p.spot, left, 1.9)) continue
    left.push(p.spot)
    const gain = (p.spot - p.from) * (p.off === 'home' ? 1 : -1)
    const ink = gain < 0 || p.kind === 'sack' ? '#ff9a8a' : p.kind === 'penalty' ? '#ffe07a' : '#f1f7f2'
    o += `<g transform="translate(${LEFT - 70} ${Y(p.spot)})"><rect y="-17" width="122" height="34" rx="6" fill="#0b1712" fill-opacity="0.72"/><text x="10" y="9" ${FONT} font-size="25" fill="${ink}">${gain > 0 ? '+' : gain < 0 ? '\u2212' : ''}${Math.abs(gain)}</text><text x="112" y="7" text-anchor="end" ${FONT} font-size="17" letter-spacing="1" fill="${ink}" fill-opacity="0.8">${KIND[p.kind]}</text></g>`
  }
  const right: number[] = view.phase === 'live' ? [spotNow] : []
  const firsts = plays.filter(p => p.down === 1 && p.off === p.poss)
  ;[...firsts].reverse().forEach((p, i) => {
    if (!isShown(p.spot, right, 1.9)) return
    right.push(p.spot)
    lines += `<line x1="${CX - HALF}" x2="${CX + HALF}" y1="${Y(p.spot)}" y2="${Y(p.spot)}" stroke="#ffd23c" stroke-opacity="0.55" stroke-width="4" stroke-dasharray="18 12"/>`
    o += `<g transform="translate(${RIGHT - 60} ${Y(p.spot)})"><rect y="-17" width="134" height="34" rx="6" fill="#ffd23c" fill-opacity="0.92"/><text x="67" y="9" text-anchor="middle" ${FONT} font-size="22" letter-spacing="1" fill="#1b1605">1ST DOWN ${firsts.length - i}</text></g>`
  })
  return lines + o
}
// The chain crew on the line to gain: the orange stick and its flag, one in each strip.
const chains = (yard: number): string =>
  [LEFT - 4, RIGHT + 4].map(x => `<g transform="translate(${x} ${Y(yard)})"><path d="M-72 0H72" stroke="#ff8a1f" stroke-width="10" stroke-linecap="round"/><rect x="-46" y="-15" width="92" height="30" rx="5" fill="#ff8a1f"/><text y="8" text-anchor="middle" ${FONT} font-size="20" letter-spacing="1" fill="#231002">TO GAIN</text></g>`).join('')

const OFFENCE = [[-5, -1], [-2.5, -1], [0, -1], [2.5, -1], [5, -1], [7.6, -1.2], [-22, -1.2], [22, -1.2], [-13, -2], [0, -5.5], [2.8, -6]] as const
const DEFENCE = [[-4.6, 1.2], [-1.5, 1.2], [1.5, 1.2], [4.6, 1.2], [-6.5, 5], [0, 5.5], [6.5, 5], [-21, 6.5], [21, 6], [-9, 14], [9, 13]] as const
function players(s: Step, x: number, home: Team, away: Team): string {
  const up = s.poss === 'home' ? 1 : -1
  const team = (side: Side): Team => (side === 'home' ? home : away)
  const one = (list: readonly (readonly [number, number])[], t: Team, facing: number): string =>
    list.map(([dx, dy], i) => {
      const px = r1(CX + Math.max(-HALF + 30, Math.min(HALF - 30, x + dx * S * up)))
      return `<g class="p${i % 3}"><ellipse cx="${px}" cy="${r1(Y(s.spot) - dy * S * up)}" rx="13" ry="9" fill="${t.alt}"/><circle cx="${px}" cy="${r1(Y(s.spot) - dy * S * up - facing * 3)}" r="8" fill="${t.color}" stroke="#f4f6f4" stroke-opacity="0.8" stroke-width="1.5"/></g>`
    }).join('')
  return one(OFFENCE, team(s.poss), up) + one(DEFENCE, team(s.poss === 'home' ? 'away' : 'home'), -up)
}

const BALL = `<ellipse rx="10" ry="16" fill="#8a4b25" stroke="#3b1d0c" stroke-width="2"/><path d="M0 -7V7M-3 -4H3M-3 0H3M-3 4H3" stroke="#f6efe4" stroke-width="1.6"/>`

export function confetti(colors: string[], count: number): string {
  let o = ''
  for (let i = 0; i < count; i++) o += `<rect class="fall" x="${(i * 397) % 1600}" y="-40" width="${9 + (i % 3) * 4}" height="${16 + (i % 4) * 3}" rx="2" fill="${colors[i % colors.length]}" style="animation-delay:${((i * 37) % 50) / 10}s;animation-duration:${5 + (i % 5) * 0.7}s"/>`
  return o
}

/** A word up the left strip and down the right one, each with the team beneath it. */
const shout = (words: string, t: Team): string =>
  ([[LEFT, -90], [RIGHT, 90]] as const).map(([x, turn]) => `<g transform="translate(${x} 480) rotate(${turn})"><g class="call"><text y="28" text-anchor="middle" ${FONT} font-size="120" letter-spacing="14" fill="#ffffff" stroke="${t.color}" stroke-width="12" paint-order="stroke">${words}</text><text y="76" text-anchor="middle" ${FONT} font-size="42" letter-spacing="12" fill="${lift(t.color, 0.6)}" stroke="#07120c" stroke-width="7" paint-order="stroke">${esc(t.city.toUpperCase())}</text></g></g>`).join('')

const CSS = `.cam{animation:cam 1.8s cubic-bezier(.4,0,.2,1) .3s backwards}.draw{stroke-dasharray:1;animation:draw 1.5s ease-out .3s backwards}.ball{animation:fly 2.2s ease-in-out .3s backwards}.set{animation:show .7s ease-out 2s backwards}.p0{animation:sway 3.1s ease-in-out infinite alternate}.p1{animation:sway 3.8s ease-in-out .6s infinite alternate}.p2{animation:sway 4.3s ease-in-out 1.1s infinite alternate}.fall{opacity:0;animation:fall 6s linear both}.hot{animation:hot 2.6s ease-in-out infinite alternate}.sweep{opacity:0;animation:sweep 2.6s ease-in-out .9s both}.call{opacity:0;animation:call 8s ease-out 1.2s both}.beam{opacity:.12;animation:beam 9s ease-in-out infinite alternate}.cart{animation:cart 40s linear infinite alternate}@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes show{from{opacity:0}}@keyframes sway{from{transform:translate(0,0)}to{transform:translate(2px,3px)}}@keyframes fall{0%{transform:translateY(0) rotate(0deg);opacity:1}85%{opacity:1}100%{transform:translateY(1080px) rotate(520deg);opacity:0}}@keyframes hot{from{opacity:.25}to{opacity:.55}}@keyframes sweep{0%{transform:translateX(-1700px);opacity:.75}100%{transform:translateX(1700px);opacity:.75}}@keyframes call{0%{opacity:0;transform:scale(.8)}8%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0}}@keyframes beam{from{transform:translateX(-60px)}to{transform:translateX(60px)}}@keyframes cart{from{transform:translateX(-520px)}to{transform:translateX(520px)}}`

const head = (css: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${css}</style>`
// four banks of lights, and the dark at the edges
const lights = (dim: number): string => `<defs><radialGradient id="dome" cx="50%" cy="45%" r="75%"><stop offset="0.35" stop-color="#04100a" stop-opacity="0"/><stop offset="1" stop-color="#04100a" stop-opacity="${0.72 + dim * 0.2}"/></radialGradient></defs><rect width="1600" height="1000" fill="#04100a" fill-opacity="${0.14 + dim}"/><rect width="1600" height="1000" fill="url(#dome)"/><defs><radialGradient id="lamp"><stop offset="0" stop-color="#f3fbff" stop-opacity="0.9"/><stop offset="1" stop-color="#f3fbff" stop-opacity="0"/></radialGradient></defs><g class="beam"><ellipse cx="300" cy="180" rx="430" ry="330" fill="url(#lamp)"/><ellipse cx="1300" cy="760" rx="430" ry="330" fill="url(#lamp)"/></g>`

const BLANK: Team = { id: '0', abbr: 'NFL', city: 'Game', name: '', color: '#24523a', alt: '#cfd8d2', record: '' }

export function fieldScene(view: GameView, fan: string, party = false): { svg: string; alt: string } {
  const home = view.home ?? BLANK
  const away = view.away ?? { ...BLANK, city: 'Day' }
  const s = view.last
  const base = groundOf(home, away)

  if (s === null || view.phase === 'none' || view.phase === 'pre' || view.phase === 'half') {
    // Before the game and at the half: the empty field under low lights, and a cart painting the lines.
    const cart = `<g class="cart"><rect x="${CX - 16}" y="${Y(45) - 13}" width="32" height="26" rx="5" fill="#f2c230"/><circle cx="${CX}" cy="${Y(45)}" r="7" fill="#2b2b2b"/><rect x="${CX - 24}" y="${Y(45) - 3}" width="9" height="6" fill="#fff"/></g>`
    return {
      svg: `${head(CSS)}<g transform="translate(0 ${camera(50)})">${base}${cart}</g>${lights(0.2)}${party ? confetti([home.color, away.color, '#ffffff'], 60) : ''}</svg>`,
      alt: view.home === null ? 'An empty football field seen from above' : `${away.city} at ${home.city}: the empty field from above`,
    }
  }

  const off = s.off === 'home' ? home : away
  const ink = lift(off.color, 0.62)
  const camTo = camera(s.kind === 'kick' && s.scored === null ? s.spot : s.to)
  const camFrom = camera(view.before)
  const p = pathOf(s, view.beforeLane)
  const isStill = s.kind === 'pause' || s.kind === 'incomplete'
  const ballX = isStill ? CX + hash(view.beforeLane) : s.down > 0 ? CX + hash(acrossOf(s)) : p.x1
  const ballY = isStill || s.down > 0 ? Y(s.spot) : p.y1
  const isHigh = s.kind === 'pass' || s.kind === 'kick'
  const isLive = view.phase === 'live' && s.down > 0
  const nextX = isStill ? hash(view.beforeLane) : hash(acrossOf(s))

  // the next snap: the line of scrimmage, the line to gain, and their tags out beside the chat
  let marks = ''
  if (isLive) {
    const up = s.poss === 'home' ? 1 : -1
    const gain = s.spot + s.dist * up
    const tag = (x: number): string => `<g transform="translate(${x} ${Y(s.spot)})"><rect x="-72" y="-23" width="144" height="46" rx="9" fill="#0b1712" fill-opacity="0.88" stroke="${lift((s.poss === 'home' ? home : away).color)}" stroke-width="3"/><text y="11" text-anchor="middle" ${FONT} font-size="29" letter-spacing="0.5" fill="#f7faf7">${esc(downText(s).toUpperCase())}</text></g>`
    marks = `<rect x="${CX - HALF}" y="${Y(s.spot) - 4}" width="${2 * HALF}" height="8" fill="#4aa8ff" fill-opacity="0.9"/>${gain > 0 && gain < 100 ? `<rect x="${CX - HALF}" y="${Y(gain) - 4}" width="${2 * HALF}" height="8" fill="#ffd23c" fill-opacity="0.95"/>` : ''}${players(s, nextX, home, away)}${gain > 0 && gain < 100 && Math.abs(gain - s.spot) >= 2 ? chains(gain) : ''}${tag(LEFT - 4)}${tag(RIGHT + 4)}`
  }
  const isRed = isLive && toGoal(s) <= 20
  const red = !isRed ? '' : `<defs><linearGradient id="hl"><stop offset="0" stop-color="#ff3b2e" stop-opacity="0.75"/><stop offset="0.3" stop-color="#ff3b2e" stop-opacity="0"/><stop offset="0.7" stop-color="#ff3b2e" stop-opacity="0"/><stop offset="1" stop-color="#ff3b2e" stop-opacity="0.75"/></linearGradient></defs><rect class="hot" width="1600" height="1000" fill="url(#hl)" opacity="0.45"/>`

  // the moments
  let show = ''
  if (view.isFresh && s.scored !== null) {
    const t = s.scored === 'home' ? home : away
    const isRival = (home.abbr === fan || away.abbr === fan) && t.abbr !== fan
    const words = s.isTouchdown ? 'TOUCHDOWN' : /field goal/i.test(s.type) ? 'FIELD GOAL' : 'SCORE'
    const call = shout(words, t)
    show = isRival ? `<g opacity="0.45">${call}</g>${confetti([t.color, t.alt], s.isTouchdown ? 8 : 0)}` : call + confetti([t.color, lift(t.color, 0.6), t.alt, '#ffffff'], s.isTouchdown ? 110 : 24)
  } else if (view.isFresh && s.isTurnover) {
    const t = s.poss === 'home' ? home : away
    show = `<defs><linearGradient id="sw"><stop offset="0" stop-color="${t.color}" stop-opacity="0"/><stop offset="0.5" stop-color="${lift(t.color, 0.5)}"/><stop offset="1" stop-color="${t.color}" stop-opacity="0"/></linearGradient></defs><rect class="sweep" x="0" width="1600" height="1000" fill="url(#sw)"/>${shout('TURNOVER', t)}`
  }
  if (party) show += confetti([home.color, away.color, '#ffffff'], 70)
  if (view.phase === 'final' && s.home !== s.away) show += confetti(s.home > s.away ? [home.color, home.alt, '#fff'] : [away.color, away.alt, '#fff'], 60)

  const move = `@keyframes cam{from{transform:translate(0,${camFrom}px)}}@keyframes fly{0%{transform:translate(${r1(p.x0)}px,${p.y0}px)}34%{transform:translate(${r1((p.x0 + 2 * p.qx + p.x1) / 4)}px,${r1((p.y0 + 2 * p.qy + p.y1) / 4)}px) scale(${isHigh ? 2 : 1.15})}68%{transform:translate(${r1(p.x1)}px,${p.y1}px)}}`
  const acts = view.isFresh
  return {
    svg: `${head(CSS + move)}<g${acts ? ' class="cam"' : ''} transform="translate(0 ${camTo})">${base}${trail(view, ink)}${strips(view)}${marks === '' ? '' : `<g${acts ? ' class="set"' : ''}>${marks}</g>`}<g${acts && !isStill ? ' class="ball"' : ''} transform="translate(${r1(ballX)} ${ballY})">${BALL}</g></g>${lights(0)}${red}${show}</svg>`,
    alt: `${away.city} ${s.away}, ${home.city} ${s.home}. ${s.text}`,
  }
}
