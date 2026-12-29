// What the bands of all the sports share: the lit board, the crowd, the referee, the big
// moments, the seat in the panel. Football had them first (gameband.ts), so a change here shows in every sport.
import { esc, lift } from './field'
import type { Side, Team } from '../types'

export const GAME_WIDE = 1000
export const GAME_TALL = 100
/** Where the near side line runs: what stands there (the oven, while something bakes) has its feet here. */
export const SIDE_LINE = 97
export const LED = 25 // the lit board, 0 to here
export const FAR = 42 // the far side line
export const NEAR = 95
export const COND = `font-family="'Avenir Next Condensed', 'Arial Narrow', sans-serif"`
export const BIG = `font-family="Impact, 'Arial Narrow', sans-serif"`
export const n1 = (n: number): number => Math.round(n * 10) / 10
export const R = (x: number, y: number, w: number, h: number, fill: string, more = ''): string => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}"${more === '' ? '' : ` ${more}`}/>`
export const cut = (text: string, most: number): string => (text.length <= most ? text : `${text.slice(0, most - 1).trimEnd()}…`)

export const CSS =
  '<style>.a,.b{animation:hop 1.6s steps(1) infinite}.b{animation-delay:-.8s}@keyframes hop{50%{transform:translateY(-1.3px)}}.up .a,.up .b{animation:jump .5s ease-in-out 24 alternate}.up .b{animation-delay:-.25s}@keyframes jump{to{transform:translateY(-4px)}}' +
  '.led{animation:led .5s steps(1) 14}@keyframes led{50%{opacity:.35}}.pop{animation:pop .5s cubic-bezier(.2,1.5,.4,1) both;transform-box:fill-box;transform-origin:center}@keyframes pop{from{transform:scale(.3);opacity:0}}' +
  '.fall{animation:fall 2.6s linear 5 forwards}@keyframes fall{from{transform:translateY(-70px) rotate(0)}to{transform:translateY(60px) rotate(340deg)}}.set{animation:set .5s 1.6s both}.show{animation:gone .6s 10s forwards}@keyframes gone{to{opacity:0}}.late{animation:set .5s 10.4s both}@keyframes set{from{opacity:0}}' +
  '.draw{stroke-dasharray:1;animation:draw 1.3s ease-out both}@keyframes draw{from{stroke-dashoffset:1}}.ball{animation:fly 1.3s ease-out both}.arm{animation:arm .6s steps(1) 12}@keyframes arm{50%{transform:translateY(-1.2px)}}.go{animation:go 1.4s ease-in-out infinite}@keyframes go{50%{opacity:.15}}.step{animation:hop .7s steps(1) infinite}'
export const CALM = '@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>'

