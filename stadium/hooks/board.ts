// The scoreboard for the sidebar: score, clock and down, the drive on a small whole field, the last play, win
// probability and the scoring so far. One picture, 340 wide.
import { downText, esc, lift, toGoal } from './field'
import { kindOfSport, shelfLabel } from './leagues'
import type { Kind } from './leagues'
import type { GameView, KeyPlay, Shelf, SlateGame, Sport, Team } from '../types'

const W = 340
const SANS = `font-family="-apple-system, 'Helvetica Neue', sans-serif"`
const BIG = `font-family="Impact, 'Arial Narrow', sans-serif"`
export const quarter = (n: number): string => (n > 4 ? (n === 5 ? 'OT' : `${n - 4}OT`) : `Q${n}`)

export function wrap(text: string, width: number, most: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    if (line !== '' && `${line} ${word}`.length > width) {
      lines.push(line)
      line = word
    } else line = line === '' ? word : `${line} ${word}`
  }
  if (line !== '') lines.push(line)
  return lines.length <= most ? lines : [...lines.slice(0, most - 1), `${lines[most - 1]!.slice(0, width - 1)}…`]
}

export function untilText(kickoff: number, now: number, word = 'Kickoff'): string {
  const m = Math.max(0, Math.round((kickoff - now) / 60_000))
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  return m === 0 ? `${word} any minute` : `${word} in ${[d > 0 ? `${d}d` : '', h > 0 ? `${h}h` : '', d === 0 ? `${m % 60}m` : ''].filter(Boolean).join(' ')}`
}

/** The score in one line, for where nothing can be drawn. */
export function scoreLine(v: GameView, now: number): string {
  if (v.home === null || v.away === null) return v.note
  if (v.last === null || v.phase === 'pre') return `${v.away.abbr} at ${v.home.abbr}  ·  ${untilText(v.kickoff, now)}`
  const s = v.last
  const when = v.phase === 'final' ? 'Final' : v.phase === 'half' ? 'Halftime' : `${quarter(s.period)} ${s.clock}`
  const down = v.phase === 'live' ? downText(s) : ''
  return [`${v.away.abbr} ${s.away}  –  ${v.home.abbr} ${s.home}`, when, down === '' ? '' : `${s.poss === 'home' ? v.home.abbr : v.away.abbr} ${down} at ${s.where}`].filter(Boolean).join('  ·  ')
}

/** The whole field on its side, home end at the left, with this drive laid across it play by play. */
function sideField(v: GameView, home: Team, away: Team, x: number, y: number, w: number, h: number): string {
  const u = w / 120
  const k = h / 64 // thickness goes with the height
  const s = v.last
  const fx = (yard: number): number => Math.round((x + (Math.max(-10, Math.min(110, yard)) + 10) * u) * 10) / 10
  const isWide = w > 500
  let o = `<rect x="${fx(0)}" y="${y}" width="${100 * u}" height="${h}" fill="#1f6b3c"/>`
  for (let n = 0; n < 100; n += 20) o += `<rect x="${fx(n)}" y="${y}" width="${10 * u}" height="${h}" fill="#267a48"/>`
  for (const [t, at] of [[home, -10], [away, 100]] as const) o += `<rect x="${fx(at)}" y="${y}" width="${10 * u}" height="${h}" fill="${t.color}"/>${isWide ? `<text transform="translate(${fx(at + 5)} ${y + h / 2}) rotate(${at < 0 ? -90 : 90})" y="9" text-anchor="middle" ${BIG} font-size="24" letter-spacing="2" fill="#fff" fill-opacity="0.95">${esc(t.abbr)}</text>` : ''}`
  for (let n = 10; n < 100; n += 10) o += `<line x1="${fx(n)}" x2="${fx(n)}" y1="${y}" y2="${y + h}" stroke="#fff" stroke-opacity="${n === 50 ? 0.6 : 0.28}" stroke-width="1"/>${isWide ? `<text x="${fx(n)}" y="${y + h - 4}" text-anchor="middle" ${BIG} font-size="12" fill="#fff" fill-opacity="0.6">${n <= 50 ? n : 100 - n}</text>` : ''}`
  const plays = v.drive.filter(p => p.kind !== 'pause' && p.kind !== 'incomplete')
  const room = h - (isWide ? 24 : 12)
  const gap = Math.min(9 * k, room / Math.max(1, plays.length))
  plays.forEach((p, i) => {
    const at = Math.round((y + 7 + i * gap) * 10) / 10
    const ink = p.kind === 'sack' ? '#ff6b57' : p.kind === 'penalty' ? '#ffd84a' : p.kind === 'kick' ? '#dfe8e2' : lift((p.off === 'home' ? home : away).color, 0.62)
    o += `<line x1="${fx(p.from)}" x2="${fx(p.to)}" y1="${at}" y2="${at}" stroke="${ink}" stroke-width="${Math.round(Math.min(4 * k, gap * 0.6) * 10) / 10}" stroke-linecap="round"${p.kind === 'kick' ? ' stroke-dasharray="1 6"' : ''}/>`
  })
  if (s !== null && v.phase === 'live' && s.down > 0) {
    const up = s.poss === 'home' ? 1 : -1
    const gain = s.spot + s.dist * up
    const mid = y + h / 2
    if (gain > 0 && gain < 100) o += `<line x1="${fx(gain)}" x2="${fx(gain)}" y1="${y}" y2="${y + h}" stroke="#ffd23c" stroke-width="${isWide ? 3 : 2}"/>`
    o += `<line x1="${fx(s.spot)}" x2="${fx(s.spot)}" y1="${y}" y2="${y + h}" stroke="#4aa8ff" stroke-width="${isWide ? 3 : 2}"/><ellipse cx="${fx(s.spot)}" cy="${mid}" rx="${isWide ? 10 : 6}" ry="${isWide ? 6.5 : 4}" fill="#a35a2d" stroke="#fff" stroke-width="1.4"/>`
    // which way they are going
    if (isWide) o += `<path d="M${fx(s.spot) + 16 * up} ${mid - 6}l${9 * up} 6l${-9 * up} 6Z" fill="#fff"/>`
  }
  return o
}

