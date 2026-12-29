// The band of a football game:
// the whole field seen from the stands, under the stadium's lit board. The ball lies where it lies in the real game, the drive
// is hops along the grass, and a little Claude referees. The home end is at the left, as on the scoreboard's field.
import { downText, esc, lift } from './field'
import { quarter, untilText } from './board'
import { keyLabel, shortPlay } from './feed'
import { BIG, BLACK, CALM, CSS, FAR, GAME_TALL, GAME_WIDE, NEAR, R, besideCry, boardEnd, confetti, cut, filling, kit, cry, marching, n1, referee, say, shout, speak, stands } from './bandkit'
import type { Call } from './bandkit'
import type { GameView, Side, Step, Team } from '../types'

const MID = 61 // the ball's row
/** A yard at a row of the picture: the far side is a little shorter than the near one. */
const X = (yard: number, y = MID): number => n1(500 + (yard - 50) * (7.5 + 0.8 * ((y - FAR) / (NEAR - FAR))))
const across = (a: number, b: number): string => `M${X(a, FAR)} ${FAR}H${X(b, FAR)}L${X(b, NEAR)} ${NEAR}H${X(a, NEAR)}Z`
const upOf = (side: Side): 1 | -1 => (side === 'home' ? 1 : -1)
function grass(home: Team, away: Team): string {
  let o = R(0, 40.5, 1000, 60, '#143524') + `<path d="${across(-10, 110)}" fill="#1f6b3c"/>`
  for (let y = 0; y < 100; y += 10) o += `<path d="${across(y, y + 5)}" fill="#277c49"/>`
  for (const [t, a, turn] of [[home, -10, -1], [away, 100, 1]] as const) {
    const mid = X(a + 5, MID + 6)
    const name = t.city.toUpperCase()
    o += `<path d="${across(a, a + 10)}" fill="${t.color}"/><text transform="translate(${mid} 76) skewX(${turn * -4})" text-anchor="middle" ${BIG} font-size="${name.length > 9 ? 15 : 19}" letter-spacing="1"${name.length > 6 ? ' textLength="66" lengthAdjust="spacingAndGlyphs"' : ''} fill="#fff" fill-opacity="0.93">${esc(name)}</text>`
  }
  for (let y = 0; y <= 100; y += 5) o += `<path d="M${X(y, FAR)} ${FAR}L${X(y, NEAR)} ${NEAR}" stroke="#eef5ee" stroke-width="${y % 100 === 0 ? 2.2 : 1}" stroke-opacity="${y % 100 === 0 ? 0.95 : y % 10 === 0 ? 0.6 : 0.28}"/>`
  for (let y = 10; y <= 90; y += 10) o += `<text transform="translate(${X(y, 90)} 91) scale(1 .72)" text-anchor="middle" ${BIG} font-size="17" letter-spacing="4" fill="#eef5ee" fill-opacity="0.6">${y <= 50 ? y : 100 - y}</text>`
  o += `<path d="${across(-10, 110)}" fill="none" stroke="#eef5ee" stroke-width="1.600"/>`
  // the posts, seen from the side: the bar runs away from us
  for (const y of [-10, 110]) {
    const [a, b] = [X(y, 54), X(y, 69)]
    o += `<path d="M${X(y, MID)} ${MID}V47M${a} 43L${b} 51M${a} 43V22M${b} 51V27" fill="none" stroke="#f3d23b" stroke-width="2" stroke-linecap="round"/>`
  }
  return o
}

// ---- who is on the field ----
type Spot = { y: number; back: number; isOff: boolean }
const LINE_UP: Spot[] = [
  ...[48, 54, 66, 72].map(y => ({ y, back: 8, isOff: true })), { y: 60, back: 17, isOff: true }, { y: 65, back: 31, isOff: true }, { y: 45.5, back: 6, isOff: true }, { y: 82, back: 7, isOff: true },
  ...[47, 53, 60, 67, 73].map(y => ({ y, back: 9, isOff: false })), ...[50, 64, 76].map(y => ({ y, back: 27, isOff: false })), { y: 45.5, back: 44, isOff: false }, { y: 83, back: 40, isOff: false },
]
const KICK: Spot[] = [...[46, 53, 68, 75, 82].map(y => ({ y, back: 12, isOff: true })), { y: 62, back: 34, isOff: true }, ...[47, 56, 66, 78].map(y => ({ y, back: 105, isOff: false })), { y: 60, back: 290, isOff: false }]
function players(spot: number, poss: Side, isKick: boolean): string {
  const up = upOf(poss)
  return (isKick ? KICK : LINE_UP).map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y).map(p => {
    const x = Math.max(8, Math.min(992, X(spot, p.y) + up * (p.isOff ? -p.back : p.back)))
    const isHome = (poss === 'home') === p.isOff
    const look = p.isOff ? up : -up
    return `<g class="${p.i % 2 === 0 ? 'a' : 'b'}"><use href="#${isHome ? 'gh' : 'ga'}" transform="translate(${n1(x)} ${p.y})${look < 0 ? ' scale(-1 1)' : ''}"/></g>`
  }).join('')
}

