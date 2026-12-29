// The soccer pitch from overhead, lying across the window: the home side attacks the right goal and the away side the left one,
// so both goals stand in the strips left open beside the chat. The feed gives where each shot started and where it ended.
import { beforeBlock, keyBlock, teamRow, untilText, wrap } from './board'
import { FONT, SANS, callPanel, card, crowd, factPanel, floods, keep, namePanel, r1, scorePanel, sweep } from './ends'
import type { Call } from './ends'
import { confetti, esc, lift } from './field'
import { surname } from './hoops'
import { CSS } from './rink'
import { isShot, minuteNow } from './soccer'
import type { GameView, PitchStep, PitchView, Side, Team } from '../types'

const U = 9 // units a metre
const CX = 779
const CY = 500
const place = (x: number, y: number): { x: number; y: number } => ({ x: r1(CX + x * U), y: r1(CY - y * U) })
const LIGHT = '#33964d'
const DARK = '#2b8443'

/** The grass and its lines, centred on cx, cy, at u units a metre. The scoreboard draws the same one small. */
function grass(cx: number, cy: number, u: number): string {
  const X = (m: number): number => r1(cx + m * u)
  const Y = (m: number): number => r1(cy + m * u)
  const n = (m: number): number => r1(m * u)
  let o = `<rect x="${X(-52.5)}" y="${Y(-34)}" width="${n(105)}" height="${n(68)}" fill="${DARK}"/>`
  for (let i = 0; i < 18; i += 2) o += `<rect x="${X(-52.5 + (i * 105) / 18)}" y="${Y(-34)}" width="${n(105 / 18)}" height="${n(68)}" fill="${LIGHT}"/>`
  const end = (k: 1 | -1): string => {
    const w = (m: number): number => (k > 0 ? X(52.5 - m) : X(-52.5))
    // the arc outside the area, and the two corners
    const reach = Math.sqrt(9.15 ** 2 - 5.5 ** 2)
    return `<rect x="${w(16.5)}" y="${Y(-20.16)}" width="${n(16.5)}" height="${n(40.32)}"/><rect x="${w(5.5)}" y="${Y(-9.16)}" width="${n(5.5)}" height="${n(18.32)}"/><path d="M${X(36 * k)} ${Y(-reach)}A${n(9.15)} ${n(9.15)} 0 0 ${k > 0 ? 0 : 1} ${X(36 * k)} ${Y(reach)}M${X((52.5 - 1.6) * k)} ${Y(-34)}A${n(1.6)} ${n(1.6)} 0 0 ${k > 0 ? 0 : 1} ${X(52.5 * k)} ${Y(-32.4)}M${X((52.5 - 1.6) * k)} ${Y(34)}A${n(1.6)} ${n(1.6)} 0 0 ${k > 0 ? 1 : 0} ${X(52.5 * k)} ${Y(32.4)}"/><circle cx="${X(41.5 * k)}" cy="${cy}" r="${n(0.3)}" fill="#fff"/>`
  }
  return `${o}<g fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="${Math.max(1, n(0.3))}"><rect x="${X(-52.5)}" y="${Y(-34)}" width="${n(105)}" height="${n(68)}"/><path d="M${cx} ${Y(-34)}V${Y(34)}"/><circle cx="${cx}" cy="${cy}" r="${n(9.15)}"/>${end(-1)}${end(1)}</g>`
}

const groundOf = keep((home, away) => {
  const [x, y, w, h] = [CX - 52.5 * U, CY - 34 * U, 105 * U, 68 * U]
  // the boards round the pitch, in both teams' colours; none behind the score panels at the ends
  let boards = ''
  for (let i = 1; i < 6; i++) {
    const t = i % 2 === 0 ? home : away
    for (const at of [y - 62, y + h + 38]) boards += `<rect x="${r1(x - 30 + i * ((w + 60) / 7))}" y="${at}" width="${r1((w + 60) / 7 - 3)}" height="24" rx="2" fill="${t.color}"/><text x="${r1(x - 30 + (i + 0.5) * ((w + 60) / 7))}" y="${at + 18}" text-anchor="middle" ${FONT} font-size="17" letter-spacing="2" fill="#fff" fill-opacity="0.9">${esc((t.city.length > 13 ? t.abbr : t.city).toUpperCase())}</text>`
  }
  return `<defs>${crowd(home, away)}</defs><rect width="1600" height="1000" fill="#07100b"/><rect width="1600" height="1000" fill="url(#crowd)"/><rect x="${x - 66}" y="${y - 34}" width="${w + 132}" height="${h + 68}" rx="10" fill="#246f39"/>${boards}${grass(CX, CY, U)}`
})