// ---- pieces every sport's scoreboard shares ----
export const teamRow = (t: Team, at: number, points: number | null, hasBall = false): string =>
  `<rect x="12" y="${at}" width="316" height="46" rx="7" fill="${t.color}"/><rect x="12" y="${at}" width="316" height="46" rx="7" fill="#000" fill-opacity="0.22"/><text x="26" y="${at + 31}" ${BIG} font-size="${t.city.length > 20 ? 16 : t.city.length > 15 ? 19 : 24}" letter-spacing="1" fill="#fff">${esc(t.city.toUpperCase())}</text>${hasBall ? `<ellipse cx="254" cy="${at + 23}" rx="9" ry="5.5" fill="#a35a2d" stroke="#fff" stroke-width="1.2"/>` : ''}<text x="316" y="${at + 35}" text-anchor="end" ${BIG} font-size="${points === null ? 17 : 34}" fill="#fff">${points === null ? esc(t.record) : points}</text>`
export function beforeBlock(v: GameView, y: number, now: number, word = 'Kickoff'): string {
  const at = new Date(v.kickoff)
  const when = v.kickoff === 0 ? '' : `${at.toLocaleDateString('en-US', v.kickoff - now > 180 * 86_400_000 ? { month: 'long', day: 'numeric', year: 'numeric' } : { weekday: 'long', month: 'short', day: 'numeric' })}, ${at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  return `<text x="170" y="${y + 18}" text-anchor="middle" ${BIG} font-size="22" letter-spacing="1" fill="#f4f8f5">${esc(untilText(v.kickoff, now, word))}</text><text x="170" y="${y + 38}" text-anchor="middle" ${SANS} font-size="12" fill="#b9ccc0">${esc([when, v.tv].filter(Boolean).join(' · '))}</text>`
}
/** Win probability: above the middle the away side is ahead, below it the home side. 98 tall. */
export function winBlock(wins: number[], win: number, home: Team, away: Team, y: number): string {
  const isHome = win >= 0.5
  const lead = isHome ? home : away
  const pc = Math.round((isHome ? win : 1 - win) * 100)
  let o = `<text x="14" y="${y}" ${SANS} font-size="10" letter-spacing="1.4" fill="#9db5a6">WIN PROBABILITY</text><text x="326" y="${y + 1}" text-anchor="end" ${SANS} font-size="13" font-weight="700" fill="${lift(lead.color, 0.62)}">${esc(lead.abbr)} ${pc}%</text>`
  y += 10
  const px = (i: number): number => Math.round((44 + (i / (wins.length - 1)) * 278) * 10) / 10
  const py = (w: number): number => Math.round((y + 4 + w * 60) * 10) / 10
  o += `<line x1="44" x2="322" y1="${y + 34}" y2="${y + 34}" stroke="#fff" stroke-opacity="0.28" stroke-dasharray="3 4"/><text x="14" y="${y + 13}" ${SANS} font-size="10" fill="${lift(away.color, 0.62)}">${esc(away.abbr)}</text><text x="14" y="${y + 64}" ${SANS} font-size="10" fill="${lift(home.color, 0.62)}">${esc(home.abbr)}</text>`
  o += `<polyline points="${wins.map((w, i) => `${px(i)},${py(w)}`).join(' ')}" fill="none" stroke="#f1f6f2" stroke-width="2" stroke-linejoin="round"/><circle cx="${px(wins.length - 1)}" cy="${py(wins[wins.length - 1]!)}" r="4.5" fill="${lift(lead.color, 0.62)}" stroke="#0c1a13" stroke-width="1.5"/>`
  return o
}

export function boardSvg(v: GameView, now: number): { source: string; alt: string } {
  let o = ''
  let y = 0
  const label = (x: number, at: number, words: string, anchor = 'start'): string => `<text x="${x}" y="${at}" text-anchor="${anchor}" ${SANS} font-size="10" letter-spacing="1.4" fill="#9db5a6">${esc(words)}</text>`
  const done = (): { source: string; alt: string } => ({
    source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${y}" width="${W}" height="${y}"><rect width="${W}" height="${y}" rx="12" fill="#0c1a13" fill-opacity="0.94"/>${o}</svg>`,
    alt: scoreLine(v, now),
  })
  if (v.home === null || v.away === null) {
    o = `<text x="170" y="44" text-anchor="middle" ${SANS} font-size="13" fill="#e8f1ea">${esc(v.note || 'Looking for the game…')}</text>`
    y = 76
    return done()
  }
  const { home, away, last: s } = v
  const isOn = s !== null && v.phase !== 'pre'

  // the two teams
  const row = teamRow
  o += row(away, 12, isOn ? s.away : null, isOn && v.phase === 'live' && s.poss === 'away') + row(home, 62, isOn ? s.home : null, isOn && v.phase === 'live' && s.poss === 'home')
  y = 128
  if (!isOn) {
    o += beforeBlock(v, y, now)
    y += 54
    return done()
  }

  const when = v.phase === 'final' ? 'FINAL' : v.phase === 'half' ? 'HALFTIME' : `${quarter(s.period)}  ${s.clock}`
  const down = v.phase === 'live' ? downText(s) : ''
  o += `<text x="14" y="${y + 14}" ${BIG} font-size="20" letter-spacing="1" fill="#f4f8f5">${esc(when)}</text><text x="326" y="${y + 14}" text-anchor="end" ${BIG} font-size="20" fill="${down !== '' && toGoal(s) <= 20 ? '#ff8a78' : '#ffd95e'}">${esc(down === '' ? '' : `${down} at ${s.where}`)}</text>`
  y += 28

  o += sideField(v, home, away, 14, y, 312, 64)
  y += 84

  o += label(14, y, 'LAST PLAY')
  y += 17
  for (const line of wrap(s.text, 50, 4)) {
    o += `<text x="14" y="${y}" ${SANS} font-size="12.5" fill="#eaf2ec">${esc(line)}</text>`
    y += 16
  }
  y += 10

  // win probability: above the middle the away side is ahead, below it the home side
  if (v.wins.length > 1 && s.win !== null) {
    o += winBlock(v.wins, s.win, home, away, y)
    y += 98
  }

  // key plays (0.7.0): scores, turnovers, missed kicks and stops on downs; a view kept by an older version lists its scoring
  if (v.keys !== undefined && v.keys.length > 0) {
    const got = keyBlock(v.keys, home, away, y, v.keysHead)
    o += got.svg
    y = got.y
  } else if (v.scores.length > 0) {
    o += label(14, y, 'SCORING')
    y += 18
    for (const one of v.scores.slice(-8)) {
      const t = one.side === 'home' ? home : away
      o += `<rect x="14" y="${y - 10}" width="4" height="13" rx="2" fill="${lift(t.color)}"/><text x="26" y="${y}" ${SANS} font-size="12" fill="#eaf2ec">${esc(`${t.abbr} ${one.text}`)}</text><text x="236" y="${y}" text-anchor="end" ${SANS} font-size="11" fill="#9db5a6">${esc(`${quarter(one.period)} ${one.clock}`)}</text><text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12" font-weight="600" fill="#eaf2ec">${one.away}–${one.home}</text>`
      y += 18
    }
  }
  y += 4
  return done()
}

