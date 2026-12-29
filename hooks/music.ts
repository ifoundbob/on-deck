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

/** How old a look at the player may be and still be shared, in milliseconds. */
export const SHARED_MS = 3500
/**
 * One look at the player for every open thread. The thread
 * that finds the last look too old takes the lock and asks; the others read what it found. After a press ("now") it always asks,
 * so that no thread goes on showing what was true before it. argv: the file, the script, "now" or "share".
 * Prints when the look was taken, in seconds, and then what the app said.
 */
export const LOOK = `f=$1; l=$f.lock; t=$(date +%s)
mkdir -p "\${f%/*}"
[ -d "$l" ] && [ $((t - $(stat -f %m "$l"))) -gt 60 ] && rmdir "$l" 2>/dev/null
if [ "$3" = now ] || mkdir "$l" 2>/dev/null; then
  osascript -e "$2" > "$f.$$"; got=$?
  [ $got = 0 ] && mv "$f.$$" "$f" || rm -f "$f.$$"
  [ "$3" = now ] || rmdir "$l"
  [ $got = 0 ] || exit 1
fi
[ $((t - $(stat -f %m "$f" 2>/dev/null || echo 0))) -gt 20 ] && exit 1
stat -f %Fm "$f" && cat "$f"`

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
/** Songs that play one after another. `at`: which one plays now; `first`: the first one's number in the whole list; `count`: how many that has, 0 where it is not told. */
export type SongList = { title: string; listId: string; first: number; count: number; songs: Found[]; at: number }

/**
 * The songs around the one that plays: those of the playlist it plays from, 20 before it and 99 after. A song
 * played out of the whole library has no list of its own that Music tells of, so its album stands in. Music does not tell its
 * "Up Next", nor the order of a shuffle.
 */
export const UPCOMING = `if application "Music" is not running then return ""
tell application "Music"
if player state is stopped then return ""
set theSong to current track
set nowId to persistent ID of theSong
set isList to false
try
set p to current playlist
if class of p is not library playlist then set isList to (special kind of p is none) or (special kind of p is folder)
end try
if isList then
set n to count of tracks of p
set k to index of theSong
set a to k - 20
if a < 1 then set a to 1
set b to a + 119
if b > n then set b to n
set allIds to persistent ID of tracks a thru b of p
set allNames to name of tracks a thru b of p
set allArtists to artist of tracks a thru b of p
set top to nowId & linefeed & "list" & linefeed & (persistent ID of p) & linefeed & (name of p) & linefeed & a & linefeed & n & linefeed & k
else
set theAlbum to album of theSong
set theArtist to album artist of theSong
if theAlbum is "" then return ""
if theArtist is "" then
tell (every track of library playlist 1 whose album is theAlbum) to set {allIds, allNames, allArtists, allDiscs, allPlaces} to {persistent ID, name, artist, disc number, track number}
else
tell (every track of library playlist 1 whose album is theAlbum and album artist is theArtist) to set {allIds, allNames, allArtists, allDiscs, allPlaces} to {persistent ID, name, artist, disc number, track number}
end if
if allIds is {} then return ""
set top to nowId & linefeed & "album" & linefeed & linefeed & theAlbum & linefeed & 1 & linefeed & (count of allIds) & linefeed & 1
end if
end tell
${JOIN}set out to top & linefeed & (allIds as string) & linefeed & (allNames as string) & linefeed & (allArtists as string)
if isList then return out
return out & linefeed & (allDiscs as string) & linefeed & (allPlaces as string)`

const TOP = 7
/** The list that plays, and the song it was asked about. Nothing when that song is not in it. */
export function parseUpcoming(out: string): (SongList & { now: string }) | undefined {
  const lines = out.replace(/\n$/, '').split('\n')
  const [now = '', kind = '', listId = '', title = '', first = '', count = '', place = ''] = lines
  if (!isId(now) || (kind !== 'list' && kind !== 'album')) return undefined
  const rest = lines.slice(TOP).join('\n')
  const songs = parseSongs(rest, kind === 'list' ? 3 : 5).map(one => ({ ...one, album: '' }))
  if (kind === 'album') {
    const [ids = [], , , discs = [], places = []] = thirds(rest, 5)
    const order = new Map(ids.map((id, at) => [id, Number(discs[at]) * 1000 + Number(places[at])]))
    songs.sort((one, two) => (order.get(one.id) ?? 0) - (order.get(two.id) ?? 0))
  }
  // A song can stand in a list twice, so its place counts before its id.
  const told = Number(place) - Number(first)
  const at = kind === 'list' && songs[told]?.id === now ? told : songs.findIndex(one => one.id === now)

  return at < 0 ? undefined : { now, title, listId: isId(listId) ? listId : '', first: Number(first), count: Number(count), songs, at }
}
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
