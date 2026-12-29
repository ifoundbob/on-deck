// DECKAMP's Spotify side. The Spotify app plays the sound and is run through AppleScript, as the Music app is;
// the search and the playlists come from Claude's Spotify connector.
import type { Found, Song, SongList } from './music'

// The same eight lines the Music app's reading has, so one reader does for both. Spotify gives a song's length in milliseconds.
const READ = `tell application "Spotify"
set now to player state as string
set out to now & linefeed & sound volume & linefeed & shuffling
if now is not "stopped" then
try
set out to out & linefeed & player position & linefeed & ((duration of current track) / 1000) & linefeed & (id of current track) & linefeed & (name of current track) & linefeed & (artist of current track)
end try
end if
return out
end tell`
const GUARD = 'if application "Spotify" is not running then return "off"\n'
const inSpotify = (lines: string, rest = 0.4): string => `tell application "Spotify"\n${lines}\nend tell\ndelay ${rest}\n`

export const spotifyRead = GUARD + READ

export function spotifyAct(button: string, part = 0): string | undefined {
  const acts: Record<string, string> = {
    play: 'play',
    pause: 'if player state is not stopped then playpause',
    // Spotify has no stop of its own.
    stop: 'pause',
    next: 'next track',
    prev: 'previous track',
    shuffle: 'set shuffling to not shuffling',
    volume: `set sound volume to ${Math.round(part * 100)}`,
    seek: `if player state is not stopped then set player position to ${part.toFixed(4)} * (duration of current track) / 1000`,
  }
  const act = acts[button]
  if (act === undefined) return undefined

  return (button === 'play' ? '' : GUARD) + inSpotify(act, button === 'play' ? 1.2 : 0.4) + READ
}

const isUri = (uri: string): boolean => /^spotify:(track|album|artist|playlist):[A-Za-z0-9]{10,40}$/.test(uri)
export const isSong = (uri: string): boolean => uri.startsWith('spotify:track:')
/** Plays a song, or everything in an album, an artist's page or a playlist. */
export const spotifyPlay = (uri: string): string | undefined => (isUri(uri) ? inSpotify(`play track "${uri}"`, 1.2) + READ : undefined)

type Entity = { uri?: unknown; name?: unknown; creators?: { name?: unknown }[]; parent?: { name?: unknown }; display?: { type_label?: unknown } }
/** What the connector found. Anything but a song has its kind where the artist goes. */
export function parseFound(text: string): Found[] {
  let entities: Entity[] = []
  try {
    entities = (JSON.parse(text) as { entities?: Entity[] }).entities ?? []
  } catch {
    return []
  }

  return foundIn(entities)
}
/** Spotify's own queue, with the song that plays in its place. Nothing when it tells of none. */
export function parseQueue(text: string, song: Song): (SongList & { now: string }) | undefined {
  type Row = { entity?: Entity }
  let queue: { previous?: Row[]; upcoming?: Row[] } = {}
  try {
    queue = JSON.parse(text) as typeof queue
  } catch {
    return undefined
  }
  const [before, after] = [queue.previous, queue.upcoming].map(rows => foundIn((rows ?? []).flatMap(row => row.entity ?? [])).filter(one => isSong(one.id))) as [Found[], Found[]]
  if (before.length + after.length === 0) return undefined

  return { now: song.id, title: 'Spotify queue', listId: '', first: 1, count: 0, songs: [...before, { id: song.id, name: song.name, artist: song.artist, album: '' }, ...after], at: before.length }
}
const foundIn = (entities: readonly Entity[]): Found[] =>
  entities.flatMap(one => {
    const id = String(one.uri ?? '')
    const kind = String(one.display?.type_label ?? '')
    if (!isUri(id)) return []
    return [{ id, name: String(one.name ?? ''), artist: isSong(id) ? String(one.creators?.[0]?.name ?? '') : kind, album: String(one.parent?.name ?? '') }]
  })

// The connector's names outside the desktop app, where it is found by its tools instead.
export const CONNECTORS = ['claude.ai Spotify', 'Spotify']
