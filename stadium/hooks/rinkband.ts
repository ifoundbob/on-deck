// The band of a hockey game: the rink from the stands. Every try is shown from its real
// place, the home side shooting right; the penalty box has the power play's clock. Between periods Claude drives the ice machine.
import { BIG, COND, NEAR, R, at, awayShirt, crew, filling, isRivalOf, lastName, lit, little, moment, n1, party, picture, referee, ring, trail, winners, speak } from './bandkit'
import { rinkSays } from './calls'
import { untilText } from './board'
import { esc, lift } from './field'
import { clockText, rinkPeriod } from './hockey'
import type { Call, Man, Spot } from './bandkit'
import type { GameView, RinkStep, RinkView, Side, Team } from '../types'

const NET = 0.89 // the goal line
const INK = '#d8343f'
const BLUE = '#2f63c9'
const upOf = (side: Side): 1 | -1 => (side === 'home' ? 1 : -1)
/** Feet from centre ice, as a place in the picture. */
const iceAt = (a: { x: number; y: number }): Spot => [Math.max(-0.97, Math.min(0.97, a.x / 100)), Math.max(0.05, Math.min(0.95, 0.5 - a.y / 90))]

/** A skater with a stick on the ice, looking right; and the goalie in pads. */
const skater = (id: string, shirt: string, trim: string): string => {
  const legs = '#1c222b'
  return `<g id="${id}">${R(-3.4, -3.6, 2, 2.8, legs)}${R(1, -3.6, 2, 2.8, legs)}${R(-4, -1, 3, 1, '#0b0d10')}${R(0.8, -1, 3, 1, '#0b0d10')}<path d="M2-6L8.600-.800H11.400" fill="none" stroke="#7a4b22" stroke-width="1.100"/>${R(-3.2, -8.6, 6.4, 5.4, shirt, `rx="1.300" stroke="#0b1218" stroke-width=".500"`)}${R(-3.2, -5.2, 6.4, 1.100, trim)}${R(1.4, -7, 3.2, 1.500, shirt)}<circle cy="-10.200" r="2.700" fill="${shirt}" stroke="#0b1218" stroke-width=".500"/>${R(0.4, -10.6, 2.2, 1.6, '#e8b48c')}</g>`
}
const goalie = (id: string, shirt: string): string =>
  `<g id="${id}">${R(-3.8, -5.2, 3.4, 5.2, '#f7f9fb', `rx=".800" stroke="#0b1218" stroke-width=".600"`)}${R(0.6, -5.2, 3.4, 5.2, '#f7f9fb', `rx=".800" stroke="#0b1218" stroke-width=".600"`)}${R(-4.4, -9.4, 8.800, 5, shirt, 'rx="1.500" stroke="#0b1218" stroke-width=".600"')}${R(3.6, -8.4, 3, 3.4, '#7a4b22', 'rx="1"')}<path d="M-4-6.500L-6.400-.600H-9" fill="none" stroke="#7a4b22" stroke-width="1.300"/><circle cy="-11.200" r="2.900" fill="${shirt}" stroke="#15181f" stroke-width=".600"/><path d="M.200-12h2.400M.200-10.600h2.400" stroke="#15181f" stroke-width=".500"/></g>`

