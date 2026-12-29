// The leagues the stadium can follow, and what differs between them.
import type { GamePrefs, Shelf, Sport } from '../types'

export type Kind = 'football' | 'hoops' | 'rink' | 'pitch' | 'rugby'
// periods and minutes: regulation. bonus: the other side's fouls in a period that bring free throws. lane, arc, corner: feet.
export type League = {
  kind: Kind; path: string; query: string; label: string; icon: string; words: string[]
  periods: number; minutes: number; bonus: number; lane: number; arc: number; corner: number
}
const gridiron = { kind: 'football' as const, icon: '🏈', periods: 4, minutes: 15, bonus: 0, lane: 0, arc: 0, corner: 0 }
const court = { kind: 'hoops' as const, icon: '🏀' }
const open = { query: '', periods: 2, bonus: 0, lane: 0, arc: 0, corner: 0 }
export const LEAGUES: Record<Sport, League> = {
  nfl: { ...gridiron, path: 'football/nfl', query: '', label: 'NFL', words: ['nfl', 'football'] },
  ncaaf: { ...gridiron, path: 'football/college-football', query: '', label: 'COLLEGE FOOTBALL', words: ['cfb', 'ncaaf'] },
  nba: { ...court, path: 'basketball/nba', query: '', label: 'NBA', words: ['nba', 'basketball'], periods: 4, minutes: 12, bonus: 5, lane: 16, arc: 23.75, corner: 22 },
  wnba: { ...court, path: 'basketball/wnba', query: '', label: 'WNBA', words: ['wnba'], periods: 4, minutes: 10, bonus: 5, lane: 16, arc: 22.15, corner: 21.65 },
  // groups=50: every Division I game, not only those with a ranked team
  ncaam: { ...court, path: 'basketball/mens-college-basketball', query: '?groups=50&limit=200', label: 'COLLEGE HOOPS (M)', words: ['cbb', 'ncaam'], periods: 2, minutes: 20, bonus: 7, lane: 12, arc: 22.15, corner: 21.65 },
  ncaaw: { ...court, path: 'basketball/womens-college-basketball', query: '?groups=50&limit=200', label: 'COLLEGE HOOPS (W)', words: ['wcbb', 'ncaaw'], periods: 4, minutes: 10, bonus: 5, lane: 12, arc: 22.15, corner: 21.65 },
  nhl: { kind: 'rink', icon: '🏒', path: 'hockey/nhl', query: '', label: 'NHL', words: ['nhl', 'hockey'], periods: 3, minutes: 20, bonus: 0, lane: 0, arc: 0, corner: 0 },
  // the chooser lists the Premier League; a team's own matches are read across every competition, cups too (source.ts)
  soccer: { ...open, kind: 'pitch', icon: '⚽', path: 'soccer/eng.1', label: 'PREMIER LEAGUE', words: ['soccer', 'epl'], minutes: 45 },
  // national sides, over several competitions (rugby.ts)
  rugby: { ...open, kind: 'rugby', icon: '🏉', path: 'rugby/289234', label: 'RUGBY', words: ['rugby'], minutes: 40 },
}
export const SPORTS = Object.keys(LEAGUES) as Sport[]
// The chooser's league tiles, row by row.
export const SHELVES: Shelf[][] = [['mine'], ['nfl', 'ncaaf'], ['nba', 'wnba', 'nhl'], ['ncaam', 'ncaaw'], ['soccer', 'rugby']]
export const shelfLabel = (shelf: Shelf): string => (shelf === 'mine' ? 'MY TEAMS' : LEAGUES[shelf].label)
export const kindOfSport = (sport: Sport): Kind => (LEAGUES[sport] ?? LEAGUES.nfl).kind // a game kept by a version before the leagues names none
export const leagueNamed = (word: string | undefined): Sport | undefined => SPORTS.find(s => LEAGUES[s].words.includes(word ?? ''))

/** The team whose games are followed in a league: the one last asked for, else the fan's own there; '' for none. */
export const teamFor = (p: GamePrefs, sport: Sport): string => p.follow[sport] ?? p.mine[sport] ?? ''
/** The side that gets the full show: the fan's own team, whichever game is being followed. */
export const fanFor = (p: GamePrefs, sport: Sport): string => p.mine[sport] ?? ''

/** Q3, 2H, OT, 2OT. */
export function periodName(sport: Sport, n: number): string {
  const { periods } = LEAGUES[sport]
  return n <= periods ? (periods === 2 ? `${n}H` : `Q${n}`) : n === periods + 1 ? 'OT' : `${n - periods}OT`
}
/** The seconds of a whole game, with the overtimes it has had. */
export const lengthOf = (sport: Sport, period: number): number => LEAGUES[sport].periods * LEAGUES[sport].minutes * 60 + Math.max(0, period - LEAGUES[sport].periods) * 300
export function playedAt(sport: Sport, s: { period: number; clock: string }): number {
  const { periods, minutes } = LEAGUES[sport]
  const part = s.clock.split(':').map(Number)
  const left = part.length > 1 ? (part[0] ?? 0) * 60 + (part[1] ?? 0) : (part[0] ?? 0)
  const isOver = s.period > periods
  return (isOver ? lengthOf(sport, s.period - 1) : (s.period - 1) * minutes * 60) + (isOver ? 300 : minutes * 60) - (Number.isFinite(left) ? left : 0)
}
