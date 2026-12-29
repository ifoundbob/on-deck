// The band of a rugby match. The feed never says where on the field anything happens, so the
// field is the clock: kick-off at the left posts, half-time on the halfway line, full time at the right ones. The lead is a hill,
// the home side's above the middle and the away side's below it, and each score stands where it came. Only what has a place by its
// nature is acted out: a try over the line, a kick between the posts.
import { BIG, COND, R, SKIN, at, awayShirt, crew, filling, isRivalOf, lastName, lit, little, moment, n1, party, patch, picture, referee, trail, winners, speak } from './bandkit'
import { rugbySays, SCRUM } from './calls'
import { untilText } from './board'
import { lift } from './field'
import type { Call, Man, Spot } from './bandkit'
import type { GameView, RugbyView, Side, Team } from '../types'

const TRY_LINE = 0.86
const LONG = 0.8 // how far from the middle the eighty minutes run
const FULL = 4800
const SIN_BIN = 600
const MID = 68
const upOf = (side: Side): 1 | -1 => (side === 'home' ? 1 : -1)
/** A moment of the match, as a place along the field. */
const when = (secs: number): number => at(-LONG + 2 * LONG * Math.max(0, Math.min(1, secs / FULL)), 0.5)[0]
/** A lead as a height; past thirty points it grows no more. */
const high = (lead: number): number => n1(MID - Math.sign(lead) * Math.min(16, 3 + Math.min(30, Math.abs(lead)) * 0.5) * (lead === 0 ? 0 : 1))

const player = (id: string, shirt: string, trim: string, skin: string, cap: string | null): string =>
  `<g id="${id}">${R(-3, -3.4, 2.100, 2.600, skin)}${R(0.9, -3.4, 2.100, 2.600, skin)}${R(-3.1, -1.7, 2.300, 1.2, shirt)}${R(0.8, -1.7, 2.300, 1.2, shirt)}${R(-3.1, -0.6, 2.500, 0.8, '#15181f')}${R(0.8, -0.6, 2.500, 0.8, '#15181f')}${R(-3.2, -5.4, 6.4, 2.4, '#f4f6f8', 'rx=".500"')}${R(-3.6, -9.4, 7.2, 4.4, shirt, 'rx="1.200" stroke="#0b1710" stroke-width=".400"')}${R(-3.6, -7.8, 7.2, 1, trim)}${R(2.4, -8.200, 2.200, 1.500, skin)}<circle cy="-11.300" r="2.300" fill="${skin}"/><path d="M-2.300-11.600a2.300 2.300 0 0 1 4.600 0l-1.200-.500h-2.200z" fill="${cap ?? '#2b1712'}"/></g>`
const BALL = '<ellipse rx="6" ry="3.900" fill="#f1e6cf" stroke="#3a1c08" stroke-width="1"/><path d="M-6 0h12M-2.500-3.500q-1.500 3.500 0 7M2.500-3.500q1.500 3.500 0 7" fill="none" stroke="#a3562a" stroke-width=".900"/>'