/** The key plays so far, in order, the newest last: the catch-up for one who looked away. Starts at its label, at y. */
export function keyBlock(keys: readonly KeyPlay[], home: Team, away: Team, y: number, head?: string): { svg: string; y: number } {
  let o = `<text x="14" y="${y}" ${SANS} font-size="10" letter-spacing="1.4" fill="#9db5a6">KEY PLAYS</text>`
  y += 18
  if (head !== undefined && head !== '') {
    for (const line of head.split('\n').flatMap(part => wrap(part, 54, 2))) {
      o += `<text x="14" y="${y}" ${SANS} font-size="11.5" fill="#cfdcd3">${esc(line)}</text>`
      y += 15
    }
    y += 6
  }
  const TONE = { score: '#ffd95e', bad: '#ff8a78', plain: '#eaf2ec' }
  for (const one of keys.slice(-16)) {
    const t = one.side === 'home' ? home : away
    const when = one.when ?? `${quarter(one.period)} ${one.clock}`
    const tone = one.tone ?? (one.isScore ? 'score' : /^(Interception|Fumble|Turnover|Pick|Blocked)/.test(one.label) ? 'bad' : 'plain')
    const right = one.right ?? (one.isScore ? `${one.away}–${one.home}` : '')
    const lines = one.note === '' ? [] : wrap(one.note, 52, 2)
    const tall = 15 + lines.length * 14
    const at = when.length > 8 ? 92 : 84
    o += `<rect x="14" y="${y - 10}" width="4" height="${tall - 6}" rx="2" fill="${lift(t.color)}"/><text x="26" y="${y}" ${SANS} font-size="11" fill="#9db5a6">${esc(when)}</text><text x="${at}" y="${y}" ${SANS} font-size="12" font-weight="700" fill="${TONE[tone]}">${esc(`${t.abbr} ${one.label}`)}</text>${right === '' ? '' : `<text x="326" y="${y}" text-anchor="end" ${SANS} font-size="12" font-weight="600" fill="#eaf2ec">${esc(right)}</text>`}`
    lines.forEach((line, i) => { o += `<text x="26" y="${y + 15 + i * 14}" ${SANS} font-size="11.5" fill="#cfdcd3">${esc(line)}</text>` })
    y += tall + 6
  }
  return { svg: o, y: y + 4 }
}

