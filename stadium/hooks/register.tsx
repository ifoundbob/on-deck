// Stadium: a field behind the chat that follows a real game as it is played, and the game above the message box. The plays come
// from ESPN's public feed (feed.ts and one file for each other sport); the football field is field.ts, the scoreboard board.ts.
//
// /stadium turns it on; /stadium <league> <TEAM> follows that team; /stadium add <league> <TEAM> makes it one of yours; /stadium
// replay [league] [TEAM] [speed] plays back a finished game; /stadium delay <seconds> holds the field back so it can't beat the
// TV; /stadium board opens the scoreboard in a pane; /stadium band on|off; /stadium off.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { actionTile, boardSvg, chooserTile, delayTile, gameTile, leagueTile, scoreLine, slateWhen } from './board'
import { findGame, isThin, lastFinal, nextGame, nextSlate, parseGame, parseSlate, placeIn, reached, viewAt } from './feed'
import type { FootballGame } from './feed'
import { courtScene, hoopBoard, hoopLine } from './court'
import { hoopViewAt, parseHoops } from './hoops'
import type { HoopGame } from './hoops'
import { parseRink, rinkViewAt } from './hockey'
import type { RinkGame } from './hockey'
import { rinkBoard, rinkLine, rinkScene } from './rink'
import { pitchBoard, pitchLine, pitchScene } from './pitch'
import { parseRugby, rugbyViewAt } from './rugby'
import type { RugbyGame } from './rugby'
import { rugbyBoard, rugbyLine, rugbyScene } from './rugbyfield'
import { parseSoccer, pitchViewAt } from './soccer'
import type { PitchGame } from './soccer'
import { boardOf, earlierOf, scheduleOf, sharedJson, slateEvery, summaryOf } from './source'
import type { Kind } from './leagues'
import { LEAGUES, SHELVES, SPORTS, fanFor, kindOfSport, leagueNamed, shelfLabel, teamFor } from './leagues'
import { fieldScene } from './field'
import { GAME_WIDE, SEAT } from './bandkit'
import { courtBand } from './courtband'
import { footballBand } from './gameband'
import { pitchBand } from './pitchband'
import { rinkBand } from './rinkband'
import { rugbyBand } from './rugbyband'
import { makeColors } from './make-colors.js'
import type { GamePrefs, GameView, Shelf, SlateGame, Sport } from '../types'

type Game = FootballGame | HoopGame | RinkGame | PitchGame | RugbyGame
// One scene for each kind of ground.
const SCENES = { football: 'stadium', hoops: 'stadium-hoops', rink: 'stadium-rink', pitch: 'stadium-pitch', rugby: 'stadium-rugby' } as const
const isOurs = (scene: string): boolean => Object.values<string>(SCENES).includes(scene)
const PANE = 'stadium-board'
const ON_KEY = 'on'
const PREFS_KEY = 'prefs'
const EMPTY: GameView = { id: '', phase: 'none', home: null, away: null, kickoff: 0, note: '', tv: '', last: null, before: 50, beforeLane: 0, drive: [], wins: [], scores: [], isFresh: false, isReplay: false, sport: 'nfl', hoops: null, rink: null, pitch: null, rugby: null }
const DEFAULTS: GamePrefs = { sport: 'nfl', game: '', mine: {}, follow: {}, delay: 0, band: true }
const DELAYS = [0, 15, 30, 45, 60]
const PARTY_MS = 11_000
// The most games the chooser lists: a college night has a hundred.
const MOST = 24

const view = atom({ plugin: 'stadium', key: 'view' } as const, EMPTY)
const prefs = atom({ plugin: 'stadium', key: 'prefs' } as const, DEFAULTS)
const sceneUp = atom({ plugin: 'stadium', key: 'sceneUp' } as const, '')
const minute = atom({ plugin: 'stadium', key: 'minute' } as const, 0)
const party = atom({ plugin: 'stadium', key: 'party' } as const, 0)

const slate = atom({ plugin: 'stadium', key: 'slate' } as const, [] as SlateGame[])
const isChoosing = atom({ plugin: 'stadium', key: 'isChoosing' } as const, false)

// what the chooser lists: the fan's own teams, or one league
const shelf = atom({ plugin: 'stadium', key: 'shelf' } as const, 'mine' as Shelf)
const mine = atom({ plugin: 'stadium', key: 'mine' } as const, [] as SlateGame[])