const callOf = (s: Step): Call =>
  s.scored !== null ? 'good' : s.kind === 'penalty' ? 'flag' : s.kind === 'incomplete' || s.isDowns === true ? 'nope' : s.down === 1 && (s.kind === 'rush' || s.kind === 'pass') && s.off === s.poss ? 'first' : 'stand'

// ---- the drive, in hops ----
const saidOf = (s: Step): number => Number(s.text.match(/ for (-?\d+) yards?/)?.[1] ?? NaN)
/** What the play gained. The feed's yard lines are rounded: where the words say one yard more or less, the words are right. */
function yardsOf(s: Step): number {
  const moved = (s.to - s.from) * upOf(s.off)
  return Math.abs(saidOf(s) - moved) <= 1 ? saidOf(s) : moved
}
const isFieldGoal = (s: Step): boolean => s.scored !== null && !s.isTouchdown && /field goal/i.test(s.type)
type Hop = { x0: number; x1: number; high: number }
const hopOf = (s: Step): Hop => {
  const far = Math.abs(s.to - s.from)
  return { x0: X(s.from), x1: X(s.to), high: s.kind === 'kick' ? 44 : s.kind === 'pass' ? Math.min(34, 13 + far * 0.7) : Math.min(9, 4 + far * 0.3) }
}
const INK: Partial<Record<Step['kind'], string>> = { sack: '#ff6b57', penalty: '#ffd84a', kick: '#e6ece8' }
function drive(v: GameView, home: Team, away: Team): string {
  const now = v.last
  // a kick is next, or was just made: that drive is over
  const all = v.drive.filter(p => p.kind !== 'pause')
  const plays = now === null || (now.kind === 'pause' && now.down <= 0) ? [] : now.kind === 'kick' && now.scored === null ? all.slice(-1) : all
  // the kick that began the drive is news only while it is the last thing that happened
  return plays.filter((p, i) => p.kind !== 'kick' || i === plays.length - 1).map((p, i, all) => {
    const isLast = i === all.length - 1
    const ink = INK[p.kind] ?? lift((p.off === 'home' ? home : away).color, 0.66)
    if (p.kind === 'incomplete') {
      if (!isLast) return ''
      const x = X(Math.max(2, Math.min(98, p.from + 11 * upOf(p.off))))
      return `<path d="M${X(p.from)} ${MID}Q${(X(p.from) + x) / 2} 36 ${x} ${MID + 3}" fill="none" stroke="#fff" stroke-width="1.800" stroke-dasharray="2 4" stroke-opacity=".8"/><path d="M${x - 4} ${MID - 1}l8 8m0-8l-8 8" stroke="#ff8a7a" stroke-width="2.200" stroke-linecap="round"/>`
    }
    const { x0, x1, high } = hopOf(p)
    if (Math.abs(x1 - x0) < 2) return ''
    const isNew = isLast && v.isFresh
    const dash = p.kind === 'penalty' || p.kind === 'kick' ? ' stroke-dasharray="5 4"' : ''
    const path = `M${x0} ${MID}Q${(x0 + x1) / 2} ${n1(MID - high * (isFieldGoal(p) ? 0.95 : 1.6))} ${x1} ${isFieldGoal(p) ? 34 : MID}`
    return `<path${isNew ? ' class="draw" pathLength="1"' : ''} d="${path}" fill="none" stroke="#06120b" stroke-width="${isLast ? 5.6 : 3.8}" stroke-opacity="${isLast ? 0.45 : 0.25}" stroke-linecap="round"/><path${isNew ? ' class="draw" pathLength="1"' : ''} d="${path}" fill="none" stroke="${ink}" stroke-width="${isLast ? 3.4 : 2}" stroke-opacity="${isLast ? 1 : 0.75}" stroke-linecap="round"${isNew ? '' : dash}/><circle cx="${x0}" cy="${MID}" r="${isLast ? 2.4 : 1.8}" fill="${ink}"/>`
  }).join('')
}
const BALL = '<ellipse rx="7.200" ry="4.500" fill="#a3562a" stroke="#fff" stroke-width="1.300"/><path d="M-3 0h6M-1.500-1.200v2.400M.200-1.200v2.400M1.900-1.200v2.400" stroke="#fff" stroke-width=".800"/>'
/** What the referee says to the last play, and on what paper: yellow for a flag, red ink for yards lost. */
export function saysOf(s: Step): { words: string; paper?: string; ink?: string } {
  const all = `${s.type} ${s.text}`
  const key = keyLabel(s)
  if (s.scored !== null) return { words: key === 'Pick six' ? 'Pick six!' : key === 'Safety' ? 'Safety!' : s.isTouchdown || key === 'Return TD' ? 'Touchdown!' : /field goal|extra point|kick/i.test(s.type) ? 'It’s good!' : 'That counts!' }
  if (/^blocked/i.test(key)) return { words: 'Blocked!' }
  if (key === 'Missed FG' || /extra point (missed|no good)/i.test(all)) return { words: 'No good!' }
  if (key !== '') return { words: `${key}!` }
  if (s.kind === 'pause') return { words: /two.minute/i.test(all) ? 'Two minutes!' : /timeout/i.test(all) ? 'Timeout!' : /^end/i.test(s.type) && s.period % 2 === 1 && s.period < 4 ? 'Switch sides!' : '' }
  if (s.kind === 'incomplete') return { words: 'Incomplete!' }
  if (s.kind === 'kick') return { words: /touchback/i.test(all) ? 'Touchback!' : /fair catch/i.test(all) ? 'Fair catch!' : /punt/i.test(s.type) ? 'Punt!' : /kickoff/i.test(s.type) ? 'Kickoff!' : '' }
  const yards = yardsOf(s)
  const count = yards > 0 ? `+${yards}` : yards < 0 ? `\u2212${-yards}` : ''
  if (s.kind === 'penalty') return { words: `Flag! ${count}`.trim(), paper: '#ffe07a' }
  if (yards < 0 || s.kind === 'sack') return { words: `${s.kind === 'sack' ? 'Sack! ' : ''}${count}`.trim(), ink: '#c22a1c' }
  return { words: yards === 0 ? 'No gain' : yards >= 30 ? `${count}! Wow!` : callOf(s) === 'first' ? `${count}, first down!` : count }
}

