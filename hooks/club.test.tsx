import { expect, test } from 'claude-code/testing'
import { calm } from './calm'
import { clubOf, crewArt, crewAreas, nameAreas, namesArt } from './club'
import type { Crew, Member } from './club'
import { register } from './register'
import { setsOf } from './sets'
import { contrast, parsePack } from './skinned'
import type { SkinPack } from './skinned'

const many = (count: number, name: string): string[] => Array.from({ length: count }, (_, at) => `${name}${at}`)
type Look = { name: string; ground: string; current: string; normal: string; body: string; paper: string; ink: string; bars: string }
const LOOKS: Look[] = [
  { name: 'Night', ground: '#000000', current: '#ffffff', normal: '#a7a7a7', body: '#35343b', paper: '#0a0a0a', ink: '#cdcdcd', bars: '#af4b55' },
  { name: 'Paper', ground: '#f4d9a9', current: '#4a2c14', normal: '#a28757', body: '#bdad90', paper: '#f4d9a9', ink: '#a28757', bars: '#a28757' },
  { name: 'Blue', ground: '#1d3f85', current: '#ffffff', normal: '#ffffff', body: '#727f99', paper: '#133576', ink: '#ffffff', bars: '#274987' },
]
const packOf = (look: Look): SkinPack => {
  const pack = parsePack(JSON.stringify({
    file: `${look.name}.wsz`, name: look.name, ...Object.fromEntries(['main', 'play', 'pause', 'seek', 'digits', 'font', 'cover', 'eq', 'top', 'left', 'right', 'foot', 'knob'].map(key => [key, `${key}-piece`])),
    ink: look.ink, volume: many(28, 'v'), slider: many(28, 's'), shuffle: many(2, 'h'), eqKey: many(2, 'e'), listKey: many(2, 'l'), eqOn: many(2, 'o'), curve: many(19, '').map(() => '#112233'),
    paint: { body: look.body, paper: look.paper, bars: many(16, '').map(() => look.bars) }, colors: { normal: look.normal, current: look.current, ground: look.ground, picked: '#302a37', font: 'Arial' },
  }))
  if (pack === undefined) throw new Error('the made-up skin is not whole')
  return pack
}
const CLUBS = [undefined, ...LOOKS.map(packOf)].map(pack => clubOf(pack, '#07070f'))
const page = (k: string, name: string, count = 0, isOff = false) => ({ k, name, count, isOff })
const MEMBERS: Member[] = [
  { id: 'read', name: 'Read', to: 'word', pages: [page('word', 'Word', 2), page('onthisday', 'This Day', 1), page('inspiration', 'Quote')] },
  { id: 'today', name: 'Today', to: 'sky', pages: [page('inbox', 'Inbox'), page('calendar', 'Calendar', 0, true), page('sky', 'Sky')] },
  { id: 'look', name: 'Look', to: 'themes', pages: [page('themes', 'Themes'), page('tank', 'Tank')] },
]
const crew = (more: Partial<Crew>): Crew => ({ mood: 'busy', isPlaying: true, isWin: false, bpm: 0, ...more })

test('every scene of the club is whole in every skin, each in its own colours, with the facts in it', async () => {
  const words = new Set<string>()
  for (const { kit, paint } of CLUBS) {
    const s = setsOf(kit)
    const word = s.wordScene('perspicacious', 'adjective').source
    const sky = s.weatherScene({ temp: 57, feels: 50, word: 'Cloudy', kind: 'cloudy', isDay: true, says: 'Big gray blanket.', phase: 0.5, place: 'Chicago now' }).source
    const diner = s.dinerScene({ name: 'Quarterly planning meeting', when: 'Friday', time: '9:30 am', hour: 9, minute: 30 }).source
    const all = [word, sky, diner, s.micScene('A line to say.', 'Someone', 'Somewhere').source, s.timeScene(1944, 'Montreal', 'DEC 28', false).source, s.dinerScene(null).source,
      s.roofScene({ name: 'full moon', lit: 99, toFull: 0, toNew: 14, phase: 0.5 }).source, s.sunScene('6:50 am', '4:34 pm', '9 h 44 min').source, s.galleryScene('', '', 0).source, s.dayLeaf('Friday', '3', '9 am', 'Call', 0)]
    for (const one of all) expect(one.startsWith('<svg ') && one.endsWith('</svg>') && !/undefined|NaN/.test(one) && one.length < 131072).toBe(true)
    expect(/adjective/.test(word) && sky.includes('feels like 50°') && diner.includes('9:30 am')).toBe(true)
    // the skin's own letters where they are strong enough to be read on a sign, plain type where not; the degree sign is drawn
    expect(word.includes('href="#ft"')).toBe(paint.letters !== undefined)
    expect(/>PERSPICACIOUS<\/text>/.test(word)).toBe(paint.letters === undefined)
    expect(/>57°<\/text>/.test(sky)).toBe(paint.letters === undefined)
    words.add(word)
  }
  expect(words.size).toBe(CLUBS.length)
  expect(CLUBS.map(one => one.paint.letters !== undefined).join()).toBe('false,true,false,true')
})