// ---- the stadium: the same for a whole game ----
export const SKIN = ['#e8b48c', '#8d5a3b', '#f0c9a4', '#c58a5e', '#6e442c']
/** One row of a side's seats: heads and shoulders, a third of them in something else. */
const seats = (id: string, t: Team, y: number, shift: number): string => {
  const wear = [t.color, lift(t.color, 0.5), t.color, '#f1f1ee', t.color, lift(t.alt, 0.35), lift(t.color, 0.38), t.color, '#454b52', t.color, '#f1f1ee', lift(t.color, 0.5)]
  return `<pattern id="${id}" x="${shift}" y="${y}" width="114" height="14" patternUnits="userSpaceOnUse">${wear.map((c, i) => R(i * 9.5 + 1, 5.4, 7.6, 9, c, 'rx="2"') + `<circle cx="${n1(i * 9.5 + 4.8)}" cy="4" r="2.500" fill="${SKIN[(i * 3 + shift) % 5]}"/>`).join('')}</pattern>`
}
/** The stands. Each side has as many of the seats as it has chances to win; before the game they fill up. */
export function stands(home: Team, away: Team, share: number, full: number): string {
  const split = n1(1000 * Math.max(0.06, Math.min(0.94, share)))
  const row = (y: number, name: string, ids: [string, string]): string =>
    `<g class="${name}">${R(0, y, split, 14, `url(#${ids[0]})`)}${R(split, y, 1000 - split, 14, `url(#${ids[1]})`)}</g>`
  const empty = full >= 1 ? '' : Array.from({ length: 105 }, (_, i) => ((i * 37) % 100) / 100 >= full ? R(i * 9.5, 24, 9.6, 19, '#1a211e') + R(i * 9.5 + 1.4, 33, 6.8, 6, '#2b3531', 'rx="1.500"') : '').join('')
  return `<defs>${seats('h1', home, 26, 0)}${seats('v1', away, 26, 0)}${seats('h2', home, 33, 4)}${seats('v2', away, 33, 4)}</defs>${R(0, LED, 1000, 20, '#141a18')}${row(26, 'a', ['h1', 'v1'])}${row(33, 'b', ['h2', 'v2'])}${empty}`
}

// ---- who is on the field ----
const WHITE = '#f4f6f8'
/** A player, feet at (0, 0), looking right. The home side wears its colour, the away side white. Where the two colours are
 *  near each other (Denver and Buffalo, both blue) a white leg or a blue one makes them look alike: the home side is then in
 *  its colour from head to foot and the visitors in white, with their second colour on the helmet and the stripe. */
export const kit = (id: string, t: Team, isHome: boolean, other: Team): string => {
  const home = (isHome ? t : other).color
  const isAlike = apartBy(t.color, other.color) <= 110 && apartBy(home, WHITE) > 160
  const trim = !isAlike || isHome ? t.color : apartBy(t.alt, home) > 110 && apartBy(t.alt, WHITE) > 110 ? t.alt : '#c3cbd2'
  const [shirt, legs] = isAlike ? (isHome ? [t.color, t.color] : [WHITE, '#dfe4e8']) : isHome ? [t.color, '#e8ecef'] : [WHITE, t.color]
  return `<g id="${id}">${R(-2.6, -3.4, 1.9, 3.4, legs)}${R(0.7, -3.4, 1.9, 3.4, legs)}${R(-3.2, -8.2, 6.4, 5.2, shirt, 'rx="1.200"')}${isHome ? '' : R(-3.2, -5.6, 6.4, 1, trim)}${R(2, -7, 3, 1.4, shirt)}<circle cy="-10" r="2.900" fill="${trim}" stroke="#ffffff" stroke-width=".500"/><path d="M1.400-9.600h2.200v1.600H1.800" fill="none" stroke="#fff" stroke-width=".700"/></g>`
}
export type Call = 'stand' | 'good' | 'first' | 'flag' | 'nope' | 'arm' | 'yellow' | 'red' | 'board'
/** Little Claude with the whistle, feet at (x, y): a striped shirt, a black cap, and the call with its arms. */
export function referee(x: number, y: number, call: Call, up: 1 | -1, size = 1.2): string {
  const [body, shade, cheek, ink] = ['#d97757', '#b95c3f', '#f4a68f', '#2b1712']
  const shirt = R(8, 13.4, 12, 3.6, '#ffffff') + [8.9, 11.5, 14.1, 16.7].map(at => R(at, 13.4, 1.3, 3.6, '#15181f')).join('')
  const sleeve = (ax: number, ay: number, w: number, h: number): string => R(ax, ay, w, h, body)
  const arms = {
    stand: sleeve(6.2, 11.6, 1.8, 3) + sleeve(20, 11.6, 1.8, 3),
    good: `<g class="arm">${sleeve(5.8, 2.6, 2, 8.6)}${sleeve(20.2, 2.6, 2, 8.6)}</g>`,
    first: sleeve(6.2, 11.6, 1.8, 3) + sleeve(20, 10.6, 6.4, 1.8),
    flag: sleeve(6.2, 11.6, 1.8, 3) + `<g class="arm">${sleeve(20.2, 4.4, 2, 7)}<path d="M21.200 4.600l6-2.600-1 5.200z" fill="#ffd23c"/></g>`,
    nope: sleeve(2, 10.8, 6, 1.8) + sleeve(20, 10.8, 6, 1.8),
    // one arm straight up: a whistle in hockey and basketball
    arm: sleeve(6.2, 11.6, 1.8, 3) + `<g class="arm">${sleeve(20.2, 2.6, 2, 8.6)}</g>`,
    yellow: sleeve(6.2, 11.6, 1.8, 3) + `<g class="arm">${sleeve(20.2, 4.4, 2, 7)}${R(18.6, -4.6, 5.4, 7.6, '#ffd21f', 'rx=".700" stroke="#1b1206" stroke-width=".500"')}</g>`,
    red: sleeve(6.2, 11.6, 1.8, 3) + `<g class="arm">${sleeve(20.2, 4.4, 2, 7)}${R(18.6, -4.6, 5.4, 7.6, '#e5312b', 'rx=".700" stroke="#1b1206" stroke-width=".500"')}</g>`,
    // the board that says who comes on and who goes off
    board: sleeve(5.8, 3.6, 2, 7.6) + sleeve(20.2, 3.6, 2, 7.6) + R(3.6, -5.4, 20.8, 8.4, '#0b0f0d', 'rx="1.200" stroke="#cfd8d2" stroke-width=".600"') + '<path d="M8.600 1.200v-3.200h-2l3.200-3 3.200 3h-2v3.200z" fill="#43d17a"/><path d="M17-4.600v3.200h-2l3.200 3 3.200-3h-2v-3.200z" fill="#ff5a4f"/>',
  }[call]
  const eyes = call === 'good' ? `<path d="M10.400 11.400l1.300-1.500 1.300 1.500M15 11.400l1.300-1.500 1.300 1.500" fill="none" stroke="${ink}" stroke-width=".900"/>` : R(11.6, 9.6, 1.6, 2.4, ink) + R(15.6, 9.6, 1.6, 2.4, ink)
  const cap = R(8.4, 4.6, 11.2, 3, '#15181f', 'rx="1"') + R(17.6, 6.6, 5, 1.2, '#15181f', 'rx=".500"') + R(11.2, 4.6, 0.7, 3, '#fff') + R(15.6, 4.6, 0.7, 3, '#fff')
  return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(size * up)} ${size}) translate(-14 -19.600)"><ellipse cx="14" cy="19.600" rx="8" ry="1.400" fill="#000" opacity=".25"/>${[9, 11.8, 14.8, 17.6].map(at => R(at, 17, 1.4, 2.6, shade)).join('')}${R(9, 7, 10, 1, body)}${R(8, 7.6, 12, 9.4, body)}${shirt}${R(9.2, 12, 1.7, 0.9, cheek)}${R(17.1, 12, 1.7, 0.9, cheek)}${eyes}${arms}${cap}</g>`
}

