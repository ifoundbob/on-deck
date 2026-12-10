// DECKAMP's remote control for the Music app. The Music app plays the sound; these are the scripts it is sent.
export type Song = {
  isPlaying: boolean
  volume: number
  isShuffled: boolean
  // Empty when nothing is loaded.
  id: string
  name: string
  artist: string
  length: number
  // How far in the song was, in seconds, and when that was read.
  position: number
  readAt: number
  // The song's tempo from Music's BPM field; 0 where it has none (and always on Spotify).
  bpm: number
}
/** A playlist, or a folder of them. `folder` is the id of the folder it is in, empty at the top. */
export type Playlist = { id: string; name: string; folder: string; isFolder: boolean }

const READ = `tell application "Music"
set now to player state as string
set out to now & linefeed & sound volume & linefeed & shuffle enabled
if now is not "stopped" then
try
set out to out & linefeed & player position & linefeed & duration of current track & linefeed & persistent ID of current track & linefeed & name of current track & linefeed & artist of current track
end try
try
set out to out & linefeed & (bpm of current track)
end try
end if
return out
end tell`
// A new song takes a moment to start, and a reading taken too soon says it is stopped.
const inMusic = (lines: string, rest = 0.4): string => `tell application "Music"\n${lines}\nend tell\ndelay ${rest}\n`

/** Reads the player. It never opens the Music app. */
export const readScript = `if application "Music" is not running then return "off"\n${READ}`

/** What a button does, and then a reading. Play opens the Music app; with nothing loaded it shuffles the whole library. */
export function actScript(button: string, part = 0): string | undefined {
  const acts: Record<string, string> = {
    play: 'if player state is paused then\nplay\nelse if player state is stopped then\nset shuffle enabled to true\nplay (first user playlist whose special kind is Music)\nend if',
    everything: 'set shuffle enabled to true\nplay (first user playlist whose special kind is Music)',
    pause: 'if player state is not stopped then playpause',
    stop: 'stop',
    next: 'if player state is not stopped then next track',
    prev: 'if player state is not stopped then back track',
    shuffle: 'set shuffle enabled to not shuffle enabled',
    volume: `set sound volume to ${Math.round(part * 100)}`,
    seek: `if player state is not stopped then set player position to ${part.toFixed(4)} * (duration of current track)`,
  }
  const act = acts[button]
  if (act === undefined) return undefined

  return (button === 'play' || button === 'everything' ? '' : 'if application "Music" is not running then return "off"\n') + inMusic(act, button === 'play' || button === 'everything' ? 1.2 : 0.4) + READ
}

export const playlistScript = (id: string): string | undefined =>
  /^[0-9A-F]{16}$/.test(id) ? inMusic(`play (first user playlist whose persistent ID is "${id}")`, 1.2) + READ : undefined

export function parseSong(out: string, now: number): Song | undefined {
  const [state = '', volume = '', shuffled = '', position = '', length = '', id = '', name = '', artist = '', bpm = ''] = out.trim().split('\n')
  if (!['playing', 'paused', 'stopped', 'fast forwarding', 'rewinding'].includes(state)) return undefined

  return {
    isPlaying: state === 'playing', volume: Number(volume) || 0, isShuffled: shuffled === 'true',
    id, name, artist, length: Number(length) || 0, position: Number(position) || 0, readAt: now, bpm: Number(bpm) || 0,
  }
}

export const secondsIn = (song: Song, now: number): number => song.position + (song.isPlaying ? (now - song.readAt) / 1000 : 0)

/** Whether the player has to be drawn again: anything but the time simply passing. */
export function isChanged(was: Song | undefined, is: Song | undefined): boolean {
  if (was === undefined || is === undefined) return was !== is

  return was.id !== is.id || was.isPlaying !== is.isPlaying || was.volume !== is.volume || was.isShuffled !== is.isShuffled ||
    Math.abs(secondsIn(was, is.readAt) - is.position) > 2
}

// Lists come back as lines: every id, then every name (then every artist).
const JOIN = 'set AppleScript\'s text item delimiters to linefeed\n'
const thirds = (out: string, parts: number): string[][] => {
  const lines = out.replace(/\n$/, '').split('\n')
  const count = Math.floor(lines.length / parts)

  return Array.from({ length: parts }, (_, at) => lines.slice(at * count, (at + 1) * count))
}
const isId = (id: string): boolean => /^[0-9A-F]{16}$/.test(id)

/** Every playlist and the folder it is in. It asks for each one's folder by itself, which takes about ten seconds. */
export const PLAYLISTS = `set out to {}
tell application "Music"
repeat with kind from 1 to 2
if kind is 1 then
set theLists to folder playlists
else
set theLists to user playlists whose special kind is none
end if
repeat with p in theLists
set home to "-"
try
set home to persistent ID of parent of p
end try
set end of out to (kind as string) & tab & (persistent ID of p) & tab & home & tab & (name of p)
end repeat
end repeat
end tell
${JOIN}return out as string`

