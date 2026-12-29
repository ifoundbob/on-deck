// The rink from overhead, lying across the window. The away side always shoots at the left net and the home side at the right
// one, so both nets stand in the strips left open beside the chat. Above each net its team's score; below it the shots, the
// power play and the latest goals. Nothing covers the ice.
import { beforeBlock, keyBlock, teamRow, untilText, wrap } from './board'
import { confetti, esc, lift } from './field'
import { clockText, rinkPeriod } from './hockey'
import { surname } from './hoops'
import type { GameView, RinkView, Side, Team } from '../types'

const U = 5.2 // units a foot
const CX = 779
const CY = 500
const NET = 89 // the goal line, feet from centre ice
const FONT = `font-family="Impact, 'Arial Narrow', sans-serif"`
const SANS = `font-family="-apple-system, 'Helvetica Neue', sans-serif"`
const RED = '#c8283a'
const BLUE = '#1f5fae'
const r1 = (n: number): number => Math.round(n * 10) / 10
const place = (x: number, y: number): { x: number; y: number } => ({ x: r1(CX + x * U), y: r1(CY - y * U) })
const netX = (side: Side): number => r1(CX + (side === 'away' ? -NET : NET) * U)

/** The ice and its lines, centred on cx, cy, at u units a foot. The scoreboard draws the same one small. */
function ice(cx: number, cy: number, u: number, home: Team, id: string): string {
  const r = (n: number): number => r1(n * u)
  const at = (x: number): number => r1(cx + x * u)
  const top = r1(cy - 42.5 * u)
  const line = Math.max(1, r(0.5))
  const end = (k: 1 | -1): string => {
    const spots = [-22, 22].map(y => `<circle cx="${at(69 * k)}" cy="${r1(cy + y * u)}" r="${r(15)}" fill="none" stroke="${RED}" stroke-width="${line}"/><circle cx="${at(69 * k)}" cy="${r1(cy + y * u)}" r="${r(1.2)}" fill="${RED}"/><circle cx="${at(20 * k)}" cy="${r1(cy + y * u)}" r="${r(1.2)}" fill="${RED}"/>`).join('')
    return `${spots}<path d="M${at(NET * k)} ${top}V${r1(cy + 42.5 * u)}" stroke="${RED}" stroke-width="${line}"/><path d="M${at(25 * k)} ${top}V${r1(cy + 42.5 * u)}" stroke="${BLUE}" stroke-width="${r(1.4)}"/><path d="M${at(NET * k)} ${r1(cy - r(6))}A${r(6)} ${r(6)} 0 0 ${k > 0 ? 0 : 1} ${at(NET * k)} ${r1(cy + r(6))}Z" fill="#6db7e8" fill-opacity="0.75" stroke="${RED}" stroke-width="${line}"/>`
  }
  return `<clipPath id="${id}"><rect x="${at(-100)}" y="${top}" width="${r(200)}" height="${r(85)}" rx="${r(28)}"/></clipPath><g clip-path="url(#${id})"><rect x="${at(-100)}" y="${top}" width="${r(200)}" height="${r(85)}" fill="#dbe8ef"/>${end(-1)}${end(1)}<path d="M${at(0)} ${top}V${r1(cy + 42.5 * u)}" stroke="${RED}" stroke-width="${r(1.4)}"/><path d="M${at(0)} ${top}V${r1(cy + 42.5 * u)}" stroke="#fff" stroke-width="${r(0.5)}" stroke-dasharray="${r(2)} ${r(2)}"/><circle cx="${cx}" cy="${cy}" r="${r(15)}" fill="${home.color}" fill-opacity="0.92" stroke="${BLUE}" stroke-width="${line}"/></g>`
}