const { theme: COLORS, problems: PROBLEMS } = makeColors({
  label: 'Stadium',
  roles: { accent: '#3fa7e6', danger: '#e2594a', success: '#4fb36c', warning: '#e0ad33', pro: '#a48ae0' },
  only: 'dark',
  dark: { gray: { anchors: { 'surface-0': '#0d1a13', 'surface-1': '#13231a', 'surface-2': '#192c21', 'surface-3': '#1f3528', 'text-primary': '#f1f6f2', 'text-secondary': '#cbd9cf', 'text-muted': '#a3b8aa' } } },
})
const arena = makeColors({
  label: 'Stadium, the court',
  roles: { accent: '#f08a3c', danger: '#e2594a', success: '#5fb37a', warning: '#e0ad33', pro: '#a48ae0' },
  only: 'dark',
  dark: { gray: { anchors: { 'surface-0': '#170e08', 'surface-1': '#21150c', 'surface-2': '#2b1c11', 'surface-3': '#362417', 'text-primary': '#fbf3e7', 'text-secondary': '#e2d2bb', 'text-muted': '#bfa98b' } } },
})
const frozen = makeColors({
  label: 'Stadium, the rink',
  roles: { accent: '#4bb3e6', danger: '#e2594a', success: '#4fb38c', warning: '#e0b53a', pro: '#a48ae0' },
  only: 'dark',
  dark: { gray: { anchors: { 'surface-0': '#0a141c', 'surface-1': '#101e28', 'surface-2': '#162733', 'surface-3': '#1d3240', 'text-primary': '#eff7fb', 'text-secondary': '#c8dae5', 'text-muted': '#9fb8c7' } } },
})
const lawn = makeColors({
  label: 'Stadium, the pitch',
  roles: { accent: '#4fc0a0', danger: '#e2594a', success: '#6cc96f', warning: '#e0c23a', pro: '#a48ae0' },
  only: 'dark',
  dark: { gray: { anchors: { 'surface-0': '#081a10', 'surface-1': '#0e2417', 'surface-2': '#142e1e', 'surface-3': '#1b3a27', 'text-primary': '#f0f9f2', 'text-secondary': '#c9dfcf', 'text-muted': '#9fc0aa' } } },
})
const turf = makeColors({
  label: 'Stadium, the rugby field',
  roles: { accent: '#e6a92c', danger: '#e2594a', success: '#69b35c', warning: '#e0b53a', pro: '#a48ae0' },
  only: 'dark',
  dark: { gray: { anchors: { 'surface-0': '#0f180c', 'surface-1': '#172212', 'surface-2': '#1f2c18', 'surface-3': '#283820', 'text-primary': '#f5f9ee', 'text-secondary': '#d5dfc8', 'text-muted': '#b0c09f' } } },
})
const ARENA_PROBLEMS = [...arena.problems, ...frozen.problems, ...lawn.problems, ...turf.problems]
export { PROBLEMS, ARENA_PROBLEMS }
const LOOKS: Record<Kind, ThemeSetArgs> = {
  football: { colors: COLORS, backdrop: { scene: SCENES.football, glass: { blur: 8, tint: '#0b1710', opacity: 0.55 } }, overrideColorScheme: 'dark' },
  hoops: { colors: arena.theme, backdrop: { scene: SCENES.hoops, glass: { blur: 8, tint: '#170e08', opacity: 0.6 } }, overrideColorScheme: 'dark' },
  // the ice is bright: a stronger tint keeps the chat easy to read
  rink: { colors: frozen.theme, backdrop: { scene: SCENES.rink, glass: { blur: 9, tint: '#0a141c', opacity: 0.74 } }, overrideColorScheme: 'dark' },
  pitch: { colors: lawn.theme, backdrop: { scene: SCENES.pitch, glass: { blur: 8, tint: '#081a10', opacity: 0.66 } }, overrideColorScheme: 'dark' },
  rugby: { colors: turf.theme, backdrop: { scene: SCENES.rugby, glass: { blur: 8, tint: '#0f180c', opacity: 0.66 } }, overrideColorScheme: 'dark' },
}

// ---- the game being followed, kept in the module: a reload reads it again ----
const isHoops = (g: Game): g is HoopGame => kindOfSport(g.sport) === 'hoops'
const isRink = (g: Game): g is RinkGame => kindOfSport(g.sport) === 'rink'
const isPitch = (g: Game): g is PitchGame => kindOfSport(g.sport) === 'pitch'
const isRugby = (g: Game): g is RugbyGame => kindOfSport(g.sport) === 'rugby'
// A rugby feed has no times of day, only match minutes: an entry is timed by when it was first seen here. What is already there
// at the first look has happened.
let firstSeen = new Map<string, number>()
let seenOf = ''
function readGame(d: any, sport: Sport, id: string): Game | undefined {
  const got = { football: parseGame, hoops: parseHoops, rink: parseRink, pitch: parseSoccer, rugby: parseRugby }[kindOfSport(sport)](d, sport)
  if (got === undefined || !isRugby(got)) return got
  const isFirst = seenOf !== id
  if (isFirst) [firstSeen, seenOf] = [new Map(), id]
  const now = Date.now()
  for (const s of got.steps) {
    if (!firstSeen.has(s.id)) firstSeen.set(s.id, isFirst ? 0 : now)
    s.wall = firstSeen.get(s.id)!
  }
  return { ...got, id }
}
const viewOf = (g: Game, i: number, isFresh: boolean, replay: boolean): GameView =>
  (isHoops(g) ? hoopViewAt(g, i, isFresh, replay) : isRink(g) ? rinkViewAt(g, i, isFresh, replay) : isPitch(g) ? pitchViewAt(g, i, isFresh, replay) : isRugby(g) ? rugbyViewAt(g, i, isFresh, replay) : viewAt(g, i, isFresh, replay))
