import { expect, mock, test } from 'claude-code/testing'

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
  await ui.press({ key: 'go-look' })
  await ui.unmount()
  expect(state.paneKind).toBe('themes')
  const looks = await $.ui.mount(PANE)
  await looks.press({ key: 'page-scene' })
  await looks.unmount()
  expect(state.paneKind).toBe('scene')
  const bare = await $.ui.mount(PANE)
  // nothing but the menu: two groups (one quotation is all that is loaded), and the two pages of this one
  expect((await bare.findAll({ type: 'Button' })).length).toBe(4)
  expect((await bare.findAll({ type: 'Markdown' })).length).toBe(0)
  await bare.unmount()
  state.themeNow = ''
  const plain = await $.ui.mount(PANE)
  expect((await plain.findAll({ type: 'Svg' })).some(one => String(one.props.source).includes('<desc>art'))).toBe(false)
  await plain.unmount()
})

test('with the DECKAMP theme the Deck is the player, and its buttons run the Music app', async ($, on) => {
  const word = { ...SLOT, kind: 'word', label: 'Word of the Day', short: 'petrichor' }
  const state: Record<string, unknown> = { slots: [SLOT, word], paneKind: 'inspiration', themeNow: 'deckamp', slotIndex: 0, bakeRev: 0 }
  const sent: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('.json') ? '{"deckamp":"#0e0e1a"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>' }) as never)
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('process.run', (_, e) => {
    // what tells of the song goes through the shell, with the time in front of what the app says
    const isLook = e.argv[0] === '/bin/sh'
    const script = String(isLook ? e.argv[5] : e.argv[2])
    sent.push(script)
    const A = 'AF449D5BB2C266F3'
    const B = 'C1479E48DA8D8D92'
    const stdout = script.includes('search library') ? `${A}\n${B}\nWilcox Song\nFound Song\nMy Wilcox\nWilco\nOne\nTwo\n`
      : script.includes('of tracks 1 thru') ? `${A}\n${B}\nFirst\nThe Sign\nSomeone\nAce of Base\n`
      : script.includes('folder playlists') ? `1\t${B}\t-\tBy Year\n2\t${B}\t-\tBy Year\n2\t${A}\t${B}\tRoad Trip\n`
      : `playing\n60\nfalse\n12.5\n188.9\n${B}\nThe Sign\nAce of Base\n`
    return { value: { stdout: (isLook ? `${Date.now() / 1000}\n` : '') + stdout, stderr: '', exitCode: 0 } } as never
  })
  on('env.get', () => ({ value: '/home/someone' }) as never)
  on('fs.list', () => ({ value: [] }) as never)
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
  await press('page-word')
  expect(state.paneKind).toBe('word')
  const looks = sent.length
  await press('press-play')
  expect(sent.slice(looks).some(one => one.includes('shuffle enabled to true'))).toBe(true)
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
  // the band keeps the Deck's own pages at hand all the while
  expect((await drawn()).includes('Read: Word; Quote')).toBe(true)
  await ui.unmount()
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
    on('http.fetch', (_, e) => ({ value: { status: 200, ok: true, headers: {}, text: e.url.includes('wikimedia') ? FEED : '{"results":[{"name":"Chicago","admin1":"Illinois","latitude":41.85,"longitude":-87.65}]}' } }))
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
      // the menu: three groups, and the two or three pages of the one this page is in
      const menu = 3 + (kind === 'calendar' || kind === 'sky' ? 2 : 3)
      expect((await ui.findAll({ type: 'Button' })).length >= menu).toBe(true)
      // then the page's scene; the calendar adds a leaf for each day, or has no scene when there is none
      expect(drawn.length - menu).toBe(kind !== 'calendar' ? 1 : hasCalendar ? 3 : 0)
      await ui.unmount()
    }

    await $.command.run({ ...RUN, command: 'deck', args: 'home Chicago' })
    expect((stored.home as { name: string }).name).toBe('Chicago')
    expect((state.slots as { short: string }[])[4]?.short.includes('sunset')).toBe(true)

    await $.command.run({ ...RUN, command: 'deckamp', args: '' })
    expect(state.themeNow).toBe('deckamp')
    await $.turn.complete({ answer: 'It works.\n\n🎰 Jackpot: The Deck is shared', isAborted: false } as never)
    // the ribbons play the win themselves: the theme is not set again
    expect(scenes.join(' ')).toBe('deckamp')
    expect((state.won as { what: string }).what).toBe('The Deck is shared')
  })
}

