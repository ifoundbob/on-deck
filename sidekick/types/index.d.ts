export type GameSide = { abbr: string; score: string; isMine: boolean; key: string; hasBall?: boolean }
// kickoff, ended: ms. detail: the time as the feed says it (3:10 - 4th). note: the down (3rd & 19), football only.
// sport: the league, by Stadium's word for it.
export type ScoreGame = { id: string; sport: string; league: string; state: 'pre' | 'in' | 'post'; kickoff: number; ended?: number; detail: string; note: string; home: GameSide; away: GameSide }
// colors: each team's two, without the #, by GameSide.key.
export type Scores = { at: number; games: ScoreGame[]; colors: Record<string, [string, string]> }
export type SideParts = { claude: boolean; score: boolean }
// What the little Claude's mood hangs on: the last turn's end, the last time one of your teams scored, and how many messages
// wait in the Inbox and when the newest came. Times in ms.
export type SideDays = { doneAt: number; cheerAt: number; cheer: string; waits: number; waitAt: number }
// Whether a turn runs, and what the tool in use is for (never what it was given).
export type SideWork = { isOn: boolean; kind: 'read' | 'write' | 'run' | 'search' | 'talk' | 'paint' | 'think' }
// How many helpers (subagents) of this thread run now, three at most.
export type SideHelpers = number
// The doing he is at. key: the activity and the theme it was picked for. at: when (ms). n: how many picks so far.
// lasts: the last one of each activity, so that none comes twice in a row.
export type SidePick = { key: string; id: string; at: number; n: number; lasts: Record<string, string> }

declare module 'claude-code' {
  interface PluginState {
    sidekick: { parts: SideParts; scores: Scores | null; days: SideDays; work: SideWork; helpers: SideHelpers; pick: SidePick; sample: string }
    // Read only, each absent where its plugin is not installed: Stadium's game and your teams, the Inbox's messages, and the
    // theme that is up, by the name of its scene (the Deck's note of it, else the band's) with the color of Code Rain
    // and the Claude-Boy's light and frame.
    stadium: { sceneUp: string; view: { id: string } | null; prefs: { mine: Record<string, string> } }
    inbox: { items: { label: string }[] }
    'on-deck': { themeNow: string; rain: { ink: string }; boyPrefs: { color: string; style: string } }
    'on-deck-band': { scene: string }
  }
}
