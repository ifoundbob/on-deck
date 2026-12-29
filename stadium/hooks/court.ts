// The basketball court from overhead, lying across the window. The away side always shoots at the left hoop and the home side
// at the right one, so both hoops stand in the strips left open beside the chat and every basket
// is seen. Above each hoop its team's score, below it the latest baskets, the fouls and the top scorer.
import { LEAGUES, lengthOf, periodName } from './leagues'
import { winBlock, beforeBlock, keyBlock, teamRow, untilText, wrap } from './board'
import { confetti, esc, lift } from './field'
import type { GameView, HoopTeam, HoopView, Side, Sport, Team } from '../types'

const U = 11 // units a foot
const CY = 500
const BASE_L = 262
const BASE_R = BASE_L + 94 * U
const RIM = 5.25 * U
const RIM_L = BASE_L + RIM
const RIM_R = BASE_R - RIM
const TOP = CY - 25 * U
const FONT = `font-family="Impact, 'Arial Narrow', sans-serif"`
const SANS = `font-family="-apple-system, 'Helvetica Neue', sans-serif"`
const CHALK = '#fff8ea'
const r1 = (n: number): number => Math.round(n * 10) / 10

const rimOf = (side: Side): number => (side === 'away' ? RIM_L : RIM_R)
/** A shot's place on the court: feet out from its own rim, feet across. */
export const placeOf = (side: Side, x: number, y: number): { x: number; y: number } =>
  side === 'away' ? { x: r1(RIM_L + y * U), y: r1(CY - (x - 25) * U) } : { x: r1(RIM_R - y * U), y: r1(CY + (x - 25) * U) }

/** One half of the court's lines, drawn for the left; the right is the same turned round. left: where its baseline is. */
export function halfCourt(b: number, cy: number, u: number, paint: string, line: number, sport: Sport): string {
  const { lane, arc, corner } = LEAGUES[sport]
  const rim = b + 5.25 * u
  const r = (n: number): number => r1(n * u)
  // the three-point line: straight for 14 feet from the baseline in the corners, then the arc
  const bend = rim + Math.sqrt(arc ** 2 - corner ** 2) * u
  return `<rect x="${b}" y="${cy - r(lane / 2)}" width="${r(19)}" height="${r(lane)}" fill="${paint}" fill-opacity="0.9"/><rect x="${b}" y="${cy - r(lane / 2)}" width="${r(19)}" height="${r(lane)}" fill="#120a05" fill-opacity="0.42"/>` +
    `<g fill="none" stroke="${CHALK}" stroke-opacity="0.88" stroke-width="${line}"><rect x="${b}" y="${cy - r(lane / 2)}" width="${r(19)}" height="${r(lane)}"/>` +
    `<path d="M${b + r(19)} ${cy - r(6)}A${r(6)} ${r(6)} 0 0 1 ${b + r(19)} ${cy + r(6)}"/><path d="M${b + r(19)} ${cy - r(6)}A${r(6)} ${r(6)} 0 0 0 ${b + r(19)} ${cy + r(6)}" stroke-dasharray="${r(1.2)} ${r(1)}"/>` +
    `<path d="M${b} ${cy - r(corner)}H${r1(bend)}A${r(arc)} ${r(arc)} 0 0 1 ${r1(bend)} ${cy + r(corner)}H${b}"/><path d="M${r1(rim)} ${cy - r(4)}A${r(4)} ${r(4)} 0 0 1 ${r1(rim)} ${cy + r(4)}"/></g>`
}