for (const scene of ['deckamp', 'googie', 'frozen', 'code-rain']) {
  test(`${scene} is drawn`, async $ => {
    const ui = await $.ui.mount({
      plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop',
      props: { plugin: 'on-deck', scene, glass: false },
    })
    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  })
}

test('Vegas holds an hour, sets the Sphere, and sets off its own fireworks', async ($, on) => {
  const state: Record<string, unknown> = {}
  const stored: Record<string, unknown> = {}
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
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  const RUN_V = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

  await $.command.run({ ...RUN_V, command: 'vegas', args: '' } as never)
  expect(stored.look).toBe('vegas')
  await $.command.run({ ...RUN_V, command: 'vegas', args: 'night' } as never)
  expect(stored['vegas-hour']).toBe('night')
  expect(state.vegasHour).toBe('night')
  await $.command.run({ ...RUN_V, command: 'vegas', args: 'sphere emoji' } as never)
  expect(state.sphere).toBe('emoji')
  await $.command.run({ ...RUN_V, command: 'vegas', args: 'fireworks' } as never)
  expect(typeof state.party === 'number' && state.party > 0).toBe(true)
  await $.command.run({ ...RUN_V, command: 'vegas', args: 'auto' } as never)
  expect(state.vegasHour).toBe('auto')
})

test('the Frozen Lake holds an hour, turns its toy off, and Googie sets off fireworks', async ($, on) => {
  const state: Record<string, unknown> = {}
  const stored: Record<string, unknown> = {}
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
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

  await $.command.run({ ...RUN, command: 'frozen', args: '' } as never)
  expect(stored.look).toBe('frozen')
  await $.command.run({ ...RUN, command: 'frozen', args: 'dawn' } as never)
  expect(state.lakeAt).toBe(7.3)
  await $.command.run({ ...RUN, command: 'frozen', args: 'toy off' } as never)
  expect((state.toys as { lake: boolean }).lake).toBe(false)
  await $.command.run({ ...RUN, command: 'frozen', args: 'auto' } as never)
  expect(state.lakeAt).toBe(-1)
  await $.command.run({ ...RUN, command: 'googie', args: '' } as never)
  expect(stored.look).toBe('googie')
  await $.command.run({ ...RUN, command: 'googie', args: 'fireworks' } as never)
  expect(typeof state.party === 'number' && state.party > 0).toBe(true)
})

test('Code Rain takes a colour, a pace and a toy, and sets off fireworks made of code', async ($, on) => {
  const state: Record<string, unknown> = {}
  const stored: Record<string, unknown> = { look: 'code-rain-red' }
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
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

  await $.command.run({ ...RUN, command: 'code-rain', args: 'amber' } as never)
  expect(stored.look).toBe('code-rain')
  expect((state.rain as { ink: string }).ink).toBe('amber')
  await $.command.run({ ...RUN, command: 'code-rain', args: 'calm' } as never)
  expect((state.rain as { pace: string }).pace).toBe('calm')
  await $.command.run({ ...RUN, command: 'code-rain', args: 'toy off' } as never)
  expect((state.rain as { toy: boolean }).toy).toBe(false)
  await $.command.run({ ...RUN, command: 'code-rain', args: 'fireworks' } as never)
  expect(typeof state.party === 'number' && state.party > 0).toBe(true)
})