function grass(home: Team, away: Team): string {
  let o = R(0, 40.5, 1000, 60, '#1d4f22')
  for (let i = 0; i < 10; i++) o += patch(-TRY_LINE + (i * TRY_LINE) / 5, -TRY_LINE + ((i + 1) * TRY_LINE) / 5, 0, 1, `fill="${i % 2 === 0 ? '#2d7a35' : '#287030'}"`)
  o += patch(-1, -TRY_LINE, 0, 1, `fill="${home.color}"`) + patch(TRY_LINE, 1, 0, 1, `fill="${awayShirt(home, away) === '#f4f6f8' ? away.color : awayShirt(home, away)}"`)
  for (const u of [-TRY_LINE, -0.48, 0, 0.48, TRY_LINE]) o += trail([[u, 0], [u, 1]], `stroke="#fff" stroke-width="${Math.abs(u) === TRY_LINE ? 2.2 : 1.3}" stroke-opacity=".85"`)
  for (const u of [-0.77, -0.17, 0.17, 0.77]) o += trail([[u, 0], [u, 1]], 'stroke="#fff" stroke-width="1" stroke-dasharray="4 4" stroke-opacity=".45"')
  return o + patch(-1, 1, 0, 1, 'fill="none" stroke="#fff" stroke-width="1.600"')
}
/** The tall posts, the bar between them. */
const posts = (s: 1 | -1, isLit: boolean): string => {
  const [x, y] = at(s * TRY_LINE, 0.68)
  const [x0, y0] = at(s * TRY_LINE, 0.32)
  const ink = isLit ? '#ffd23c' : '#ffffff'
  return `<path d="M${x0} ${y0}V${y0 - 31}M${x0} ${y0 - 14}L${x} ${y - 15}M${x} ${y}V${y - 46}" fill="none" stroke="#0b1710" stroke-width="4.400" stroke-opacity=".35" stroke-linecap="round"/><path d="M${x0} ${y0}V${y0 - 31}M${x0} ${y0 - 14}L${x} ${y - 15}M${x} ${y}V${y - 46}" fill="none" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/>${R(x0 - 2, y0 - 7, 4, 7, ink, 'rx="1"')}${R(x - 2.500, y - 8, 5, 8, ink, 'rx="1"')}`
}

/** The lead, from the kick-off to now. */
function hill(k: RugbyView, home: Team, inkAway: string, secs: number): string {
  let o = ''
  const steps = k.flow
  steps.forEach(([t, lead], i) => {
    const to = steps[i + 1]?.[0] ?? secs
    if (lead === 0 || to <= t) return
    const [x0, x1, y] = [when(t), when(to), high(lead)]
    const ink = lift(lead > 0 ? home.color : inkAway, 0.55)
    o += `<path d="M${x0} ${MID}V${y}H${x1}V${MID}Z" fill="${ink}" stroke="#fff" stroke-width="1.200"/>`
  })
  const lead = steps[steps.length - 1]?.[1] ?? 0
  const wide = when(secs) - when(steps[steps.length - 1]?.[0] ?? 0)
  // the number stands in the hill where there is room for it
  const label = lead === 0 || wide < 30 || Math.abs(high(lead) - MID) < 11 ? '' : `<text x="${n1(when(secs) - 7)}" y="${lead > 0 ? MID - 2.5 : MID + 11}" text-anchor="end" ${BIG} font-size="13" fill="#fff" stroke="#0b1710" stroke-width="2.600" stroke-linejoin="round" paint-order="stroke">+${Math.abs(lead)}</text>`
  return `${R(when(0), MID - 0.7, when(FULL) - when(0), 1.4, '#0b1710', 'opacity=".45"')}${o}${R(when(0), MID - 0.6, when(secs) - when(0), 1.2, '#ffffff')}${label}`
}
/** Each score at its minute: a ball for a try, gold over it once it is converted, posts for a kick, a card. */
function marks(k: RugbyView): string {
  const has = (i: number): boolean => { const e = k.events[i]!; return k.events.slice(i + 1).find(q => q.side === e.side && (q.kind === 'try' || q.kind === 'conversion'))?.kind === 'conversion' }
  return k.events.map((e, i) => {
    const [x, y] = [when(e.secs), e.side === 'home' ? 48.5 : 89]
    const c = `translate(${x} ${y})`
    return e.kind === 'try' ? `<g transform="${c} scale(.950)">${has(i) ? '<ellipse rx="8.600" ry="6.300" fill="#ffd23c"/>' : ''}${BALL}</g>`
      : e.kind === 'penalty' || e.kind === 'drop' ? `<path transform="${c}" d="M0 5V0M-3.500-5V0H3.500V-5" fill="none" stroke="#0b1710" stroke-width="4" stroke-opacity=".5"/><path transform="${c}" d="M0 5V0M-3.500-5V0H3.500V-5" fill="none" stroke="#ffd23c" stroke-width="2"/>`
        : e.kind === 'yellow' || e.kind === 'red' ? `<g transform="${c}">${R(-2.800, -4, 5.6, 8, e.kind === 'red' ? '#e5312b' : '#ffd21f', 'rx="1" stroke="#1b1206" stroke-width=".900"')}</g>` : ''
  }).join('')
}
/** Who sits out, at the far side, and for how long. */
function bin(k: RugbyView, secs: number): string {
  if (k.off.length === 0) return ''
  const left = k.off.map(o => o.isRed ? 0 : Math.max(0, SIN_BIN - (secs - (k.events.filter(e => e.kind === 'yellow' && e.side === o.side && e.who === o.who).pop()?.secs ?? secs))))
  const shown = k.off.map((o, i) => ({ ...o, left: left[i]! })).filter(o => o.isRed || o.left > 0).slice(-3)
  return shown.map((o, i) => {
    const x = 500 + (i - (shown.length - 1) / 2) * 92
    return `${R(x - 43, 26, 86, 16, '#0b1710', `rx="2.500" stroke="${o.isRed ? '#ff5a4f' : '#ffd21f'}" stroke-width="1.400"`)}<use href="#${o.side === 'home' ? 'hp0' : 'vp0'}" transform="translate(${x - 31} 41)"/>${R(x - 22, 29.5, 6, 9, o.isRed ? '#e5312b' : '#ffd21f', 'rx="1"')}<text x="${x + 13}" y="39" text-anchor="middle" ${COND} font-size="${o.isRed ? 13 : 15}" font-weight="800" fill="${o.isRed ? '#ffb3aa' : '#ffd23c'}">${o.isRed ? 'Sent off' : `${Math.ceil(o.left / 60)} min`}</text>`
  }).join('')
}