function ground(home: Team, away: Team, sport: Sport): string {
  // boards: long planks in four close tones
  const tones = ['#b98249', '#b07a42', '#c08a50', '#a9733d']
  let planks = ''
  for (let i = 0; i < 12; i++) planks += `<rect x="${-((i * 67) % 220)}" y="${i * 9}" width="220" height="9" fill="${tones[(i * 5) % 4]}"/><rect x="${220 - ((i * 67) % 220)}" y="${i * 9}" width="220" height="9" fill="${tones[(i * 5 + 2) % 4]}"/><path d="M0 ${i * 9}H220M${(220 - ((i * 67) % 220)) % 220} ${i * 9}v9" stroke="#7d5228" stroke-opacity="0.45" stroke-width="0.8"/>`
  const dots = [home.color, lift(home.color), home.alt, '#d9d2c5', away.color, '#8c7a68', home.color]
  let seats = ''
  for (let i = 0; i < 42; i++) seats += `<circle cx="${(i % 6) * 22 + 11 + (Math.floor(i / 6) % 2) * 8}" cy="${Math.floor(i / 6) * 22 + 11}" r="7" fill="${dots[(i * 5 + Math.floor(i / 6) * 3) % dots.length]}" fill-opacity="${0.3 + ((i * 7) % 5) * 0.08}"/>`
  const W = BASE_R - BASE_L
  const H = 50 * U
  return `<defs><pattern id="wood" width="220" height="108" patternUnits="userSpaceOnUse">${planks}</pattern><pattern id="crowd" width="140" height="154" patternUnits="userSpaceOnUse">${seats}</pattern></defs>` +
    `<rect width="1600" height="1000" fill="#120c09"/><rect width="1600" height="1000" fill="url(#crowd)"/>` +
    `<rect x="${BASE_L - 78}" y="${TOP - 34}" width="${W + 156}" height="${H + 68}" fill="${home.color}"/><rect x="${BASE_L - 78}" y="${TOP - 34}" width="${W + 156}" height="${H + 68}" fill="#000" fill-opacity="0.35"/>` +
    `<rect x="${BASE_L}" y="${TOP}" width="${W}" height="${H}" fill="url(#wood)"/>` +
    halfCourt(BASE_L, CY, U, home.color, 4, sport) + `<g transform="translate(${BASE_L + BASE_R} 0) scale(-1 1)">${halfCourt(BASE_L, CY, U, home.color, 4, sport)}</g>` +
    `<g fill="none" stroke="${CHALK}" stroke-opacity="0.88" stroke-width="5"><rect x="${BASE_L}" y="${TOP}" width="${W}" height="${H}"/><path d="M${(BASE_L + BASE_R) / 2} ${TOP}V${TOP + H}" stroke-width="4"/></g>` +
    `<circle cx="${(BASE_L + BASE_R) / 2}" cy="${CY}" r="${6 * U}" fill="${home.color}" stroke="${CHALK}" stroke-width="4"/><text x="${(BASE_L + BASE_R) / 2}" y="${CY + 17}" text-anchor="middle" ${FONT} font-size="48" fill="#fff">${esc(home.abbr)}</text>`
}
const kept = new Map<string, string>()
function groundOf(home: Team, away: Team, sport: Sport): string {
  const key = `${sport}-${home.id}-${away.id}`
  let g = kept.get(key)
  if (g === undefined) {
    g = ground(home, away, sport)
    kept.clear()
    kept.set(key, g)
  }
  return g
}

const hoop = (side: Side, act: string): string => {
  const x = rimOf(side)
  const back = side === 'away' ? -1 : 1
  return `<g transform="translate(${x} ${CY})"><path d="M${back * 14} -33V33" stroke="#f7fafc" stroke-width="7" stroke-linecap="round"/><path d="M${back * 14} 0H${back * 8}" stroke="#ff6a1f" stroke-width="6"/><g class="${act}"><circle r="11" fill="#1a0f08" fill-opacity="0.45" stroke="#fff" stroke-width="8.5"/><circle r="11" fill="none" stroke="#ff6a1f" stroke-width="5"/><path d="M-8 -6L8 6M-8 6L8 -6M0 -10V10M-10 0H10" stroke="#fff" stroke-opacity="0.75" stroke-width="1.3"/></g></g>`
}

const marks = (h: HoopView, home: Team, away: Team, hideLast: boolean): string => {
  const shots = hideLast ? h.shots.slice(0, -1) : h.shots
  return shots.map(s => {
    const p = placeOf(s.side, s.x, s.y)
    const ink = lift((s.side === 'home' ? home : away).color, 0.5)
    return s.isMade
      ? `<circle cx="${p.x}" cy="${p.y}" r="${s.isThree ? 8.5 : 7}" fill="${ink}" stroke="#fff" stroke-width="2" fill-opacity="0.92"/>`
      : `<path d="M${p.x - 5} ${p.y - 5}l10 10m0 -10l-10 10" stroke="#20130a" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/>`
  }).join('')
}