test('what is written can be read in every skin, on the signs, the cards and the marked page', async () => {
  for (const { kit, paint } of CLUBS) {
    const { tone, menu } = kit
    for (const ink of [tone.ink, tone.dim, tone.head]) expect(contrast(ink, tone.card) >= 4.4).toBe(true)
    expect(contrast(menu.text, menu.tile) >= 4.4).toBe(true)
    expect(contrast(menu.nowText, menu.now) >= 4.4 && contrast(menu.now, menu.tile) >= 2.9).toBe(true)
    expect(contrast('#ffffff', kit.header ?? '') >= 4.4 && contrast(paint.bright, paint.night) >= 4.4).toBe(true)
    // the rooms are dark in every skin: the app writes its links in light ink
    expect(contrast('#ffffff', tone.card) >= 7).toBe(true)
  }
})

test('on a serious day the club is quiet: no bars, no costumes, no jokes', async () => {
  for (const { kit } of CLUBS) {
    const s = setsOf(kit)
    const [grave, light] = [s.timeScene(1908, '', 'DEC 28', true).source, s.timeScene(1989, 'Tokyo', 'DEC 28', false).source]
    expect(light.includes('Rewind to Tokyo!') && light.includes(kit.wears.pilot ?? '-')).toBe(true)
    expect(/Rewind|1908!/.test(grave) || grave.includes(kit.wears.pilot ?? '-') || grave.includes(kit.pal)).toBe(false)
    expect(['1', '9', '0', '8'].every(digit => grave.includes(`>${digit}</text>`))).toBe(true)
    expect(grave.length < light.length).toBe(true)
  }
})

test('the band shows how things stand: the sign when something waits, dancing with the music, asleep without it', async () => {
  for (const club of CLUBS) {
    const on = calm(crewArt(club, MEMBERS, 'sky', crew({})))
    const off = calm(crewArt(club, MEMBERS, 'sky', crew({ isPlaying: false })))
    const asks = calm(crewArt(club, MEMBERS, 'sky', crew({ mood: 'asks' })))
    for (const one of [on, off, asks]) {
      expect(one.startsWith('<svg ') && one.endsWith('</svg>') && !/undefined|NaN/.test(one)).toBe(true)
      expect(one.includes('prefers-reduced-motion')).toBe(true)
      // on the Deck's beat: nothing in it runs smoothly
      expect([...one.matchAll(/animation:([^;}]+)/g)].every(([, use = '']) => /steps\(|none/.test(use))).toBe(true)
    }
    expect(on.includes('class="dj"') && !off.includes('class="dj"') && off.includes('>z</text>') && !on.includes('>z</text>')).toBe(true)
    expect(asks.includes('#ffc94a') && asks.includes('>3</text>') && !on.includes('#ffc94a')).toBe(true)
    expect(on.includes('>Read (3)</text>') && on.includes('>Today</text>') && on.includes('>Look</text>')).toBe(true)
    const names = namesArt(club, MEMBERS[0]!, 'onthisday')
    expect(names.includes('>Word (2)</text>') && names.includes('>This Day (1)</text>') && names.includes('>Quote</text>')).toBe(true)
  }
  // a known tempo sets the dance: two beats of 120 a minute are one second
  const [own] = CLUBS
  expect(crewArt(own!, MEMBERS, 'sky', crew({ bpm: 120 })).includes('.dj{animation:dj 1.0000s') && crewArt(own!, MEMBERS, 'sky', crew({ bpm: 0 })).includes('.dj{animation:dj 1.0667s')).toBe(true)
})