const RIM = (() => {
  const [a, b, c, d] = [at(-0.86, 0), at(0.86, 0), at(1, 0.24), at(1, 0.78)]
  const [e, f, g, h] = [at(0.88, 1), at(-0.88, 1), at(-1, 0.78), at(-1, 0.24)]
  return `M${a.join(' ')}L${b.join(' ')}Q${at(0.985, 0).join(' ')} ${c.join(' ')}L${d.join(' ')}Q${at(1, 1).join(' ')} ${e.join(' ')}L${f.join(' ')}Q${at(-1, 1).join(' ')} ${g.join(' ')}L${h.join(' ')}Q${at(-0.985, 0).join(' ')} ${a.join(' ')}Z`
})()
function ice(home: Team): string {
  let o = R(0, 40.5, 1000, 60, '#1c2a33') + `<path d="${RIM}" fill="#dfeef7" stroke="#f3c83b" stroke-width="5"/><path d="${RIM}" fill="#e9f4fa" stroke="#ffffff" stroke-width="2.600"/>`
  // the lights lie on the ice
  o += [-0.7, -0.35, 0, 0.35, 0.7].map(u => ring(u, 0.42, 0.1, 0.12, 'fill="#ffffff" opacity=".75"')).join('')
  for (const s of [-1, 1]) {
    o += `<path d="M${at(s * NET, 0.34).join(' ')}Q${at(s * (NET - 0.1), 0.5).join(' ')} ${at(s * NET, 0.68).join(' ')}Z" fill="#a9d5ee" stroke="${INK}" stroke-width="1"/>`
    o += trail([[s * NET, 0.03], [s * NET, 0.97]], `stroke="${INK}" stroke-width="1.300"`) + trail([[s * 0.25, 0.01], [s * 0.25, 0.99]], `stroke="${BLUE}" stroke-width="4"`)
    for (const v of [0.24, 0.77]) o += ring(s * 0.69, v, 0.075, 0.18, `fill="none" stroke="${INK}" stroke-width="1.100" opacity=".75"`) + ring(s * 0.69, v, 0.007, 0.03, `fill="${INK}"`) + ring(s * 0.2, v, 0.006, 0.025, `fill="${INK}"`)
  }
  const [x, y] = at(0, 0.52)
  o += trail([[0, 0.01], [0, 0.99]], `stroke="${INK}" stroke-width="4"`) + ring(0, 0.52, 0.085, 0.25, `fill="#f4fafd" stroke="${BLUE}" stroke-width="1.300"`) + `<text x="${x}" y="${y + 5}" text-anchor="middle" ${BIG} font-size="14" letter-spacing=".500" fill="${home.color}">${esc(home.abbr)}</text>`
  return o
}
/** A net, open to the ice; drawn over whoever stands in it. */
const net = (s: 1 | -1): string => {
  const [x, y] = at(s * NET, 0.64)
  const [x0, y0] = at(s * NET, 0.38)
  const [b, b0] = [n1(x + s * 15), n1(x0 + s * 14)]
  return `<path d="M${x0} ${y0 - 13}H${b0}L${b} ${y - 7}V${y}H${x}V${y - 14}Z" fill="#fff" fill-opacity=".35"/><path d="M${x0} ${y0 - 13}L${b0} ${y0 - 9}L${b} ${y - 8}V${y}M${n1(x + s * 5)} ${y - 13}V${y}M${n1(x + s * 10)} ${y - 11}V${y}M${x} ${y - 9}H${b}M${x} ${y - 4.5}H${b}" fill="none" stroke="#8fa3b0" stroke-width=".700"/><path d="M${x0} ${y0}V${y0 - 13}L${x} ${y - 14}V${y}" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>`
}
const PUCK = '<ellipse rx="4.600" ry="2.600" fill="#0b0d10" stroke="#ffffff" stroke-width="1"/>'

