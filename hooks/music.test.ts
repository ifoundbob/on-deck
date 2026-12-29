import { expect, test } from 'claude-code/testing'

import { LOOK, UPCOMING, parseSong, parseUpcoming } from './music'
import { parseQueue } from './spotify'

// The shell part itself, with a stand-in for osascript, is tested by tools/test_look.py; here is what the Deck reads from it.
test('a look says when it was taken and then what the app said', () => {
  const out = '1798561020.25\nplaying\n60\ntrue\n12.5\n188.9\nC1479E48DA8D8D92\nThe Sign\nAce of Base\n'
  const cut = out.indexOf('\n')
  expect(parseSong(out.slice(cut + 1), Number(out.slice(0, cut)) * 1000)).toMatchObject({ isPlaying: true, position: 12.5, readAt: 1798561020250, name: 'The Sign' })
  expect([LOOK.includes('osascript -e "$2"'), LOOK.includes('${')]).toEqual([true, true])
})

const [A, B, C] = ['AF449D5BB2C266F3', 'C1479E48DA8D8D92', '0123456789ABCDEF']
test('the songs around the one that plays: its place counts before its id, since a song can stand in a list twice', () => {
  const list = parseUpcoming(`${B}\nlist\n${A}\nRoad Trip\n30\n48\n32\n${B}\n${A}\n${B}\n${C}\nThe Sign\nFirst\nThe Sign\nLast\nAce\nSomeone\nAce\nNobody\n`)
  expect(list).toMatchObject({ now: B, title: 'Road Trip', listId: A, first: 30, count: 48, at: 2 })
  expect(list?.songs.map(one => one.name).join()).toBe('The Sign,First,The Sign,Last')
  // when Music counts another way, the song is found by its id
  expect(parseUpcoming(`${C}\nlist\n${A}\nRoad Trip\n1\n2\n9\n${A}\n${C}\nFirst\nLast\nSomeone\nNobody\n`)?.at).toBe(1)
})
test('a song out of the library brings its album, in the order of its discs', () => {
  const album = parseUpcoming(`${B}\nalbum\n\nThe Long One\n1\n3\n1\n${A}\n${B}\n${C}\nSide Two\nOpener\nCloser\nX\nX\nX\n2\n1\n1\n1\n1\n2\n`)
  expect(album).toMatchObject({ title: 'The Long One', listId: '', at: 0, count: 3 })
  expect(album?.songs.map(one => one.name).join()).toBe('Opener,Closer,Side Two')
})
test('no list, a list without the song, and words that are no list at all give nothing', () => {
  for (const out of ['', 'off\n', 'playing\n60\ntrue\n', `${B}\nlist\n${A}\nRoad Trip\n1\n1\n1\n${A}\nFirst\nSomeone\n`]) expect(parseUpcoming(out)).toBe(undefined)
  expect(UPCOMING.includes('${')).toBe(false)
})
test('Spotify’s queue holds the song that plays between those before and after it', () => {
  const song = { isPlaying: true, volume: 60, isShuffled: false, id: 'spotify:track:1111111111aa', name: 'Now', artist: 'Me', length: 200, position: 3, readAt: 0, bpm: 0 }
  const row = (at: number, kind = 'track') => ({ entity: { uri: `spotify:${kind}:${at}${at}${at}${at}${at}${at}${at}${at}${at}${at}bb`, name: `Song ${at}`, creators: [{ name: 'Band' }] }, source: 'context' })
  const queue = parseQueue(JSON.stringify({ previous: [row(2)], upcoming: [row(3), row(4, 'episode'), row(5)] }), song)
  expect(queue?.songs.map(one => one.name).join()).toBe('Song 2,Now,Song 3,Song 5')
  expect(queue).toMatchObject({ at: 1, count: 0, now: song.id })
  for (const out of ['{"previous":[],"upcoming":[]}', 'not signed in', '{}']) expect(parseQueue(out, song)).toBe(undefined)
})