export function parsePlaylists(out: string): Playlist[] {
  const seen = new Set<string>()
  const all = out.split('\n').flatMap((row): Playlist[] => {
    const [kind = '', id = '', home = '', name = ''] = row.split('\t')
    const folder = isId(home) ? home : ''
    // A folder answers as a playlist too, and some playlists stand twice in one folder.
    if (!isId(id) || seen.has(id) || seen.has(`${folder}/${name}`)) return []
    seen.add(id)
    seen.add(`${folder}/${name}`)
    return [{ id, name, folder, isFolder: kind === '1' }]
  })

  return all.sort((one, two) => Number(two.isFolder) - Number(one.isFolder) || one.name.localeCompare(two.name))
}

/** The songs of a playlist, 300 at most. */
export const songsScript = (id: string): string | undefined =>
  isId(id)
    ? `tell application "Music"
set p to first user playlist whose persistent ID is "${id}"
set n to count of tracks of p
if n is 0 then return ""
if n > 300 then set n to 300
set allIds to persistent ID of tracks 1 thru n of p
set allNames to name of tracks 1 thru n of p
set allArtists to artist of tracks 1 thru n of p
end tell
${JOIN}return (allIds as string) & linefeed & (allNames as string) & linefeed & (allArtists as string)`
    : undefined

/**
 * Searches the library for what it is handed as an argument, so the words are never part of the script. When no name holds
 * the words as they stand, Music's own search looks for them one by one.
 */
export const SEARCH = `on run argv
set q to item 1 of argv
set allIds to {}
tell application "Music"
try
tell (every track of library playlist 1 whose artist contains q or name contains q or album contains q) to set {allIds, allNames, allArtists, allAlbums} to {persistent ID, name, artist, album}
end try
if allIds is {} then
set allNames to {}
set allArtists to {}
set allAlbums to {}
repeat with theSong in (search library playlist 1 for q)
if (count of allIds) is 48 then exit repeat
set end of allIds to persistent ID of theSong
set end of allNames to name of theSong
set end of allArtists to artist of theSong
set end of allAlbums to album of theSong
end repeat
end if
end tell
if allIds is {} then return ""
${JOIN}return (allIds as string) & linefeed & (allNames as string) & linefeed & (allArtists as string) & linefeed & (allAlbums as string)
end run`

export type Found = { id: string; name: string; artist: string; album: string }
export function parseSongs(out: string, parts = 3): Found[] {
  const [ids = [], names = [], artists = [], albums = []] = thirds(out, parts)

  return ids.map((id, at) => ({ id, name: names[at] ?? '', artist: artists[at] ?? '', album: albums[at] ?? '' })).filter(one => isId(one.id))
}

/** The best matches first, and each song once. */
export function rankSongs(songs: readonly Found[], words: string): Found[] {
  const plain = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const wanted = plain(words)
  const holds = (text: string): boolean => ` ${plain(text)} `.includes(` ${wanted} `)
  const rank = ({ name, artist, album }: Found): number =>
    plain(artist) === wanted ? 0 : plain(name) === wanted ? 1 : holds(artist) ? 2 : holds(name) ? 3 : holds(album) ? 4 : 5
  const seen = new Set<string>()

  return songs
    .map((one, at) => ({ one, at, rank: rank(one) }))
    .sort((a, b) => a.rank - b.rank || a.at - b.at)
    .map(({ one }) => one)
    .filter(one => {
      const key = `${plain(one.name)}/${plain(one.artist)}`
      return seen.has(key) ? false : seen.add(key) !== undefined
    })
    .slice(0, 300)
}

export const songScript = (id: string): string | undefined =>
  isId(id) ? inMusic(`play (first track of library playlist 1 whose persistent ID is "${id}")`, 1.2) + READ : undefined

/** After a song that was picked by itself, Music stops or goes on with any other song. This says whether that happened. */
export const isOver = (was: Song | undefined, is: Song | undefined): boolean =>
  was !== undefined && was.isPlaying && was.length > 0 && is !== undefined && is.id !== was.id && secondsIn(was, is.readAt) > was.length - 3

// ---- The equalizer. It is for show: the sliders stand mixed, and nothing is sent to the Music app.
export const BANDS = ['PRE', '60', '170', '310', '600', '1K', '3K', '6K', '12K', '14K', '16K']
export type Mix = { isOn: boolean; bands: number[] }
const MIXES = [
  [2, 6, 5, 3, 0.5, -2, -1, 1.5, 4, 5, 6.5], [-1, 7.5, 6, 4, 1, -1, -3, -2, 0, 1, 2], [1, -2, -1, 1, 4, 6, 5.5, 3, 1, -1, -2], [3, 4, 1.5, -2, -4, -1, 2.5, 5, 3.5, 6, 4],
  [0, 5, 2, -1, 3, 5, 2, -2, -3, 2, 5.5], [-2, -3, -1, 2, 1, 3.5, 6, 7, 5, 3, 1], [2, 8, 4.5, 0, -3.5, -5, -3, 0.5, 4.5, 7, 8], [1, 3, 5, 6, 3, 0, 2, 4, 1, -2, -4],
]
/** A song's own mix: always the same for the same song. `step` gives the ones after it. */
export const mixOf = (song: string, step = 0): number[] => [...(MIXES[([...song].reduce((sum, one) => sum + one.charCodeAt(0), 0) + step) % MIXES.length] ?? [])]