test('the press areas follow the names, side by side, and a page that could not be built has none', async () => {
  const [three, names] = [crewAreas(MEMBERS), nameAreas(MEMBERS[1]!)]
  expect(three.map(one => one.key).join()).toBe('crew-word,crew-sky,crew-themes')
  expect(names.map(one => one.key).join()).toBe('page-inbox,page-sky')
  for (const row of [three, names]) row.reduce((edge, one) => { expect(one.x >= edge && one.x + one.wide <= 340).toBe(true); return one.x + one.wide }, 0)
})

// ---- In the Deck itself
const day = (kind: string, more: Record<string, unknown> = {}) => ({ kind, label: kind, short: `${kind} in short`, title: 't', body: 'b', links: [], footer: '', ...more })
const PANE = { plugin: 'on-deck', component: 'Pane', requestId: 'on-deck-daily', surface: 'desktop', props: { title: 'The Deck', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} } } as const
test('in DECKAMP the band opens every page, and each is staged in the club', async ($, on) => {
  const state: Record<string, unknown> = { slots: [day('word', { entry: { word: 'tenebrous', part: 'adjective', meaning: 'Dark.', origin: '', use: '' } }), day('inspiration', { quote: { text: 'A line.', who: 'A', source: 's' } })], paneKind: 'word', themeNow: 'deckamp', slotIndex: 0, bakeRev: 0 }
  const ran: string[] = []
  const all = { list: ['inbox', 'deckamp', 'vegas'].map(name => ({ name, description: '' })) }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('fs.read', (_, e) => ({ value: String(e.path).endsWith('.json') ? '{"deckamp":"#0e0e1a"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>' }) as never)
  on('fs.list', () => ({ value: [] }) as never)
  on('env.get', () => ({ value: '/home/someone' }) as never)
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 29, 18) }) as never)
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('process.run', () => ({ value: { stdout: '', stderr: '', exitCode: 0 } }) as never)
  on('command.list', () => ({ value: all.list }) as never)
  on('command.run', (_, e) => {
    ran.push(`${e.command} ${e.args}`.trim())
    return { text: '' }
  })
  const see = async () => {
    const ui: any = await $.ui.mount(PANE)
    const pictures = ((await ui.findAll({ type: 'Svg' })) as any[]).map(one => ({ alt: String(one.props.alt), source: String(one.props.source) }))
    const keys = ((await ui.findAll({ type: 'Client' })) as any[]).map(one => String(one.key ?? one.props.key))
    return { ui, pictures, keys }
  }
  const press = async (key: string) => {
    const { ui } = await see()
    await ui.resize({ columns: 10, rows: 10, in: key })
    await ui.pointer({ type: 'down', x: 4, y: 4, button: 'left', in: key })
    await ui.unmount()
  }
  let now = await see()
  expect(now.pictures.some(one => one.alt.startsWith('The band.')) && now.keys.includes('press-play') && now.keys.includes('tab-songs') && !now.keys.includes('track-word')).toBe(true)
  // staged, and in the club's own dress
  const word = now.pictures.find(one => one.alt.startsWith('Word of the day'))
  expect(word?.source.includes(clubOf(undefined, '#07070f').kit.wears.painter ?? '-')).toBe(true)
  // the calendar and the rest could not be built today, so they take no press
  expect(now.keys.includes('page-inspiration') && !now.keys.includes('page-calendar')).toBe(true)
  await now.ui.unmount()
  for (const [key, kind, scene] of [['page-inspiration', 'inspiration', '“A line.”'], ['page-word', 'word', 'Word of the day'], ['crew-themes', 'themes', 'The gallery'], ['page-scene', 'scene', '']] as const) {
    await press(key)
    expect(state.paneKind).toBe(kind)
    now = await see()
    expect(now.pictures.some(one => one.alt.startsWith('The band.')) && now.keys.includes('press-play')).toBe(true)
    expect(now.pictures.some(one => one.alt.includes(scene))).toBe(true)
    await now.ui.unmount()
  }
  expect(ran.length).toBe(0)
})