// ---- the controls: tiles in turf, chalk and orange. Each is one picture on one button.
type Tile = { fill: string; edge: string; ink: string; on: string; onInk: string; soft: string }
const TILES: Record<Kind, Tile> = {
  football: { fill: '#123322', edge: '#eef5ee', ink: '#f4f8f5', on: '#ff8a1f', onInk: '#231002', soft: '#c3d4c9' },
  hoops: { fill: '#3a2414', edge: '#fff3dd', ink: '#fff5e4', on: '#ff8a1f', onInk: '#231002', soft: '#dcc6a6' },
  rink: { fill: '#12303f', edge: '#e6f4fb', ink: '#eef8fd', on: '#ffc933', onInk: '#231a02', soft: '#b5d0df' },
  pitch: { fill: '#14452a', edge: '#f2fbf4', ink: '#f4fbf6', on: '#e9f45c', onInk: '#1c2204', soft: '#bddbc7' },
  rugby: { fill: '#24401f', edge: '#f3f7ec', ink: '#f6faef', on: '#ffb81c', onInk: '#241803', soft: '#cbdabb' },
}
const tile = (h: number, isOn: boolean, body: string, TILE: Tile): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}"><rect x="0.75" y="0.75" width="${W - 1.5}" height="${h - 1.5}" rx="5" fill="${isOn ? TILE.on : TILE.fill}" fill-opacity="0.95" stroke="${isOn ? '#ffffff' : TILE.edge}" stroke-opacity="0.55"/>${body}</svg>`
const words = (x: number, y: number, text: string, size: number, fill: string, anchor = 'start', font = BIG): string =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" ${font} font-size="${size}" letter-spacing="${font === BIG ? 0.8 : 0}" fill="${fill}">${esc(text)}</text>`

