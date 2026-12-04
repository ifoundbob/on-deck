import { expect, test } from 'claude-code/testing'

const SLOT = { kind: 'inspiration', label: 'Inspiration', short: 's', title: 't', body: 'b', links: [], footer: '' }
const PANE = {
  plugin: 'on-deck', component: 'Pane', requestId: 'on-deck-daily', surface: 'desktop',
  props: { title: 'The Deck', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

test('the Themes page lists what is loaded, and a click runs its command', async ($, on) => {
  const state: Record<string, unknown> = { slots: [SLOT], paneKind: 'themes', themeNow: 'code-rain' }
  const ran: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('command.list', () => ({ value: ['custom-theme'].map(name => ({ name, description: '' })) as never }))
  on('command.run', { command: 'custom-theme' }, (_, e) => {
    ran.push(`${e.command} ${e.args}`.trim())
    return { value: { text: '' } } as never
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('theme.set', (_, e) => {
    ran.push(e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : '')
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })

  const ui = await $.ui.mount(PANE)
  expect((await ui.findAll({ type: 'Svg' })).length >= 4).toBe(true)
  expect((await ui.find({ type: 'Markdown', text: '✓ Code Rain' })) !== undefined).toBe(true)

  await ui.press({ key: 'theme-link-googie', link: { href: 'https://deck.local/theme/googie' } })
  expect(ran.join(' | ')).toBe('custom-theme off | googie')
  await ui.unmount()
})

test('a theme puts its scene under the page, and no theme leaves the page alone', async ($, on) => {
  const state: Record<string, unknown> = { slots: [SLOT], paneKind: '', themeNow: 'googie' }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('.json') ? '{"googie":"#d7e4e0"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><desc>art</desc></svg>' }) as never)
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  const ui = await $.ui.mount(PANE)
  const art = (await ui.findAll({ type: 'Svg' })).filter(one => String(one.props.source).includes('<desc>art'))
  expect(art.length).toBe(1)
  // The scene must not be absolute: the desktop would paint it over the menu.
  expect((await ui.findAll({ type: 'Box' })).some(one => one.props.position === 'absolute')).toBe(false)
  await ui.press({ key: 'tabs-themes', link: { href: 'https://deck.local/tab/scene' } })
  await ui.unmount()
  expect(state.paneKind).toBe('scene')
  const bare = await $.ui.mount(PANE)
  expect((await bare.findAll({ type: 'Markdown' })).length).toBe(3)
  await bare.unmount()
  state.themeNow = ''
  const plain = await $.ui.mount(PANE)
  expect((await plain.findAll({ type: 'Svg' })).some(one => String(one.props.source).includes('<desc>art'))).toBe(false)
  await plain.unmount()
})

test('with the BOBAMP theme the Deck is the player, and its buttons run the Music app', async ($, on) => {
  const word = { ...SLOT, kind: 'word', label: 'Word of the Day', short: 'petrichor' }
  const state: Record<string, unknown> = { slots: [SLOT, word], paneKind: 'inspiration', themeNow: 'bobamp', slotIndex: 0, bakeRev: 0 }
  const sent: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('.json') ? '{"bobamp":"#0e0e1a"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>' }) as never)
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('process.run', (_, e) => {
    const script = String(e.argv[2])
    sent.push(script)
    const A = 'AF449D5BB2C266F3'
    const B = 'C1479E48DA8D8D92'
    const stdout = script.includes('search library') ? `${A}\n${B}\nWilcox Song\nFound Song\nMy Wilcox\nWilco\nOne\nTwo\n`
      : script.includes('of tracks 1 thru') ? `${A}\n${B}\nFirst\nThe Sign\nSomeone\nAce of Base\n`
      : script.includes('folder playlists') ? `1\t${B}\t-\tBy Year\n2\t${B}\t-\tBy Year\n2\t${A}\t${B}\tRoad Trip\n`
      : `playing\n60\nfalse\n12.5\n188.9\n${B}\nThe Sign\nAce of Base\n`
    return { value: { stdout, stderr: '', exitCode: 0 } } as never
  })
  on('mcp.call', (_, e) => {
    const text = JSON.stringify({ entities: [{ uri: 'spotify:track:4wd09wCccmxUB7XVJp0RNn', name: 'Jesus, Etc.', creators: [{ name: 'Wilco' }], display: { type_label: 'Song' } }] })
    return { value: { content: [{ type: 'text', text }], isError: false } } as never
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  let ui = await $.ui.mount(PANE)
  const press = async (key: string) => ui.pointer({ type: 'down', x: 0, y: 0, button: 'left', in: key })
  // The mocked state redraws nothing, so the pane is drawn afresh.
  const drawn = async () => {
    await ui.unmount()
    ui = await $.ui.mount(PANE)
    return (await ui.findAll({ type: 'Svg' })).map(one => String(one.props.alt)).join('|')
  }
  await press('track-word')
  expect(state.paneKind).toBe('word')
  expect(sent.length).toBe(0)
  await press('press-play')
  expect(sent[0]?.includes('shuffle enabled to true')).toBe(true)
  expect((await drawn()).includes('Ace of Base - The Sign')).toBe(true)
  await press('tab-lists')
  expect((await drawn()).includes('2. ▸ By Year')).toBe(true)
  await press('track-open-C1479E48DA8D8D92')
  expect((await drawn()).includes('1. ◀ All playlists, 2. Road Trip')).toBe(true)
  await press('track-open-AF449D5BB2C266F3')
  expect((await drawn()).includes('1. ◀ By Year, 2. ▶ Play all of Road Trip, 3. First, 4. The Sign')).toBe(true)
  await press('track-song-AF449D5BB2C266F3')
  expect(sent.at(-1)?.includes('persistent ID is "AF449D5BB2C266F3"')).toBe(true)
  // With songs lined up, Next plays the one after it.
  await press('press-next')
  expect(sent.at(-1)?.includes('persistent ID is "C1479E48DA8D8D92"')).toBe(true)
  // The equalizer is for show: nothing is sent.
  const before = sent.length
  await press('band-3')
  await press('press-presets')
  expect(sent.length).toBe(before)
  expect((await drawn()).includes('Equalizer, on')).toBe(true)
  await press('tab-search')
  await drawn()
  await ui.input({ key: 'music-search', text: 'wilco' })
  expect((await drawn()).includes('1. ▶ Play all 2, 2. Found Song, 3. Wilcox Song')).toBe(true)
  expect(state.paneKind).toBe('word')
  // Spotify: the connector finds, and the Spotify app plays.
  await press('press-spotify')
  await drawn()
  await ui.input({ key: 'music-search', text: 'wilco' })
  expect((await drawn()).includes('1. Jesus, Etc.')).toBe(true)
  await press('track-song-spotify:track:4wd09wCccmxUB7XVJp0RNn')
  expect(sent.at(-1)?.includes('play track "spotify:track:4wd09wCccmxUB7XVJp0RNn"')).toBe(true)
  await press('tab-deck')
  expect((await drawn()).includes('Word of the Day')).toBe(true)
  await ui.press({ key: 'tabs-kind', link: { href: 'https://deck.local/menu' } })
  await ui.unmount()
  const plain = await $.ui.mount(PANE)
  expect((await plain.findAll({ type: 'Client' })).length).toBe(0)
  await plain.unmount()
})

