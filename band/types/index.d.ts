declare module 'claude-code' {
  interface PluginState {
    'on-deck-band': { isOn: boolean; scene: string; depth: number }
    // The Deck's, read only: the hour Vegas is held at ('auto' for the clock). Absent where the Deck is not loaded.
    'on-deck': { vegasHour: 'auto' | 'day' | 'dusk' | 'night'; vegasPhase: 'day' | 'dusk' | 'night' | null; rain: { ink: 'green' | 'red' | 'cyan' | 'amber' | 'violet' | 'pink'; pace: 'calm' | 'steady' | 'urgent'; toy: boolean }
      amp: 'classic' | 'sunset' | 'glacier' | 'ember'; farmHour: number; party: number
      busy: number
      auroraColor: string; auroraStyle: string; emberColor: string; emberStyle: string; sparkleColor: string; sparkleStyle: string; semiColor: string
      // the Pâtisserie's moods and settings
      pastryWait: number; pastryParty: number;
      // Pressed Paper's settings, and when its petals began
      paperPrefs: { ink: 'red' | 'orange' | 'gold' | 'green' | 'teal' | 'blue' | 'violet' | 'pink' | 'sage' | 'slate' | 'sand'; shade: number; motion: 'gentle' | 'still'; band: 'on' | 'off' }; paperParty: number; pastryPrefs: { fall: 'off' | 'gentle' | 'lively'; hour: 'clock' | 'day' | 'night'; belt: 'on' | 'off' }
      playing: { title: string; artist: string; isPlaying: boolean; position: number; length: number; readAt: number; bpm?: number } | null }
  }
}
