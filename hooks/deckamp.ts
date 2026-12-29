// DECKAMP's four own looks, and the song it hears. The ribbons behind the chat are ribbons.ts, the player is player.ts.

// A look colours the ribbons, the app and the band: Classic and three originals.
export type DeckampSkin = 'classic' | 'sunset' | 'glacier' | 'ember'
export const DECKAMP_SKINS: readonly DeckampSkin[] = ['classic', 'sunset', 'glacier', 'ember']
export type SkinPaint = {
  title: string
  led: string // the green of the displays
  gold: string // the title bar's pinstripes
  ground: string // behind everything
  metal: readonly [string, string, string]
  heat: readonly [string, string, string, string, string] // the spectrum, top to bottom
  pick: string // the playlist's chosen row
  edge: readonly [string, string] // a window's light and dark edges
}
export const PAINTS: Readonly<Record<DeckampSkin, SkinPaint>> = {
  classic: { title: 'Classic', led: '#27e03c', gold: '#d8b45a', ground: '#07070f', metal: ['#42425e', '#2e2e45', '#25253a'], heat: ['#e8321e', '#f08a1c', '#e6d224', '#57c81e', '#128a22'], pick: '#1526b8', edge: ['#7A7A9C', '#0C0C16'] },
  sunset: { title: 'Chrome Sunset', led: '#ff9a4a', gold: '#ff5fae', ground: '#0d0610', metal: ['#5e3656', '#422644', '#2e1b31'], heat: ['#fff1a8', '#ffb02e', '#ff5a6e', '#c03aa8', '#4b1d7a'], pick: '#8a1d6a', edge: ['#a0709a', '#150a16'] },
  glacier: { title: 'Glacier', led: '#86ecff', gold: '#d6ecf8', ground: '#040911', metal: ['#4c5c74', '#34425c', '#26314b'], heat: ['#ffffff', '#b8f2ff', '#4fd0f0', '#2a7fd0', '#1a3a8a'], pick: '#1f5aa8', edge: ['#8ea4c0', '#0a1220'] },
  ember: { title: 'Ember', led: '#ffb43a', gold: '#ec5a32', ground: '#0c0704', metal: ['#54402f', '#3c2c21', '#2b1e17'], heat: ['#fff2b0', '#ffc23a', '#ff7a1e', '#d8321e', '#6a1408'], pick: '#8a2a10', edge: ['#a08670', '#160d08'] },
}
// The song the Deck hears playing in Music or Spotify.
// `bpm` is the song's tempo where it carries one (Music's BPM field); 0 or absent, the ribbons keep their own easy pace.
export type DeckampSong = { title: string; artist: string; isPlaying: boolean; elapsed: number; length: number; bpm?: number }

/** How long the jackpot show lasts. */
export const JACKPOT_MS = 10_000