// ---- what the referee says ----
/** About how wide words are in the condensed face, at size 14. */
const wideOf = (words: string): number => [...words].reduce((w, c) => w + (/[ilj!'’.,:| ]/.test(c) ? 3.7 : /[mwMW]/.test(c) ? 10 : /[A-Z+−]/.test(c) ? 8 : 6.7), 0)
/** A word bubble at the mouth of a referee whose feet are at (x, y). side: where it goes, 1 to the right; over the head where there
 *  is no room for it. wait: how many seconds after the picture it comes, so that the ball has landed first. */
export function speak(x: number, y: number, side: 1 | -1, words: string, paper = '#ffffff', ink = '#10161a', wait = 0): string {
  if (words === '') return ''
  const wide = n1(wideOf(words) * 1.08 + 15)
  const isBeside = side > 0 ? x + 18 + wide <= 994 : x - 18 - wide >= 6
  const left = n1(isBeside ? (side > 0 ? x + 18 : x - 18 - wide) : Math.max(6, Math.min(994 - wide, x - wide / 2)))
  const top = n1(isBeside ? y - 25.5 : y - 45)
  const edge = isBeside ? (side > 0 ? left : left + wide) : x
  const tail = isBeside ? `M${n1(edge + side * 0.8)} ${n1(top + 8.5)}L${n1(x + side * 11.5)} ${n1(top + 17.2)}L${n1(edge + side * 0.8)} ${n1(top + 14.6)}` : `M${n1(x - 3.500)} ${n1(top + 17.9)}L${n1(x)} ${n1(top + 24)}L${n1(x + 3.500)} ${n1(top + 17.9)}`
  return `<g class="pop" style="animation-delay:${wait}s;transform-origin:${isBeside ? (side > 0 ? '0% 90%' : '100% 90%') : '50% 100%'}">${R(left, top, wide, 19, paper, 'rx="6.500" stroke="#0a120d" stroke-width="1.500"')}<path d="${tail}" fill="${paper}" stroke="#0a120d" stroke-width="1.500" stroke-linejoin="round"/>` +
    `<text x="${n1(left + wide / 2)}" y="${n1(top + 14.8)}" text-anchor="middle" ${COND} font-size="15" font-weight="800" fill="${ink}">${esc(words)}</text></g>`
}
/** How far from the middle a referee stands beside the big bubble. */
export const besideCry = (words: string, size = 40): number => cryWide(words, size) / 2 + (size > 32 ? 39 : 33)
/** The same for the big moments: the letters fill a bubble, and the referee at its left end shouts them. */
const cryWide = (words: string, size: number): number => n1([...words].reduce((w, c) => w + (/[I ]/.test(c) ? 0.42 : c === 'L' || c === 'E' || c === 'F' ? 0.54 : 0.64) * size, 0) + 30)
export function cry(words: string, t: Team, size = 40): string {
  const wide = cryWide(words, size)
  const [left, top, tall] = [n1(500 - wide / 2), size > 32 ? 45 : 55, size > 32 ? 47 : 35]
  const [r = 0, g = 0, b = 0] = partsOf(t.color)
  const ink = r * 0.3 + g * 0.6 + b * 0.1 > 150 ? '#10161a' : t.color
  return `<g class="pop" style="transform-origin:0% 90%">${R(left, top, wide, tall, '#ffffff', `rx="13" stroke="${ink}" stroke-width="3"`)}<path d="M${left + 1.6} ${top + tall - 24}L${left - 15} ${top + tall - 9}L${left + 1.6} ${top + tall - 13}" fill="#ffffff" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>${R(left + 1.4, top + tall - 24.500, 3, 13, '#ffffff')}` +
    `<text x="502" y="${n1(top + tall / 2 + size * 0.37)}" text-anchor="middle" ${BIG} font-size="${size}" letter-spacing="4" fill="${ink}">${words}</text></g>`
}

// ---- the lit board ----
export const BLACK = R(0, 0, 1000, LED, '#070b09') + `<path d="M132 ${LED - 0.6}H868" stroke="#2c3a33" stroke-width="1.200"/>`
/** One end of the board: the team and its points, or its record while there are none. mark: who has the ball, the fouls. */
export function boardEnd(t: Team, side: Side, points: number | null, isWinner = false, mark = ''): string {
  const isHome = side === 'home'
  return R(isHome ? 0 : 868, 0, 132, LED, t.color) + R(isHome ? 76 : 868, 0, 56, LED, '#000', 'opacity=".34"') +
    `<text x="${isHome ? 16 : 984}" y="19.500"${isHome ? '' : ' text-anchor="end"'} ${BIG} font-size="19" letter-spacing=".500" fill="#fff">${esc(t.abbr)}</text>${mark}` +
    (points !== null ? `<text x="${isHome ? 104 : 896}" y="20.500" text-anchor="middle" ${BIG} font-size="22" fill="${isWinner ? '#ffd23c' : '#fff'}">${points}</text>` : `<text x="${isHome ? 104 : 896}" y="17.500" text-anchor="middle" ${COND} font-size="14" font-weight="700" fill="#fff" fill-opacity=".9">${esc(t.record)}</text>`)
}
export const say = (x: number, anchor: string, text: string, ink: string, size = 16, more = ''): string => text === '' ? '' : `<text x="${x}" y="18" text-anchor="${anchor}" ${COND} font-size="${size}" font-weight="700" letter-spacing=".300" fill="${ink}"${more}>${esc(text)}</text>`
/** How full the stands are: they come in over the last hour and a half before the start. */
export const filling = (kickoff: number, now: number): number => Math.max(0.08, Math.min(1, 1 - (kickoff - now) / 5_400_000))

// ---- the moments ----
export const shout = (words: string, t: Team, size = 46): string => `<g class="pop"><text x="500" y="${size > 40 ? 83 : 80}" text-anchor="middle" ${BIG} font-size="${size}" letter-spacing="7" fill="#fff" stroke="${t.color}" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${words}</text></g>`
export const confetti = (inks: string[], count: number): string => Array.from({ length: count }, (_, i) => `<g transform="translate(${(i * 137) % 1000} ${28 + ((i * 53) % 62)})"><rect class="fall" style="animation-delay:-${n1(((i * 7) % 26) / 10)}s" width="4.500" height="3" fill="${inks[i % inks.length]}"/></g>`).join('')
/** The half-time show: little Claudes with a drum, a horn and a flag, marching over the fifty. */
export function marching(home: Team, away: Team): string {
  const one = (x: number, y: number, t: Team, i: number): string => {
    const gear = i % 3 === 0 ? '<ellipse cx="21" cy="14" rx="3.600" ry="3.200" fill="#fff" stroke="#c8303f" stroke-width="1"/>' : i % 3 === 1 ? '<path d="M19 10.500h5l3.600-2.600v6.400L24 11.800h-5z" fill="#f3c83b"/>' : `${R(21, -1, 0.9, 15, '#e8ecef')}<path d="M21.900-1h8l-2 2.700 2 2.700h-8z" fill="${t.color}"/>`
    return `<g class="step" style="animation-delay:-${(i % 2) * 0.35}s"><g transform="translate(${x} ${y}) scale(1.150) translate(-14 -19.600)">${[9, 11.8, 14.8, 17.6].map(at => R(at, 17, 1.4, 2.6, '#b95c3f')).join('')}${R(8, 7.6, 12, 9.4, '#d97757')}${R(8, 13.4, 12, 3.6, t.color)}${R(13, 13.4, 2, 3.6, '#f3c83b')}${R(11.6, 9.6, 1.6, 2.4, '#2b1712')}${R(15.6, 9.6, 1.6, 2.4, '#2b1712')}${R(9.6, 2.6, 8.8, 5, t.color, 'rx=".800"')}${R(9.6, 6.4, 8.8, 1.2, '#f3c83b')}${R(13.4, -1, 1.4, 3.8, '#fff', 'rx=".700"')}${gear}</g></g>`
  }
  return [0, 1, 2, 3, 4, 5, 6].map(i => one(338 + i * 54, i % 2 === 0 ? 70 : 88, i < 4 ? home : away, i)).join('')
}

/** The room it takes in its row: it bleeds past the panel's padding, below and at the sides. It narrows as the panel does. */
export const SEAT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAME_WIDE} 73" width="${GAME_WIDE}" height="73"/>`

// ---- the other sports: a ground seen from the stands, the home end at the left ----
export type Spot = [number, number]
/** A place on it: u -1 to 1 along the ground, v 0 at the far side to 1 at the near one, which is a little longer. */
export const at = (u: number, v: number): Spot => [n1(500 + u * (452 + 46 * v)), n1(FAR + (NEAR - FAR) * v)]
export const trail = (spots: readonly Spot[], more: string): string => `<path d="M${spots.map(([u, v]) => at(u, v).join(' ')).join('L')}" ${more}/>`
export const patch = (u0: number, u1: number, v0: number, v1: number, more: string): string => trail([[u0, v0], [u1, v0], [u1, v1], [u0, v1], [u0, v0]], more)
export const ring = (u: number, v: number, ru: number, rv: number, more: string): string => { const [x, y] = at(u, v); return `<ellipse cx="${x}" cy="${y}" rx="${n1(ru * 475)}" ry="${n1(rv * (NEAR - FAR))}" ${more}/>` }

export type Man = { x: number; y: number; id: string; look: 1 | -1; isFixed?: boolean }
/** Everybody drawn, the far ones first. Whoever would stand on another steps aside; a fixed one (who has the ball) stays. */
export function crew(men: readonly Man[], size = 1.1): string {
  const all = men.map(m => ({ ...m }))
  for (let turn = 0; turn < 14; turn++) {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i]!, all[j]!]
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const near = Math.hypot(dx / (13.6 * size), dy / 8)
      if (near >= 1) continue
      const push = (1 - near) * 5
      const way = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx)
      const down = dy === 0 ? (j % 2 === 0 ? 1 : -1) : Math.sign(dy)
      if (!a.isFixed) { a.x -= way * push; a.y -= down * push * 0.4 }
      if (!b.isFixed) { b.x += way * push; b.y += down * push * 0.4 }
    }
    for (const m of all) { m.x = Math.max(16, Math.min(984, m.x)); m.y = Math.max(FAR + 4, Math.min(NEAR - 1, m.y)) }
  }
  return all.map((m, i) => ({ ...m, i })).sort((a, b) => a.y - b.y).map(m => `<g class="${m.i % 2 === 0 ? 'a' : 'b'}"><use href="#${m.id}" transform="translate(${n1(m.x)} ${n1(m.y)}) scale(${Math.round(size * m.look * 100) / 100} ${size})"/></g>`).join('')
}
/** A few words over a play: Save, +3, Corner. */
export const tag = (x: number, y: number, text: string, ink = '#ffffff', size = 15): string =>
  text === '' ? '' : `<text x="${n1(Math.max(30, Math.min(970, x)))}" y="${n1(y)}" text-anchor="middle" ${COND} font-size="${size}" font-weight="800" fill="${ink}" stroke="#06120b" stroke-width="3.400" stroke-linejoin="round" paint-order="stroke">${esc(text)}</text>`
