// The rugby field from overhead, lying across the window: the home side attacks the right posts and the away side the left ones.
// The feed says what happened and when, never where, so a play is acted out at the posts it was scored at, always from the same
// spot, and each try leaves a ball in that in-goal area as a tally.
import { beforeBlock, teamRow, untilText, wrap } from './board'
import { FONT, SANS, callPanel, card, crowd, factPanel, floods, keep, namePanel, r1, scorePanel, sweep } from './ends'
import type { Call } from './ends'
import { confetti, esc, lift } from './field'
import { surname } from './hoops'
import { CSS } from './rink'
import type { GameView, RugbyKind, RugbyStep, RugbyView, Side, Team } from '../types'

const U = 8.4 // units a metre
const CX = 779
const CY = 500
const X = (m: number): number => r1(CX + m * U)
const Y = (m: number): number => r1(CY + m * U)

const groundOf = keep((home, away) => {
  let o = `<defs>${crowd(home, away)}</defs><rect width="1600" height="1000" fill="#0a0f08"/><rect width="1600" height="1000" fill="url(#crowd)"/><rect x="${X(-66)}" y="${Y(-40)}" width="${r1(132 * U)}" height="${r1(80 * U)}" rx="12" fill="#2a5f2c"/>`
  for (let i = 0; i < 20; i++) o += `<rect x="${X(-50 + i * 5)}" y="${Y(-35)}" width="${r1(5 * U)}" height="${r1(70 * U)}" fill="${i % 2 === 0 ? '#3b7d37' : '#326f31'}"/>`
  // the in-goal areas, each in the colours of the side that defends it
  for (const [t, at] of [[home, -60], [away, 50]] as const) o += `<rect x="${X(at)}" y="${Y(-35)}" width="${r1(10 * U)}" height="${r1(70 * U)}" fill="#326f31"/><rect x="${X(at)}" y="${Y(-35)}" width="${r1(10 * U)}" height="${r1(70 * U)}" fill="${t.color}" fill-opacity="0.62"/>`
  let lines = `<rect x="${X(-60)}" y="${Y(-35)}" width="${r1(120 * U)}" height="${r1(70 * U)}"/>`
  for (const m of [-50, -28, 0, 28, 50]) lines += `<path d="M${X(m)} ${Y(-35)}V${Y(35)}"/>`
  for (const m of [-45, -10, 10, 45]) lines += `<path d="M${X(m)} ${Y(-35)}V${Y(35)}" stroke-dasharray="${r1(3 * U)} ${r1(2 * U)}" stroke-opacity="0.6"/>`
  for (const m of [-30, -20, 20, 30]) lines += `<path d="M${X(-50)} ${Y(m)}H${X(50)}" stroke-dasharray="${r1(2 * U)} ${r1(5 * U)}" stroke-opacity="0.5"/>`
  o += `<g fill="none" stroke="#fff" stroke-opacity="0.88" stroke-width="3">${lines}</g>`
  for (const [m, text] of [[-28, '22'], [28, '22'], [-10, '10'], [10, '10']] as const) o += `<text x="${X(m)}" y="${Y(33)}" text-anchor="middle" ${FONT} font-size="20" fill="#fff" fill-opacity="0.75" stroke="#326f31" stroke-width="5" paint-order="stroke">${text}</text>`
  return `${o}<text x="${CX}" y="${CY + 24}" text-anchor="middle" ${FONT} font-size="66" letter-spacing="4" fill="#fff" fill-opacity="0.9" stroke="${home.color}" stroke-width="8" paint-order="stroke">${esc(home.abbr)}</text>`
})