// What each kind of ground draws: the scene, the band above the message box and its words, and the scoreboard.
const DRAW = {
  football: { scene: fieldScene, line: scoreLine, band: footballBand, board: boardSvg },
  hoops: { scene: courtScene, line: hoopLine, band: courtBand, board: hoopBoard },
  rink: { scene: rinkScene, line: rinkLine, band: rinkBand, board: rinkBoard },
  pitch: { scene: pitchScene, line: pitchLine, band: pitchBand, board: pitchBoard },
  rugby: { scene: rugbyScene, line: rugbyLine, band: rugbyBand, board: rugbyBoard },
}
const drawOf = (v: GameView) => DRAW[kindOfSport(v.sport)]
/** The moment the field shows: behind the real one by the TV delay, so a running clock can't run ahead of the picture. */
const shownAt = (v: GameView, p: GamePrefs): number => Date.now() - (v.phase === 'live' ? p.delay * 1000 : 0)
const lineOf = (v: GameView, now: number): string => drawOf(v).line(v, now)
/** Nothing to act out: a timeout in football, a substitution or a rebound in basketball, a face-off in hockey. */
function isIdle(g: Game, i: number): boolean {
  if (isHoops(g) || isRink(g) || isPitch(g) || isRugby(g)) return g.steps[i]?.isQuiet ?? false
  const s = g.steps[i]
  return s?.kind === 'pause' && !/^end of (half|game)/i.test(s.type)
}
/** How long a play stays up before the next, in ms. */
function holdOf(g: Game, i: number, replay: boolean): number {
  if (isHoops(g)) {
    const s = g.steps[i]
    return s === undefined ? 0 : s.kind === 'end' ? 4000 : s.kind === 'shot' ? (s.isMade ? 3600 : 2600) : 1800
  }
  if (isRink(g)) {
    const s = g.steps[i]
    return s === undefined ? 0 : s.kind === 'goal' ? 7000 : s.kind === 'end' ? 4000 : s.kind === 'penalty' ? 3000 : s.kind === 'save' ? 2400 : s.isQuiet ? 300 : 1700
  }
  if (isPitch(g)) {
    const s = g.steps[i]
    return s === undefined ? 0 : s.kind === 'goal' ? 8000 : s.kind === 'half' || s.kind === 'end' || (s.kind === 'card' && s.isRed) ? 4500 : s.kind === 'foul' || s.kind === 'sub' ? 1900 : s.isQuiet ? 300 : 3000
  }
  if (isRugby(g)) {
    const s = g.steps[i]
    return s === undefined ? 0 : s.kind === 'try' ? 7500 : s.kind === 'sub' ? 1500 : s.isQuiet ? 300 : 4500
  }
  const s = g.steps[i]
  const isBig = s !== undefined && (s.scored !== null || s.isTurnover)
  return replay ? (isBig ? 8000 : 4000) : isBig ? 9000 : 3500
}

let game: Game | undefined
let gameId = ''
let at = -1
let isReplay = false
let speed = 1
let movedAt = 0
let askedAt = 0
let isAsking = false
let failures = 0
let thin = 0

const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error))

async function show($: EngineInterface, isFresh: boolean): Promise<void> {
  if (game === undefined) return
  const next = viewOf(game, at, isFresh, isReplay)
  await update($, view, () => next)
}

let slateAt = 0
/** Reads the week's games. The chooser shows them. */
async function readSlate($: EngineInterface, sport: Sport): Promise<any> {
  slateAt = Date.now()
  const board = await boardOf($, sport)
  const games = parseSlate(board, sport)
  // a slow answer about a league no longer looked at is dropped
  if ((await read($, shelf)) === sport) await update($, slate, () => games)
  return board
}