/** A team's end of the window: its score over the hoop, and under it the latest baskets, the fouls and the top scorer. */
function end(side: Side, t: Team, v: GameView): string {
  const x = side === 'away' ? 321 : 1228
  const h = v.hoops
  const me = h === null ? null : h[side]
  const score = h === null ? t.record : String(h.last[side])
  let o = `<g transform="translate(${x} 78)"><rect x="-76" width="152" height="124" rx="10" fill="#0d0906" fill-opacity="0.86"/><rect x="-76" width="152" height="36" rx="10" fill="${t.color}"/><rect x="-76" y="20" width="152" height="16" fill="${t.color}"/><text y="26" text-anchor="middle" ${FONT} font-size="${t.city.length > 14 ? 24 : t.city.length > 11 ? 16 : 21}" letter-spacing="${t.city.length > 11 && t.city.length <= 14 ? 0.5 : 1.3}" fill="#fff">${esc(t.city.length > 14 ? t.abbr : t.city.toUpperCase())}</text><text y="${h === null ? 94 : 106}" text-anchor="middle" ${FONT} font-size="${h === null ? 40 : 70}" letter-spacing="2" fill="#ffe9c4">${esc(score)}</text></g>`
  if (h === null || me === null) return o
  if (h.run !== null && h.run.side === side && h.run.points >= 7) {
    o += `<g transform="translate(${x} 250)"><g class="hot"><rect x="-70" y="-21" width="140" height="42" rx="8" fill="#ff7a1a"/></g><text y="10" text-anchor="middle" ${FONT} font-size="27" letter-spacing="1" fill="#231002">${h.run.points}–0 RUN</text></g>`
  }
  // the newest on top
  h.baskets.filter(b => b.side === side).slice(-4).reverse().forEach((b, i) => {
    const name = b.who.length > 11 ? `${b.who.slice(0, 10)}…` : b.who
    o += `<g transform="translate(${x} ${628 + i * 36})" opacity="${1 - i * 0.2}"><rect x="-74" y="-16" width="148" height="32" rx="6" fill="#0d0906" fill-opacity="0.78"/><text x="-64" y="8" ${FONT} font-size="${name.length > 8 ? 16 : 20}" letter-spacing="0.5" fill="#fff5e2">${esc(name)}</text><text x="64" y="9" text-anchor="end" ${FONT} font-size="23" fill="${b.points === 3 ? '#ffc933' : '#fff5e2'}">+${b.points}</text></g>`
  })
  const { bonus } = LEAGUES[v.sport]
  const pips = Array.from({ length: bonus }, (_, i) => `<circle cx="${r1(-2 + (i * 64) / (bonus - 1))}" cy="18" r="${bonus > 5 ? 4.2 : 5.5}" fill="${i < me.fouls ? '#ff5b45' : 'none'}" stroke="${i < me.fouls ? '#ff5b45' : '#c9b79c'}" stroke-width="1.6"/>`).join('')
  o += `<g transform="translate(${x} 806)"><rect x="-76" width="152" height="${me.top === '' ? 38 : 92}" rx="8" fill="#0d0906" fill-opacity="0.82"/><text x="-64" y="24" ${FONT} font-size="17" letter-spacing="1" fill="#e9d8bd">FOULS</text>${pips}${me.top === '' ? '' : `<path d="M-64 40H64" stroke="#e9d8bd" stroke-opacity="0.25"/><text x="-64" y="58" ${SANS} font-size="10.5" letter-spacing="1.2" fill="#c9b79c">TOP SCORER</text><text x="-64" y="80" ${FONT} font-size="${me.top.length > 9 ? 15 : 19}" letter-spacing="0.5" fill="#fff5e2">${esc(me.top.slice(0, 13))}</text><text x="64" y="81" text-anchor="end" ${FONT} font-size="24" fill="#ffc933">${me.topPoints}</text>`}</g>`
  return o
}