/** The posts, leaning out of the field so their H can be seen from above. */
const posts = (side: Side, defender: Team, isLit: boolean): string => {
  const k = side === 'away' ? -1 : 1
  const m = 2.8 * U * 1.35 // a little wider than true, to read at this size
  return `<g transform="translate(${X(50 * k)} ${CY}) scale(${k} 1)"><path d="M4 ${-m + 5}L66 ${-m + 14}M4 ${m + 5}L66 ${m + 14}" stroke="#000" stroke-opacity="0.35" stroke-width="5" stroke-linecap="round"/><g class="${isLit ? 'jolt' : ''}"><path d="M0 ${-m}H72M0 ${m}H72M26 ${-m}V${m}" stroke="${isLit ? '#ffe27a' : '#fff'}" stroke-width="5.5" stroke-linecap="round"/><rect x="-5" y="${-m - 7}" width="17" height="14" rx="4" fill="${lift(defender.color, 0.2)}" stroke="#fff" stroke-width="1.5"/><rect x="-5" y="${m - 7}" width="17" height="14" rx="4" fill="${lift(defender.color, 0.2)}" stroke="#fff" stroke-width="1.5"/></g></g>`
}
const BALL = (ink = '#f6f1e4'): string => `<ellipse rx="13" ry="8.5" fill="${ink}" stroke="#1c140a" stroke-width="1.6"/><path d="M-12 0Q0 -5 12 0M-12 0Q0 5 12 0" fill="none" stroke="#1c140a" stroke-width="1.1"/><path d="M-7 -6.5Q-4 0 -7 6.5M7 -6.5Q4 0 7 6.5" fill="none" stroke="#b8862b" stroke-width="2.2"/>`

/** One ball laid down in the in-goal area for each try. */
const tally = (side: Side, n: number, isNew: boolean): string => {
  const k = side === 'away' ? -1 : 1
  let o = ''
  for (let i = 0; i < Math.min(n, 14); i++) {
    const at = `<g transform="translate(${X((i % 2 === 0 ? 53.2 : 57.2) * k)} ${Y(-11 - Math.floor(i / 2) * 3.4)}) rotate(-30) scale(0.9)">${BALL()}</g>`
    o += isNew && i === n - 1 ? `<g class="new">${at}</g>` : at
  }
  return o
}

const NAMES: Partial<Record<RugbyKind, [string, string]>> = { try: ['TRY!', '#ffc933'], conversion: ['CONVERTED', '#ffffff'], penalty: ['PENALTY', '#ffffff'], drop: ['DROP GOAL', '#ffc933'], missed: ['MISSED', '#c9d6bf'], yellow: ['YELLOW', '#ffe08a'], red: ['RED', '#ff8a7a'], sub: ['SUB', '#9fe0b4'] }
function callOf(s: RugbyStep): Call | null {
  const name = NAMES[s.kind]
  if (name === undefined || s.side === null) return null
  const who = surname(s.who)
  return { big: name[0], small: s.kind === 'sub' && who !== '' ? `${who} ON` : who, ink: name[1], ...(s.kind === 'yellow' || s.kind === 'red' ? { isCard: s.kind } : {}) }
}
const POINTS: Partial<Record<RugbyKind, string>> = { try: 'Try', conversion: 'Conversion', penalty: 'Penalty', drop: 'Drop goal' }
const isPoints = (kind: RugbyKind): boolean => POINTS[kind] !== undefined

function end(side: Side, t: Team, v: GameView): string {
  const k = v.rugby ?? null
  let o = scorePanel(side, t, k === null ? null : k.score[side])
  if (k === null) return o
  o += factPanel(side, 822, 'TRIES', k[side].tries)
  // who is off the field, then the tries, the newest on top
  const rows = [
    ...k.off.filter(c => c.side === side).map(c => ({ mark: card(c.isRed), who: surname(c.who), minute: c.isRed ? 'OFF' : 'BIN' })),
    ...k.events.filter(e => e.side === side && (e.kind === 'try' || e.kind === 'drop')).slice(-3).reverse().map(e => ({ mark: `<g transform="scale(0.5)">${BALL('#ffc933')}</g>`, who: surname(e.who) || 'Penalty try', minute: e.minute })),
  ].slice(0, 3)
  rows.forEach((g, i) => { o += namePanel(side, 876 + i * 33, g.mark, g.who, g.minute, r1(1 - i * 0.15)) })
  return o
}

const BLANK: Team = { id: '0', abbr: 'RFC', city: 'Home', name: '', color: '#2f6b46', alt: '#ffb81c', record: '' }
const MORE = `.run{animation:run 1.1s cubic-bezier(.4,0,.7,1) .2s both}.spin{transform-box:fill-box;transform-origin:center;animation:turn .35s linear 4}.now{animation:show .4s ease-out backwards}.ring{transform-box:fill-box;transform-origin:center;animation:ring 1.3s ease-out 1.1s 2 both}@keyframes ring{0%{transform:scale(.25);opacity:1}100%{transform:scale(1);opacity:0}}`

