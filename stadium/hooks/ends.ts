// What soccer and rugby both hang at the two ends of the window, in the strips left open beside the chat: a team's score, the
// call on the latest play, and short lines of facts. The home side attacks right, so it has the right end.
import { esc, lift } from './field'
import type { Side, Team } from '../types'

export const FONT = `font-family="Impact, 'Arial Narrow', sans-serif"`
export const SANS = `font-family="-apple-system, 'Helvetica Neue', sans-serif"`
const PANEL = `fill="#07110b" fill-opacity="0.9"`
export const r1 = (n: number): number => Math.round(n * 10) / 10
export const endX = (side: Side): number => (side === 'away' ? 321 : 1228)
const cut = (text: string, most: number): string => (text.length > most ? `${text.slice(0, most - 1)}…` : text)

/** The name over the score; before the start, the season's record in its place. */
export function scorePanel(side: Side, t: Team, score: number | null): string {
  const isLong = t.city.length > 14
  const size = isLong ? 24 : t.city.length > 11 ? 16 : 21
  return `<g transform="translate(${endX(side)} 54)"><rect x="-76" width="152" height="124" rx="10" ${PANEL}/><rect x="-76" width="152" height="36" rx="10" fill="${t.color}"/><rect x="-76" y="20" width="152" height="16" fill="${t.color}"/><text y="26" text-anchor="middle" ${FONT} font-size="${size}" letter-spacing="${t.city.length > 11 && !isLong ? 0.5 : 1.3}" fill="#fff" stroke="#000" stroke-opacity="0.35" stroke-width="2.5" paint-order="stroke">${esc(isLong ? t.abbr : t.city.toUpperCase())}</text><text y="${score === null ? 92 : 106}" text-anchor="middle" ${FONT} font-size="${score === null ? (t.record.length > 7 ? 32 : 40) : 70}" letter-spacing="2" fill="#f0f8f2">${score === null ? esc(t.record) : score}</text></g>`
}
export const factPanel = (side: Side, y: number, name: string, value: string | number): string =>
  `<g transform="translate(${endX(side)} ${y})"><rect x="-76" width="152" height="34" rx="8" ${PANEL}/><text x="-64" y="24" ${FONT} font-size="16" letter-spacing="1" fill="#bcd6c5">${name}</text><text x="64" y="26" text-anchor="end" ${FONT} font-size="23" fill="#f0f8f2">${value}</text></g>`
/** A name, its minute and a mark: a goal, a card. */
export const namePanel = (side: Side, y: number, mark: string, who: string, minute: string, fade = 1): string => {
  const name = cut(who, 12)
  return `<g transform="translate(${endX(side)} ${y})" opacity="${fade}"><rect x="-76" y="-15" width="152" height="30" rx="6" ${PANEL}/><g transform="translate(-63 0)">${mark}</g><text x="-52" y="6" ${FONT} font-size="${name.length > 10 ? 12.5 : name.length > 8 ? 14.5 : 17}" letter-spacing="0.5" fill="#f1f8f3">${esc(name)}</text><text x="68" y="4" text-anchor="end" ${SANS} font-size="11" fill="#bcd6c5">${esc(minute)}</text></g>`
}
export const card = (isRed: boolean, h = 14): string => `<rect x="${r1(-h * 0.36)}" y="${-h / 2}" width="${r1(h * 0.72)}" height="${h}" rx="1.5" fill="${isRed ? '#e5312b' : '#ffd21f'}" stroke="#1b1206" stroke-width="0.8"/>`

// big: the call. small: who, or what. show: the class that brings it in.
export type Call = { big: string; small: string; ink: string; isCard?: 'yellow' | 'red' }
export function callPanel(side: Side, t: Team, says: Call, show: string): string {
  const small = cut(says.small, 15)
  const flag = says.isCard === undefined ? '' : `<g transform="translate(-52 22)">${card(says.isCard === 'red', 26)}</g>`
  return `<g transform="translate(${endX(side)} 190)"><g${show === '' ? '' : ` class="${show}"`}><rect x="-76" width="152" height="${small === '' ? 44 : 62}" rx="9" fill="#07110b" fill-opacity="0.92" stroke="${lift(t.color, 0.5)}" stroke-width="3"/>${flag}<text x="${flag === '' ? 0 : 10}" y="33" text-anchor="middle" ${FONT} font-size="${says.big.length > 9 ? 22 : 30}" letter-spacing="1" fill="${says.ink}">${says.big}</text>${small === '' ? '' : `<text y="54" text-anchor="middle" ${FONT} font-size="16" letter-spacing="0.8" fill="#d8eade">${esc(small)}</text>`}</g></g>`
}

/** A full stand of both teams' colours, as a pattern with the id "crowd". */
export function crowd(home: Team, away: Team): string {
  const dots = [home.color, lift(home.color), home.alt, '#cfd8d2', away.color, '#6f8577', home.color]
  let seats = ''
  for (let i = 0; i < 42; i++) seats += `<circle cx="${(i % 6) * 22 + 11 + (Math.floor(i / 6) % 2) * 8}" cy="${Math.floor(i / 6) * 22 + 11}" r="7" fill="${dots[(i * 5 + Math.floor(i / 6) * 3) % dots.length]}" fill-opacity="${r1(0.3 + ((i * 7) % 5) * 0.08)}"/>`
  return `<pattern id="crowd" width="140" height="154" patternUnits="userSpaceOnUse">${seats}</pattern>`
}
export const floods = (dim: number): string => `<defs><radialGradient id="dome" cx="50%" cy="50%" r="75%"><stop offset="0.45" stop-color="#030a06" stop-opacity="0"/><stop offset="1" stop-color="#030a06" stop-opacity="0.72"/></radialGradient><radialGradient id="lamp"><stop offset="0" stop-color="#fbfff2" stop-opacity="0.9"/><stop offset="1" stop-color="#fbfff2" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="1000" fill="#030a06" fill-opacity="${r1(0.1 + dim)}"/><rect width="1600" height="1000" fill="url(#dome)"/><g class="beam"><ellipse cx="330" cy="430" rx="420" ry="300" fill="url(#lamp)"/><ellipse cx="1240" cy="570" rx="420" ry="300" fill="url(#lamp)"/></g>`
export const sweep = (t: Team): string => `<defs><linearGradient id="sw"><stop offset="0" stop-color="${t.color}" stop-opacity="0"/><stop offset="0.5" stop-color="${lift(t.color, 0.5)}"/><stop offset="1" stop-color="${t.color}" stop-opacity="0"/></linearGradient></defs><rect class="sweep" width="1600" height="1000" fill="url(#sw)"/>`
/** The last ground drawn is kept: it changes only with the teams. */
export function keep(draw: (home: Team, away: Team) => string): (home: Team, away: Team) => string {
  let was = ''
  let g = ''
  return (home, away) => {
    const key = `${home.id}-${away.id}-${home.color}-${away.color}`
    if (key !== was) [was, g] = [key, draw(home, away)]
    return g
  }
}
