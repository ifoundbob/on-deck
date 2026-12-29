export type Side = 'home' | 'away'
export type Sport = 'nfl' | 'ncaaf' | 'nba' | 'ncaam' | 'ncaaw' | 'nhl' | 'wnba' | 'soccer' | 'rugby'
// What the chooser lists: one league's games, or the next game of each of the fan's own teams.
export type Shelf = Sport | 'mine'
export type Team = { id: string; abbr: string; city: string; name: string; color: string; alt: string; record: string }
export type PlayKind = 'rush' | 'pass' | 'incomplete' | 'sack' | 'kick' | 'penalty' | 'pause'
// One play. Yards run 0 to 100 from the home goal line. lane: -1, 0, 1, the side of the field the words name, as the
// offence sees it. down 0: no down to show (a kick is next). wall: when it happened (ms).
export type Step = {
  id: string; kind: PlayKind; type: string; text: string; from: number; to: number; lane: number; off: Side; poss: Side
  down: number; dist: number; spot: number; where: string; home: number; away: number; period: number; clock: string
  wall: number; scored: Side | null; isTouchdown: boolean; isTurnover: boolean; drive: number; win: number | null
  // isDowns: the last play of a drive that turned the ball over on downs. A play kept by a version before 0.7.0 has none.
  isDowns?: boolean
}
// Basketball. at: where a shot was taken, feet (x 0 to 50 across, y out from the rim). isQuiet: nothing to show for it.
export type HoopKind = 'shot' | 'free' | 'turnover' | 'foul' | 'timeout' | 'end' | 'other'
export type HoopStep = {
  id: string; kind: HoopKind; type: string; text: string; side: Side | null; home: number; away: number; wall: number; win: number | null
  isMade: boolean; points: number; isThree: boolean; isDunk: boolean; who: string; at: { x: number; y: number } | null
  period: number; clock: string; isQuiet: boolean
}
export type HoopTeam = { made: number; tried: number; threes: number; threesTried: number; fouls: number; top: string; topPoints: number; quarters: number[] }
export type HoopShot = { side: Side; x: number; y: number; isMade: boolean; isThree: boolean }
// flow: [seconds played, home lead] at each basket. fouls: this quarter's, towards the bonus.
export type HoopView = {
  // whistle: what the referee calls for a stop after the last play (Icing!); '' when play goes on, null when there was none.
  whistle?: string | null; isAndOne?: boolean
  last: HoopStep; home: HoopTeam; away: HoopTeam; run: { side: Side; points: number } | null; flow: [number, number][]; played: number
  shots: HoopShot[]; baskets: { side: Side; who: string; points: number }[]; isLeadChange: boolean
}
// Hockey. side: whose act it is (a blocked shot is the shooter's). at: feet from centre ice, the home side shooting right. secs: into
// the period. who: the shooter, hitter or the one penalised. minutes: a penalty's, else 0. isBenched: a misconduct, no skater lost.
export type RinkKind = 'goal' | 'save' | 'miss' | 'block' | 'hit' | 'take' | 'give' | 'penalty' | 'face' | 'end' | 'other'
export type RinkStep = {
  id: string; kind: RinkKind; type: string; text: string; side: Side | null; home: number; away: number; soHome: number; soAway: number; wall: number
  who: string; goalie: string; at: { x: number; y: number } | null; period: number; secs: number; minutes: number
  isPower: boolean; isShort: boolean; isMajor: boolean; isBenched: boolean; isShootout: boolean; isQuiet: boolean
}
export type RinkTeam = { shots: number; hits: number; faceoffs: number; powerGoals: number; pim: number; periods: number[] }
// now: seconds played. clock: what is left of the period. power: who has the extra skaters, and for how many seconds more.
export type RinkView = {
  whistle?: string | null
  last: RinkStep; home: RinkTeam; away: RinkTeam; now: number; period: number; clock: string; isPlayoff: boolean
  score: { home: number; away: number }; shootout: { home: number; away: number } | null
  power: { side: Side; left: number; isTwo: boolean } | null
  goals: { side: Side; who: string; period: number; clock: string; isPower: boolean; isShort: boolean; home: number; away: number }[]
  tries: { side: Side; x: number; y: number; kind: 'goal' | 'save' | 'miss' | 'block'; t: number }[]
}
// Soccer. side: whose act it is (an own goal is the side's it counts for). at, to: metres from the centre spot, the home side
// attacking right. with: the one who assisted, was fouled or went off. minute: as it is said, 45+2. secs: of the match clock.
export type PitchKind = 'goal' | 'save' | 'miss' | 'block' | 'post' | 'foul' | 'corner' | 'offside' | 'card' | 'sub' | 'note' | 'half' | 'end' | 'other'
export type PitchStep = {
  id: string; kind: PitchKind; type: string; text: string; side: Side | null; home: number; away: number; soHome: number; soAway: number; wall: number
  who: string; with: string; at: { x: number; y: number } | null; to: { x: number; y: number } | null; period: number; secs: number; minute: string
  isRed: boolean; isPenalty: boolean; isOwn: boolean; isShootout: boolean; isQuiet: boolean
}
export type PitchTeam = { shots: number; onTarget: number; corners: number; fouls: number; offsides: number; yellows: number; reds: number; possession: number | null }
// push: how close each try came and when, for the strip that shows who is pressing.
export type PitchView = {
  whistle?: string | null
  last: PitchStep; home: PitchTeam; away: PitchTeam; score: { home: number; away: number }; period: number; shootout: { home: number; away: number } | null
  goals: { side: Side; who: string; minute: string; isPenalty: boolean; isOwn: boolean; home: number; away: number }[]
  cards: { side: Side; who: string; minute: string; isRed: boolean }[]
  shots: { side: Side; x: number; y: number; kind: PitchKind }[]; push: { side: Side; m: number; w: number }[]
}
// Rugby union. The feed has no places. with: the one who went off in a change.
export type RugbyKind = 'try' | 'conversion' | 'penalty' | 'drop' | 'missed' | 'yellow' | 'red' | 'sub' | 'half' | 'end' | 'other'
export type RugbyStep = {
  id: string; kind: RugbyKind; type: string; text: string; side: Side | null; who: string; with: string; home: number; away: number; wall: number
  period: number; secs: number; minute: string; isQuiet: boolean
}
export type RugbyTeam = { tries: number; conversions: number; penalties: number; drops: number; yellows: number; reds: number; halves: number[] }
// flow: [seconds played, home lead] at each change. off: who is in the sin bin or sent off. isPartial: the feed left scores out.
export type RugbyView = {
  last: RugbyStep; home: RugbyTeam; away: RugbyTeam; score: { home: number; away: number }; period: number; minute: string; secs: number
  flow: [number, number][]; isPartial: boolean; off: { side: Side; who: string; isRed: boolean }[]
  events: { side: Side; kind: RugbyKind; who: string; minute: string; secs: number; home: number; away: number }[]
}
export type Phase = 'none' | 'pre' | 'live' | 'half' | 'final'
export type Score = { side: Side; text: string; home: number; away: number; period: number; clock: string }
// A play that changed the game (football): a score, a turnover, a missed kick, a stop on downs. side: who scored, or whose
// drive it was. note: the play in a few words. isScore: the score after it is worth showing.
// when: the time as the sport says it (football's is drawn from period and clock). tone: score gold, bad red, plain white.
// right: the score as the sport writes it (soccer and rugby home first); none on a play that changed no score.
export type KeyPlay = {
  side: Side; label: string; note: string; home: number; away: number; period: number; clock: string; isScore: boolean
  when?: string; tone?: 'score' | 'bad' | 'plain'; right?: string
}
// What the field and the board draw: one moment of a game. isFresh: this play was just reached, so it is acted out.
export type GameView = {
  id: string
  phase: Phase; home: Team | null; away: Team | null; kickoff: number; note: string; tv: string
  last: Step | null; before: number; beforeLane: number; drive: Step[]; wins: number[]; scores: Score[]
  // keys: the key plays so far (football from 0.7.0, the rest from 0.8.0); keysHead: a line above them (shots, lead changes).
  keys?: KeyPlay[]; keysHead?: string
  isFresh: boolean; isReplay: boolean
  // hoops, rink: the basketball or hockey side of it; null in another sport, and before the start. A view kept by a version
  // before hockey has no rink.
  sport: Sport; hoops: HoopView | null; rink?: RinkView | null; pitch?: PitchView | null; rugby?: RugbyView | null
}
// One game of the week (or the night), for the chooser.
export type SlateGame = { id: string; sport: Sport; state: 'pre' | 'in' | 'post'; kickoff: number; detail: string; home: SlateTeam; away: SlateTeam; isNeutral: boolean }
// rank: 1 to 25 in college, else 0.
export type SlateTeam = { abbr: string; rank: number; color: string; score: string; record: string }
// game: the one picked from the list, while it is on this week's board; '' follows the team. mine: the fan's own teams, one to a
// league. follow: the team last asked for in a league, where that is another one.
export type GamePrefs = { sport: Sport; game: string; mine: Partial<Record<Sport, string>>; follow: Partial<Record<Sport, string>>; delay: number; band: boolean }

declare module 'claude-code' {
  interface PluginState {
    stadium: { view: GameView; prefs: GamePrefs; sceneUp: string; minute: number; party: number; slate: SlateGame[]; isChoosing: boolean; shelf: Shelf; mine: SlateGame[] }
  }
  // The scoreboard, drawn wherever another mod places it.
  interface PluginComponents {
    stadium: { board: { place?: string } }
  }
}
