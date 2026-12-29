import { expect, test } from 'claude-code/testing'
import { calm } from './calm'
import { lineAreas, skinLine } from './club'
import { KEYS_TALL, TOP_TALL, playerTop } from './player'
import { MAIN_AREAS, MAIN_TALL, MIXER_AREAS, TAB_AREAS, parsePack, skinMain, skinPlace, spelled } from './skinned'

const SLOT = { kind: 'inspiration', label: 'Inspiration', short: 's', title: 't', body: 'b', links: [], footer: '' }
const WORD = { ...SLOT, kind: 'word', label: 'Word of the Day', short: 'petrichor' }
const PANE = {
  plugin: 'on-deck', component: 'Pane', requestId: 'on-deck-daily', surface: 'desktop',
  props: { title: 'The Deck', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const
const many = (count: number, name: string): string[] => Array.from({ length: count }, (_, at) => `${name}${at}`)
// A made-up skin: each piece is its own name, so a drawing shows which pieces it used.
const packOf = (file: string): Record<string, unknown> => ({
  file, name: file.replace('.wsz', ''),
  ...Object.fromEntries(['main', 'play', 'pause', 'seek', 'digits', 'font', 'cover', 'eq', 'top', 'left', 'right', 'foot', 'knob'].map(key => [key, `${key}-piece`])),
  ink: '#00ff00', volume: many(28, 'volume-'), slider: many(28, 'slider-'), shuffle: many(2, 'shuffle-'), eqKey: many(2, 'eqkey-'), listKey: many(2, 'listkey-'), eqOn: many(2, 'eqon-'),
  curve: many(19, '').map(() => '#112233'), paint: { body: '#556677', paper: '#000000', bars: many(16, '').map(() => '#33cc66') }, colors: { normal: '#a7a7a7', current: '#ffffff', ground: '#000000', picked: '#302a37', font: 'Arial' },
})

// A playlist of twelve, with The Sign first.
const TWELVE = ['C1479E48DA8D8D92', ...Array.from({ length: 11 }, (_, at) => `AF449D5BB2C2${String(1000 + at)}`)]
const NAMES: Record<string, string> = Object.fromEntries(TWELVE.map((id, at) => [id, at === 0 ? 'The Sign' : `Song ${at + 1}`]))
const listOf = (id: string): string => [id, 'list', 'AF449D5BB2C266F3', 'Road Trip', 1, 12, TWELVE.indexOf(id) + 1, ...TWELVE, ...TWELVE.map(one => NAMES[one]), ...TWELVE.map(() => 'Ace of Base')].join('\n') + '\n'

/** The Deck with the DECKAMP theme on, two good skins and a broken one in the folder, and a Music app that writes down what it is asked. */
const desk = (on: any, kept: Record<string, unknown> = {}, files = ['Alpha.wsz', 'Broken.wsz', 'Zeta.wsz', '.hidden.wsz', 'notes.txt']) => {
  const state: Record<string, unknown> = { slots: [SLOT, WORD], paneKind: 'inspiration', themeNow: 'deckamp', slotIndex: 0, bakeRev: 0 }
  const sent: string[] = []
  const packed: string[] = []
  const nexts: string[] = []
  const plays = { id: TWELVE[0]!, isShuffled: true, tells: listOf as (id: string) => string }
  on('state.get', (_: any, e: any) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_: any, e: any) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('fs.read', (_: any, e: any) => ({ value: e.path.endsWith('.json') ? '{"deckamp":"#0e0e1a"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>' }))
  on('env.get', () => ({ value: '/home/someone' }))
  on('fs.list', (_: any, e: any) => ({ value: e.path === '/home/someone/Music/Winamp Skins' ? files.map(name => ({ name, kind: 'file', size: 1, mtimeMs: 1, isLink: false })) : [] }))
  on('store.get', (_: any, e: any) => ({ value: kept[e.key] }))
  on('store.set', (_: any, e: any) => {
    kept[e.key] = e.value
    return { value: undefined }
  })
  on('process.run', (_: any, e: any) => {
    if (String(e.argv[4] ?? '').endsWith('skin-pack.mjs')) {
      const file = String(e.argv[5]).split('/').pop() ?? ''
      packed.push(String(e.argv[5]))
      return { value: file === 'Broken.wsz' ? { stdout: '', stderr: 'This file is not a zip, so it is not a .wsz skin.\n', exitCode: 1 } : { stdout: JSON.stringify(packOf(file)), stderr: '', exitCode: 0 } }
    }
    const isLook = e.argv[0] === '/bin/sh'
    // What Music plays from is asked beside everything else, so it is counted by itself.
    if (String(e.argv[5]).includes('current playlist')) {
      nexts.push(plays.id)
      return { value: { stdout: `${Date.now() / 1000}\n${plays.tells(plays.id)}`, stderr: '', exitCode: 0 } }
    }
    const said = String(isLook ? e.argv[5] : e.argv[2])
    sent.push(said)
    const picked = /persistent ID is "(\w+)"/.exec(said)?.[1]
    if (picked !== undefined) plays.id = picked
    return { value: { stdout: (isLook ? `${Date.now() / 1000}\n` : '') + `playing\n60\n${plays.isShuffled}\n` + '12.5\n188.9\n' + `${plays.id}\n${NAMES[plays.id] ?? 'Another'}\nAce of Base\n`, stderr: '', exitCode: 0 } }
  })
  return { state, sent, packed, kept, nexts, plays }
}

const player = async ($: any) => {
  let ui = await $.ui.mount(PANE)
  return {
    // `across`: how far along the area, from 0 to 1.
    press: async (key: string, across = 0) => {
      await ui.resize({ columns: 10, rows: 10, in: key })
      await ui.pointer({ type: 'down', x: Math.round(across * 9), y: 0, button: 'left', in: key })
    },
    // The mocked state redraws nothing, so the pane is drawn afresh.
    drawn: async (): Promise<{ alts: string; source: string; most: number }> => {
      await ui.unmount()
      ui = await $.ui.mount(PANE)
      const all = (await ui.findAll({ type: 'Svg' })) as any[]
      return { alts: all.map(one => String(one.props.alt)).join('|'), source: all.map(one => String(one.props.source)).join('\n'), most: Math.max(...all.map(one => String(one.props.source).length)) }
    },
    keys: async (): Promise<string[]> => ((await ui.findAll({ type: 'Client' })) as any[]).map(one => String(one.key ?? one.props.key)),
    note: async (): Promise<string> => ((await ui.findAll({ type: 'Text' })) as any[]).map(one => String(one.text)).join('|'),
    close: async () => ui.unmount(),
  }
}

test('the skins go round: the own look, each skin that can be read, and back', async ($, on) => {
  const { packed, kept, sent, state } = desk(on)
  const deck = await player($)
  expect((await deck.drawn()).alts.includes('Skin: DECKAMP')).toBe(true)
  // a drawing writes nothing, so the colours are not told by it
  expect('ampPaint' in state).toBe(false)
  await deck.press('press-skin', 0.9)
  // the ribbons behind the chat and the band's ticker take the skin's colours
  const paint = state.ampPaint as Record<string, string>
  expect(paint.file).toBe('Alpha.wsz')
  expect([...['night', 'accent', 'second', 'bright', 'glass', 'ink'].map(one => paint[one] ?? ''), ...(paint.bars as unknown as string[])].filter(one => /^#[0-9a-f]{6}$/i.test(one)).length).toBe(9)
  let now = await deck.drawn()
  expect(now.alts.includes('Skin: Alpha')).toBe(true)
  expect(now.source.includes('main-piece')).toBe(true)
  expect(now.source.includes('pl-tick')).toBe(false)
  expect(kept['amp-skin']).toBe('Alpha.wsz')
  // The broken one is passed over, and the player says why.
  await deck.press('press-skin', 0.6)
  now = await deck.drawn()
  expect(now.alts.includes('Skin: Zeta')).toBe(true)
  expect((await deck.note()).includes('Broken.wsz: This file is not a zip')).toBe(true)
  // The left arrow goes back, over the broken one again.
  await deck.press('press-skin', 0)
  expect((await deck.drawn()).alts.includes('Skin: Alpha')).toBe(true)
  await deck.press('press-skin', 0)
  now = await deck.drawn()
  expect(now.source.includes('pl-tick')).toBe(true)
  expect(kept['amp-skin']).toBe('')
  expect(state.ampPaint).toBe(null)
  expect(packed[0]).toBe('/home/someone/Music/Winamp Skins/Alpha.wsz')
  expect(packed.some(one => one.includes('hidden') || one.includes('notes'))).toBe(false)
  // Nothing of this is the Music app's business.
  expect(sent.length).toBe(0)
  await deck.close()
})

test('a long skin name takes the room of the word SKIN, and only a longer one is cut', () => {
  const box = (name: string): { hasWord: boolean; shown: string } => {
    const drawn = skinLine({ kit: { menu: { tile: '#000', text: '#fff', now: '#0f0', nowText: '#000' } } } as any, name, 'apple', true)

    return { hasWord: drawn.includes('>SKIN<'), shown: /y="16\.8"[^>]*>([^<]*)</.exec(drawn)?.[1] ?? '' }
  }
  for (const name of ['Alpha', 'Glowing Tube Radio', 'Kitchen Radio Set v5.5']) expect(box(name)).toEqual({ hasWord: true, shown: name })
  for (const name of ['Wrist Radio 3000 in Green v4', 'Night-Drive-by-Some-Person']) expect(box(name)).toEqual({ hasWord: false, shown: name })
  expect(box('An Unreasonably Long Winamp Skin Name v2')).toEqual({ hasWord: false, shown: 'An Unreasonably Long Wina…' })
  // wide letters are cut sooner than narrow ones
  expect(box('W'.repeat(40)).shown.length < box('i'.repeat(60)).shown.length).toBe(true)
})

test('the skins are turned in one spot: the line under the player is the same in every look, at the same height', async ($, on) => {
  const { kept } = desk(on)
  const deck = await player($)
  expect(TOP_TALL + KEYS_TALL).toBe(MAIN_TALL)
  const order = async (): Promise<string> => (await deck.drawn()).alts.split('|').filter(one => /^(Playing|Skin|Equalizer)/.test(one)).map(one => one.split(/[:,]/)[0]).join()
  expect(await order()).toBe('Playing,Skin,Equalizer')
  // the left arrow goes back from DECKAMP's own look too: round to the last skin
  await deck.press('press-skin', 0.05)
  expect(kept['amp-skin']).toBe('Zeta.wsz')
  expect(await order()).toBe('Playing,Skin,Equalizer')
  // and the right one, with the pointer on the same line, goes on
  await deck.press('press-skin', 0.95)
  expect(kept['amp-skin']).toBe('')
  await deck.close()
})

test('in a skin every button, slider, tab and row does its work', async ($, on) => {
  const { sent, nexts } = desk(on, { 'amp-skin': 'Alpha.wsz' })
  const deck = await player($)
  // The kept skin is on at once, with nothing pressed.
  expect((await deck.drawn()).alts.includes('Skin: Alpha')).toBe(true)
  const keys = await deck.keys()
  for (const { key } of [...MAIN_AREAS, ...lineAreas(true), ...MIXER_AREAS, ...TAB_AREAS]) expect(keys.filter(one => one === key).length).toBe(1)

  const asks: [string, string][] = [
    ['press-play', 'then\nplay'], ['press-pause', 'playpause'], ['press-stop', '\nstop'], ['press-next', 'next track'], ['press-prev', 'back track'],
    ['press-shuffle', 'set shuffle enabled to not shuffle enabled'], ['press-volume', 'set sound volume to 0'], ['press-seek', 'set player position to 0.0000'],
  ]
  for (const [key, words] of asks) {
    const before = sent.length
    await deck.press(key)
    expect(sent.length > before).toBe(true)
    expect(sent.at(-1)?.includes(words)).toBe(true)
  }
  let now = await deck.drawn()
  expect(now.alts.includes('Playing: Ace of Base - The Sign')).toBe(true)
  // Volume 60 is frame 16 of 28, shuffle is lit, and a playing song has the play sign.
  for (const piece of ['volume-16', 'shuffle-1', 'play-piece', 'eqkey-1', 'listkey-1', 'eqon-1']) expect(now.source.includes(`base64,${piece}"`)).toBe(true)
  expect(now.source.includes('pause-piece')).toBe(false)

  const quiet = sent.length
  await deck.press('press-mixon')
  expect((await deck.drawn()).source.includes('eqon-0')).toBe(true)
  await deck.press('press-mixon')
  await deck.press('band-3')
  expect((await deck.drawn()).source.includes('slider-27"')).toBe(true)
  const before = (await deck.drawn()).source
  await deck.press('press-presets')
  expect((await deck.drawn()).source === before).toBe(false)
  await deck.press('press-mixer')
  now = await deck.drawn()
  expect(now.alts.includes('Equalizer')).toBe(false)
  expect(now.source.includes('eqkey-0')).toBe(true)
  await deck.press('press-mixer')
  await deck.press('press-list')
  now = await deck.drawn()
  // PL folds the list; the tabs stay, with none of them lit
  expect(now.alts.includes('Playlist|') || now.alts.includes('Now: ')).toBe(false)
  expect(now.source.includes('listkey-0') && now.alts.includes('SONGS, PLAYLISTS, SEARCH')).toBe(true)
  await deck.press('press-list')
  // nothing is sent for show, and what Music plays from is asked once for one song
  expect(sent.length).toBe(quiet)
  expect(nexts.length).toBe(1)

  await deck.drawn()
  // The songs, the search, the playlists by the eject key, and the two apps.
  expect((await deck.drawn()).alts.includes('▸ Road Trip, Now: 1. The Sign, 2. Song 2')).toBe(true)
  await deck.press('tab-search')
  expect((await deck.drawn()).alts.includes('Search')).toBe(true)
  await deck.press('press-eject')
  expect((await deck.drawn()).alts.includes('Shuffle all my songs')).toBe(true)
  await deck.press('tab-lists')
  await deck.press('tab-songs')
  expect((await deck.drawn()).alts.includes('Now: 1. The Sign')).toBe(true)
  await deck.press('press-spotify')
  now = await deck.drawn()
  expect(sent.at(-1)?.includes('"Spotify"')).toBe(true)
  await deck.press('press-apple')
  await deck.drawn()
  expect(sent.at(-1)?.includes('"Music"')).toBe(true)
  await deck.close()
})

test('with no skins in the folder, or a kept one gone, the player is its own self', async ($, on) => {
  desk(on, { 'amp-skin': 'Gone.wsz' }, [])
  const deck = await player($)
  const now = await deck.drawn()
  expect(now.source.includes('pl-tick')).toBe(true)
  expect(now.alts.includes('Skin:')).toBe(false)
  expect(now.source.includes('Skins go in Music/Winamp Skins')).toBe(true)
  expect((await deck.keys()).includes('press-skin')).toBe(false)
  await deck.close()
})

test('the own look and a skin both move on the beat: nothing runs smoothly, so nothing is drawn 60 times a second', async ($, on) => {
  desk(on)
  const deck = await player($)
  const smooth = (source: string): string[] => [...source.matchAll(/animation(?:-timing-function)?:[^;}"]*/g)].map(one => one[0]).filter(one => /\b(?:linear|ease|ease-in|ease-out|ease-in-out|cubic-bezier)\b/.test(one))
  const own = (await deck.drawn()).source
  expect(own.includes('pl-bar') && own.includes('steps(')).toBe(true)
  expect(smooth(own)).toEqual([])
  await deck.press('press-skin')
  expect(smooth((await deck.drawn()).source)).toEqual([])
  await deck.close()
})

test('the clock is right at any moment of a song, and its digits turn together', () => {
  const pack = parsePack(JSON.stringify(packOf('A.wsz')))!
  const delay = (source: string, name: string): number => Number([...source.matchAll(new RegExp(`\\.${name}\\{animation-delay:-?([\\d.]+)s`, 'g'))].at(-1)?.[1])
  // A digit strip of ten (or six) places, read the way the browser does.
  const digit = (seconds: number, each: number, places: number): number => Math.floor(seconds / each + 0.0001) % places
  let wrong = ''
  // The first seconds, some of everywhere, and closely round each moment when more than one digit turns.
  const run = (from: number, count: number, step: number): number[] => Array.from({ length: count }, (_, one) => from + one * step)
  for (const at of [...run(0, 110, 0.1), ...run(13.37, 60, 61.7), ...[60, 70, 171, 600, 1200, 3600].flatMap(turn => run(turn - 0.4, 17, 0.05))]) {
    const song = { isPlaying: true, volume: 80, isShuffled: false, id: 'a', name: 'n', artist: 'a', length: 5000, position: at, readAt: 0, bpm: 0 }
    const own = calm(playerTop('a - n', false, 0, false, song, 0))
    const skin = skinMain(pack, { playing: 'a - n', isHeld: false, isWin: false, song, now: 0, isListShown: true, isMixerShown: true })
    // It may be a beat early or late, never more.
    const good = (seen: number, most: number, wrap: number): boolean => [at - most, at, at + most].some(one => Math.floor(Math.max(0, one)) % wrap === seen)
    const ownSeen = digit(delay(own, 'pl-m'), 60, 10) * 60 + digit(delay(own, 'pl-t'), 10, 6) * 10 + digit(delay(own, 'pl-s'), 1, 10)
    const skinSeen = digit(delay(skin, 'h'), 600, 10) * 600 + digit(delay(skin, 'm'), 60, 10) * 60 + digit(delay(skin, 'k'), 10, 6) * 10 + digit(delay(skin, 's'), 1, 10)
    // The own look has one digit for the minutes, so it starts again at ten.
    if (wrong === '' && !good(ownSeen, 0.07, 600)) wrong = `own look at ${at}: ${ownSeen}`
    if (wrong === '' && !good(skinSeen, 0.04, 6000)) wrong = `skin at ${at}: ${skinSeen}`
  }
  expect(wrong).toBe('')
})

test('a slider goes where it is clicked, and a skin with a piece missing is no skin', () => {
  // The knob's middle comes to the pointer, and both ends can be reached.
  expect(skinPlace('press-volume', 0, 0)).toEqual([0, 0])
  expect(skinPlace('press-volume', 1, 0)).toEqual([1, 0])
  expect(Math.abs(skinPlace('press-seek', 0.5, 0)[0] - 0.5) < 0.01).toBe(true)
  expect(Math.abs(skinPlace('band-4', 0.3, 0.5)[1] - 0.5) < 0.01).toBe(true)
  expect([skinPlace('band-4', 0, 0)[1], skinPlace('band-4', 0, 1)[1], skinPlace('press-seek', 0, 0)[0], skinPlace('press-seek', 1, 0)[0]]).toEqual([0, 1, 0, 1])
  expect(skinPlace('press-play', 0.3, 0.6)).toEqual([0.3, 0.6])
  expect(parsePack(JSON.stringify(packOf('A.wsz')))?.name).toBe('A')
  expect(parsePack(JSON.stringify({ ...packOf('A.wsz'), slider: ['one'] }))).toBe(undefined)
  expect(parsePack(JSON.stringify({ ...packOf('A.wsz'), ink: 'red"/><script>' }))).toBe(undefined)
  expect(parsePack('not json')).toBe(undefined)
})

test('titles the skin has no letters for are written plainly, and nothing in a title can break the drawing', () => {
  expect(spelled('Café – “Déjà Vu”')?.join('')).toBe('cafe - "deja vu"')
  expect(spelled('Björk')?.join('')).toBe('björk')
  expect(spelled('東京')).toBe(undefined)
  const pack = parsePack(JSON.stringify(packOf('A.wsz')))!
  const look = { isHeld: false, isWin: false, now: 0, isListShown: true, isMixerShown: true }
  expect(skinMain(pack, { ...look, playing: '東京 <b> & "x"' }).includes('東京 &lt;b&gt; &amp; &quot;x&quot;')).toBe(true)
  expect(skinMain(pack, { ...look, playing: 'x'.repeat(5000) }).length < 30000).toBe(true)
})

test('words a skin has printed where the title goes never show through it', () => {
  const pack = parsePack(JSON.stringify(packOf('A.wsz')))!
  // The skin's blank from one end of the window (154 wide) to the other, each a pixel under the next, and behind the title.
  for (const playing of ['Some Singer - A Song Of Many Words', 'a b', '東京']) {
    const source = skinMain(pack, { playing, isHeld: false, isWin: false, now: 0, isListShown: true, isMixerShown: true })
    const strip = source.slice(source.indexOf('viewBox="0 0 154 6">'))
    const blanks = [...strip.slice(0, strip.indexOf('<g class="t">')).matchAll(/<svg x="(\d+)" width="6" height="6" viewBox="211 1 6 6"><use href="#f"\/>/g)].map(one => Number(one[1]))
    expect(blanks).toEqual(Array.from({ length: 31 }, (_, one) => one * 5))
  }
})

test('the SONGS list goes along with the song, a press on a row plays from there, and its name opens the playlist', async ($, on) => {
  const { sent, nexts, kept, plays } = desk(on, { 'amp-skin': 'Alpha.wsz' })
  plays.isShuffled = false
  const deck = await player($)
  await deck.press('press-play')
  // from one before the song that plays, eight at most, numbered as in the playlist
  const from = (at: number): string => TWELVE.slice(at, at + 8).map((_, i) => `${TWELVE[at + i] === plays.id ? 'Now: ' : ''}${at + i + 1}. ${NAMES[TWELVE[at + i]!]}`).join(', ')
  expect((await deck.drawn()).alts.includes(`▸ Road Trip, ${from(0)}`)).toBe(true)
  await deck.press('track-next-5')
  expect(sent.at(-1)?.includes(`persistent ID is "${TWELVE[5]}"`)).toBe(true)
  expect((await deck.drawn()).alts.includes(`▸ Road Trip, ${from(4)}`)).toBe(true)
  // the Deck plays the list on by itself now, so Music is not asked again
  await deck.press('press-next')
  expect(sent.at(-1)?.includes(`persistent ID is "${TWELVE[6]}"`)).toBe(true)
  expect(nexts.length).toBe(1)
  // folded: no rows to press, the tabs stay, and any of them opens it again; both are kept
  await deck.press('press-list')
  await deck.drawn()
  const keys = await deck.keys()
  expect(keys.some(one => one.startsWith('track-'))).toBe(false)
  expect(['tab-songs', 'tab-lists', 'tab-search'].every(one => keys.includes(one))).toBe(true)
  expect(kept['amp-list']).toBe('folded')
  await deck.press('tab-songs')
  expect(kept['amp-list']).toBe('open')
  expect((await deck.drawn()).alts.includes('▸ Road Trip')).toBe(true)
  await deck.press('track-open-AF449D5BB2C266F3')
  expect((await deck.drawn()).alts.includes('▶ Play all of Road Trip')).toBe(true)
  await deck.close()
})

test('a song Music tells no list of stands alone, says so, and is asked about twice at most', async ($, on) => {
  const { nexts, plays } = desk(on, { 'amp-skin': 'Alpha.wsz' })
  plays.tells = () => ''
  const deck = await player($)
  await deck.press('press-play')
  for (let i = 0; i < 4; i += 1) await deck.press('press-mixon')
  const { alts } = await deck.drawn()
  expect(alts.includes('Now: ') && alts.includes('Music does not say what comes next')).toBe(true)
  expect(nexts.length).toBe(2)
  await deck.close()
})

test('a list left folded is folded in a new thread', async ($, on) => {
  desk(on, { 'amp-skin': 'Alpha.wsz', 'amp-list': 'folded' })
  const deck = await player($)
  const { alts } = await deck.drawn()
  expect(alts.includes('SONGS, PLAYLISTS, SEARCH') && !alts.includes('Nothing is playing')).toBe(true)
  await deck.close()
})