// What a new person sees: no city set, a calendar or none, and the themes of their own.
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const
const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const
const FEED = JSON.stringify({ events: [1999, 1850, 1492].map(year => ({ year, text: `Something in ${year}`, pages: [{ content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/X' } } }] })) })
const EVENTS = {
  events: [
    { status: 'confirmed', summary: 'Coffee with Sam', location: 'Corner cafe', start: { dateTime: '2030-05-06T10:00:00-07:00' }, end: { dateTime: '2030-05-06T10:30:00-07:00' } },
    { status: 'confirmed', summary: 'Conference', start: { date: '2030-05-07' }, end: { date: '2030-05-08' } },
    { status: 'cancelled', summary: 'Gone', start: { date: '2030-05-07' } },
  ],
}
for (const hasCalendar of [true, false]) {
  test(`a first start, ${hasCalendar ? 'with' : 'without'} a calendar`, async ($, on) => {
    const state: Record<string, unknown> = {}
    const stored: Record<string, unknown> = {}
    const scenes: string[] = []
    on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
    on('state.set', (_, e) => {
      state[e.key] = e.value
      return { value: { isSet: true, version: 2 } }
    })
    on('store.get', (_, e) => ({ value: stored[e.key] }))
    on('store.set', (_, e) => {
      stored[e.key] = e.value
      return { value: undefined }
    })
    on('fs.read', (_, e) => ({ value: e.path.endsWith('words.json') ? '[{"word":"sonder","part":"noun","meaning":"m","origin":"o","use":"u"}]' : '[{"text":"t","who":"w","source":"s"}]' }) as never)
    on('command.register', (_, e) => ({ value: { command: e.name } }))
    on('command.list', () => ({ value: [] }))
    on('clock.after', () => new Promise<never>(() => {}))
    on('clock.every', () => ({ value: undefined }) as never)
    on('ui.panes', () => ({ value: [] }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('turn.complete', () => ({ text: '' }) as never)
    on('tool.list', () => ({ value: hasCalendar ? [{ name: 'mcp__calendar__list_events' }] : [] }) as never)
    on('mcp.call', () => ({ value: { content: [{ type: 'text', text: JSON.stringify(EVENTS) }], isError: false } }) as never)
    on('process.run', (_, e) => ({ value: { stdout: e.argv.some(one => one.includes('wikimedia')) ? FEED : '{"results":[{"name":"Chicago","admin1":"Illinois","latitude":41.85,"longitude":-87.65}]}', stderr: '', exitCode: 0 } }) as never)
    on('theme.set', (_, e) => {
      scenes.push(e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : '')
      return { value: { isDrawn: true, requestId: 'backdrop' } }
    })

    await $.session.start(START)
    const slots = state.slots as { kind: string; short: string; agenda?: { events: { title: string }[] } }[]
    expect(slots.map(one => one.kind).join(' ')).toBe('onthisday word inspiration calendar sky')
    expect(slots[3]?.agenda?.events.map(one => one.title).join('|')).toBe(hasCalendar ? 'Coffee with Sam|Conference' : undefined)
    expect(scenes.length).toBe(0)

    for (const kind of ['onthisday', 'calendar', 'sky', 'word', 'inspiration']) {
      state.paneKind = kind
      const ui = await $.ui.mount(PANE)
      const drawn = await ui.findAll({ type: 'Svg' })
      expect(drawn.length).toBe(kind === 'calendar' && !hasCalendar ? 1 : 2)
      await ui.unmount()
    }

    await $.command.run({ ...RUN, command: 'deck', args: 'home Chicago' })
    expect((stored.home as { name: string }).name).toBe('Chicago')
    expect((state.slots as { short: string }[])[4]?.short.includes('sunset')).toBe(true)

    await $.command.run({ ...RUN, command: 'bobamp', args: '' })
    expect(state.themeNow).toBe('bobamp')
    await $.turn.complete({ answer: 'It works.\n\n🎰 Jackpot: The Deck is shared', isAborted: false } as never)
    expect(scenes.join(' ')).toBe('bobamp bobamp-jackpot')
    expect(state.win).toBe('The Deck is shared')
  })
}

for (const scene of ['bobamp', 'bobamp-jackpot', 'googie', 'code-rain', 'code-rain-red']) {
  test(`${scene} is drawn`, async $ => {
    const ui = await $.ui.mount({
      plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop',
      props: { plugin: 'on-deck', scene, glass: false },
    })
    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  })
}