/** Half-time: the little Claudes have a scrum of their own. */
const scrum = (home: Team, away: Team): string => {
  const cap = (ink: string): string => `${R(8.6, 5.2, 10.800, 3.200, ink, 'rx="1.400"')}${R(8.2, 7.4, 1.400, 4, ink)}${R(18.4, 7.4, 1.400, 4, ink)}`
  const pack = (t: Team, way: 1 | -1): string => ([[3, 0], [3, 1], [2, 0], [2, 1], [1, 0.5]] as const).map(([row, v], i) => `<g class="step" style="animation-delay:-${(i % 2) * 0.35}s">${little(500 - way * (20 + (3 - row) * 30 + v * 13), 78 + v * 15, { hat: cap(t.color), shirt: t.color, look: way, size: 1.5, isGlad: i === 4, gear: R(19.600, 11.2, 4.600, 1.800, '#d97757') + R(19.600, 13.800, 3.600, 1.600, '#d97757') })}</g>`).join('')
  return `<g class="heave">${pack(home, 1)}${pack(away, -1)}<g transform="translate(500 91)">${BALL}</g></g>${referee(655, 93, 'arm', -1, 1.4)}${SCRUM.map((w, i) => `<g class="turn t${i}" style="animation-delay:${i * 1.5}s">${speak(662, 90, 1, w)}</g>`).join('')}`
}

const WORD: Record<string, string> = { try: 'Try', conversion: 'Conversion', penalty: 'Penalty goal', drop: 'Drop goal', missed: 'Kick missed', yellow: 'Yellow card', red: 'Red card' }
const MOVES = '.heave{animation:heave 3.400s ease-in-out infinite}@keyframes heave{25%{transform:translateX(9px)}70%{transform:translateX(-11px)}}.turn{opacity:0;animation:turn 6s steps(1) infinite}.t0{opacity:1}@keyframes turn{0%{opacity:1}25%,100%{opacity:0}}'