/** The tries of this period: a dot on goal, a cross that missed or was blocked, a ring for a goal. */
const marks = (k: RinkView, home: Team, away: Team, skip: number): string => {
  const own = k.tries.filter(t => t.t >= (k.period - 1) * 1200)
  return own.slice(0, own.length - skip).slice(-16).map(t => {
    const [x, y] = at(...iceAt(t))
    const c = t.side === 'home' ? home.color : lift(away.color, 0.1)
    return t.kind === 'miss' || t.kind === 'block' ? `<path d="M${n1(x - 2.2)} ${n1(y - 1.7)}l4.400 3.400m0-3.400l-4.400 3.400" stroke="${c}" stroke-width="1.300" opacity=".55"/>` : t.kind === 'goal' ? `<circle cx="${x}" cy="${y}" r="3.400" fill="${c}" stroke="#ffd23c" stroke-width="1.600"/>` : `<circle cx="${x}" cy="${y}" r="2.300" fill="${c}" opacity=".55"/>`
  }).join('')
}
/** Where the ten or so skaters stand around the puck. */
function skaters(spot: Spot, side: Side, counts: { home: number; away: number }): Man[] {
  const up = upOf(side)
  const down: Side = side === 'home' ? 'away' : 'home'
  const [u, v] = spot
  const isIn = u * up > 0.2 // the puck is in the end they shoot at
  const place = (pu: number, pv: number, s: Side, look: 1 | -1, isFixed = false): Man => { const [x, y] = at(Math.max(-0.96, Math.min(0.96, pu)), Math.max(0.1, Math.min(0.96, pv))); return { x, y, id: s === 'home' ? 'gh' : 'ga', look, isFixed } }
  const shape: Spot[] = isIn ? [[0.32, 0.2], [0.34, 0.78], [0.78, v < 0.5 ? 0.82 : 0.16], [0.6, 0.5]] : [[u * up - 0.16, 0.24], [u * up - 0.14, 0.8], [u * up + 0.1, v < 0.5 ? 0.86 : 0.14], [u * up - 0.3, 0.52]]
  const back: Spot[] = isIn ? [[0.8, 0.36], [0.79, 0.72], [0.6, v < 0.5 ? 0.3 : 0.74], [0.5, 0.26], [0.48, 0.72]] : [[u * up + 0.12, v], [u * up + 0.2, 0.3], [u * up + 0.22, 0.72], [u * up + 0.36, 0.4], [u * up + 0.38, 0.66]]
  const [x, y] = at(u, v)
  return [{ x: x - up * 9, y: Math.min(NEAR - 1, y + 1.5), id: side === 'home' ? 'gh' : 'ga', look: up, isFixed: true }, ...shape.slice(0, counts[side] - 1).map(([a, b]) => place(a * up, b, side, up)), ...back.slice(0, counts[down]).map(([a, b]) => place(a * up, b, down, up === 1 ? -1 : 1))]
}
const goalies = (): Man[] => (['home', 'away'] as const).map(side => { const s = side === 'home' ? -1 : 1; const [x, y] = at(s * (NET - 0.022), 0.58); return { x, y, id: side === 'home' ? 'kh' : 'ka', look: s === 1 ? -1 as const : 1 as const, isFixed: true } })

/** The box at the far boards: who sits in it, and for how long. */
const penaltyBox = (k: RinkView): string => {
  if (k.power === null) return ''
  const id = k.power.side === 'home' ? 'ga' : 'gh'
  const wide = k.power.isTwo ? 88 : 74
  return R(500 - wide / 2, 27, wide, 17.5, '#0b1218', 'rx="2.500" stroke="#f3c83b" stroke-width="1.400"') + (k.power.isTwo ? [-30, -16] : [-22]).map(x => `<use href="#${id}" transform="translate(${x + 500} 43)"/>`).join('') + `<text x="${500 + (k.power.isTwo ? 18 : 12)}" y="41" text-anchor="middle" ${COND} font-size="17" font-weight="800" fill="#ffd23c">${clockText(k.power.left)}</text>`
}

const goalWords = (s: RinkStep): string => (s.isPower ? 'Power-play goal' : s.isShort ? 'Short-handed goal' : /empty net/i.test(s.text) ? 'Empty-net goal' : 'Goal')
/** The last thing that happened, in a few words. */
function told(s: RinkStep): string {
  const who = lastName(s.who)
  if (s.kind === 'goal') {
    const helped = (/assists?: (.+)$/i.exec(s.text)?.[1] ?? '').split(/,\s*/).map(n => lastName(n.replace(/\s*\(\d+\).*$/, '').trim())).filter(Boolean)
    return helped.length === 0 ? who : `${who}, from ${helped.join(' and ')}`
  }
  const by = lastName(s.goalie)
  return who === '' ? '' : s.kind === 'save' ? `${who} shoots, ${by === '' ? 'saved' : `${by} saves`}` : s.kind === 'miss' ? `${who} ${/hit (left|right) post/i.test(s.text) ? 'hits the post' : /off crossbar/i.test(s.text) ? 'hits the crossbar' : /above crossbar/i.test(s.text) ? 'shoots over' : /wide/i.test(s.text) ? 'shoots wide' : 'misses'}` : s.kind === 'block' ? `${who}'s shot is blocked` : s.kind === 'hit' ? `Hit by ${who}` : s.kind === 'take' ? `${who} steals the puck` : s.kind === 'penalty' ? `${who}, ${s.minutes} min${/^[a-z' -]+$/i.test(s.type) ? ` for ${s.type.toLowerCase()}` : ''}` : ''
}