test('the Pâtisserie goes on with its styles, keeps its settings, and throws sprinkles on a win', async ($, on) => {
  const state: Record<string, unknown> = {}
  const stored: Record<string, unknown> = {}
  const sets: any[] = []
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
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  const logs: string[] = []
  on('ui.log', (_, e) => {
    logs.push(String((e as any).message ?? JSON.stringify(e)))
    return { value: undefined } as never
  })
  on('turn.complete', () => ({ text: '' }) as never)
  on('clock.after', () => new Promise<never>(() => {}))
  on('theme.set', (_, e) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

  await $.command.run({ ...RUN, command: 'patisserie', args: '' } as never)
  expect(stored.look).toBe('patisserie')
  const look = sets[sets.length - 1]
  expect(look.backdrop.scene).toBe('patisserie')
  expect(look.overrideColorScheme).toBe('light')
  // the message styles, where the app takes them; a build that doesn't gets the colours and the shop, and a note in the log
  expect(look.style === undefined ? logs.length > 0 : look.style.AssistantMessage.radius === 18).toBe(true)
  await $.command.run({ ...RUN, command: 'patisserie', args: 'night' } as never)
  await $.command.run({ ...RUN, command: 'patisserie', args: 'sprinkles lively' } as never)
  await $.command.run({ ...RUN, command: 'patisserie', args: 'belt off' } as never)
  expect(state.pastryPrefs).toEqual({ fall: 'lively', hour: 'night', belt: 'off' })
  expect(JSON.parse(String(stored['patisserie-prefs']))).toEqual({ fall: 'lively', hour: 'night', belt: 'off' })

  const shop = await $.ui.mount({ plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'patisserie', glass: false } } as never)
  const drawn = (await shop.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
  await shop.unmount()
  expect(drawn.includes('.pt-dim{opacity:.45}')).toBe(true)

  // a finished piece of work: sprinkles over the shop, where other themes have fireworks
  expect(state.pastryParty === undefined || state.pastryParty === 0).toBe(true)
  await $.turn.complete({ answer: '🎰 Jackpot: the shop is open' } as never)
  expect(typeof state.pastryParty === 'number' && state.pastryParty > 0).toBe(true)
  expect(stored.look).toBe('patisserie')
})

test('the Reef Tank goes on, answers the session, keeps its light, and has its own Tank page', async ($, on) => {
  const state: Record<string, unknown> = { slots: [SLOT] }
  const stored: Record<string, unknown> = {}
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
  on('fs.read', (_, e) => ({ value: e.path.endsWith('.json') ? '{"reef":"#0c2734"}' : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><desc>${e.path.split('/').pop()}</desc></svg>` }) as never)
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }) as never)
  on('turn.complete', () => ({ text: '' }) as never)
  on('clock.after', () => new Promise<never>(() => {}))
  let scene = ''
  on('theme.set', (_, e) => {
    scene = e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : ''
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  const run = (args: string) => $.command.run({ origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 }, command: 'reef', args } as never)
  const knobs = async (): Promise<Record<string, number>> => {
    const tank = await $.ui.mount({ plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'reef', glass: false } } as never)
    const values = ((await tank.find({ type: 'Shader' } as never)) as any).props.values
    const still = (await tank.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
    await tank.unmount()
    expect(still.length > 100_000 && still.length < 131_072).toBe(true)
    expect(/<image|href=/.test(still)).toBe(false)
    return values
  }

  await run('')
  expect(stored.look).toBe('reef')
  expect(scene).toBe('reef')
  await run('night')
  await run('tap off')
  expect(JSON.parse(String(stored['reef-prefs']))).toEqual({ light: 'night', tap: false })
  let k = await knobs()
  expect(Math.abs((k.day ?? 0) - 22 / 24) < 0.001).toBe(true)
  expect([k.tap, k.feed, k.busy, k.wait]).toEqual([0, 0, 0, 0])

  // Claude works, a helper joins and leaves, then the next word is the person's
  await $.turn.start({ turnId: 't1' } as never)
  await $.turn.start({ turnId: 't2', agentId: 'a1' } as never)
  k = await knobs()
  expect([k.busy, k.helpers]).toEqual([1, 1])
  await $.turn.complete({ turnId: 't2', answer: 'done', agentId: 'a1' } as never)
  await $.turn.complete({ answer: 'done' } as never)
  k = await knobs()
  expect([k.busy, k.helpers, k.wait, k.feed]).toEqual([0, 0, 1, 0])
  // a win is dinner time, where other themes have fireworks
  await $.turn.complete({ answer: '🎰 Jackpot: the tank is full' } as never)
  expect((await knobs()).feed).toBe(1)

  // the Deck is the cabinet, and the Tank page is there only while the tank is up
  state.themeNow = 'reef'
  state.paneKind = 'tank'
  const pane = await $.ui.mount(PANE)
  const art = (await pane.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
  expect(art.includes('reef.svg') && art.includes('reef-head.svg') && art.includes('in the tank')).toBe(true)
  await pane.press({ key: 'tank-light' })
  await pane.unmount()
  expect((state.reefPrefs as { light: string }).light).toBe('clock')
  state.themeNow = ''
  const plain = await $.ui.mount(PANE)
  expect((await plain.findAll({ type: 'Svg' })).some(one => String(one.props.source).includes('in the tank'))).toBe(false)
  await plain.unmount()
})

test('the Themes page opens the settings of the theme that is on, and each setting runs its theme straight', async ($, on) => {
  const state: Record<string, unknown> = { slots: [SLOT], paneKind: 'themes', themeNow: 'paper' }
  const stored: Record<string, unknown> = {}
  const viaCommand: string[] = []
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
  on('command.list', () => ({ value: [] }))
  // the app may not answer a command the Deck runs on itself: the settings must not need it
  on('command.run', (_, e) => {
    viaCommand.push(e.command)
    return { value: { text: '' } } as never
  })
  on('ui.panes', () => ({ value: [] }))
  on('ui.log', () => ({ value: undefined }) as never)
  on('clock.after', () => new Promise<never>(() => {}))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '{}', stderr: '' } }) as never)
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: '{}' } }))

  let ui = await $.ui.mount(PANE)
  const has = async (key: string): Promise<boolean> => (await ui.findAll({ type: 'Markdown' })).some((m: any) => m.key === key)
  const notes = async (): Promise<string> => (await ui.findAll({ type: 'Text' })).map((t: any) => String(t.props.children ?? '')).join(' | ')
  // a press redraws the page on its next draw: mount it again to look
  const again = async (): Promise<void> => {
    await Promise.resolve()
    await ui.unmount()
    ui = await $.ui.mount(PANE)
  }
  expect(await has('deck-update')).toBe(true)
  await ui.press({ key: 'theme-admin', link: { href: 'https://deck.local/theme/admin' } })
  await again()
  expect(await has('set-row-Ink')).toBe(true)
  await ui.press({ key: 'set-row-Ink', link: { href: 'https://deck.local/set/paper/blue' } })
  await again()
  expect((state.paperPrefs as { ink: string }).ink).toBe('blue')
  await ui.press({ key: 'set-row-Strip', link: { href: 'https://deck.local/set/paper/strip%20off' } })
  await again()
  expect((state.paperPrefs as { band: string }).band).toBe('off')

  // one setting of every theme, each answered by the theme itself
  for (const [id, row, args] of [['vegas', 'Time', 'night'], ['googie', 'Toy', 'toy off'], ['frozen', 'Time', 'dusk'], ['code-rain', 'Colour', 'red'], ['deckamp', 'Skin', 'sunset'], ['antfarm', 'Time', 'dawn'], ['cutline', 'Toy', 'toy on'], ['reef', 'Light', 'night'], ['patisserie', 'Belt', 'belt off'], ['borealis', 'Colour', 'pink'], ['hearth', 'Style', 'remix'], ['semi', 'Colour', 'cyan'], ['sparkle', 'Style', 'remix']] as const) {
    state.themeNow = id
    await again()
    await ui.press({ key: `set-row-${row}`, link: { href: `https://deck.local/set/${id}/${encodeURIComponent(args)}` } })
    await again()
    expect(await notes()).not.toContain('could not be applied')
  }
  expect((state.rain as { ink: string }).ink).toBe('red')
  expect(viaCommand.join(' ')).toBe('')
  await ui.press({ key: 'theme-back', link: { href: 'https://deck.local/theme/back' } })
  await again()
  expect(await has('set-row-Ink')).toBe(false)
  await ui.unmount()
})

test('a command another plugin already holds is refused alone, and the rest still register', async ($, on) => {
  const registered: string[] = []
  const logged: string[] = []
  on('command.register', (_, e) => {
    if (e.name === 'deck') throw new Error('"/deck" refused: the plugin deck registered it already')
    registered.push(e.name)
    return { value: undefined } as never
  })
  on('ui.log', (_, e) => {
    logged.push(JSON.stringify(e))
    return { value: undefined } as never
  })
  on('state.get', () => ({ value: { value: undefined, version: 0 } }))
  on('state.set', () => ({ value: { isSet: true, version: 1 } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('clock.every', () => ({ value: undefined }) as never)
  on('clock.after', () => new Promise<never>(() => {}))
  on('fs.read', () => ({ value: '[]' }) as never)
  on('turn.complete', () => ({ text: '' }) as never)
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '{}', stderr: '' } }) as never)
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: '{}' } }))
  on('mcp.call', () => ({ value: undefined }) as never)
  on('tool.list', () => ({ value: [] }) as never)

  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start(START)
  expect(registered.includes('code-rain')).toBe(true)
  expect(registered.includes('paper')).toBe(true)
  expect(logged.some(line => line.includes('/deck was not registered'))).toBe(true)
})

