// The score card that floats above the little Claude. A card is laid out in character cells; its pictures are blocks (blocks.ts). Every line of text has the one size the place allows.
import { figures } from './blocks'
import type { Frame, Piece } from './blocks'
import type { ScoreGame, Scores } from '../types'

export type Line = { x: number; y: number; w: number; text: string; color: string; isBold?: boolean; at?: 'left' | 'center' | 'right' }
export type Art = { key: string; x: number; y: number; u: number; w: number; h: number; hold: number; frames: Frame[] }
export type Plate = { x: number; y: number; w: number; h: number; color: string }
export type Card = { w: number; h: number; fill: string; edge: string; plates: Plate[]; arts: Art[]; lines: Line[] }

const clip = (text: string, max: number): string => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`)
const still = (key: string, pieces: Piece[], x: number, y: number, u: number, w: number, h: number): Art => ({ key, x, y, u, w, h, hold: 99, frames: [pieces] })

const GREY = '#7d8a92'
/** A team's color as it can be seen on the dark board. */
export const vivid = (color: string): string => {
  if (!/^[0-9a-f]{6}$/i.test(color)) return GREY
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map(i => parseInt(color.slice(i, i + 2), 16))
  const mix = 0.2126 * r + 0.7152 * g + 0.0722 * b < 62 ? 0.36 : 0

  return `#${[r, g, b].map(v => Math.round(v + (255 - v) * mix).toString(16).padStart(2, '0')).join('')}`
}
const HOUR = 3_600_000
/** The game worth a card: one that is on, else one that ended in the last two hours, else one that starts within twelve. */
export const gameNow = (games: readonly ScoreGame[], now: number, shown = ''): ScoreGame | undefined => {
  const open = games.filter(g => g.id !== shown)

  return (
    open.filter(g => g.state === 'in').sort((a, b) => a.kickoff - b.kickoff)[0] ??
    open.filter(g => g.state === 'post' && g.ended !== undefined && now - g.ended < 2 * HOUR).sort((a, b) => (b.ended ?? 0) - (a.ended ?? 0))[0] ??
    open.filter(g => g.state === 'pre' && g.kickoff > now - HOUR && g.kickoff - now < 12 * HOUR).sort((a, b) => a.kickoff - b.kickoff)[0]
  )
}
/** Seconds until the scores are worth asking for again. */
export const scoresIn = (games: readonly ScoreGame[], now: number): number => {
  if (games.some(g => g.state === 'in')) return 40
  const next = Math.min(...games.filter(g => g.state === 'pre' && g.kickoff > now - HOUR).map(g => g.kickoff), Infinity)

  return Math.max(40, Math.min(900, (next - now) / 1000))
}
const hour = (at: number): string => {
  const d = new Date(at)
  const h = d.getHours()

  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
/** Today 5:00 PM, or the weekday for a game after midnight. */
export const whenOf = (at: number, now: number): string => {
  const d = new Date(at)

  return `${d.toDateString() === new Date(now).toDateString() ? 'Today' : (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] ?? '')} ${hour(at)}`
}
export const scoreCard = (g: ScoreGame, colors: Scores['colors'], w: number, now = Date.now()): Card => {
  const isPre = g.state === 'pre'
  const mark = g.state === 'in' ? 'LIVE' : isPre ? 'NEXT' : 'FINAL'
  const lead = Number(g.home.score) - Number(g.away.score)
  const sides = [{ s: g.away, y: 2, isUp: lead < 0 }, { s: g.home, y: 4.1, isUp: lead > 0 }]
  const u = 0.6
  const hasNote = g.state === 'in' && g.note !== ''
  const h = hasNote ? 8.7 : 7.6

  return {
    w, h, fill: '#0d131c', edge: g.state === 'in' ? '#7a2b33' : '#2f3b4e',
    plates: sides.flatMap(({ s, y }) => [{ x: 1, y, w: 0.8, h: 1.6, color: vivid((colors[s.key] ?? ['', ''])[0]) }, ...(s.hasBall === true && g.state === 'in' ? [{ x: 2.4 + s.abbr.length + 0.6, y: y + 0.62, w: 0.8, h: 0.39, color: '#c98a4b' }] : [])]),
    arts: isPre ? [] : sides.map(({ s, y, isUp }) => {
      const big = figures(clip(s.score, 3), isUp || lead === 0 ? '#ffffff' : '#8d99a8')

      return still(`n${y}`, big.pieces, w - 1.2 - big.width * u, y + 0.08, u, big.width, 5)
    }),
    lines: [
      { x: 1, y: 0.6, w: 6, text: g.league, color: '#8d99a8' },
      { x: w - 7, y: 0.6, w: 6, text: mark, color: g.state === 'in' ? '#ff5a5f' : '#8d99a8', isBold: true, at: 'right' },
      ...sides.map(({ s, y }): Line => ({ x: 2.4, y: y + 0.3, w: 5, text: s.abbr, color: '#ffffff', isBold: s.isMine })),
      { x: 1, y: 6.2, w: w - 2, text: clip(isPre ? whenOf(g.kickoff, now) : g.detail, w - 2), color: '#f6c445', at: 'center' },
      ...(hasNote ? [{ x: 1, y: 7.3, w: w - 2, text: clip(g.note, w - 2), color: '#cfd8e3', at: 'center' as const }] : []),
    ],
  }
}