/** A little Claude, feet at (x, y): the hat, the shirt, and what it holds. */
export function little(x: number, y: number, wears: { hat?: string; shirt?: string; gear?: string; isGlad?: boolean; look?: 1 | -1; size?: number }): string {
  const size = wears.size ?? 1.15
  const eyes = wears.isGlad ? '<path d="M10.400 11.400l1.300-1.500 1.300 1.500M15 11.400l1.300-1.500 1.300 1.500" fill="none" stroke="#2b1712" stroke-width=".900"/>' : R(11.6, 9.6, 1.6, 2.4, '#2b1712') + R(15.6, 9.6, 1.6, 2.4, '#2b1712')
  return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${size * (wears.look ?? 1)} ${size}) translate(-14 -19.600)">${[9, 11.8, 14.8, 17.6].map(l => R(l, 17, 1.4, 2.6, '#b95c3f')).join('')}${R(9, 7, 10, 1, '#d97757')}${R(8, 7.6, 12, 9.4, '#d97757')}${wears.shirt === undefined ? '' : R(8, 13.4, 12, 3.6, wears.shirt)}${R(9.2, 12, 1.7, 0.9, '#f4a68f')}${R(17.1, 12, 1.7, 0.9, '#f4a68f')}${eyes}${wears.hat ?? ''}${wears.gear ?? R(6.2, 11.6, 1.8, 3, '#d97757') + R(20, 11.6, 1.8, 3, '#d97757')}</g>`
}
/** A cap in a colour, for little(). */
export const capOf = (ink: string): string => R(8.4, 4.8, 11.2, 2.8, ink, 'rx="1"') + R(17.6, 6.6, 5, 1.2, ink, 'rx=".500"')