const net = (side: Side, isLit: boolean): string => {
  const k = side === 'away' ? -1 : 1
  const m = 3.66 * U // half the goal's width
  let mesh = ''
  for (let i = 1; i < 8; i++) mesh += `M0 ${r1(-m + (i * m) / 4)}L26 ${r1((-m + (i * m) / 4) * 0.86)}`
  return `<g transform="translate(${r1(CX + 52.5 * k * U)} ${CY}) scale(${k} 1)"><g class="${isLit ? 'jolt' : ''}"><path d="M0 ${-m}L26 ${r1(-m * 0.86)}V${r1(m * 0.86)}L0 ${m}Z" fill="#fff" fill-opacity="${isLit ? 0.55 : 0.28}"/><path d="${mesh}M9 ${r1(-m * 0.95)}V${r1(m * 0.95)}M18 ${r1(-m * 0.9)}V${r1(m * 0.9)}" stroke="#fff" stroke-opacity="0.6" stroke-width="1" fill="none"/><path d="M0 ${-m}L26 ${r1(-m * 0.86)}V${r1(m * 0.86)}L0 ${m}" fill="none" stroke="#e9f2ec" stroke-width="2"/><path d="M0 ${-m}V${m}" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g></g>`
}
const BALL = `<circle r="9" fill="#fff" stroke="#14201a" stroke-width="1.6"/><path d="M0 -3.8L3.6 -1.2 2.2 3H-2.2L-3.6 -1.2Z" fill="#14201a"/><path d="M0 -3.8V-8.6M3.6 -1.2L8.2 -2.6M2.2 3L5 7.2M-2.2 3L-5 7.2M-3.6 -1.2L-8.2 -2.6" stroke="#14201a" stroke-width="1.3"/>`

function marks(shots: PitchView['shots'], home: Team, away: Team): string {
  return shots.map(s => {
    const p = place(s.x, s.y)
    const ink = (s.side === 'home' ? home : away).color
    if (s.kind === 'goal') return `<circle cx="${p.x}" cy="${p.y}" r="11" fill="#ffc933" stroke="#1b1206" stroke-width="1.5"/><circle cx="${p.x}" cy="${p.y}" r="6" fill="${ink}" stroke="#fff" stroke-width="1.5"/>`
    if (s.kind === 'save') return `<circle cx="${p.x}" cy="${p.y}" r="6.5" fill="${ink}" fill-opacity="0.92" stroke="#fff" stroke-width="1.8"/>`
    return `<path d="M${r1(p.x - 4)} ${r1(p.y - 4)}l8 8m0 -8l-8 8" stroke="${lift(ink, 0.45)}" stroke-opacity="0.85" stroke-width="2.6" stroke-linecap="round"/>`
  }).join('')
}

const callOf = (s: PitchStep): Call | null => {
  const name = surname(s.who)
  if (s.side === null) return null
  switch (s.kind) {
    case 'goal': return { big: s.isOwn ? 'OWN GOAL' : 'GOAL!', small: s.isPenalty ? `${name} (PEN)` : name, ink: '#ffc933' }
    case 'save': return { big: s.isPenalty ? 'PEN SAVED' : 'SAVED', small: name, ink: '#ffffff' }
    case 'miss': return { big: s.isPenalty ? 'PEN MISSED' : 'OFF TARGET', small: name, ink: '#c5dacc' }
    case 'post': return { big: 'WOODWORK', small: name, ink: '#ffe08a' }
    case 'block': return { big: 'BLOCKED', small: name, ink: '#c5dacc' }
    case 'corner': return { big: 'CORNER', small: '', ink: '#ffffff' }
    case 'offside': return { big: 'OFFSIDE', small: name, ink: '#ffb27a' }
    case 'foul': return { big: /^handball/i.test(s.type) ? 'HANDBALL' : 'FOUL', small: name, ink: '#ffb27a' }
    case 'card': return { big: s.isRed ? 'RED' : 'YELLOW', small: name, ink: s.isRed ? '#ff8a7a' : '#ffe08a', isCard: s.isRed ? 'red' : 'yellow' }
    case 'sub': return { big: 'SUB', small: name === '' ? '' : `${name} ON`, ink: '#9fe0b4' }
    case 'note': return /^VAR|delet|cancel/i.test(`${s.text}${s.type}`) ? { big: 'NO GOAL', small: 'VIDEO REVIEW', ink: '#ff8a7a' } : null
    default: return null
  }
}