/** Who scored for the winners. */
const scorers = (k: RinkView, won: Side | null): string => [...new Set(k.goals.filter(g => g.side === won).map(g => g.who.charAt(0) + g.who.slice(1).toLowerCase()))].join(', ')

/** The hats that fly for a third goal. */
const hats = (t: Team): string => Array.from({ length: 34 }, (_, i) => `<g transform="translate(${(i * 137) % 1000} ${30 + ((i * 53) % 60)})"><g class="fall" style="animation-delay:-${n1(((i * 7) % 26) / 10)}s">${R(-4.5, -3, 9, 4.500, [t.color, '#ffd23c', '#ffffff', '#15181f', t.alt][i % 5]!, 'rx="1.500"')}${R(-7, 1, 14, 1.500, [t.color, '#ffd23c', '#ffffff', '#15181f', t.alt][i % 5]!)}</g></g>`).join('')

/** Claude at the wheel of the ice machine, the wet ice shining behind it. */
const machine = (home: Team): string =>
  `<svg x="24" y="30" width="952" height="66" viewBox="24 30 952 66"><g class="zam"><path d="M-190-3H-18v4H-190z" fill="#ffffff" opacity=".8"/><path d="M-330-3H-190v4H-330z" fill="#ffffff" opacity=".4"/>${little(-8, -13, { hat: capOfHome(home), isGlad: true, size: 1.05 })}${R(-24, -17, 34, 14, home.color, 'rx="2"')}${R(10, -20, 15, 17, '#f4f6f8', 'rx="2"')}${R(-24, -8, 49, 2.500, '#ffffff')}${R(-28, -5, 8, 5, '#2a333b')}<circle cx="-12" cy="-2" r="4.200" fill="#15181f"/><circle cx="14" cy="-2" r="4.200" fill="#15181f"/><circle cx="-12" cy="-2" r="1.600" fill="#c9ced6"/><circle cx="14" cy="-2" r="1.600" fill="#c9ced6"/><circle cx="24" cy="-15" r="1.600" fill="#ffe07a"/></g></svg>`
const capOfHome = (home: Team): string => R(8.4, 4.8, 11.2, 2.8, lift(home.color, 0.25), 'rx="1"') + R(17.6, 6.6, 5, 1.2, lift(home.color, 0.25), 'rx=".500"')
const MOVES =
  '.beam{animation:beam .9s linear 11;transform-box:fill-box;transform-origin:center}@keyframes beam{to{transform:rotate(360deg)}}.lamp{animation:gone .6s 10s forwards}' +
  '.zam{animation:zam 64s linear infinite}@keyframes zam{0%{transform:translate(70px,74px)}47%{transform:translate(930px,74px)}50%{transform:translate(930px,82px) scaleX(-1)}97%{transform:translate(70px,82px) scaleX(-1)}100%{transform:translate(70px,74px)}}'