// A command whose work outlasted the app's wait came back "no hook answered", its reply
// showing up one command late. A command answers within a moment, and its work still finishes.
test('a theme command answers at once, even while its setting is slow to save', async ($, on) => {
  const clock = mock.clock(on)
  const state: Record<string, unknown> = {}
  const shown: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  const stored: Record<string, unknown> = {}
  on('store.get', (_, e) => ({ value: stored[e.key] }))
  on('store.set', async (_, e) => {
    stored[e.key] = e.value
    await clock.sleep(5000)
    return { value: undefined }
  })
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('theme.set', (_, e) => {
    shown.push(e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : '')
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })

  for (const [command, args, scene] of [['paper', 'blue', 'paper'], ['aurora', 'pink', 'borealis'], ['code-rain', 'cyan', 'code-rain']] as const) {
    let reply: unknown
    void $.command.run({ ...RUN, command, args } as never).then(r => {
      reply = r
    })
    await clock.advance(300)
    expect(JSON.stringify(reply ?? null)).toContain('done in a moment')
    await clock.advance(20_000)
    expect(shown[shown.length - 1]).toBe(scene)
  }
  expect((state.paperPrefs as { ink: string }).ink).toBe('blue')
  expect(state.auroraColor).toBe('pink')
})

test('the remixes put on their scenes, each in its style and colour', async ($, on) => {
  const state: Record<string, unknown> = {}
  const stored: Record<string, unknown> = {}
  const sets: any[] = []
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
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('theme.set', (_, e) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  await $.command.run({ ...RUN, command: 'aurora', args: 'remix' } as never)
  expect(sets[sets.length - 1].backdrop.scene).toBe('borealis')
  expect(state.auroraStyle).toBe('scenic')
  await $.command.run({ ...RUN, command: 'ember', args: 'cyan' } as never)
  expect(sets[sets.length - 1].backdrop.scene).toBe('hearth')
  expect(stored['ember-color']).toBe('cyan')
  await $.command.run({ ...RUN, command: 'semicolony', args: 'violet' } as never)
  expect(sets[sets.length - 1].overrideColorScheme).toBe('light')
  await $.command.run({ ...RUN, command: 'sparkle', args: '' } as never)
  expect(sets[sets.length - 1].backdrop.scene).toBe('sparkle')
  expect(stored.look).toBe('sparkle')
})

// A computer where the app takes a theme and nothing draws it: the Themes page says so, with the app's own reason.
test('the Themes page shows why nothing draws a theme that was picked', async ($, on) => {
  const state: Record<string, unknown> = { slots: [SLOT], paneKind: 'themes', themeNow: '' }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('command.list', () => ({ value: [] }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('theme.set', () => ({ value: { isDrawn: false, reason: 'no client draws backdrops' } }))

  let ui = await $.ui.mount(PANE)
  await ui.press({ key: 'theme-link-googie', link: { href: 'https://deck.local/theme/googie' } })
  await ui.unmount()
  ui = await $.ui.mount(PANE)
  expect(await ui.find({ type: 'Text', text: /is on, but nothing draws it yet: no client draws backdrops/ })).toBeDefined()
  await ui.unmount()
})

// /deck diag: the versions and the system, then what the app answers for a plain ground and for a scene.
test('/deck diag reports the system and what the app answers for each kind of backdrop', async ($, on) => {
  const set: string[] = []
  let cleared = 0
  on('state.get', () => ({ value: { value: undefined, version: 0 } }))
  on('state.set', () => ({ value: { isSet: true, version: 1 } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('ui.log', () => ({ value: undefined }) as never)
  on('clock.after', () => new Promise<never>(() => {}))
  on('fs.read', () => ({ value: '{"version":"9.9.9"}' }) as never)
  on('session.info', () => ({ value: { transcriptPath: '', platform: 'windows' } }) as never)
  on('session.version', () => ({ value: { version: '2.1.300' } }))
  on('theme.set', (_, e) => {
    const isScene = e.backdrop !== undefined && 'scene' in e.backdrop
    set.push(isScene ? 'scene' : 'ground')
    return { value: isScene ? { isDrawn: false, reason: 'no client draws scenes' } : { isDrawn: true, requestId: 'theme' } }
  })
  on('theme.clear', () => {
    cleared += 1
    return { value: { isDrawn: false, reason: 'cleared' } }
  })

  const reply = JSON.stringify(await $.command.run({ ...RUN, command: 'deck', args: 'diag' } as never))
  expect(reply).toContain('On Deck: 9.9.9')
  expect(reply).toContain('Claude Code: 2.1.300')
  expect(reply).toContain('System: windows')
  expect(reply).toContain('1. A plain gradient, no scene: the app says it is drawn')
  expect(reply).toContain('not drawn: no client draws scenes')
  expect(set.join(',')).toBe('ground,scene')
  expect(cleared).toBe(1)
})

// Off a Mac there is no Music app to drive: nothing is spawned, and the player says so.
test('off a Mac the player spawns nothing and says its buttons need a Mac', async ($, on) => {
  const state: Record<string, unknown> = { slots: [SLOT], paneKind: 'inspiration', themeNow: 'deckamp', slotIndex: 0, bakeRev: 0 }
  let spawned = 0
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('fs.read', (_, e) => ({ value: e.path.endsWith('.json') ? '{"deckamp":"#0e0e1a"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>' }) as never)
  on('session.info', () => ({ value: { transcriptPath: '', platform: 'windows' } }) as never)
  on('env.get', () => ({ value: undefined }) as never)
  on('process.run', () => {
    spawned += 1
    return { value: { stdout: '', stderr: '', exitCode: 1 } } as never
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  let ui = await $.ui.mount(PANE)
  await ui.pointer({ type: 'down', x: 0, y: 0, button: 'left', in: 'press-play' })
  await ui.unmount()
  ui = await $.ui.mount(PANE)
  expect(spawned).toBe(0)
  expect(await ui.find({ type: 'Text', text: /buttons need a Mac/ })).toBeDefined()
  await ui.unmount()
})