const CSS = `.ball{animation:shot 1.9s ease-in-out .2s both}.tag{animation:tag 5s ease-out 1.9s both}.rim{animation:rim .5s ease-out 1.9s 2}.slam{animation:rim .22s ease-in-out 1.7s 6}.new{animation:show .4s ease-out 1.9s backwards}.ring{opacity:0;animation:ring 1.1s ease-out 1.9s 2}.hot{animation:hot 1.4s ease-in-out infinite alternate}.fall{opacity:0;animation:fall 6s linear both}.sweep{opacity:0;animation:sweep 2.4s ease-in-out 2s both}.beam{opacity:.16;animation:beam 9s ease-in-out infinite alternate}@keyframes show{from{opacity:0}}@keyframes tag{0%{opacity:0;transform:scale(.7)}7%{opacity:1;transform:scale(1.08)}12%{transform:scale(1)}100%{opacity:1}}@keyframes rim{50%{transform:scale(1.18,.86)}}@keyframes ring{from{opacity:.95;transform:scale(1)}to{opacity:0;transform:scale(7)}}@keyframes hot{from{opacity:.72}to{opacity:1}}@keyframes fall{0%{transform:translateY(0) rotate(0deg);opacity:1}85%{opacity:1}100%{transform:translateY(1080px) rotate(520deg);opacity:0}}@keyframes sweep{0%{transform:translateX(-1700px);opacity:.6}100%{transform:translateX(1700px);opacity:.6}}@keyframes beam{from{transform:translateX(-60px)}to{transform:translateX(60px)}}`
const head = (css: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${css}</style>`
const lights = (dim: number): string => `<defs><radialGradient id="dome" cx="50%" cy="50%" r="75%"><stop offset="0.4" stop-color="#0c0603" stop-opacity="0"/><stop offset="1" stop-color="#0c0603" stop-opacity="0.75"/></radialGradient><radialGradient id="lamp"><stop offset="0" stop-color="#fff6e4" stop-opacity="0.9"/><stop offset="1" stop-color="#fff6e4" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="#0c0603" fill-opacity="${0.16 + dim}"/><rect width="1600" height="1000" fill="url(#dome)"/><g class="beam"><ellipse cx="330" cy="430" rx="420" ry="300" fill="url(#lamp)"/><ellipse cx="1240" cy="570" rx="420" ry="300" fill="url(#lamp)"/></g>`
const BALL = `<circle r="13" fill="#d9772b" stroke="#3a1a08" stroke-width="2"/><path d="M-13 0H13M0 -13V13M-9 -9Q0 0 -9 9M9 -9Q0 0 9 9" fill="none" stroke="#3a1a08" stroke-width="1.6"/>`
const BLANK: Team = { id: '0', abbr: 'NBA', city: 'Home', name: '', color: '#7a3b1c', alt: '#e8d9c0', record: '' }

export function courtScene(v: GameView, fan: string, party = false): { svg: string; alt: string } {
  const home = v.home ?? BLANK
  const away = v.away ?? { ...BLANK, city: 'Away' }
  const base = groundOf(home, away, v.sport)
  const h = v.hoops
  const ends = v.home === null ? '' : end('away', away, v) + end('home', home, v)
  if (h === null) {
    return {
      svg: `${head(CSS)}${base}${hoop('away', '')}${hoop('home', '')}${lights(0.2)}${ends}${party ? confetti([home.color, away.color, '#ffffff'], 60) : ''}</svg>`,
      alt: v.home === null ? 'An empty basketball court seen from above' : `${away.city} at ${home.city}: the empty court from above`,
    }
  }
  const s = h.last
  const side: Side = s.side ?? 'home'
  const t = side === 'home' ? home : away
  const isShot = v.isFresh && s.side !== null && (s.kind === 'free' || (s.kind === 'shot' && s.at !== null))
  const rim = rimOf(side)
  const out = side === 'away' ? 1 : -1
  let css = CSS
  let act = ''
  if (isShot) {
    const from = s.at === null ? { x: rim + out * 13.75 * U, y: CY } : placeOf(side, s.at.x, s.at.y)
    const mid = { x: r1((from.x + rim) / 2), y: r1((from.y + CY) / 2) }
    // made: up, through the rim and gone; missed: off the rim and away
    css += s.isMade
      ? `@keyframes shot{0%{transform:translate(${from.x}px,${from.y}px);opacity:1}45%{transform:translate(${mid.x}px,${mid.y}px) scale(2)}88%{transform:translate(${r1(rim)}px,${CY}px) scale(1);opacity:1}100%{transform:translate(${r1(rim)}px,${CY}px) scale(.55);opacity:0}}`
      : `@keyframes shot{0%{transform:translate(${from.x}px,${from.y}px);opacity:1}42%{transform:translate(${mid.x}px,${mid.y}px) scale(2)}78%{transform:translate(${r1(rim + out * 12)}px,${CY - 8}px) scale(1);opacity:1}100%{transform:translate(${r1(rim + out * 34)}px,${CY - 78}px) scale(1.15);opacity:0}}`
    act = `${s.isMade ? `<g transform="translate(${r1(rim)} ${CY})"><circle class="ring" r="12" fill="none" stroke="${s.isThree ? '#ffc933' : '#fff'}" stroke-width="2.5"/></g>` : ''}<g class="ball">${BALL}</g>`
  }

  // what just happened, over the hoop of the side it belongs to
  const x = side === 'away' ? 321 : 1228
  const short = surnameFit(s.who)
  const isRival = (home.abbr === fan || away.abbr === fan) && t.abbr !== fan
  const says: [string, string, string] | null = s.side === null ? null
    : s.kind === 'shot' && s.isMade ? [s.isThree ? 'THREE!' : s.isDunk ? 'DUNK!' : 'GOOD', short, s.isThree ? '#ffc933' : '#ffffff']
      : s.kind === 'free' ? [s.isMade ? 'FREE THROW' : 'NO GOOD', short, s.isMade ? '#ffffff' : '#c9b79c']
        : s.kind === 'shot' ? [/block/i.test(s.text) ? 'BLOCKED' : 'NO GOOD', short, '#c9b79c']
          : s.kind === 'turnover' ? ['TURNOVER', '', '#ff8a6a'] : s.kind === 'foul' ? ['FOUL', '', '#ff8a6a'] : s.kind === 'timeout' ? ['TIMEOUT', '', '#bfe3ff'] : null
  const tag = says === null || v.phase !== 'live' ? '' : `<g transform="translate(${x} 338)"><g${v.isFresh ? ` class="${isShot ? 'tag' : 'new'}"` : ''}><rect x="-76" y="-34" width="152" height="${says[1] === '' ? 52 : 74}" rx="9" fill="#0d0906" fill-opacity="0.88" stroke="${lift(t.color, 0.5)}" stroke-width="3"/><text y="3" text-anchor="middle" ${FONT} font-size="${says[0].length > 8 ? 25 : 32}" letter-spacing="1" fill="${says[2]}">${says[0]}</text>${says[1] === '' ? '' : `<text y="28" text-anchor="middle" ${FONT} font-size="18" letter-spacing="1" fill="#f3e3c8">${esc(says[1])}</text>`}</g></g>`

  let show = ''
  if (v.isFresh && h.isLeadChange) show += `<defs><linearGradient id="sw"><stop offset="0" stop-color="${t.color}" stop-opacity="0"/><stop offset="0.5" stop-color="${lift(t.color, 0.5)}"/><stop offset="1" stop-color="${t.color}" stop-opacity="0"/></linearGradient></defs><rect class="sweep" width="1600" height="1000" fill="url(#sw)"/>`
  if (v.isFresh && s.isMade && !isRival && (s.isDunk || (h.run !== null && h.run.points >= 7))) show += confetti([t.color, lift(t.color, 0.6), '#ffffff'], 26)
  if (v.phase === 'final' && s.home !== s.away) show += confetti(s.home > s.away ? [home.color, home.alt, '#fff'] : [away.color, away.alt, '#fff'], 70)
  if (party) show += confetti([home.color, away.color, '#ffffff'], 70)
  const rimAct = (one: Side): string => (isShot && s.isMade && one === side ? (s.isDunk ? 'slam' : 'rim') : '')
  return {
    svg: `${head(css)}${base}${marks(h, home, away, isShot && s.kind === 'shot')}${isShot && s.kind === 'shot' ? `<g class="new">${marks({ ...h, shots: h.shots.slice(-1) }, home, away, false)}</g>` : ''}${hoop('away', rimAct('away'))}${hoop('home', rimAct('home'))}${lights(v.phase === 'half' ? 0.2 : 0)}${act}${ends}${tag}${show}</svg>`,
    alt: `${away.city} ${s.away}, ${home.city} ${s.home}. ${s.text}`,
  }
}
const surnameFit = (name: string): string => {
  const last = (name.split(' ').slice(1).join(' ') || name).toUpperCase()
  return last.length > 14 ? `${last.slice(0, 13)}…` : last
}

export function hoopLine(v: GameView, now: number): string {
  if (v.home === null || v.away === null) return v.note
  const h = v.hoops
  if (h === null) return `${v.away.abbr} at ${v.home.abbr}  ·  ${untilText(v.kickoff, now, 'Tip-off')}`
  const when = v.phase === 'final' ? 'Final' : v.phase === 'half' ? 'Halftime' : h.last.kind === 'end' ? `End of ${periodName(v.sport, h.last.period)}` : `${periodName(v.sport, h.last.period)} ${h.last.clock}`
  const run = v.phase === 'live' && h.run !== null && h.run.points >= 7 ? `${h.run.side === 'home' ? v.home.abbr : v.away.abbr} on a ${h.run.points}–0 run` : ''
  return [`${v.away.abbr} ${h.last.away}  –  ${v.home.abbr} ${h.last.home}`, when, run].filter(Boolean).join('  ·  ')
}

// ---- the scoreboard for the sidebar, 340 wide ----
export function hoopBoard(v: GameView, now: number): { source: string; alt: string } {
  let o = ''
  let y = 0
  const INK = '#f6ead6'
  const DIM = '#c4ae90'
  const label = (at: number, text: string): string => `<text x="14" y="${at}" ${SANS} font-size="10" letter-spacing="1.4" fill="${DIM}">${esc(text)}</text>`
  const done = (): { source: string; alt: string } => ({
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${y}" width="340" height="${y}"><rect width="340" height="${y}" rx="12" fill="#1a110b" fill-opacity="0.95"/>${o}</svg>`,
    alt: hoopLine(v, now),
  })
  if (v.home === null || v.away === null) {
    o = `<text x="170" y="44" text-anchor="middle" ${SANS} font-size="13" fill="${INK}">${esc(v.note || 'Looking for the game…')}</text>`
    y = 76
    return done()
  }
  const { home, away, hoops: h } = v
  o += teamRow(away, 12, h?.last.away ?? null) + teamRow(home, 62, h?.last.home ?? null)
  y = 128
  if (h === null) {
    o += beforeBlock(v, y, now, 'Tip-off')
    y += 54
    return done()
  }
  const s = h.last
  const when = v.phase === 'final' ? 'FINAL' : v.phase === 'half' ? 'HALFTIME' : s.kind === 'end' ? `END OF ${periodName(v.sport, s.period)}` : `${periodName(v.sport, s.period)}  ${s.clock}`
  const run = h.run !== null && h.run.points >= 5 && v.phase === 'live' ? `${h.run.side === 'home' ? home.abbr : away.abbr} ${h.run.points}–0 RUN` : ''
  o += `<text x="14" y="${y + 14}" ${FONT} font-size="20" letter-spacing="1" fill="${INK}">${esc(when)}</text><text x="326" y="${y + 14}" text-anchor="end" ${FONT} font-size="20" fill="#ff9a3c">${esc(run)}</text>`
  y += 38

  // quarter by quarter
  const n = Math.max(LEAGUES[v.sport].periods, h.home.quarters.length)
  const cx = (i: number): number => r1(92 + (i * 226) / n)
  for (let i = 0; i < n; i++) o += `<text x="${cx(i)}" y="${y}" text-anchor="middle" ${SANS} font-size="10" fill="${DIM}">${periodName(v.sport, i + 1)}</text>`
  o += `<text x="326" y="${y}" text-anchor="end" ${SANS} font-size="10" fill="${DIM}">T</text>`
  for (const [k, t, me, total] of [[0, away, h.away, s.away], [1, home, h.home, s.home]] as const) {
    const at = y + 18 + k * 18
    o += `<rect x="14" y="${at - 10}" width="4" height="13" rx="2" fill="${lift(t.color)}"/><text x="26" y="${at}" ${SANS} font-size="12.5" font-weight="600" fill="${INK}">${esc(t.abbr)}</text>`
    for (let i = 0; i < n; i++) o += `<text x="${cx(i)}" y="${at}" text-anchor="middle" ${SANS} font-size="12.5" fill="${INK}" fill-opacity="${me.quarters[i] === undefined ? 0.35 : 1}">${me.quarters[i] ?? '–'}</text>`
    o += `<text x="326" y="${at}" text-anchor="end" ${SANS} font-size="12.5" font-weight="700" fill="${INK}">${total}</text>`
  }
  y += 56

  // every shot so far
  const u = 312 / 94
  const cy = y + 25 * u
  o += `<rect x="14" y="${y}" width="312" height="${r1(50 * u)}" rx="3" fill="#a8743f"/>${halfCourt(14, r1(cy), u, home.color, 1.2, v.sport)}<g transform="translate(340 0) scale(-1 1)">${halfCourt(14, r1(cy), u, home.color, 1.2, v.sport)}</g><g fill="none" stroke="${CHALK}" stroke-opacity="0.85" stroke-width="1.2"><rect x="14" y="${y}" width="312" height="${r1(50 * u)}" rx="3"/><path d="M170 ${y}V${r1(y + 50 * u)}"/><circle cx="170" cy="${r1(cy)}" r="${r1(6 * u)}"/></g>`
  h.shots.forEach((one, i) => {
    const t = one.side === 'home' ? home : away
    const x = r1(one.side === 'away' ? 14 + (5.25 + one.y) * u : 326 - (5.25 + one.y) * u)
    const at = r1(cy + (one.x - 25) * u * (one.side === 'away' ? -1 : 1))
    const isLast = i === h.shots.length - 1 && s.kind === 'shot'
    o += one.isMade ? `<circle cx="${x}" cy="${at}" r="${isLast ? 5 : 3.2}" fill="${lift(t.color, 0.5)}" stroke="#fff" stroke-width="${isLast ? 1.8 : 0.9}"/>` : `<path d="M${r1(x - 2.2)} ${r1(at - 2.2)}l4.4 4.4m0 -4.4l-4.4 4.4" stroke="#20130a" stroke-opacity="${isLast ? 1 : 0.65}" stroke-width="${isLast ? 2 : 1.3}"/>`
  })
  y += Math.round(50 * u) + 14
  o += `<text x="14" y="${y}" ${SANS} font-size="10" fill="${DIM}">${esc(away.abbr)} shoots left   ● made   × missed</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="10" fill="${DIM}">${esc(home.abbr)} shoots right</text>`
  y += 24

  o += label(y, 'LAST PLAY')
  y += 17
  for (const line of wrap(s.text, 50, 3)) {
    o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${esc(line)}</text>`
    y += 16
  }
  y += 10

  if (v.wins.length > 1 && s.win !== null) {
    o += winBlock(v.wins, s.win, home, away, y)
    y += 98
  }

  // the swings so far (0.8.0): runs, late lead changes, and above them lead changes, ties and the biggest leads
  if (v.keys !== undefined && (v.keys.length > 0 || (v.keysHead ?? '') !== '')) {
    const got = keyBlock(v.keys, home, away, y, v.keysHead)
    o += got.svg
    y = got.y + 6
  }

  // side by side
  const pc = (m: number, t: number): string => (t === 0 ? '–' : `${m}/${t}  ${Math.round((m / t) * 100)}%`)
  const topOf = (t: HoopTeam): string => (t.top === '' ? '–' : `${t.top.slice(0, 12)} ${t.topPoints}`)
  const row = (name: string, a: string, b: string): void => {
    o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${esc(a)}</text><text x="170" y="${y}" text-anchor="middle" ${SANS} font-size="10" letter-spacing="1" fill="${DIM}">${name}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12.5" fill="${INK}">${esc(b)}</text>`
    y += 19
  }
  const foul = (t: HoopTeam, other: HoopTeam): string => `${t.fouls}${other.fouls >= LEAGUES[v.sport].bonus ? '  BONUS' : ''}`
  o += `<text x="14" y="${y}" ${FONT} font-size="15" letter-spacing="1" fill="${lift(away.color, 0.6)}">${esc(away.abbr)}</text><text x="326" y="${y}" text-anchor="end" ${FONT} font-size="15" letter-spacing="1" fill="${lift(home.color, 0.6)}">${esc(home.abbr)}</text>`
  y += 19
  row('FIELD GOALS', pc(h.away.made, h.away.tried), pc(h.home.made, h.home.tried))
  row('THREES', pc(h.away.threes, h.away.threesTried), pc(h.home.threes, h.home.threesTried))
  row(LEAGUES[v.sport].periods === 2 ? 'FOULS, HALF' : 'FOULS, QTR', foul(h.away, h.home), foul(h.home, h.away))
  row('TOP SCORER', topOf(h.away), topOf(h.home))
  return done()
}