function end(side: Side, t: Team, v: GameView): string {
  const k = v.pitch ?? null
  let o = scorePanel(side, t, k === null ? null : k.score[side])
  if (k === null) return o
  o += k.shootout === null ? factPanel(side, 822, 'SHOTS', k[side].shots) : factPanel(side, 822, 'PENALTIES', k.shootout[side])
  // goals first, then any red card; the newest on top
  const rows = [
    ...k.goals.filter(g => g.side === side).slice(-3).reverse().map(g => ({ mark: '<circle r="5" fill="#ffc933"/>', who: `${surname(g.who)}${g.isOwn ? ' OG' : g.isPenalty ? ' P' : ''}`, minute: g.minute })),
    ...k.cards.filter(c => c.side === side && c.isRed).map(c => ({ mark: card(true), who: surname(c.who), minute: c.minute })),
  ].slice(0, 3)
  rows.forEach((g, i) => { o += namePanel(side, 876 + i * 33, g.mark, g.who, g.minute, r1(1 - i * 0.15)) })
  return o
}

const BLANK: Team = { id: '0', abbr: 'FC', city: 'Home', name: '', color: '#2c5f8a', alt: '#d5e3ec', record: '' }
const MORE = `.ring{transform-box:fill-box;transform-origin:center;animation:ring 1.3s ease-out 3 both}@keyframes ring{0%{transform:scale(.25);opacity:1}100%{transform:scale(1);opacity:0}}`