export function rugbyScene(v: GameView, fan: string, party = false): { svg: string; alt: string } {
  const home = v.home ?? BLANK
  const away = v.away ?? { ...BLANK, city: 'Away' }
  const head = (css: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${css}</style>`
  const base = groundOf(home, away)
  const k = v.rugby ?? null
  const ends = v.home === null ? '' : end('away', away, v) + end('home', home, v)
  if (k === null) {
    return {
      svg: `${head(CSS)}${base}${posts('away', home, false)}${posts('home', away, false)}${floods(0.2)}${ends}${party ? confetti([home.color, away.color, '#ffffff'], 60) : ''}</svg>`,
      alt: v.home === null ? 'An empty rugby field seen from above' : `${home.city} against ${away.city}: the empty field from above`,
    }
  }
  const s = k.last
  const side: Side = s.side ?? 'home'
  const t = side === 'home' ? home : away
  const way = side === 'home' ? 1 : -1
  const isKick = s.kind === 'conversion' || s.kind === 'penalty' || s.kind === 'drop' || s.kind === 'missed'
  const isTry = s.kind === 'try'
  const isActed = v.isFresh && s.side !== null && (isTry || isKick)
  let css = CSS + MORE
  let act = ''
  if (isActed) {
    const to = (x: number, y: number): string => `translate(${X(x * way)}px,${Y(y)}px)`
    // over the line and down; or from out in front, between the posts or past them
    css += isTry ? `@keyframes run{0%{transform:${to(22, 14)}}45%{transform:${to(38, 6)}}100%{transform:${to(54, 9)}}}`
      : `@keyframes run{0%{transform:${to(20, 12)} scale(1)}55%{transform:${to(38, s.kind === 'missed' ? 3 : 5)} scale(1.7)}100%{transform:${to(60, s.kind === 'missed' ? -8 : 0)} scale(1.1)}}`
    act = `<path class="new" d="M${X((isTry ? 22 : 20) * way)} ${Y(isTry ? 14 : 12)}L${X((isTry ? 54 : 58) * way)} ${Y(isTry ? 9 : s.kind === 'missed' ? -7 : 0.6)}" stroke="#fff" stroke-opacity="0.5" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>${isTry ? `<circle class="ring" cx="${X(54 * way)}" cy="${Y(9)}" r="60" fill="none" stroke="#ffc933" stroke-width="6"/>` : ''}<g class="run"><g class="${isKick ? 'spin' : ''}">${BALL()}</g></g>`
  }
  const isRival = (home.abbr === fan || away.abbr === fan) && t.abbr !== fan
  const says = v.phase === 'live' ? callOf(s) : null
  const fresh = !v.isFresh ? '' : isActed ? 'tag' : 'now'
  const tag = says === null ? '' : isTry ? callPanel('away', t, says, fresh) + callPanel('home', t, says, fresh) : callPanel(side, t, says, fresh)
  let show = ''
  if (isActed && isTry) {
    show += sweep(t)
    if (!isRival) show += confetti([t.color, t.alt, '#ffffff'], 40)
  }
  const gap = k.score.home - k.score.away
  if (v.phase === 'final' && gap !== 0) show += confetti(gap > 0 ? [home.color, home.alt, '#fff'] : [away.color, away.alt, '#fff'], 70)
  if (party) show += confetti([home.color, away.color, '#ffffff'], 70)
  const isLit = (at: Side): boolean => isActed && side === at && isKick && s.kind !== 'missed'
  return {
    svg: `${head(css)}${base}${tally('away', k.away.tries, isActed && isTry && side === 'away')}${tally('home', k.home.tries, isActed && isTry && side === 'home')}${posts('away', home, isLit('away'))}${posts('home', away, isLit('home'))}${floods(v.phase === 'half' ? 0.2 : 0)}${act}${ends}${tag}${show}</svg>`,
    alt: `${home.city} ${k.score.home}, ${away.city} ${k.score.away}. ${s.text}`,
  }
}

const whenOf = (v: GameView, k: RugbyView): string => (v.phase === 'final' ? 'Full time' : v.phase === 'half' ? 'Halftime' : k.minute || 'Kickoff')
export function rugbyLine(v: GameView, now: number): string {
  if (v.home === null || v.away === null) return v.note
  const k = v.rugby ?? null
  if (k === null) return `${v.home.abbr} v ${v.away.abbr}  ·  ${untilText(v.kickoff, now)}`
  return `${v.home.abbr} ${k.score.home}  –  ${v.away.abbr} ${k.score.away}  ·  ${whenOf(v, k)}`
}

/** Who led, by how much and when: the home side ahead above the middle, the away side below it. A ball marks a try, a dot a kick. */
export function rugbyStrip(v: GameView, wide: number): string {
  const k = v.rugby ?? null
  if (k === null || v.home === null || v.away === null) return ''
  const H = 72
  const isNarrow = wide < 500
  const [left, right] = isNarrow ? [38, 12] : [66, 98]
  const full = Math.max(80, Math.ceil(k.secs / 60))
  const px = (secs: number): number => r1(left + (Math.min(secs / 60, full) / full) * (wide - left - right))
  const most = Math.max(14, ...k.flow.map(([, n]) => Math.abs(n)))
  const py = (n: number): number => r1(H / 2 - (n / most) * (H / 2 - 11))
  const until = v.phase === 'final' ? full * 60 : k.secs
  let o = `<rect width="${wide}" height="${H}" rx="9" fill="#0d140b"/><path d="M${px(2400)} 6V${H - 6}" stroke="#e3edd6" stroke-opacity="0.35" stroke-dasharray="3 4"/>`
  k.flow.forEach(([at, n], i) => {
    const to = px(k.flow[i + 1]?.[0] ?? until)
    if (n !== 0 && to > px(at)) o += `<rect x="${px(at)}" y="${Math.min(py(n), H / 2)}" width="${r1(to - px(at))}" height="${r1(Math.abs(py(n) - H / 2))}" fill="${lift((n > 0 ? v.home! : v.away!).color, 0.35)}" fill-opacity="0.88"/>`
  })
  o += `<path d="M${px(0)} ${H / 2}H${px(full * 60)}" stroke="#e3edd6" stroke-opacity="0.55"/>`
  for (const e of k.events) {
    if (!isPoints(e.kind)) continue
    const at = e.side === 'home' ? 8 : H - 8
    o += e.kind === 'try' ? `<g transform="translate(${px(e.secs)} ${at}) scale(0.5)">${BALL('#ffc933')}</g>` : `<circle cx="${px(e.secs)}" cy="${at}" r="2.6" fill="#f3f7ec"/>`
  }
  if (v.phase !== 'final') o += `<path d="M${px(until)} 5V${H - 5}" stroke="#fff" stroke-width="1.8"/>`
  const size = isNarrow ? 12 : 20
  o += `<text x="${isNarrow ? 8 : 12}" y="${isNarrow ? 24 : 26}" ${FONT} font-size="${size}" letter-spacing="1" fill="${lift(v.home.color, 0.6)}">${esc(v.home.abbr)}</text><text x="${isNarrow ? 8 : 12}" y="${isNarrow ? 58 : 62}" ${FONT} font-size="${size}" letter-spacing="1" fill="${lift(v.away.color, 0.6)}">${esc(v.away.abbr)}</text>`
  if (!isNarrow) o += `<text x="${wide - 12}" y="27" text-anchor="end" ${FONT} font-size="21" fill="${lift(v.home.color, 0.6)}">${k.home.tries}</text><text x="${wide - 12}" y="42" text-anchor="end" ${SANS} font-size="9.5" letter-spacing="1" fill="#b4c6a3">TRIES</text><text x="${wide - 12}" y="63" text-anchor="end" ${FONT} font-size="21" fill="${lift(v.away.color, 0.6)}">${k.away.tries}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${H}" width="${wide}" height="${H}">${o}</svg>`
}

// ---- the scoreboard for the sidebar, 340 wide ----
export function rugbyBoard(v: GameView, now: number): { source: string; alt: string } {
  const INK = '#f3f7ec'
  const DIM = '#b4c6a3'
  let o = ''
  let y = 0
  const label = (text: string): void => { o += `<text x="14" y="${y}" ${SANS} font-size="10" letter-spacing="1.4" fill="${DIM}">${text}</text>` }
  const done = (): { source: string; alt: string } => ({
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 ${y}" width="340" height="${y}"><rect width="340" height="${y}" rx="12" fill="#0f180c" fill-opacity="0.95"/>${o}</svg>`,
    alt: rugbyLine(v, now),
  })
  if (v.home === null || v.away === null) {
    o = `<text x="170" y="44" text-anchor="middle" ${SANS} font-size="13" fill="${INK}">${esc(v.note || 'Looking for the game…')}</text>`
    y = 76
    return done()
  }
  const { home, away } = v
  const k = v.rugby ?? null
  o += teamRow(home, 12, k?.score.home ?? null) + teamRow(away, 62, k?.score.away ?? null)
  y = 128
  if (k === null) {
    o += beforeBlock(v, y, now)
    y += 54
    return done()
  }
  o += `<text x="14" y="${y + 14}" ${FONT} font-size="20" letter-spacing="1" fill="${INK}">${esc(whenOf(v, k).toUpperCase())}</text>`
  y += 38

  for (const [i, name] of ['1ST HALF', '2ND HALF', 'TOTAL'].entries()) o += `<text x="${[176, 252, 326][i]}" y="${y}" text-anchor="${i === 2 ? 'end' : 'middle'}" ${SANS} font-size="10" fill="${DIM}">${name}</text>`
  for (const [i, side, t] of [[0, 'home', home], [1, 'away', away]] as const) {
    const at = y + 18 + i * 18
    o += `<rect x="14" y="${at - 10}" width="4" height="13" rx="2" fill="${lift(t.color)}"/><text x="26" y="${at}" ${SANS} font-size="12.5" font-weight="600" fill="${INK}">${esc(t.abbr)}</text>`
    for (let h = 0; h < 2; h++) o += `<text x="${h === 0 ? 176 : 252}" y="${at}" text-anchor="middle" ${SANS} font-size="12.5" fill="${INK}">${k.isPartial ? '–' : k[side].halves[h] ?? '–'}</text>`
    o += `<text x="326" y="${at}" text-anchor="end" ${SANS} font-size="12.5" font-weight="700" fill="${INK}">${k.score[side]}</text>`
  }
  y += 56

  if (k.events.length > 0) {
    label('WHO LED')
    y += 10
    o += `<g transform="translate(14 ${y})">${rugbyStrip(v, 312).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`
    y += 92
  }
  if (v.phase !== 'final') {
    label('LATEST')
    y += 17
    for (const line of wrap(k.last.text, 50, 3)) {
      o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${esc(line)}</text>`
      y += 16
    }
    y += 10
  }
  if (k.isPartial) {
    for (const line of ['The feed left some of this match out.', 'The final score is the official one.']) {
      o += `<text x="14" y="${y}" ${SANS} font-size="11.5" fill="#ffd27a">${line}</text>`
      y += 15
    }
    y += 10
  }
  // a try and its conversion on one line; t: seconds, to put the swings among them
  const list: { side: Side; mark: string; text: string; minute: string; right: string; t: number }[] = []
  const at = (secs: number): string => `${Math.max(1, Math.ceil(secs / 60))}’`
  const abbr = (side: Side): string => (side === 'home' ? home : away).abbr
  const ahead = (h: number, a: number): string => `${h}–${a}`
  for (const e of k.events) {
    const before = list[list.length - 1]
    if (e.kind === 'conversion' && before !== undefined && before.side === e.side && before.text.startsWith('Try')) {
      before.text += ' +2'
      before.right = `${e.home}–${e.away}`
    } else if (e.kind === 'yellow' || e.kind === 'red') list.push({ side: e.side, mark: card(e.kind === 'red', 12), text: `${e.kind === 'red' ? 'Red' : 'Yellow'}  ${e.who}`, minute: e.minute, right: '', t: e.secs })
    else if (isPoints(e.kind)) list.push({ side: e.side, mark: e.kind === 'try' ? `<g transform="scale(0.46)">${BALL('#ffc933')}</g>` : '<circle r="3" fill="#f3f7ec"/>', text: `${POINTS[e.kind]}  ${e.who}`, minute: e.minute, right: `${e.home}–${e.away}`, t: e.secs })
    else if (e.kind === 'missed') list.push({ side: e.side, mark: '<path d="M-3 -3l6 6m0 -6l-6 6" stroke="#ff8a78" stroke-width="1.6"/>', text: `Missed kick  ${e.who}`, minute: e.minute, right: '', t: e.secs })
  }
  // key plays (0.8.0): what each side scored while one was in the sin bin, and points in a row by one side
  const scored = k.events.filter(e => isPoints(e.kind))
  const scoreAt = (t: number): { home: number; away: number } => { const e = scored.filter(x => x.secs <= t).pop(); return e === undefined ? { home: 0, away: 0 } : { home: e.home, away: e.away } }
  for (const e of k.events) {
    if (e.kind !== 'yellow') continue
    const end = Math.min(e.secs + 600, k.secs)
    const isOn = k.secs < e.secs + 600 && v.phase !== 'final'
    const [a, b] = [scoreAt(e.secs), scoreAt(end)]
    const gain = { home: b.home - a.home, away: b.away - a.away }
    if (!isOn && gain.home + gain.away === 0) continue
    const other: Side = e.side === 'home' ? 'away' : 'home'
    list.push({ side: other, mark: card(false, 10), text: `${abbr(e.side)} ${isOn ? 'in the bin' : 'down to 14'}: ${abbr(other)} ${gain[other]}–${gain[e.side]}`, minute: `${e.minute}–${isOn ? '' : at(end)}`, right: '', t: end + 0.5 })
  }
  let run: { side: Side; points: number; from: { home: number; away: number }; first: number; t: number } | null = null
  const endRun = (): void => {
    if (run === null || run.points < 10) return
    const r = run
    const now = scoreAt(r.t)
    list.push({ side: r.side, mark: '<path d="M-4 3l4 -6 4 6" fill="none" stroke="#ffc933" stroke-width="1.8"/>', text: `${r.points} unanswered`, minute: `${at(r.first)}–${at(r.t)}`, right: ahead(now.home, now.away), t: r.t + 0.6 })
  }
  let prior = { home: 0, away: 0 }
  for (const e of scored) {
    const got = e.side === 'home' ? e.home - prior.home : e.away - prior.away
    if (run === null || run.side !== e.side) {
      endRun()
      run = { side: e.side, points: 0, from: prior, first: e.secs, t: e.secs }
    }
    run.points += got
    run.t = e.secs
    prior = { home: e.home, away: e.away }
  }
  endRun()
  list.sort((x, y) => x.t - y.t)
  if (list.length > 0) {
    label('KEY PLAYS')
    y += 18
    for (const e of list.slice(-18)) {
      // a long name gives way, never the +2
      const bonus = e.text.endsWith(' +2') ? ' +2' : ''
      const text = bonus === '' ? e.text : e.text.slice(0, -3)
      o += `<rect x="14" y="${y - 10}" width="4" height="13" rx="2" fill="${lift((e.side === 'home' ? home : away).color)}"/><g transform="translate(30 ${y - 4})">${e.mark}</g><text x="42" y="${y}" ${SANS} font-size="12" fill="${INK}">${esc(text.length > 27 ? `${text.slice(0, 26)}…` : text)}<tspan fill="#ffc933">${bonus}</tspan></text><text x="274" y="${y}" text-anchor="end" ${SANS} font-size="11" fill="${DIM}">${esc(e.minute)}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12" font-weight="600" fill="${INK}">${e.right}</text>`
      y += 18
    }
    y += 10
  }
  const stat = (name: string, a: string | number, b: string | number): void => {
    o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="${INK}">${a}</text><text x="170" y="${y}" text-anchor="middle" ${SANS} font-size="10" letter-spacing="1" fill="${DIM}">${name}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12.5" fill="${INK}">${b}</text>`
    y += 19
  }
  if (k.events.length > 0) {
    o += `<text x="14" y="${y}" ${FONT} font-size="15" letter-spacing="1" fill="${lift(home.color, 0.6)}">${esc(home.abbr)}</text><text x="326" y="${y}" text-anchor="end" ${FONT} font-size="15" letter-spacing="1" fill="${lift(away.color, 0.6)}">${esc(away.abbr)}</text>`
    y += 19
    stat('TRIES', k.home.tries, k.away.tries)
    stat('CONVERSIONS', `${k.home.conversions}/${k.home.tries}`, `${k.away.conversions}/${k.away.tries}`)
    stat('PENALTY GOALS', k.home.penalties, k.away.penalties)
    if (k.home.drops + k.away.drops > 0) stat('DROP GOALS', k.home.drops, k.away.drops)
    stat('YELLOW CARDS', k.home.yellows, k.away.yellows)
    if (k.home.reds + k.away.reds > 0) stat('RED CARDS', k.home.reds, k.away.reds)
  }
  return done()
}