let mineAt = 0
/** The next game of each of the fan's teams, the live ones first, then by date. A team that can't be read is left out this time. */
async function readMine($: EngineInterface): Promise<SlateGame[]> {
  mineAt = Date.now()
  const { mine: teams } = await read($, prefs)
  const got = await Promise.all(SPORTS.filter(sport => teams[sport] !== undefined).map(sport => scheduleOf($, sport, teams[sport] ?? '').then(d => nextSlate(d, sport)).catch(error => {
    $.ui.log(`Stadium: ${teams[sport]}: ${reason(error)}`)
    return undefined
  })))
  const games = got.filter(g => g !== undefined).sort((a, b) => Number(b.state === 'in') - Number(a.state === 'in') || a.kickoff - b.kickoff)
  if (games.length > 0 || SPORTS.every(sport => teams[sport] === undefined)) await update($, mine, () => games)
  return games
}
/** The game one of the fan's teams is playing right now: in the sport last followed if there is one, else the one that began first. */
async function liveNow($: EngineInterface, last: Sport): Promise<SlateGame | undefined> {
  // a slow feed does not hold the field up: after four seconds the sport last followed is shown, as before
  const late = new Promise<SlateGame[]>(done => $.clock.after(4000, () => done([])))
  const live = (await Promise.race([readMine($), late])).filter(g => g.state === 'in')
  return live.find(g => g.sport === last) ?? live[0]
}
const fill = ($: EngineInterface, to: Shelf): void => {
  void update($, shelf, () => to).then(() => (to === 'mine' ? readMine($) : readSlate($, to))).catch(error => $.ui.log(`Stadium: ${reason(error)}`))
}