export function pitchScene(v: GameView, fan: string, party = false): { svg: string; alt: string } {
  const home = v.home ?? BLANK
  const away = v.away ?? { ...BLANK, city: 'Away' }
  const head = (css: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${css}</style>`
  const base = groundOf(home, away)
  const k = v.pitch ?? null
  const ends = v.home === null ? '' : end('away', away, v) + end('home', home, v)
  if (k === null) {
    return {
      svg: `${head(CSS)}${base}${net('away', false)}${net('home', false)}${floods(0.2)}${ends}${party ? confetti([home.color, away.color, '#ffffff'], 60) : ''}</svg>`,
      alt: v.home === null ? 'An empty soccer pitch seen from above' : `${home.city} against ${away.city}: the empty pitch from above`,
    }
  }
  const s = k.last
  const side: Side = s.side ?? 'home'
  const t = side === 'home' ? home : away
  const way = side === 'home' ? 1 : -1
  const isActed = v.isFresh && isShot(s.kind) && s.side !== null && s.at !== null
  const isGoal = v.isFresh && s.kind === 'goal' && s.side !== null
  let css = CSS + MORE
  let act = ''
  const move = (p: { x: number; y: number }): string => `translate(${r1(p.x)}px,${r1(p.y)}px)`
  if (isActed && s.at !== null) {
    const from = place(s.at.x, s.at.y)
    const to = s.to === null ? place(52.5 * way, 0) : place(s.to.x, s.to.y)
    // in; into the goalie's hands; wide, over or off the post; into a body
    const past = { x: to.x + (s.kind === 'goal' ? way * 16 : 0), y: to.y }
    css += s.kind === 'goal' ? `@keyframes shot{0%{transform:${move(from)}}80%,100%{transform:${move(past)}}}`
      : s.kind === 'miss' ? `@keyframes shot{0%{transform:${move(from)};opacity:1}75%{transform:${move({ x: to.x + way * 34, y: to.y + (to.y - from.y) * 0.1 })};opacity:1}100%{transform:${move({ x: to.x + way * 52, y: to.y + (to.y - from.y) * 0.15 })};opacity:0}}`
        : `@keyframes shot{0%{transform:${move(from)};opacity:1}60%{transform:${move(to)};opacity:1}100%{transform:${move({ x: to.x - way * (s.kind === 'save' ? 12 : 70), y: to.y + (s.kind === 'save' ? 0 : (to.y >= CY ? 1 : -1) * 60) })};opacity:${s.kind === 'save' ? 1 : 0}}}`
    act = `<path class="new" d="M${from.x} ${from.y}L${to.x} ${to.y}" stroke="#fff" stroke-opacity="0.55" stroke-width="2.5" stroke-dasharray="2 8" stroke-linecap="round"/><g class="puck">${BALL}</g>`
  } else if (s.at !== null && v.phase === 'live' && (s.kind === 'foul' || s.kind === 'offside' || s.kind === 'corner')) {
    // a corner is taken from the corner on the side it went out
    const p = s.kind === 'corner' ? place(52.2 * way, s.at.y >= 0 ? 33.7 : -33.7) : place(s.at.x, s.at.y)
    act = `${v.isFresh ? `<circle class="ring" cx="${p.x}" cy="${p.y}" r="46" fill="none" stroke="${s.kind === 'corner' ? '#ffffff' : '#ffb27a'}" stroke-width="5"/>` : ''}${s.kind === 'offside' ? `<path d="M${p.x} ${CY - 34 * U}V${CY + 34 * U}" stroke="#ffb27a" stroke-width="3" stroke-dasharray="10 8"/>` : ''}<g transform="translate(${p.x} ${p.y})">${BALL}</g>`
  }
  const isRival = (home.abbr === fan || away.abbr === fan) && t.abbr !== fan
  const says = v.phase === 'live' ? callOf(s) : null
  const fresh = !v.isFresh ? '' : isActed ? 'tag' : 'now'
  if (fresh === 'now') css += `.now{animation:show .4s ease-out backwards}`
  const tag = says === null ? '' : s.kind === 'goal' ? callPanel('away', t, says, fresh) + callPanel('home', t, says, fresh) : callPanel(side, t, says, fresh)
  let show = ''
  if (isGoal) {
    show += sweep(t)
    if (!isRival) show += confetti([t.color, lift(t.color, 0.6), '#ffffff'], 40)
  }
  const gap = k.score.home - k.score.away || (k.shootout === null ? 0 : k.shootout.home - k.shootout.away)
  if (v.phase === 'final' && gap !== 0) show += confetti(gap > 0 ? [home.color, home.alt, '#fff'] : [away.color, away.alt, '#fff'], 70)
  if (party) show += confetti([home.color, away.color, '#ffffff'], 70)
  const isMarked = isActed && !s.isShootout
  return {
    svg: `${head(css)}${base}${marks(isMarked ? k.shots.slice(0, -1) : k.shots, home, away)}${isMarked ? `<g class="new">${marks(k.shots.slice(-1), home, away)}</g>` : ''}${net('away', isGoal && side === 'away')}${net('home', isGoal && side === 'home')}${floods(v.phase === 'half' ? 0.2 : 0)}${act}${ends}${tag}${show}</svg>`,
    alt: `${home.city} ${k.score.home}, ${away.city} ${k.score.away}. ${s.text}`,
  }
}

const whenOf = (v: GameView, k: PitchView, now: number): string => {
  if (v.phase === 'final') return k.shootout !== null ? 'Full time, penalties' : k.period > 2 ? 'After extra time' : 'Full time'
  if (v.phase === 'half') return k.period === 1 ? 'Halftime' : k.period === 2 ? 'End of 90' : 'Extra time break'
  if (k.last.isShootout) return 'Penalties'
  return v.isReplay ? k.last.minute || 'Kickoff' : minuteNow(k.last, now) || 'Kickoff'
}
export function pitchLine(v: GameView, now: number): string {
  if (v.home === null || v.away === null) return v.note
  const k = v.pitch ?? null
  if (k === null) return `${v.home.abbr} v ${v.away.abbr}  ·  ${untilText(v.kickoff, now)}`
  return [`${v.home.abbr} ${k.score.home}  –  ${v.away.abbr} ${k.score.away}`, whenOf(v, k, now), k.shootout === null ? '' : `${k.shootout.home}–${k.shootout.away} on penalties`].filter(Boolean).join('  ·  ')
}

// ---- the scoreboard for the sidebar, 340 wide ----
export function pitchBoard(v: GameView, now: number): { source: string; alt: string } {
  const INK = '#eef7f0'
  const DIM = '#a3c2ae'
  let o = ''
  let y = 0
  const label = (text: string): void => { o += `<text x="14" y="${y}" ${SANS} font-size="10" letter-spacing="1.4" fill="${DIM}">${text}</text>` }
  const done = (): { source: string; alt: string } => ({
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${y}" width="340" height="${y}"><rect width="340" height="${y}" rx="12" fill="#0a1a10" fill-opacity="0.95"/>${o}</svg>`,
    alt: pitchLine(v, now),
  })
  if (v.home === null || v.away === null) {
    o = `<text x="170" y="44" text-anchor="middle" ${SANS} font-size="13" fill="${INK}">${esc(v.note || 'Looking for the game…')}</text>`
    y = 76
    return done()
  }
  const { home, away } = v
  const k = v.pitch ?? null
  o += teamRow(home, 12, k?.score.home ?? null) + teamRow(away, 62, k?.score.away ?? null)
  y = 128
  if (k === null) {
    o += beforeBlock(v, y, now)
    y += 54
    return done()
  }
  o += `<text x="14" y="${y + 14}" ${FONT} font-size="20" letter-spacing="1" fill="${INK}">${esc(whenOf(v, k, now).toUpperCase())}</text><text x="326" y="${y + 14}" text-anchor="end" ${FONT} font-size="17" fill="#ffc933">${k.shootout === null ? '' : `${k.shootout.home}–${k.shootout.away} PENS`}</text>`
  y += 30

  const u = 312 / 105
  const cy = r1(y + 34 * u)
  o += `<clipPath id="bp"><rect x="14" y="${y}" width="312" height="${r1(68 * u)}" rx="5"/></clipPath><g clip-path="url(#bp)">${grass(170, cy, u)}</g>`
  k.shots.forEach((s, i) => {
    const [x, at] = [r1(170 + s.x * u), r1(cy - s.y * u)]
    const ink = (s.side === 'home' ? home : away).color
    const isLast = i === k.shots.length - 1
    o += s.kind === 'goal' ? `<circle cx="${x}" cy="${at}" r="5.4" fill="#ffc933" stroke="#1b1206"/><circle cx="${x}" cy="${at}" r="2.6" fill="${ink}"/>`
      : s.kind === 'save' ? `<circle cx="${x}" cy="${at}" r="${isLast ? 4.6 : 3.2}" fill="${ink}" stroke="#fff" stroke-width="${isLast ? 1.8 : 1}"/>`
        : `<path d="M${r1(x - 2)} ${r1(at - 2)}l4 4m0 -4l-4 4" stroke="${lift(ink, 0.5)}" stroke-width="${isLast ? 2.2 : 1.3}"/>`
  })
  y += Math.round(68 * u) + 14
  o += `<text x="14" y="${y}" ${SANS} font-size="10" fill="${DIM}">${esc(away.abbr)} shoots left   <tspan fill="#ffc933">●</tspan> goal   ● saved   × off</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="10" fill="${DIM}">${esc(home.abbr)} shoots right</text>`
  y += 24

  if (v.phase !== 'final') {
    label('LATEST')
    y += 17
    for (const line of wrap(k.last.text, 50, 4)) {
      o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${esc(line)}</text>`
      y += 16
    }
    y += 10
  }

  const row = (side: Side, mark: string, text: string, minute: string, right: string): void => {
    o += `<rect x="14" y="${y - 10}" width="4" height="13" rx="2" fill="${lift((side === 'home' ? home : away).color)}"/><g transform="translate(30 ${y - 4})">${mark}</g><text x="42" y="${y}" ${SANS} font-size="12" fill="${INK}">${esc(text.slice(0, 27))}</text><text x="268" y="${y}" text-anchor="end" ${SANS} font-size="11" fill="${DIM}">${esc(minute)}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12" font-weight="600" fill="${INK}">${right}</text>`
    y += 18
  }
  // key plays (0.8.0) take the place of the goals and cards; a view kept by an older version lists those
  if (v.keys !== undefined && (v.keys.length > 0 || (v.keysHead ?? '') !== '')) {
    const got = keyBlock(v.keys, home, away, y, v.keysHead)
    o += got.svg
    y = got.y + 6
  } else {
  if (k.goals.length > 0) {
    label('GOALS')
    y += 18
    for (const g of k.goals.slice(-8)) row(g.side, '<circle r="4.5" fill="#ffc933"/>', `${g.who}${g.isOwn ? ' (own goal)' : g.isPenalty ? ' (pen)' : ''}`, g.minute, `${g.home}–${g.away}`)
    y += 10
  }
  if (k.cards.length > 0) {
    label('CARDS')
    y += 18
    for (const c of k.cards.slice(-8)) row(c.side, card(c.isRed, 12), c.who, c.minute, '')
    y += 10
  }
  }

  const stat = (name: string, a: string | number, b: string | number): void => {
    o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${a}</text><text x="170" y="${y}" text-anchor="middle" ${SANS} font-size="10" letter-spacing="1" fill="${DIM}">${name}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12.5" fill="${INK}">${b}</text>`
    y += 19
  }
  o += `<text x="14" y="${y}" ${FONT} font-size="15" letter-spacing="1" fill="${lift(home.color, 0.6)}">${esc(home.abbr)}</text><text x="326" y="${y}" text-anchor="end" ${FONT} font-size="15" letter-spacing="1" fill="${lift(away.color, 0.6)}">${esc(away.abbr)}</text>`
  y += 19
  if (k.home.possession !== null && k.away.possession !== null) stat('POSSESSION', `${Math.round(k.home.possession)}%`, `${Math.round(k.away.possession)}%`)
  stat('SHOTS', k.home.shots, k.away.shots)
  stat('ON TARGET', k.home.onTarget, k.away.onTarget)
  stat('CORNERS', k.home.corners, k.away.corners)
  stat('FOULS', k.home.fouls, k.away.fouls)
  stat('OFFSIDES', k.home.offsides, k.away.offsides)
  return done()
}