/** A dark edge behind big letters on a pale ground. */
const edge = (words: string, size: number): string => `<g class="pop"><text x="500" y="${size > 40 ? 83 : 80}" text-anchor="middle" ${BIG} font-size="${size}" letter-spacing="7" fill="#0b1218" stroke="#0b1218" stroke-width="12" stroke-linejoin="round">${words}</text></g>`
/** Ten seconds of one big bubble that the referee shouts: loud for the fan's own side and for a game only watched, small for
 *  the other side. */
export function moment(words: string, t: Team, isRival: boolean, falls: string): string {
  const wide = besideCry(words, isRival ? 27 : 40)
  return `<g class="show">${isRival ? cry(words, t, 27) + referee(500 - wide, 93, 'good', 1) : cry(words, t) + referee(500 - wide, 93, 'good', 1, 1.65) + referee(500 + wide, 93, 'good', -1, 1.65) + falls}</g>`
}
export const party = (t: Team, count: number): string => confetti([t.color, lift(t.color, 0.6), t.alt, '#ffffff', '#ffd23c'], count)
export const isRivalOf = (fan: string, t: Team, home: Team, away: Team): boolean => (home.abbr === fan || away.abbr === fan) && t.abbr !== fan
/** The end: the winners' city in big letters, and the referee's last words. */
export function winners(t: Team, isGlad: boolean, words: string, isPale = false): string {
  const city = t.city.toUpperCase()
  const size = city.length > 18 ? 27 : city.length > 11 ? 34 : 46
  return (isPale ? edge(`${city} WINS`, size) : '') + shout(`${city} WINS`, t, size) + referee(130, 93, 'good', 1, 1.65) + speak(124, 88, -1, words) + referee(870, 93, 'good', -1, 1.65) + (isGlad ? confetti([t.color, lift(t.color, 0.6), t.alt, '#ffffff'], 50) : '')
}