export function slateWhen(g: SlateGame): string {
  if (g.state !== 'pre') return g.state === 'in' ? `LIVE ${g.detail}` : g.detail || 'Final'
  if (g.kickoff === 0) return g.detail
  const at = new Date(g.kickoff)
  // a weekday alone says too little about a game more than six days off
  if (g.kickoff - Date.now() > 180 * 86_400_000) return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  if (g.kickoff - Date.now() > 6 * 86_400_000) return at.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  return `${at.toLocaleDateString('en-US', { weekday: 'short' })} ${at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}
/** The league of a game in MY TEAMS, as short as it goes. */
const SHORT: Record<Sport, string> = { nfl: 'NFL', ncaaf: 'CFB', nba: 'NBA', wnba: 'WNBA', ncaam: 'CBB M', ncaaw: 'CBB W', nhl: 'NHL', soccer: 'SOC', rugby: 'RUG' }
/** One game of the week; the one being followed is lit. */
export function gameTile(g: SlateGame, isOn: boolean, look: Kind = kindOfSport(g.sport), isTagged = false): string {
  const TILE = TILES[look]
  const ink = isOn ? TILE.onInk : TILE.ink
  const side = (t: SlateGame['home'], x: number): string => {
    const text = g.state === 'pre' ? t.abbr : `${t.abbr} ${t.score}`
    const at = t.rank > 0 ? x + (t.rank > 9 ? 13 : 8) : x
    return `${t.rank > 0 ? words(x, 20, String(t.rank), 10.5, ink, 'start', SANS) : ''}${words(at, 21, text, text.length > 7 || (t.rank > 0 && text.length > 6) ? 13 : 16, ink)}`
  }
  // soccer and rugby name the home side first
  const isHomeFirst = g.sport === 'soccer' || g.sport === 'rugby'
  const [first, second] = isHomeFirst ? [g.home, g.away] : [g.away, g.home]
  return tile(30, isOn, `<rect x="9" y="7" width="6" height="16" rx="2" fill="${first.color}" stroke="#fff" stroke-opacity="0.6" stroke-width="0.8"/>${side(first, 21)}${words(106, 20, isHomeFirst ? 'v' : g.isNeutral ? 'vs' : 'at', 11, ink, 'middle', SANS)}<rect x="120" y="7" width="6" height="16" rx="2" fill="${second.color}" stroke="#fff" stroke-opacity="0.6" stroke-width="0.8"/>${side(second, 132)}${isTagged ? words(212, 20, SHORT[g.sport], 9.5, isOn ? ink : TILE.soft, 'middle', SANS) : ''}${words(328, 20, slateWhen(g), 12, isOn ? ink : g.state === 'in' ? '#ffb25e' : TILE.soft, 'end', SANS)}`, TILE)
}
export const chooserTile = (isOpen: boolean, look: Kind = 'football', TILE = TILES[look]): string =>
  tile(32, false, `${words(170, 22, 'CHOOSE A GAME', 16, TILE.ink, 'middle')}<path d="${isOpen ? 'M312 20l6 -7 6 7' : 'M312 13l6 7 6 -7'}" fill="none" stroke="${TILE.on}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`, TILE)
export const actionTile = (text: string, isOn = false, look: Kind = 'football', TILE = TILES[look]): string => tile(30, isOn, words(170, 21, text.toUpperCase(), 15, isOn ? TILE.onInk : TILE.ink, 'middle'), TILE)
/** A tile in the chooser's rows of leagues, `across` of them in its row; the one whose games are listed is filled. */
export function leagueTile(shelf: Shelf, isOn: boolean, look: Kind, across: number): { source: string; width: number } {
  const T = TILES[look]
  const width = [340, 166, 108][across - 1] ?? 108
  const text = shelfLabel(shelf)
  const size = text.length > 12 ? 12.5 : 14
  // the name in the middle; the fan's own teams have a star before it
  const mark = shelf === 'mine' ? 25 : 0
  const left = Math.round((width - mark - text.length * size * 0.53) / 2)
  const star = `<path transform="translate(${left + 9} 15)" d="M0 -9L2.6 -3.2 8.7 -2.8 4 1.2 5.5 7.3 0 4 -5.5 7.3 -4 1.2 -8.7 -2.8 -2.6 -3.2Z" fill="${T.on}"/>`
  const body = `${shelf === 'mine' ? star : ''}${words(Math.round(left + mark), 20.5, text, size, isOn ? T.fill : T.ink)}`
  return { width, source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 30" width="${width}" height="30"><rect x="0.75" y="0.75" width="${width - 1.5}" height="28.5" rx="5" fill="${isOn ? T.ink : T.fill}" stroke="${T.edge}" stroke-opacity="0.55"/>${body}</svg>` }
}
/** How far behind the game the field runs: five steps, the one in use lit. A press goes to the next. */
export function delayTile(delay: number, steps: readonly number[], look: Kind = 'football'): string {
  const TILE = TILES[look]
  const at = steps.map((n, i) => {
    const x = 136 + i * 40
    const isOn = n === delay
    return `${isOn ? `<rect x="${x - 17}" y="5" width="34" height="20" rx="4" fill="${TILE.on}"/>` : ''}${words(x, 20, n === 0 ? 'OFF' : `${n}s`, 13, isOn ? TILE.onInk : TILE.soft, 'middle')}`
  }).join('')
  return tile(30, false, `${words(12, 21, 'TV DELAY', 15, TILE.ink)}${at}`, TILE)
}
