export type DeckLimit = { kind: string; percentUsed: number; resetsAt?: string }

export type DeckUsage = { limits: DeckLimit[]; contextPercent?: number; usd?: number }

export type DeckView = 'both' | 'strip' | 'line' | 'off'

export type DeckEvent = { start: string; end?: string; title: string; where?: string; isAllDay: boolean }

export type DeckSlot = {
  kind: 'onthisday' | 'word' | 'inspiration' | 'calendar' | 'sky'
  label: string
  short: string
  title: string
  body: string
  links: { label: string; url: string }[]
  footer: string
  events?: { year: number; text: string; url?: string; place?: string }[]
  entry?: { word: string; part: string; meaning: string; origin: string; use: string }
  quote?: { text: string; who: string; source: string }
  agenda?: { written: string; events: DeckEvent[] }
  /** Sky: the weather where you are, one line, when a place is set. */
  weather?: string
}

// Vegas: the hour it is held at ('auto' follows the clock), and what the Sphere shows after the emoji.
export type VegasHold = 'auto' | 'day' | 'dusk' | 'night'
export type SphereShow = 'show' | 'emoji' | 'off'
// DECKAMP: the skin, and the song Music or Spotify is playing (null while nothing is). The band reads both.
export type AmpSkin = 'classic' | 'sunset' | 'glacier' | 'ember'
export type DeckPlaying = { title: string; artist: string; isPlaying: boolean; position: number; length: number; readAt: number; bpm?: number } | null

// DECKAMP in a classic Winamp skin: the skin's file and its colours, for the ribbons, the app and the band. Null in its own look.
export type AmpPaint = { file: string; night: string; accent: string; second: string; bright: string; glass: string; ink: string; bars: readonly [string, string, string] } | null
// What was just won, and when (ms), while DECKAMP's jackpot show is on.
export type DeckWon = { what: string; at: number } | null

// The weather in Las Vegas now (Open-Meteo, read every quarter hour), 0 to 1 each, and today's sunrise and sunset as
// clock hours. null until the first read lands.
export type LiveSky = { cloud: number; wet: number; wind: number; storm: number; rise: number; set: number; at: number } | null
// Vegas's phase by the real sun in Las Vegas, for the Deck's pane and the band to follow.
export type VegasPhase = 'day' | 'dusk' | 'night'
// Pâtisserie's settings, kept in the store as JSON: what falls after a long job, the hour (by the clock: night from 7 in
// the evening to 7 in the morning), and the treat belt above the message box.
// Pressed Paper's settings, kept in the store as JSON: the ink, its shade (1 soft to 10 rich), the motion, and its strip
// above the message box.
export type PaperSettings = { ink: 'red' | 'orange' | 'gold' | 'green' | 'teal' | 'blue' | 'violet' | 'pink' | 'sage' | 'slate' | 'sand'; shade: number; motion: 'gentle' | 'still'; band: 'on' | 'off' }
export type PatisserieSettings = { fall: 'off' | 'gentle' | 'lively'; hour: 'clock' | 'day' | 'night'; belt: 'on' | 'off' }

// Reef Tank's settings, kept in the store as JSON: the hour its light keeps (the clock's or one held), and whether a tap feeds.
/** The Claude-Boy's light, and the plain glass or the metal case round it. */
export type BoySettings = { color: 'green' | 'amber' | 'blue' | 'white' | 'red'; style: 'glass' | 'case' }
export type ReefSettings = { light: 'clock' | 'day' | 'dusk' | 'night'; tap: boolean }

export type RemixColor = 'original' | 'pink' | 'violet' | 'cyan' | 'amber' | 'green'
export type RemixStyle = 'soft' | 'scenic'

declare module 'claude-code' {
  interface PluginState {
    // The Inbox plugin's, read only: its items, for the ✉ button in the row. Empty where it is not installed.
    inbox: { items: { label: string }[] }
    'on-deck': {
      usage: DeckUsage | null; mode: DeckView; slots: DeckSlot[]; slotIndex: number; paneKind: string; bakeRev: number; themeNow: string
      isDeckOpen: boolean; won: DeckWon; hasOther: boolean
      clock: number; vegasHour: VegasHold; sphere: SphereShow; party: number; lakeAt: number; rain: { ink: 'green' | 'red' | 'cyan' | 'amber' | 'violet' | 'pink'; pace: 'calm' | 'steady' | 'urgent'; width: 'thin' | 'narrow' | 'medium' | 'wide'; toy: boolean }; toys: { lake: boolean; googie: boolean; farm: boolean; line: boolean }
      amp: AmpSkin; ampPaint: AmpPaint; playing: DeckPlaying; sky: LiveSky; vegasPhase: VegasPhase | null
      busy: number; farmHour: number
      // the remixes of Theme Examples themes: each one's colour, and Original ('soft') or Remix ('scenic')
      auroraColor: RemixColor; auroraStyle: RemixStyle; emberColor: RemixColor; emberStyle: RemixStyle
      sparkleColor: RemixColor; sparkleStyle: RemixStyle; semiColor: RemixColor
      // Pâtisserie: when the next word became the person's (ms, 0 while it isn't), 1 while a tool has failed, when the
      // sprinkles began (ms, 0: none), and its settings.
      pastryWait: number; pastryTrouble: number; pastryParty: number; pastryPrefs: PatisserieSettings
      // Pressed Paper: its settings, and when its petals began (ms, 0: none). Its moods are the shop's (pastryWait, pastryTrouble).
      paperPrefs: PaperSettings; paperParty: number
      // Reef Tank: its settings, when food was last dropped (ms, 0: none), and how many helpers are at work (up to 4).
      reefPrefs: ReefSettings; reefFed: number; reefHelpers: number
      // Claude-Boy: its settings, and the temperature where you are, in the units of the place (null: no place set, or no reading).
      boyPrefs: BoySettings; boySky: { temp: number; isMetric: boolean } | null
    }
  }
}
