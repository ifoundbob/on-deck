declare module 'claude-code' {
  interface PluginState {
    'on-deck-band': { isOn: boolean; scene: string; depth: number; since: number; took: number }
    // The Deck's, read only: the hour Vegas is held at ('auto' for the clock). Absent where the Deck is not loaded.
    'on-deck': { vegasHour: 'auto' | 'day' | 'dusk' | 'night'; vegasPhase: 'day' | 'dusk' | 'night' | null; rain: { ink: 'green' | 'red' | 'cyan' | 'amber' | 'violet' | 'pink'; pace: 'calm' | 'steady' | 'urgent'; toy: boolean }
      // DECKAMP: its own look, the colours of the classic Winamp skin it wears (null: none), and what was just won
      amp: 'classic' | 'sunset' | 'glacier' | 'ember'; ampPaint: { file: string; night: string; accent: string; second: string; bright: string; glass: string; ink: string; bars: readonly [string, string, string] } | null; won: { what: string; at: number } | null; farmHour: number; party: number
      busy: number
      auroraColor: string; auroraStyle: string; emberColor: string; emberStyle: string; sparkleColor: string; sparkleStyle: string; semiColor: string
      // the Pâtisserie's moods and settings
      pastryWait: number; pastryParty: number; pastryTrouble: number
      // the Reef Tank's light, and when its fish were last fed (0: not now)
      reefPrefs: { light: string }; reefFed: number
      // the Claude-Boy's light and frame
      boyPrefs: { color: string; style: string }
      // Pressed Paper's settings, and when its petals began
      paperPrefs: { ink: 'red' | 'orange' | 'gold' | 'green' | 'teal' | 'blue' | 'violet' | 'pink' | 'sage' | 'slate' | 'sand'; shade: number; motion: 'gentle' | 'still'; band: 'on' | 'off' }; paperParty: number; pastryPrefs: { fall: 'off' | 'gentle' | 'lively'; hour: 'clock' | 'day' | 'night'; belt: 'on' | 'off' }
      playing: { title: string; artist: string; isPlaying: boolean; position: number; length: number; readAt: number; bpm?: number } | null }
  }
}