function ground(home: Team, away: Team): string {
  const dots = [home.color, lift(home.color), home.alt, '#cfd8de', away.color, '#71808c', home.color]
  let seats = ''
  for (let i = 0; i < 42; i++) seats += `<circle cx="${(i % 6) * 22 + 11 + (Math.floor(i / 6) % 2) * 8}" cy="${Math.floor(i / 6) * 22 + 11}" r="7" fill="${dots[(i * 5 + Math.floor(i / 6) * 3) % dots.length]}" fill-opacity="${0.3 + ((i * 7) % 5) * 0.08}"/>`
  const [x, y, w, h] = [CX - 100 * U, CY - 42.5 * U, 200 * U, 85 * U]
  // skate marks, a few long curves
  const cuts = [[-70, 20, 30, -34], [-40, -30, 20, 30], [10, 30, 80, -10], [-92, -8, -50, 26], [40, -32, 92, 12], [-20, 8, 50, 34]]
    .map(([a, b, c, d]) => { const p = place(a!, b!); const q = place(c!, d!); return `M${p.x} ${p.y}Q${r1((p.x + q.x) / 2 + 40)} ${r1((p.y + q.y) / 2 - 70)} ${q.x} ${q.y}` }).join('')
  return `<defs><pattern id="crowd" width="140" height="154" patternUnits="userSpaceOnUse">${seats}</pattern></defs><rect width="1600" height="1000" fill="#080d13"/><rect width="1600" height="1000" fill="url(#crowd)"/>` +
    // the boards: the home colour outside, white, and the yellow strip at the foot
    `<rect x="${x - 20}" y="${y - 20}" width="${w + 40}" height="${h + 40}" rx="${28 * U + 20}" fill="${home.color}"/><rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${h + 20}" rx="${28 * U + 10}" fill="#f4f8fa"/><rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="${28 * U + 4}" fill="#e6b93a"/>` +
    ice(CX, CY, U, home, 'ice') + `<path d="${cuts}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.6"/>` +
    `<text x="${CX}" y="${CY + 22}" text-anchor="middle" ${FONT} font-size="60" letter-spacing="2" fill="#fff">${esc(home.abbr)}</text>`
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

const net = (side: Side, isLit: boolean): string => {
  const k = side === 'away' ? -1 : 1
  return `<g transform="translate(${netX(side)} ${CY}) scale(${k} 1)"><g class="${isLit ? 'jolt' : ''}"><path d="M0 -17H14Q23 -17 23 -9V9Q23 17 14 17H0Z" fill="#fff" fill-opacity="0.75" stroke="#8b98a3" stroke-width="1.5"/><path d="M6 -17V17M12 -17V17M18 -15V15M0 -10H23M0 -3.4H23M0 3.4H23M0 10H23" stroke="#7d8b97" stroke-width="0.9"/><path d="M16 -17H0M0 17H16" stroke="${RED}" stroke-width="4" stroke-linecap="round"/></g><circle cx="40" r="7" fill="${isLit ? '#ff2a2a' : '#5a1418'}" stroke="#fff" stroke-width="1.5"/></g>`
}

function marks(tries: RinkView['tries'], home: Team, away: Team): string {
  return tries.map(s => {
    const p = place(s.x, s.y)
    const ink = (s.side === 'home' ? home : away).color
    if (s.kind === 'goal') return `<circle cx="${p.x}" cy="${p.y}" r="11" fill="#ffc933" stroke="#1b1206" stroke-width="1.5"/><circle cx="${p.x}" cy="${p.y}" r="6" fill="${ink}" stroke="#fff" stroke-width="1.5"/>`
    if (s.kind === 'save') return `<circle cx="${p.x}" cy="${p.y}" r="6" fill="${ink}" fill-opacity="0.88" stroke="#fff" stroke-width="1.6"/>`
    return `<path d="M${r1(p.x - 4)} ${r1(p.y - 4)}l8 8m0 -8l-8 8" stroke="#27343f" stroke-opacity="0.5" stroke-width="2.4" stroke-linecap="round"/>`
  }).join('')
}

/** A team's end of the window: the score over the net; the shots, the power play and the latest goals under it. */
function end(side: Side, t: Team, v: GameView): string {
  const x = side === 'away' ? 321 : 1228
  const k = v.rink ?? null
  const PANEL = `fill="#070c12" fill-opacity="0.86"`
  const isLong = t.city.length > 14
  let o = `<g transform="translate(${x} 78)"><rect x="-76" width="152" height="124" rx="10" ${PANEL}/><rect x="-76" width="152" height="36" rx="10" fill="${t.color}"/><rect x="-76" y="20" width="152" height="16" fill="${t.color}"/><text y="26" text-anchor="middle" ${FONT} font-size="${isLong ? 24 : t.city.length > 11 ? 16 : 21}" letter-spacing="${t.city.length > 11 && !isLong ? 0.5 : 1.3}" fill="#fff">${esc(isLong ? t.abbr : t.city.toUpperCase())}</text><text y="${k === null ? 92 : 106}" text-anchor="middle" ${FONT} font-size="${k === null ? (t.record.length > 7 ? 32 : 40) : 70}" letter-spacing="2" fill="#e8f5ff">${k === null ? esc(t.record) : k.score[side]}</text></g>`
  if (k === null) return o
  const me = k[side]
  o += `<g transform="translate(${x} 752)"><rect x="-76" width="152" height="36" rx="8" ${PANEL}/><text x="-64" y="25" ${FONT} font-size="17" letter-spacing="1" fill="#b9d3e4">${k.shootout === null ? 'SHOTS' : 'SHOOTOUT'}</text><text x="64" y="27" text-anchor="end" ${FONT} font-size="25" fill="#e8f5ff">${k.shootout === null ? me.shots : k.shootout[side]}</text></g>`
  if (k.power !== null && k.power.side === side) o += `<g transform="translate(${x} 794)"><g class="hot"><rect x="-76" width="152" height="34" rx="8" fill="#ffc933"/></g><text x="-66" y="24" ${FONT} font-size="${k.power.isTwo ? 18 : 16}" letter-spacing="0.5" fill="#231a02">${k.power.isTwo ? '5 ON 3' : 'POWER PLAY'}</text><text x="66" y="25" text-anchor="end" ${FONT} font-size="21" fill="#231a02">${clockText(k.power.left)}</text></g>`
  k.goals.filter(g => g.side === side).slice(-3).reverse().forEach((g, i) => {
    const name = g.who.length > 12 ? `${g.who.slice(0, 11)}…` : g.who
    o += `<g transform="translate(${x} ${850 + i * 34})" opacity="${1 - i * 0.2}"><rect x="-76" y="-15" width="152" height="30" rx="6" ${PANEL}/><circle cx="-63" r="5" fill="#ffc933"/><text x="-52" y="7" ${FONT} font-size="${name.length > 10 ? 12.5 : name.length > 8 ? 15 : 18}" letter-spacing="0.5" fill="#f1f8fc">${esc(name)}</text><text x="66" y="5" text-anchor="end" ${SANS} font-size="11" fill="#b9d3e4">${rinkPeriod(g.period, k.isPlayoff)}</text></g>`
  })
  return o
}

export const CSS = `.puck{animation:shot 1.1s cubic-bezier(.4,0,.7,1) .2s both}.tag{animation:tag 4s ease-out 1.1s both}.new{animation:show .4s ease-out 1.1s backwards}.jolt{animation:jolt .16s linear 1.1s 6}.lamp{opacity:0;animation:lamp .5s ease-in-out 1.1s 11}.turn{animation:turn 1.1s linear 1.1s 5}.hot{animation:hot 1.4s ease-in-out infinite alternate}.fall{opacity:0;animation:fall 6s linear both}.sweep{opacity:0;animation:sweep 2s ease-in-out 1.2s 2 both}.beam{opacity:.14;animation:beam 9s ease-in-out infinite alternate}@keyframes show{from{opacity:0}}@keyframes tag{0%{opacity:0;transform:scale(.7)}7%{opacity:1;transform:scale(1.1)}12%{transform:scale(1)}100%{opacity:1}}@keyframes jolt{50%{transform:translateX(4px)}}@keyframes lamp{50%{opacity:1}}@keyframes turn{to{transform:rotate(360deg)}}@keyframes hot{from{opacity:.75}to{opacity:1}}@keyframes fall{0%{transform:translateY(0) rotate(0deg);opacity:1}85%{opacity:1}100%{transform:translateY(1080px) rotate(520deg);opacity:0}}@keyframes sweep{0%{transform:translateX(-1700px);opacity:.55}100%{transform:translateX(1700px);opacity:.55}}@keyframes beam{from{transform:translateX(-60px)}to{transform:translateX(60px)}}`
const lights = (dim: number): string => `<defs><radialGradient id="dome" cx="50%" cy="50%" r="75%"><stop offset="0.4" stop-color="#04080d" stop-opacity="0"/><stop offset="1" stop-color="#04080d" stop-opacity="0.75"/></radialGradient><radialGradient id="lamp"><stop offset="0" stop-color="#f2faff" stop-opacity="0.9"/><stop offset="1" stop-color="#f2faff" stop-opacity="0"/></radialGradient><radialGradient id="red"><stop offset="0" stop-color="#ff2020" stop-opacity="0.95"/><stop offset="1" stop-color="#ff2020" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="#04080d" fill-opacity="${r1(0.2 + dim)}"/><rect width="1600" height="1000" fill="url(#dome)"/><g class="beam"><ellipse cx="330" cy="430" rx="420" ry="300" fill="url(#lamp)"/><ellipse cx="1240" cy="570" rx="420" ry="300" fill="url(#lamp)"/></g>`
const BLANK: Team = { id: '0', abbr: 'NHL', city: 'Home', name: '', color: '#274b66', alt: '#d5e3ec', record: '' }

export function rinkScene(v: GameView, fan: string, party = false): { svg: string; alt: string } {
  const home = v.home ?? BLANK
  const away = v.away ?? { ...BLANK, city: 'Away' }
  const head = (css: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${css}</style>`
  const base = groundOf(home, away)
  const k = v.rink ?? null
  const ends = v.home === null ? '' : end('away', away, { ...v, rink: k }) + end('home', home, { ...v, rink: k })
  if (k === null) {
    return {
      svg: `${head(CSS)}${base}${net('away', false)}${net('home', false)}${lights(0.2)}${ends}${party ? confetti([home.color, away.color, '#ffffff'], 60) : ''}</svg>`,
      alt: v.home === null ? 'An empty ice rink seen from above' : `${away.city} at ${home.city}: the empty rink from above`,
    }
  }
  const s = k.last
  const side: Side = s.side ?? 'home'
  const t = side === 'home' ? home : away
  const way = side === 'home' ? 1 : -1
  const isTry = s.kind === 'goal' || s.kind === 'save' || s.kind === 'miss' || s.kind === 'block'
  const isActed = v.isFresh && isTry && s.side !== null && s.at !== null
  const isGoal = v.isFresh && s.kind === 'goal' && s.side !== null
  let css = CSS
  let act = ''
  if (isActed && s.at !== null) {
    const from = place(s.at.x, s.at.y)
    const gx = netX(side)
    const far = from.y > CY ? 1 : -1
    const to = (x: number, y: number): string => `translate(${r1(x)}px,${r1(y)}px)`
    // in; off the goalie and away; past the post to the boards; into a body
    css += s.kind === 'goal' ? `@keyframes shot{0%{transform:${to(from.x, from.y)}}80%,100%{transform:${to(gx + way * 14, CY)}}}`
      : s.kind === 'save' ? `@keyframes shot{0%{transform:${to(from.x, from.y)};opacity:1}60%{transform:${to(gx - way * 14, CY)};opacity:1}100%{transform:${to(gx - way * 50, CY - far * 70)};opacity:0}}`
        : s.kind === 'miss' ? `@keyframes shot{0%{transform:${to(from.x, from.y)};opacity:1}70%{transform:${to(gx + way * 50, CY + far * 46)};opacity:1}100%{transform:${to(gx + way * 14, CY + far * 120)};opacity:0}}`
          : `@keyframes shot{0%{transform:${to(from.x, from.y)};opacity:1}45%{transform:${to(from.x + (gx - from.x) * 0.3, from.y + (CY - from.y) * 0.3)};opacity:1}100%{transform:${to(from.x + (gx - from.x) * 0.1, from.y + far * 90)};opacity:0}}`
    act = `<g class="puck"><ellipse rx="9" ry="7.5" fill="#0c0f12" stroke="#fff" stroke-width="1.6"/></g>`
  }
  const isRival = (home.abbr === fan || away.abbr === fan) && t.abbr !== fan
  const name = surname(s.who)
  const tagOf = (at: Side, big: string, small: string, ink: string, isLate: boolean): string => {
    const x = at === 'away' ? 321 : 1228
    const fit = small.length > 15 ? `${small.slice(0, 14)}…` : small
    return `<g transform="translate(${x} 210)"><g${v.isFresh ? ` class="${isLate ? 'tag' : 'new'}"` : ''}><rect x="-76" width="152" height="${fit === '' ? 44 : 62}" rx="9" fill="#070c12" fill-opacity="0.9" stroke="${lift(t.color, 0.5)}" stroke-width="3"/><text y="33" text-anchor="middle" ${FONT} font-size="${big.length > 9 ? 22 : 30}" letter-spacing="1" fill="${ink}">${big}</text>${fit === '' ? '' : `<text y="54" text-anchor="middle" ${FONT} font-size="16" letter-spacing="0.8" fill="#d3e5f0">${esc(fit)}</text>`}</g></g>`
  }
  const says: [string, string, string] | null = s.side === null ? null
    : s.kind === 'goal' ? ['GOAL!', name, '#ffc933']
      : s.kind === 'save' ? ['SAVED', name, '#ffffff'] : s.kind === 'miss' ? ['WIDE', name, '#b9cbd7'] : s.kind === 'block' ? ['BLOCKED', name, '#b9cbd7']
        : s.kind === 'hit' ? ['HIT', name, '#ffb27a'] : s.kind === 'take' ? ['STEAL', name, '#9fe0b4'] : s.kind === 'penalty' ? ['PENALTY', `${s.minutes} MIN ${s.type.toUpperCase()}`, '#ff8a7a'] : null
  // a goal is called at both ends
  const tag = says === null || v.phase !== 'live' ? '' : s.kind === 'goal' ? tagOf('away', ...says, true) + tagOf('home', ...says, true) : tagOf(side, ...says, isActed)

  let show = ''
  if (isGoal) {
    const x = netX(side) + way * 40
    show += `<g transform="translate(${r1(x)} ${CY})"><circle class="lamp" r="230" fill="url(#red)"/><g class="turn"><path class="lamp" d="M0 0L240 -60V60ZM0 0L-240 -60V60Z" fill="#ff3b30" fill-opacity="0.4"/></g></g>`
    show += `<defs><linearGradient id="sw"><stop offset="0" stop-color="${t.color}" stop-opacity="0"/><stop offset="0.5" stop-color="${lift(t.color, 0.5)}"/><stop offset="1" stop-color="${t.color}" stop-opacity="0"/></linearGradient></defs><rect class="sweep" width="1600" height="1000" fill="url(#sw)"/>`
    if (!isRival) show += confetti([t.color, lift(t.color, 0.6), '#ffffff'], 40)
  }
  if (v.phase === 'final' && k.score.home !== k.score.away) show += confetti(k.score.home > k.score.away ? [home.color, home.alt, '#fff'] : [away.color, away.alt, '#fff'], 70)
  if (party) show += confetti([home.color, away.color, '#ffffff'], 70)
  // the new mark appears as the puck lands; a shootout leaves none
  const isMarked = isActed && !s.isShootout
  return {
    svg: `${head(css)}${base}${marks(isMarked ? k.tries.slice(0, -1) : k.tries, home, away)}${isMarked ? `<g class="new">${marks(k.tries.slice(-1), home, away)}</g>` : ''}${net('away', isGoal && side === 'away')}${net('home', isGoal && side === 'home')}${lights(v.phase === 'half' ? 0.2 : 0)}${act}${ends}${tag}${show}</svg>`,
    alt: `${away.city} ${k.score.away}, ${home.city} ${k.score.home}. ${s.text}`,
  }
}

const whenOf = (v: GameView, k: RinkView): string => {
  const name = rinkPeriod(k.period, k.isPlayoff)
  if (v.phase === 'final') return k.period <= 3 ? 'Final' : `Final, ${name}`
  if (v.phase === 'half') return k.period === 1 ? '1st intermission' : k.period === 2 ? '2nd intermission' : `End of ${name}`
  return k.shootout !== null ? 'Shootout' : `${name} ${k.clock}`
}
const powerText = (v: GameView, k: RinkView): string => (k.power === null ? '' : `${k.power.side === 'home' ? v.home!.abbr : v.away!.abbr} ${k.power.isTwo ? '5 on 3' : 'power play'} ${clockText(k.power.left)}`)

export function rinkLine(v: GameView, now: number): string {
  if (v.home === null || v.away === null) return v.note
  const k = v.rink ?? null
  if (k === null) return `${v.away.abbr} at ${v.home.abbr}  ·  ${untilText(v.kickoff, now, 'Puck drop')}`
  return [`${v.away.abbr} ${k.score.away}  –  ${v.home.abbr} ${k.score.home}`, whenOf(v, k), k.shootout === null ? powerText(v, k) : `${k.shootout.away}–${k.shootout.home} in the shootout`].filter(Boolean).join('  ·  ')
}

// ---- the scoreboard for the sidebar, 340 wide ----
export function rinkBoard(v: GameView, now: number): { source: string; alt: string } {
  const INK = '#e9f3f9'
  const DIM = '#9db8c9'
  let o = ''
  let y = 0
  const label = (at: number, text: string): string => `<text x="14" y="${at}" ${SANS} font-size="10" letter-spacing="1.4" fill="${DIM}">${esc(text)}</text>`
  const done = (): { source: string; alt: string } => ({
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${y}" width="340" height="${y}"><rect width="340" height="${y}" rx="12" fill="#0b151d" fill-opacity="0.95"/>${o}</svg>`,
    alt: rinkLine(v, now),
  })
  if (v.home === null || v.away === null) {
    o = `<text x="170" y="44" text-anchor="middle" ${SANS} font-size="13" fill="${INK}">${esc(v.note || 'Looking for the game…')}</text>`
    y = 76
    return done()
  }
  const { home, away } = v
  const k = v.rink ?? null
  o += teamRow(away, 12, k?.score.away ?? null) + teamRow(home, 62, k?.score.home ?? null)
  y = 128
  if (k === null) {
    o += beforeBlock(v, y, now, 'Puck drop')
    y += 54
    return done()
  }
  o += `<text x="14" y="${y + 14}" ${FONT} font-size="20" letter-spacing="1" fill="${INK}">${esc(whenOf(v, k).toUpperCase())}</text><text x="326" y="${y + 14}" text-anchor="end" ${FONT} font-size="${k.power === null ? 20 : 17}" fill="#ffc933">${esc(k.power === null ? '' : powerText(v, k).toUpperCase())}</text>`
  y += 38

  const n = Math.max(3, k.home.periods.length)
  const hasSo = k.shootout !== null
  const cols = n + (hasSo ? 1 : 0)
  const cx = (i: number): number => r1(98 + (i * 220) / cols)
  for (let i = 0; i < n; i++) o += `<text x="${cx(i)}" y="${y}" text-anchor="middle" ${SANS} font-size="10" fill="${DIM}">${rinkPeriod(i + 1, k.isPlayoff)}</text>`
  if (hasSo) o += `<text x="${cx(n)}" y="${y}" text-anchor="middle" ${SANS} font-size="10" fill="${DIM}">SO</text>`
  o += `<text x="326" y="${y}" text-anchor="end" ${SANS} font-size="10" fill="${DIM}">T</text>`
  for (const [i, side, t] of [[0, 'away', away], [1, 'home', home]] as const) {
    const at = y + 18 + i * 18
    o += `<rect x="14" y="${at - 10}" width="4" height="13" rx="2" fill="${lift(t.color)}"/><text x="26" y="${at}" ${SANS} font-size="12.5" font-weight="600" fill="${INK}">${esc(t.abbr)}</text>`
    for (let p = 0; p < n; p++) o += `<text x="${cx(p)}" y="${at}" text-anchor="middle" ${SANS} font-size="12.5" fill="${INK}" fill-opacity="${k[side].periods[p] === undefined ? 0.35 : 1}">${k[side].periods[p] ?? '–'}</text>`
    if (k.shootout !== null) o += `<text x="${cx(n)}" y="${at}" text-anchor="middle" ${SANS} font-size="12.5" fill="${INK}">${k.shootout[side]}</text>`
    o += `<text x="326" y="${at}" text-anchor="end" ${SANS} font-size="12.5" font-weight="700" fill="${INK}">${k.score[side]}</text>`
  }
  y += 56

  const u = 312 / 200
  const cy = r1(y + 42.5 * u)
  o += `<rect x="12" y="${y - 2}" width="316" height="${r1(85 * u + 4)}" rx="${r1(28 * u + 2)}" fill="#f4f8fa"/>${ice(170, cy, u, home, 'bice')}`
  k.tries.forEach((s, i) => {
    const x = r1(170 + s.x * u)
    const at = r1(cy - s.y * u)
    const ink = (s.side === 'home' ? home : away).color
    const isLast = i === k.tries.length - 1
    o += s.kind === 'goal' ? `<circle cx="${x}" cy="${at}" r="5" fill="#ffc933" stroke="#1b1206" stroke-width="1"/><circle cx="${x}" cy="${at}" r="2.4" fill="${ink}"/>`
      : s.kind === 'save' ? `<circle cx="${x}" cy="${at}" r="${isLast ? 4.4 : 2.9}" fill="${ink}" stroke="#fff" stroke-width="${isLast ? 1.6 : 0.8}"/>`
        : `<path d="M${r1(x - 1.8)} ${r1(at - 1.8)}l3.6 3.6m0 -3.6l-3.6 3.6" stroke="#27343f" stroke-opacity="${isLast ? 1 : 0.5}" stroke-width="${isLast ? 1.8 : 1.1}"/>`
  })
  y += Math.round(85 * u) + 18
  o += `<text x="14" y="${y}" ${SANS} font-size="10" fill="${DIM}">${esc(away.abbr)} shoots left   <tspan fill="#ffc933">●</tspan> goal   ● saved   × off</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="10" fill="${DIM}">${esc(home.abbr)} shoots right</text>`
  y += 24

  if (v.phase !== 'final') {
    o += label(y, 'LAST PLAY')
    y += 17
    for (const line of wrap(k.last.text, 50, 3)) {
      o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${esc(line)}</text>`
      y += 16
    }
    y += 10
  }

  // key plays (0.8.0): goals, penalties, the goalie pulled, and shots on goal by period above them; a view kept by an older
  // version lists its goals
  if (v.keys !== undefined && (v.keys.length > 0 || (v.keysHead ?? '') !== '')) {
    const got = keyBlock(v.keys, home, away, y, v.keysHead)
    o += got.svg
    y = got.y + 6
  } else if (k.goals.length > 0) {
    o += label(y, 'GOALS')
    y += 18
    for (const g of k.goals.slice(-8)) {
      const t = g.side === 'home' ? home : away
      o += `<rect x="14" y="${y - 10}" width="4" height="13" rx="2" fill="${lift(t.color)}"/><text x="26" y="${y}" ${SANS} font-size="12" fill="${INK}">${esc(`${t.abbr} ${g.who}`.slice(0, 24))}${g.isPower ? `<tspan fill="#ffc933" font-size="10">  PP</tspan>` : g.isShort ? `<tspan fill="#ffc933" font-size="10">  SH</tspan>` : ''}</text><text x="262" y="${y}" text-anchor="end" ${SANS} font-size="11" fill="${DIM}">${rinkPeriod(g.period, k.isPlayoff)} ${g.clock}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12" font-weight="600" fill="${INK}">${g.away}–${g.home}</text>`
      y += 18
    }
    y += 10
  }

  const row = (name: string, a: string | number, b: string | number): void => {
    o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${a}</text><text x="170" y="${y}" text-anchor="middle" ${SANS} font-size="10" letter-spacing="1" fill="${DIM}">${name}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12.5" fill="${INK}">${b}</text>`
    y += 19
  }
  o += `<text x="14" y="${y}" ${FONT} font-size="15" letter-spacing="1" fill="${lift(away.color, 0.6)}">${esc(away.abbr)}</text><text x="326" y="${y}" text-anchor="end" ${FONT} font-size="15" letter-spacing="1" fill="${lift(home.color, 0.6)}">${esc(home.abbr)}</text>`
  y += 19
  row('SHOTS ON GOAL', k.away.shots, k.home.shots)
  row('POWER-PLAY GOALS', k.away.powerGoals, k.home.powerGoals)
  row('FACE-OFFS WON', k.away.faceoffs, k.home.faceoffs)
  row('HITS', k.away.hits, k.home.hits)
  row('PENALTY MINUTES', k.away.pim, k.home.pim)
  return done()
}