/** The band for one moment of a hockey game. */
export function rinkBand(v: GameView, fan: string, now: number): { svg: string; alt: string } | undefined {
  const { home, away } = v
  if (home === null || away === null || v.phase === 'none') return undefined
  const k = v.rink ?? null
  const isLive = v.phase === 'live' && k !== null
  const s = k?.last ?? null
  const [h, a] = [k?.score.home ?? 0, k?.score.away ?? 0]
  const won: Side | null = v.phase !== 'final' || h === a ? null : h > a ? 'home' : 'away'
  const period = k === null ? '' : rinkPeriod(k.period, k.isPlayoff)
  const isGoal = isLive && s !== null && s.kind === 'goal' && s.side !== null
  const scorer = isGoal ? (s.side === 'home' ? home : away) : null
  const isBig = v.isFresh && scorer !== null && !s!.isShootout
  const isRival = scorer !== null && isRivalOf(fan, scorer, home, away)
  const worn = awayShirt(home, away)
  let play = ''
  let show = ''
  let css = ''
  if (isLive && s !== null) {
    const side = s.side ?? 'home'
    const up = upOf(side)
    const isTry = ['goal', 'save', 'miss', 'block'].includes(s.kind) && s.side !== null
    const spot: Spot = s.at === null ? [s.isShootout ? 0.62 * up : 0, 0.5] : iceAt(s.at)
    const [x, y] = at(...spot)
    const goal = at(up * NET, 0.55)
    // where it ended: in the net, on the goalie, past the post, or on a stick on the way
    const end: Spot = s.kind === 'goal' ? [goal[0] + up * 9, goal[1] - 2] : s.kind === 'save' ? [goal[0] - up * 15, goal[1] - 3] : s.kind === 'miss' ? at(up * 0.965, spot[1] < 0.5 ? 0.24 : 0.84) : [n1(x + (goal[0] - x) * 0.34), n1(y + (goal[1] - y) * 0.34)]
    const isActed = v.isFresh && isTry
    const power = k.power
    const base = k.period > 3 && !k.isPlayoff ? 3 : 5
    const counts = s.isShootout ? { home: side === 'home' ? 1 : 0, away: side === 'away' ? 1 : 0 } : { home: base, away: base }
    if (power !== null) base === 3 ? (counts[power.side] = 4) : (counts[power.side === 'home' ? 'away' : 'home'] = power.isTwo ? 3 : 4)
    // a stopped game starts again with a face-off
    const men = [...goalies(), ...(s.kind === 'end' ? [] : skaters(spot, side, counts))]
    if (isActed) css = `@keyframes fly{from{transform:translate(${x}px,${y}px)}}.ball{animation:fly .7s cubic-bezier(.3,0,.7,1) .25s both}.draw{animation:draw .7s ease-in .25s both}.set{animation:set .3s .95s both}`
    const path = `M${x} ${y}L${end[0]} ${end[1]}`
    const shot = !isTry ? '' : `<path${isActed ? ' class="draw" pathLength="1"' : ' stroke-dasharray="6 4"'} d="${path}" fill="none" stroke="${s.kind === 'goal' ? '#ff2b3a' : side === 'home' ? home.color : away.color}" stroke-width="2.800" stroke-linecap="round"/>`
    const bang = s.kind !== 'hit' ? '' : `<path class="pop" d="M${x + up * 4} ${y - 17}l2.500 5 5.500-1.500-2 5 5 3-5.500 1.500.500 5.500-4.500-3.500-4 4-.500-5.500-5.500-.500 4.500-3.500-3-4.500 5.500.500z" fill="#ffd23c" stroke="#b9461f" stroke-width="1"/>`
    const isThird = isGoal && s.who !== '' && k.goals.filter(g => g.side === s.side && g.who === lastName(s.who).toUpperCase()).length === 3
    // a whistle after the play is the newer thing to say
    const says = k.whistle == null ? rinkSays(s, isThird) : { words: k.whistle }
    const call: Call = k.whistle ? 'arm' : k.whistle === '' ? 'stand' : s.kind === 'goal' ? 'good' : s.kind === 'penalty' ? 'arm' : s.kind === 'miss' ? 'nope' : 'stand'
    const refAt = at(Math.max(-0.7, Math.min(0.7, spot[0] - up * 0.24)), 0.93)
    const puck = isTry ? end : ([x, y] as Spot)
    play = `${marks(k, home, away, isTry ? 1 : 0)}${shot}${bang}${crew(men)}<g${isActed ? ' class="ball"' : ''} transform="translate(${n1(puck[0])} ${n1(puck[1])})">${PUCK}</g>${net(-1)}${net(1)}<g${isBig ? ' class="late"' : ''}>${referee(refAt[0], 93, call, up)}${speak(refAt[0], 93, up === 1 ? -1 : 1, says.words, says.paper, says.ink, isActed && !isBig ? 0.95 : 0)}</g>${penaltyBox(k)}`
    if (isGoal && v.isFresh) {
      const [lx] = at(up * 0.965, 0.1)
      play += `<g class="lamp"><g class="beam"><path d="M${lx} 38l-74-13v26zM${lx} 38l74-13v26z" fill="#ff2b3a" opacity=".5"/></g><path d="M${lx - 6} 42v-4a6 6 0 0 1 12 0v4z" fill="#ff2b3a" stroke="#ffb3aa" stroke-width="1"/></g>`
    }
    if (isBig && scorer !== null) {
      show = moment(isThird ? 'HAT TRICK' : 'GOAL', scorer, isRival, isThird ? hats(scorer) : party(scorer, 80))
    }
  } else if (v.phase === 'half') play = net(-1) + net(1) + machine(home)
  else if (won !== null) { const t = won === 'home' ? home : away; play = net(-1) + net(1) + winners(t, !isRivalOf(fan, t, home, away), 'That’s the game!', true) }
  else {
    // the two centres wait for the puck to drop
    const [x, y] = at(0, 0.66)
    play = referee(x, 60, v.phase === 'final' ? 'stand' : 'arm', 1, 1.2) + speak(x + 2, 60, 1, v.phase === 'final' ? 'That’s the game!' : v.kickoff - now < 900_000 ? 'Drop the puck!' : '') + crew([...goalies(), { x: x - 15, y, id: 'gh', look: 1, isFixed: true }, { x: x + 15, y, id: 'ga', look: -1, isFixed: true }], 1.2) + `<g transform="translate(${x} ${y})">${PUCK}</g>${net(-1)}${net(1)}`
  }
  const shots = k === null ? 0 : k.home.shots + k.away.shots
  const share = won !== null ? (won === 'home' ? 0.94 : 0.06) : k === null ? 0.5 : (k.home.shots + 4) / (shots + 8)
  const where = k === null ? '' : `Shots ${k.home.shots}–${k.away.shots}`
  const power = k?.power ?? null
  const board = lit(home, away, {
    score: k === null || v.phase === 'pre' ? null : { home: h, away: a }, won, isLoud: isBig,
    left: k === null || s === null || v.phase === 'pre' ? '' : isGoal ? goalWords(s) : k.shootout !== null ? `Shootout ${k.shootout.home}–${k.shootout.away}` : power !== null ? `${power.side === 'home' ? home.abbr : away.abbr} power play${power.isTwo ? ', two men up' : ''}` : s.kind === 'penalty' && isLive ? 'Penalty' : where,
    ink: isGoal || power !== null ? '#ffd23c' : s?.kind === 'penalty' && isLive ? '#ff8a7a' : '#9fd6f2',
    mid: k === null || v.phase === 'pre' ? untilText(v.kickoff, now, 'Puck drop') : v.phase === 'final' ? `FINAL${k.period > 3 ? ` ${period === 'SO' ? 'SO' : 'OT'}` : ''}` : v.phase === 'half' ? `END OF ${period}` : k.shootout !== null ? 'SHOOTOUT' : `${period}  ${k.clock}`,
    right: k === null || s === null || v.phase === 'pre' ? v.tv : isLive ? told(s) : v.phase === 'final' ? scorers(k, won) : 'Claude has the ice machine out',
  })
  return {
    svg: picture(home, away, { css: MOVES + css, defs: skater('gh', home.color, '#ffffff') + skater('ga', worn, worn === '#f4f6f8' ? away.color : '#ffffff') + goalie('kh', home.color) + goalie('ka', worn), share, full: k !== null && v.phase !== 'pre' ? 1 : filling(v.kickoff, now), isUp: (isBig && !isRival) || won !== null, ground: ice(home), play: play + show, board }),
    alt: k === null || s === null ? `${away.city} at ${home.city}, ${untilText(v.kickoff, now, 'puck drop')}` : `${away.city} ${a}, ${home.city} ${h}. ${v.phase === 'final' ? 'Final' : v.phase === 'half' ? `End of the ${period.toLowerCase()} period` : `${period} ${k.clock}${power === null ? '' : `, ${power.side === 'home' ? home.city : away.city} power play, ${clockText(power.left)} left`}. ${s.text}`}`,
  }
}