// ---- the lit board ----
/** The last play in a few words. Where it ended is on the board already. */
const played = (s: Step): string =>
  /intercept/i.test(s.type) ? `Picked off by ${shortPlay(s.text).match(/intercepted by (St\. \w+|[\w'-]+)/i)?.[1] ?? 'the defense'}` : shortPlay(s.text).split(/(?<!\bSt)\. /)[0]!.replace(/\.$/, '').replace(/,? (touchdown|enforced at).*$/i, '').replace(/ to (?:[A-Z]{2,4} \d+|50)(?= for )/, '').replace(/ (?:pushed|ran) ob at [A-Z]{2,4} \d+/, '').replace(/ yards?\b/, ' yd').replace(/^PENALTY on/, 'Flag on') + (/^(rush|pass)$/.test(s.kind) && /penalty on/i.test(s.text) && s.scored === null && Math.abs(saidOf(s) - yardsOf(s)) > 1 ? ' + flag' : '')
function board(v: GameView, home: Team, away: Team, now: number, isLoud: boolean): string {
  const s = v.last
  const isOn = s !== null && v.phase !== 'pre'
  const has = v.phase === 'live' && s !== null && s.down > 0 ? s.poss : null
  const end = (t: Team, side: Side): string =>
    boardEnd(t, side, isOn ? s[side] : null, v.phase === 'final' && s !== null && s[side] > s[side === 'home' ? 'away' : 'home'], has !== side ? '' : `<ellipse cx="${side === 'home' ? 62 : 938}" cy="12.500" rx="6" ry="3.700" fill="#a3562a" stroke="#fff" stroke-width="1.100"/>`)
  const key = s === null ? '' : keyLabel(s)
  const mid = !isOn ? untilText(v.kickoff, now) : v.phase === 'final' ? 'FINAL' : v.phase === 'half' ? 'HALFTIME' : `${quarter(s.period)}  ${s.clock}`
  const isRed = has !== null && s !== null && (has === 'home' ? 100 - s.spot : s.spot) <= 20
  const down = v.phase !== 'live' || s === null ? '' : key !== '' ? key.toUpperCase() : has === null ? (/^end/i.test(s.type) ? 'End of the quarter' : 'Kickoff next') : `${downText(s)} at ${s.where}`
  const play = !isOn ? v.tv : v.phase !== 'live' ? '' : s.kind === 'pause' ? (/timeout #/i.test(s.type + s.text) ? `Timeout ${esc(s.text.match(/by ([A-Z]{2,4})/)?.[1] ?? '')}`.trim() : '') : played(s)
  return BLACK + end(home, 'home') + end(away, 'away') +
    `<g${isLoud ? ' class="led"' : ''}>${say(148, 'start', down, key !== '' ? '#ffd23c' : isRed ? '#ff8a7a' : '#ffc45e')}</g>` + say(500, 'middle', mid, '#ffffff', 18) + say(852, 'end', cut(play, 48), '#b9cabf', 14.5)
}

/** The band for one moment of the game. */
export function footballBand(v: GameView, fan: string, now: number): { svg: string; alt: string } | undefined {
  const { home, away, last: s } = v
  if (home === null || away === null || v.phase === 'none') return undefined
  const isLive = v.phase === 'live' && s !== null
  const scorer = isLive && s.scored !== null ? (s.scored === 'home' ? home : away) : null
  // whose moment it is: who scored, or who came away with the ball. Loud for the fan's own side, and for either in a game only watched.
  const hero = scorer ?? (isLive && s.isTurnover ? (s.poss === 'home' ? home : away) : null)
  const isRival = hero !== null && (home.abbr === fan || away.abbr === fan) && hero.abbr !== fan
  const isBig = v.isFresh && isLive && (s.scored !== null || s.isTurnover)
  const share = v.phase === 'final' && s !== null ? (s.home > s.away ? 0.94 : s.home < s.away ? 0.06 : 0.5) : isLive || v.phase === 'half' ? s?.win ?? 0.5 : 0.5
  // they come in over the last hour and a half before the kickoff
  const full = s !== null && v.phase !== 'pre' ? 1 : filling(v.kickoff, now)
  const isWon = v.phase === 'final' && s !== null && s.home !== s.away
  let play = ''
  let show = ''
  let move = ''
  if (isLive) {
    const up = upOf(s.poss)
    const isDown = s.down > 0
    const isTee = !isDown && s.scored === null && !/^end/i.test(s.type)
    const gain = s.spot + s.dist * up
    const zone = !isDown ? '' : `<path d="${across(s.spot, gain > 0 && gain < 100 ? gain : up > 0 ? 100 : 0)}" fill="#ffd23c" fill-opacity=".13"/>` +
      `<path d="M${X(s.spot, FAR)} ${FAR}L${X(s.spot, NEAR)} ${NEAR}" stroke="#4aa8ff" stroke-width="3"/>${gain > 0 && gain < 100 ? `<path d="M${X(gain, FAR)} ${FAR}L${X(gain, NEAR)} ${NEAR}" stroke="#ffd23c" stroke-width="3"/>` : ''}`
    // which way they are going
    const ahead = !isDown || (up > 0 ? 100 - s.spot : s.spot) < 14 ? '' : [0, 1, 2].map(i => `<path class="go" style="animation-delay:-${n1(1.4 - i * 0.2)}s" d="M${n1(X(s.spot, 78) + up * (62 + i * 11))} 73l${7 * up} 5l${-7 * up} 5" fill="none" stroke="#fff" stroke-width="2.600" stroke-opacity=".75" stroke-linecap="round"/>`).join('')
    const isGood = isFieldGoal(s)
    const at = s.scored === null ? X(s.spot) : isGood ? X(s.scored === 'home' ? 110 : -10) : X(s.scored === 'home' ? 105 : -5)
    const high = isGood ? 34 : MID
    const { x0, x1, high: hop } = hopOf(s)
    const moves = v.isFresh && !['pause', 'incomplete'].includes(s.kind) && Math.abs(x1 - x0) >= 2
    if (moves) move = `@keyframes fly{from{transform:translate(${x0}px,${MID}px)}50%{transform:translate(${n1((x0 + x1) / 2)}px,${n1(MID - hop * (isGood ? 0.78 : 0.8))}px)}}`
    const men = isDown ? players(s.spot, s.poss, false) : isTee ? players(s.spot, s.poss, true) : ''
    const refAt = s.scored !== null ? (s.scored === 'home' ? X(94, 88) : X(6, 88)) : Math.max(24, Math.min(976, X(s.spot, 88) - up * 58))
    // the referee stands behind the play and speaks to its back; after a score, towards the field
    const look = s.scored === 'away' ? 1 : s.scored === 'home' ? -1 : up
    const says = saysOf(s)
    play = `${zone}${drive(v, home, away)}${ahead}<g${moves ? ' class="set"' : ''}>${men}</g><g${moves ? ' class="ball"' : ''} transform="translate(${n1(at)} ${high})">${BALL}</g><g${isBig ? ' class="late"' : ''}>${referee(refAt, 91, callOf(s), look)}${speak(refAt, 91, s.scored === null ? (-up as 1 | -1) : look, says.words, says.paper, says.ink, moves && !isBig ? 1.6 : 0)}</g>`
    if (isBig) {
      const t = hero ?? home
      const words = s.isTouchdown ? 'TOUCHDOWN' : /field goal/i.test(s.type) ? 'FIELD GOAL' : s.scored !== null ? keyLabel(s).toUpperCase() : /intercept/i.test(s.type) ? 'INTERCEPTED' : 'TURNOVER'
      const wide = besideCry(words, isRival ? 27 : 40)
      const call = cry(words, t) + referee(500 - wide, 93, s.scored === null ? 'first' : 'good', 1, 1.65) + (s.scored === null ? '' : referee(500 + wide, 93, 'good', -1, 1.65))
      show = isRival ? cry(words, t, 27) + referee(500 - wide, 93, s.scored === null ? 'stand' : 'good', 1) : call + (s.scored === null ? '' : confetti([t.color, lift(t.color, 0.6), t.alt, '#ffffff', '#ffd23c'], s.isTouchdown ? 90 : 30))
      // the call stands for ten seconds, then the field is clear again
      show = `<g class="show">${show}</g>`
    }
  } else if (v.phase === 'half') play = marching(home, away)
  else if (isWon) {
    const t = s.home > s.away ? home : away
    play = shout(`${t.city.toUpperCase()} WINS`, t) + referee(130, 93, 'good', 1, 1.65) + speak(136, 88, 1, 'That’s the game!') + referee(870, 93, 'good', -1, 1.65) + (t.abbr === fan || (home.abbr !== fan && away.abbr !== fan) ? confetti([t.color, lift(t.color, 0.6), t.alt, '#ffffff'], 50) : '')
  } else if (s === null || v.phase === 'pre') play = `<g transform="translate(${X(35)} ${MID})">${BALL}</g>${referee(X(50, 80), 88, 'stand', 1, 1.4)}${v.kickoff - now < 900_000 ? speak(X(50, 80) + 2, 86, 1, 'Heads or tails?') : ''}`
  const isUp = (isBig && !isRival) || isWon
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAME_WIDE} ${GAME_TALL}" width="${GAME_WIDE}" height="${GAME_TALL}">${CSS}${move}${CALM}<defs>${kit('gh', home, true, away)}${kit('ga', away, false, home)}</defs><g${isUp ? ' class="up"' : ''}>${stands(home, away, share, full)}</g>${grass(home, away)}${play}${show}${board(v, home, away, now, isBig)}</svg>`,
    alt: s === null ? `${away.city} at ${home.city}, ${untilText(v.kickoff, now).toLowerCase()}` : `${away.city} ${s.away}, ${home.city} ${s.home}. ${v.phase === 'final' ? 'Final' : v.phase === 'half' ? 'Halftime' : `${quarter(s.period)} ${s.clock}${s.down > 0 ? `, ${downText(s)} at ${s.where}` : ''}. ${shortPlay(s.text)}`}`,
  }
}