// Counts the asks to follow a game, so a slow answer to an earlier pick can't replace a later one.
let pick = 0
/** With no team named: the game that is on, else the next one, else the last. For a replay, the last one finished. */
export function anyGame(games: readonly SlateGame[], replay: boolean): string | undefined {
  const by = (state: SlateGame['state'], isLast: boolean) => games.filter(g => g.state === state).sort((a, b) => (isLast ? b.kickoff - a.kickoff : a.kickoff - b.kickoff))[0]?.id
  return replay ? by('post', true) : by('in', false) ?? by('pre', false) ?? by('post', true)
}
/** Finds a game (the one picked, else the team's, else any) and reads it. Answers what went wrong, or ''. */
async function follow($: EngineInterface, sport: Sport, team: string, replay: boolean, picked = ''): Promise<string> {
  const turn = (pick += 1)
  game = undefined
  gameId = ''
  at = -1
  isReplay = replay
  await update($, view, () => ({ ...EMPTY, sport, note: picked !== '' ? 'Opening the game…' : `Finding ${team === '' ? 'a' : `${team}'s`} ${replay ? 'last ' : ''}game…` }))
  askedAt = Date.now()
  // the ground changes with the sport, while the stadium is up
  const up = await read($, sceneUp)
  if (up !== '' && up !== SCENES[kindOfSport(sport)]) await setLook($, sport)
  try {
    let id: string | undefined
    if (replay && (picked !== '' || team === '')) id = picked !== '' ? picked : anyGame(parseSlate(await boardOf($, sport), sport), true)
    else if (replay) {
      id = lastFinal(await scheduleOf($, sport, team))
      // a schedule lists one part of the season: in the bowls and playoffs the last game can be in the part before
      if (id === undefined) id = lastFinal(await earlierOf($, sport, team, '?seasontype=2'))
      // and in the off season it is already next year's: the season played this year
      if (id === undefined) id = lastFinal(await earlierOf($, sport, team, `?season=${new Date().getFullYear()}`))
    }
    else {
      await update($, shelf, () => sport)
      const board = await readSlate($, sport)
      // a pick from an earlier week is let go, and the team is followed again
      id = picked !== '' && parseSlate(board, sport).some(g => g.id === picked) ? picked : undefined
      if (id === undefined && team === '') id = anyGame(parseSlate(board, sport), false)
      // in soccer and rugby the board reaches weeks ahead, and leaves the cups out: the team's own schedule knows its next match
      if (id === undefined && team !== '' && kindOfSport(sport) !== 'pitch' && kindOfSport(sport) !== 'rugby') id = findGame(board, team)
      // no game on the board tonight: the next one on the team's schedule
      if (id === undefined && team !== '' && sport !== 'nfl') id = nextGame(await scheduleOf($, sport, team))
    }
    if (turn !== pick) return ''
    if (id === undefined) {
      const note = `${replay ? 'No finished game found' : 'No game ahead'} ${team === '' ? `in the ${LEAGUES[sport].label} now` : `for ${team}`}`
      await update($, view, () => ({ ...EMPTY, sport, note }))
      return note
    }
    const got = readGame(await sharedJson($, summaryOf(sport, id), 9000), sport, id)
    if (turn !== pick) return ''
    if (got === undefined) throw new Error('the game feed could not be read')
    gameId = id
    game = got
    failures = 0
    const { delay } = await read($, prefs)
    at = replay ? -1 : reached(got.steps, Date.now() - delay * 1000)
    movedAt = Date.now()
    await show($, false)
    return ''
  } catch (error) {
    if (turn !== pick) return ''
    const note = `Could not read the game: ${reason(error)}`
    await update($, view, () => ({ ...EMPTY, sport, note }))
    return note
  }
}

/** How often to ask: every 10 seconds in a game, more slowly before it, and not after it. A failing feed is asked less. */
export function askEvery(state: Game['state'], kickoff: number, now: number, failed: number): number {
  const base = state === 'post' ? Infinity : state === 'in' || now > kickoff - 10 * 60_000 ? 10_000 : 5 * 60_000
  return base * Math.min(8, 2 ** failed)
}

async function ask($: EngineInterface): Promise<void> {
  if (isAsking || isReplay) return
  const now = Date.now()
  if (game === undefined) {
    // nothing found yet: look again every five minutes
    if (now - askedAt >= 5 * 60_000) {
      isAsking = true
      try { const p = await read($, prefs); await follow($, p.sport, teamFor(p, p.sport), false, p.game) } finally { isAsking = false }
    }
    return
  }
  if (now - askedAt < askEvery(game.state, game.kickoff, now, failures)) return
  isAsking = true
  askedAt = now
  const id = gameId
  const { sport } = game
  try {
    const got = readGame(await sharedJson($, summaryOf(sport, id), 9000), sport, id)
    // a thin copy of a live game is passed over, but not for ever
    if (got !== undefined && game !== undefined && id === gameId && !isReplay && isThin(game.steps, got.steps) && thin < 20) thin += 1
    else if (got !== undefined && id === gameId && !isReplay) {
      thin = 0
      const place = placeIn(game?.steps ?? [], at, got.steps, now)
      const wasState = game?.state
      const wasClock = game !== undefined && isRugby(game) ? game.clock : ''
      game = got
      at = place
      // the rugby clock moves between entries too; not while a play is still being acted out
      if (wasState !== got.state || (isRugby(got) && got.clock !== wasClock && Date.now() - movedAt > 8000)) await show($, false)
    }
    failures = 0
  } catch (error) {
    failures += 1
    $.ui.log(`Stadium: ${reason(error)}`)
  } finally {
    isAsking = false
  }
}

/** One play forward when the next is due, so each is seen even when several land at once. */
async function step($: EngineInterface): Promise<void> {
  if (game === undefined) return
  const now = Date.now()
  const { delay } = await read($, prefs)
  const goal = isReplay ? game.steps.length - 1 : reached(game.steps, now - delay * 1000)
  if (at >= goal) return
  const hold = holdOf(game, at, isReplay) / (isReplay ? speed : 1)
  if (now - movedAt < hold) return
  // far behind (the window slept): go straight to now
  if (!isReplay && goal - at > (kindOfSport(game.sport) === 'football' ? 8 : 30)) {
    at = goal
    movedAt = now
    await show($, false)
    return
  }
  at += 1
  while (at < goal && isIdle(game, at)) at += 1
  movedAt = now
  await show($, true)
}

async function setLook($: EngineInterface, sport: Sport): Promise<string> {
  const kind = kindOfSport(sport)
  await update($, sceneUp, () => SCENES[kind])
  const set = await $.theme.set(LOOKS[kind])
  return set.isDrawn ? '' : set.reason
}
async function choose($: EngineInterface, change: Partial<GamePrefs>): Promise<void> {
  const next = { ...(await read($, prefs)), ...change }
  await update($, prefs, () => next)
  await $.store.set(PREFS_KEY, JSON.stringify(next))
}
const isTeam = (word: string | undefined): word is string => /^[a-z][a-z&-]{1,6}$/i.test(word ?? '')

/** A game picked from the list: followed now, and at the next start while it is still on the week's board. */
const asTeam = (p: GamePrefs, sport: Sport, team: string): Partial<GamePrefs> => ({ follow: { ...p.follow, [sport]: team } })
async function pickGame($: EngineInterface, g: SlateGame): Promise<void> {
  const isMine = (await read($, shelf)) === 'mine'
  await update($, isChoosing, () => false)
  // one of the fan's own teams: its league follows that team again
  const p = await read($, prefs)
  await choose($, { sport: g.sport, game: g.id, ...(isMine ? asTeam(p, g.sport, fanFor(p, g.sport)) : {}) })
  await follow($, g.sport, teamFor(await read($, prefs), g.sport), false, g.id)
}

/** Makes a team the fan's own in its league, once the feed has it. Answers what to say. */
async function addTeam($: EngineInterface, sport: Sport, team: string): Promise<string> {
  try {
    const d = await scheduleOf($, sport, team)
    if (sport === 'rugby' && (d?.events ?? []).length === 0) throw new Error('no matches listed')
  } catch (error) {
    return `${team} was not found in the ${LEAGUES[sport].label}: ${reason(error)}. Use its short name on the scoreboard, such as SF or BUF.`
  }
  const p = await read($, prefs)
  await choose($, { mine: { ...p.mine, [sport]: team }, ...asTeam(p, sport, team) })
  await readMine($)
  return `${team} is your team in the ${LEAGUES[sport].label}: its games are under MY TEAMS, and its scores get the full show.`
}

const HELP = 'Try /stadium, /stadium nfl SF, /stadium nba BOS, /stadium cfb OSU, /stadium cbb DUKE, /stadium wcbb UCONN, /stadium nhl TOR, /stadium wnba NY, /stadium soccer LIV, /stadium rugby IRE, /stadium add nfl SF, /stadium remove nfl, /stadium replay, /stadium delay 30, /stadium board, /stadium band off or /stadium off.'

async function command($: EngineInterface, args: string): Promise<{ text: string }> {
  const said = args.trim().toLowerCase().split(/\s+/)
  // a league first, or straight after the word: nba BOS, replay nba BOS 3, add nba BOS
  const league = leagueNamed(said[0]) ?? (['replay', 'add', 'remove'].includes(said[0] ?? '') ? leagueNamed(said[1]) : undefined)
  const [word = '', second, third] = league === undefined ? said : said.filter((w, i) => i > 1 || leagueNamed(w) === undefined)
  if (word === 'off') {
    await $.store.set(ON_KEY, 'off')
    game = undefined
    await update($, sceneUp, () => '')
    await $.theme.clear()
    return { text: 'Stadium is off.' }
  }
  if (word === 'delay') {
    const n = Number(second)
    if (second === undefined || !Number.isFinite(n) || n < 0 || n > 300) return { text: 'Give the delay in seconds, 0 to 300: /stadium delay 30' }
    await choose($, { delay: Math.round(n) })
    return { text: n === 0 ? 'No delay: plays show as soon as the feed has them.' : `Plays wait until ${Math.round(n)} seconds after they happened.` }
  }
  if (word === 'add' || word === 'remove') {
    const p = await read($, prefs)
    const sport = league ?? p.sport
    if (word === 'add') return { text: isTeam(second) ? await addTeam($, sport, second.toUpperCase()) : 'Give a league and a team, such as /stadium add nfl SF.' }
    const gone = p.mine[sport]
    if (gone === undefined) return { text: `You have no team in the ${LEAGUES[sport].label}.` }
    const { [sport]: _mine, ...mineLeft } = p.mine
    const { [sport]: _follow, ...followLeft } = p.follow
    await choose($, { mine: mineLeft, follow: followLeft })
    await readMine($)
    return { text: `${gone} is no longer your team in the ${LEAGUES[sport].label}.` }
  }
  if (word === 'band' || word === 'strip') {
    await choose($, { band: second !== 'off' })
    return { text: second === 'off' ? 'The game\'s band is off.' : 'The game\'s band is above the message box.' }
  }
  if (word === 'board') {
    await $.ui.open({ id: PANE, title: 'Stadium' })
    return { text: 'The scoreboard is open beside the chat.' }
  }
  if (word !== '' && word !== 'on' && word !== 'live' && word !== 'replay' && !isTeam(word)) return { text: HELP }

  const p = await read($, prefs)
  const isPlayback = word === 'replay'
  const named = isPlayback ? second : word === 'on' || word === 'live' ? undefined : word
  // plain /stadium goes to whichever of the fan's teams is playing now
  const live = isPlayback || (named ?? '') !== '' || league !== undefined ? undefined : await liveNow($, p.sport)
  const sport = live?.sport ?? league ?? p.sport
  // no team named: the one followed there; a plain /stadium goes back to the fan's own
  const team = isTeam(named) ? named.toUpperCase() : isPlayback ? teamFor(p, sport) : fanFor(p, sport)
  const rate = Number(isTeam(second) ? third : second)
  speed = isPlayback && rate >= 1 && rate <= 20 ? rate : 1
  if (!isPlayback) await choose($, { sport, game: '', ...asTeam(p, sport, team) })
  await $.store.set(ON_KEY, 'on')
  const why = await setLook($, sport)
  const wrong = await follow($, sport, team, isPlayback, live?.id)
  if (wrong !== '') return { text: `Stadium is on. ${wrong}.` }
  const v = await read($, view)
  const drawn = why === '' ? '' : ` Nothing draws the field here: ${why}`
  return { text: isPlayback ? `Replaying ${v.sport === 'soccer' || v.sport === 'rugby' ? `${v.home?.city} v ${v.away?.city}` : `${v.away?.city} at ${v.home?.city}`}.${drawn}` : `Stadium: ${lineOf(v, Date.now())}.${drawn}` }
}

export const register: Register = on => {
  let keepUntil = 0
  let startedAt = 0

  on('session.start', async ($, e, next) => {
    const about = 'Stadium: a football field, basketball court, ice rink, soccer pitch or rugby field behind the chat that follows a live game. Add a league (nfl, cfb, nba, cbb, wcbb, nhl, wnba, soccer, rugby) and a team, "add <league> <team>" for a team of yours, "replay [league] [team] [speed]", "delay <seconds>" so it can\'t beat your TV, "board", "band on|off", or "off".'
    // A name another plugin already holds is refused: the field still starts without the command.
    try {
      await $.command.register({ name: 'stadium', description: about })
    } catch (error) {
      $.ui.log(`/stadium was not registered: ${reason(error)}`)
    }
    const started = await next(e)
    startedAt = Date.now()
    const kept = await $.store.get(PREFS_KEY)
    if (typeof kept === 'string') {
      try {
        const got = { ...DEFAULTS, ...(JSON.parse(kept) as Partial<GamePrefs>) }
        await update($, prefs, () => got)
      } catch { /* a bad value: the defaults */ }
    }
    $.clock.every(1000, async () => {
      if (!isOurs(await read($, sceneUp))) return
      await ask($)
      await step($)
      // the list of games is kept fresh only while it is open
      if (await read($, isChoosing)) {
        const listed = await read($, shelf)
        if (listed === 'mine' ? Date.now() - mineAt > 5 * 60_000 : Date.now() - slateAt > slateEvery(listed)) fill($, listed)
      }
      const m = Math.floor(Date.now() / 60_000)
      const v = await read($, view)
      // the countdown before a game, and the running clock of a soccer match
      if ((v.phase === 'pre' || (v.phase === 'live' && kindOfSport(v.sport) === 'pitch')) && (await read($, minute)) !== m) await update($, minute, () => m)
    })
    if ((await $.store.get(ON_KEY)) === 'on') {
      // after the other theme mods have put their own kept looks up
      $.clock.after(800, async () => {
        if (pick > 0) return // a game was asked for in the meantime: that one stands
        const p = await read($, prefs)
        await setLook($, p.sport)
        await follow($, p.sport, teamFor(p, p.sport), false, p.game)
      })
    }
    return started
  })

  on('command.run', { command: 'stadium' }, ($, e) => command($, e.args))

  // Another theme picked later turns this one off for good; the looks other mods put up at the start do not.
  on('theme.set', async ($, e, next) => {
    const now = e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : ''
    const isUp = isOurs(await read($, sceneUp))
    if (isUp && (now === 'fireworks-night' || now.includes('--fireworks-'))) {
      keepUntil = Date.now() + 15_000
      const from = Date.now()
      await update($, party, () => from)
      $.clock.after(PARTY_MS, async () => {
        if ((await read($, party)) === from) await update($, party, () => 0)
      })
      return { value: { isDrawn: true, requestId: 'backdrop' } }
    }
    if (!now.includes('fireworks') && !isOurs(now) && isUp) {
      await update($, sceneUp, () => '')
      if (Date.now() - startedAt > 5000) await $.store.set(ON_KEY, 'off')
    }
    return next(e)
  })
  on('theme.clear', async ($, e, next) => {
    if (Date.now() < keepUntil && isOurs(await read($, sceneUp))) {
      keepUntil = 0
      return { value: { isDrawn: true, requestId: 'kept' } }
    }
    const cleared = await next(e)
    if (cleared.value?.requestId !== 'kept') await update($, sceneUp, () => '')
    return cleared
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (!isOurs(String(e.props.scene)) || (e.surface !== 'desktop' && e.surface !== 'mobile')) return next(e)
    const { Svg } = $.ui.resolve(e)
    const from = await read($, party)
    const v = await read($, view)
    const scene = drawOf(v).scene(v, fanFor(await read($, prefs), v.sport), from > 0 && Date.now() - from < PARTY_MS)
    return <Svg source={scene.svg} alt={scene.alt} />
  })

  // The game above the message box, for when no sidebar is open: each sport's own band, or the score in one line where nothing
  // can be drawn.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (!isOurs(await read($, sceneUp)) || !(await read($, prefs)).band) return next(e)
    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    await read($, minute)
    const v = await read($, view)
    const line = lineOf(v, shownAt(v, await read($, prefs)))
    if (line === '') return next(e)
    const p = await read($, prefs)
    const game = 'Svg' in ui ? drawOf(v).band(v, fanFor(p, v.sport), shownAt(v, p)) : undefined
    if (game !== undefined && 'Svg' in ui) {
      const { Svg } = ui
      // It stands on the panel's edge, 0.7 of a line below the row (the panel's padding).
      return (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={SEAT} alt="" width={GAME_WIDE} />
          <Box position="absolute" bottom={-0.7} left={-1} right={-1} flexDirection="column">
            <Svg source={game.svg} alt={`${game.alt}${v.isReplay ? ' (replay)' : ''}`} width={GAME_WIDE} />
          </Box>
        </Box>
      )
    }
    return (
      <Box flexDirection="column" alignItems="center">
        <Text bold>{`${LEAGUES[v.sport]?.icon ?? '🏈'} ${line}${v.isReplay ? '  ·  replay' : ''}`}</Text>
      </Box>
    )
  })

  on('ui.render', { plugin: 'stadium', component: 'board' }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    await read($, minute)
    const v = await read($, view)
    const p = await read($, prefs)
    const look = kindOfSport(v.sport)
    const team = teamFor(p, v.sport)
    const last = team === '' ? 'Replay the last game' : `Replay ${team}'s last game`
    // both sides of the game shown can be made the fan's own, while the league has no team of theirs
    const picks = fanFor(p, v.sport) === '' ? [v.away, v.home].flatMap(t => (t === null ? [] : [t])) : []
    const card = DRAW[look].board(v, shownAt(v, p))
    const isOver = v.phase === 'final'
    if (!('Svg' in ui)) {
      return (
        <Box flexDirection="column"><Text>{card.alt}</Text></Box>
      )
    }
    const { Button, Svg } = ui
    const isOpen = await read($, isChoosing)
    const listed = await read($, shelf)
    const games = !isOpen ? [] : listed === 'mine' ? await read($, mine) : (await read($, slate)).filter(g => g.sport === listed).slice(0, MOST)
    const k = (name: string): string => `${e.requestId}-gd-${name}`
    const row = (name: string, label: string, source: string, onPress: () => void) => (
      <Button key={k(name)} plain label={label} onPress={onPress}>
        <Svg source={source} alt={label} width={340} />
      </Button>
    )
    return (
      <Box flexDirection="column" rowGap={1}>
        <Box flexDirection="column">
          {row('choose', isOpen ? 'Close the list of games' : 'Choose a game', chooserTile(isOpen, look), () => {
            void update($, isChoosing, was => !was)
            // MY TEAMS, once there are any; before that the league of the game shown
            if (!isOpen) fill($, Object.keys(p.mine).length > 0 ? 'mine' : v.sport)
          })}
          {isOpen ? SHELVES.map((group, i) => (
            <Box key={`leagues-${i}`} flexDirection="row" columnGap={1}>
              {group.map(one => {
                const card = leagueTile(one, one === listed, look, group.length)
                return (
                  <Button key={k(`league-${one}`)} plain label={`${shelfLabel(one)}: games`} onPress={() => fill($, one)}>
                    <Svg source={card.source} alt={`${shelfLabel(one)}: games`} width={card.width} />
                  </Button>
                )
              })}
            </Box>
          )) : null}
          {isOpen && games.length === 0 ? <Text dimColor>{listed === 'mine' && Object.keys(p.mine).length === 0 ? 'No teams of yours yet. Open a game and press MY TEAM, or type /stadium add nfl SF.' : 'No games listed yet.'}</Text> : null}
          {games.map(g => row(`game-${g.id}`, `${g.sport === 'soccer' || g.sport === 'rugby' ? `${g.home.abbr} v ${g.away.abbr}` : `${g.away.abbr} at ${g.home.abbr}`}, ${slateWhen(g)}`, gameTile(g, g.id === v.id, look, listed === 'mine'), () => void pickGame($, g)))}
        </Box>
        <Svg source={card.source} alt={card.alt} width={340} />
        <Box flexDirection="column">
          {row('delay', `TV delay: ${p.delay} seconds. Press for the next`, delayTile(p.delay, DELAYS, look), () => {
            void choose($, { delay: DELAYS[(DELAYS.indexOf(p.delay) + 1) % DELAYS.length] ?? 0 })
          })}
          {v.isReplay
            ? row('mode', 'Back to live', actionTile('Replay  ·  back to live', true, look), () => void follow($, p.sport, teamFor(p, p.sport), false, p.game))
            : row('mode', isOver ? 'Replay this game' : last, actionTile(isOver ? 'Replay this game' : last, false, look), () => {
                speed = 1
                void follow($, v.sport, team, true, isOver ? v.id : '')
              })}
          {picks.map(t => row(`my-${t.abbr}`, `Make ${t.city} my team`, actionTile(`My team: ${t.city}`, false, look), () => void addTeam($, v.sport, t.abbr)))}
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box } = $.ui.resolve(e)
    const board = await $.ui.render({ plugin: 'stadium', component: 'board', props: { place: 'pane' } })
    return <Box flexDirection="column" padding={1}>{board}</Box>
  })
}