/** The band for one moment of a rugby match. */
export function rugbyBand(v: GameView, fan: string, now: number): { svg: string; alt: string } | undefined {
  const { home, away } = v
  if (home === null || away === null || v.phase === 'none') return undefined
  const k = v.rugby ?? null
  const s = k?.last ?? null
  const isLive = v.phase === 'live' && k !== null && s !== null
  const [h, a] = [k?.score.home ?? 0, k?.score.away ?? 0]
  const lead = h - a
  const won: Side | null = v.phase !== 'final' || lead === 0 ? null : lead > 0 ? 'home' : 'away'
  const teamOf = (side: Side): Team => (side === 'home' ? home : away)
  const worn = awayShirt(home, away)
  const inkAway = worn === '#f4f6f8' ? away.color : worn
  let play = ''
  let big = ''
  let css = ''
  let isBig = false
  let isRival = false
  // the feed's running minute can be ahead of the last thing that happened
  const told = k === null ? 0 : (parseInt(k.minute, 10) || 0) * 60
  const secs = k === null ? 0 : v.phase === 'final' ? FULL : Math.max(k.secs, Math.min(FULL, told))
  const isPlayed = k !== null && s !== null && v.phase !== 'pre'
  if (isPlayed && v.phase !== 'half' && won === null) {
    const side = s!.side ?? 'home'
    const up = upOf(side)
    const isTry = isLive && s!.kind === 'try' && s!.side !== null
    const isKick = isLive && ['conversion', 'penalty', 'drop', 'missed'].includes(s!.kind) && s!.side !== null
    const isActed = v.isFresh && (isTry || isKick)
    let act = ''
    if (isTry) {
      // flat out over the line, the ball down
      const [x, y] = at(up * 0.925, 0.62)
      if (isActed) css = `@keyframes fly{from{transform:translate(${at(up * 0.62, 0.8)[0]}px,${y + 9}px)}70%{transform:translate(${at(up * 0.84, 0.7)[0]}px,${y - 4}px)}}`
      act = `<g${isActed ? ' class="ball"' : ''} transform="translate(${x} ${y})"><g transform="scale(${up * 1.35} 1.35) rotate(74)"><use href="#${side === 'home' ? 'hp0' : 'vp0'}"/></g><g transform="translate(${up * 20} 0)">${BALL}</g></g>`
    }
    if (isKick) {
      const [x] = at(up * TRY_LINE, 0.5)
      const isGood = s!.kind !== 'missed'
      const to: Spot = [n1(x + up * 26), isGood ? 32 : 34]
      const from: Spot = at(up * 0.6, 0.86)
      const path = `M${from[0]} ${from[1] - 2}Q${n1(x - up * 30)} ${isGood ? 24 : 20} ${isGood ? to[0] : n1(x + up * 34)} ${to[1]}`
      if (isActed) css = `@keyframes fly{from{transform:translate(${from[0]}px,${from[1] - 2}px)}55%{transform:translate(${n1(x - up * 28)}px,42px)}}`
      act = `<path${isActed ? ' class="draw" pathLength="1"' : ' stroke-dasharray="6 4"'} d="${path}" fill="none" stroke="${isGood ? '#ffd23c' : '#ffb3a6'}" stroke-width="2.600" stroke-linecap="round"/><g${isActed ? ' class="ball"' : ''} transform="translate(${isGood ? to[0] : n1(x + up * 34)} ${to[1]})">${BALL}</g>`
    }
    const x = when(secs)
    const call: Call = !isLive ? 'stand' : s!.kind === 'yellow' ? 'yellow' : s!.kind === 'red' ? 'red' : s!.kind === 'sub' ? 'board' : s!.kind === 'missed' ? 'nope' : isTry || isKick ? 'good' : 'stand'
    const isShown = ['yellow', 'red', 'board'].includes(call)
    const ticks = [1200, 3600].filter(t => Math.abs(when(t) - x) > 16).map(t => `<text x="${when(t)}" y="93.500" text-anchor="middle" ${COND} font-size="10" font-weight="700" fill="#fff" fill-opacity=".55">${t / 60}’</text>`).join('')
    play = `${ticks}${hill(k!, home, inkAway, secs)}<path d="M${x} 43V94" stroke="#ffd23c" stroke-width="2"/>${marks(k!)}${posts(-1, isActed && isKick && up < 0 && s!.kind !== 'missed')}${posts(1, isActed && isKick && up > 0 && s!.kind !== 'missed')}${act}${isLive ? bin(k!, secs) : ''}`
    isBig = v.isFresh && isTry
    if (isBig) {
      isRival = isRivalOf(fan, teamOf(side), home, away)
      big = moment('TRY', teamOf(side), isRival, party(teamOf(side), 80))
    }
    // it walks along with the clock
    const refAt = Math.min(960, x + (isShown ? 30 : 22))
    const says = isLive ? rugbySays(s!) : { words: 'Full time!' }
    play += `<g${isBig ? ' class="late"' : ''}>${referee(refAt, 94, call, 1, isShown ? 1.7 : 1.3)}${speak(refAt + (isShown ? 10 : 1), isShown ? 88 : 94, 1, says.words, says.paper, says.ink, isActed && !isBig ? 0.95 : 0)}</g>`
  } else if (isPlayed && v.phase === 'half') play = posts(-1, false) + posts(1, false) + scrum(home, away)
  else if (won !== null) play = posts(-1, false) + posts(1, false) + winners(teamOf(won), !isRivalOf(fan, teamOf(won), home, away), 'Full time!')
  else {
    // both sides in line for the anthems
    const men: Man[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].flatMap((i): Man[] => { const d = 46 + i * 17; return [{ x: 500 - d, y: 76, id: `hp${i % 3}`, look: 1, isFixed: true }, { x: 500 + d, y: 76, id: `vp${i % 3}`, look: -1, isFixed: true }] })
    play = posts(-1, false) + posts(1, false) + crew(men, 1.4) + referee(500, 76, 'stand', 1, 1.3) + (v.kickoff - now < 900_000 ? speak(500, 61, 1, 'Anthems, please!') : '') + `<g transform="translate(500 86)">${BALL}</g>`
  }
  const share = won !== null ? (won === 'home' ? 0.94 : 0.06) : Math.max(0.15, Math.min(0.85, 0.5 + lead / 50))
  const word = isLive ? WORD[s!.kind] ?? '' : ''
  const ahead = lead === 0 ? 'All square' : `${lead > 0 ? home.abbr : away.abbr} by ${Math.abs(lead)}`
  const who = s === null ? '' : lastName(s.who)
  const tries = k === null ? '' : `Tries ${k.home.tries}–${k.away.tries}`
  const board = lit(home, away, {
    score: isPlayed ? { home: h, away: a } : null, won, isLoud: isBig,
    left: !isPlayed ? '' : word !== '' ? word : v.phase === 'final' && lead !== 0 ? `Won by ${Math.abs(lead)}` : ahead,
    ink: /Red|missed/.test(word) ? '#ff8a7a' : word !== '' ? '#ffd23c' : '#ffc45e',
    mid: !isPlayed ? untilText(v.kickoff, now, 'Kick-off') : v.phase === 'final' ? 'FULL TIME' : v.phase === 'half' ? (k!.period > 1 ? 'BREAK' : 'HALF-TIME') : k!.minute === '' ? 'LIVE' : k!.minute,
    right: !isPlayed ? v.tv : !isLive ? (k!.isPartial ? '' : tries) : s!.kind === 'sub' ? `${who} on${s!.with === '' ? '' : `, ${lastName(s!.with)} off`}` : word === '' ? tries : `${who}${who === '' ? '' : ', '}${teamOf(s!.side ?? 'home').abbr}`,
  })
  const kits = [0, 1, 2].map(i => player(`hp${i}`, home.color, lift(home.alt, 0.5), SKIN[[0, 3, 4][i]!]!, i === 1 ? home.alt : null) + player(`vp${i}`, worn, worn === away.alt ? away.color : lift(away.alt, 0.5), SKIN[[4, 2, 1][i]!]!, i === 2 ? away.alt : null)).join('')
  return {
    svg: picture(home, away, { css: MOVES + css, defs: kits, share, full: isPlayed ? 1 : filling(v.kickoff, now), isUp: (isBig && !isRival) || won !== null, ground: grass(home, away), play: play + big, board }),
    alt: !isPlayed ? `${home.city} v ${away.city}, ${untilText(v.kickoff, now, 'kick-off')}` : `${home.city} ${h}, ${away.city} ${a}. ${v.phase === 'final' ? 'Full time' : v.phase === 'half' ? 'Half-time' : `${k!.minute}${k!.minute === '' ? '' : '. '}${s!.text}`}`,
  }
}