export type Says = { score: { home: number; away: number } | null; won: Side | null; left: string; ink: string; mid: string; right: string; isLoud?: boolean; marks?: { home: string; away: string } }
export const lit = (home: Team, away: Team, b: Says): string =>
  BLACK + boardEnd(home, 'home', b.score?.home ?? null, b.won === 'home', b.marks?.home) + boardEnd(away, 'away', b.score?.away ?? null, b.won === 'away', b.marks?.away) +
  `<g${b.isLoud ? ' class="led"' : ''}>${say(148, 'start', cut(b.left, 34), b.ink)}</g>` + say(500, 'middle', b.mid, '#ffffff', 18) + say(852, 'end', cut(b.right, 46), '#b9cabf', 14.5)

/** The whole picture. share: how much of the crowd is the home side's. css: this moment's own motion. */
export const picture = (home: Team, away: Team, p: { css?: string; defs: string; share: number; full: number; isUp: boolean; ground: string; play: string; board: string }): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GAME_WIDE} ${GAME_TALL}" width="${GAME_WIDE}" height="${GAME_TALL}">${CSS}${p.css ?? ''}${CALM}<defs>${p.defs}</defs><g${p.isUp ? ' class="up"' : ''}>${stands(home, away, p.share, p.full)}</g>${p.ground}${p.play}${p.board}</svg>`
/** "Jack Eichel" as Eichel. */
export const lastName = (name: string): string => name.split(' ').slice(1).join(' ') || name

const partsOf = (hex: string): number[] => [1, 3, 5].map(i => parseInt(hex.replace(/^#?/, '#').slice(i, i + 2), 16) || 0)
const apartBy = (a: string, b: string): number => { const [p, q] = [partsOf(a), partsOf(b)]; return Math.hypot(...p.map((n, i) => n - q[i]!)) }
/** The visitors' shirt: their colour where it can be told from the home side's, else their other one, else white. */
export const awayShirt = (home: Team, away: Team): string => [away.color, away.alt].find(c => apartBy(c, home.color) > 110) ?? '#f4f6f8'
