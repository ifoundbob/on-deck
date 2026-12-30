import { expect, test } from 'claude-code/testing'

import { kitOf } from './kits'
import * as plain from './scenes'
import { criticOf, dinerSays, isGrave, micScene, timeScene } from './scenes'
import { setsOf } from './sets'
import { weekSays } from './stage'
import { kindOf, nextHours, readAlerts, readWeather, shown, tonight, weatherSays, wordOf } from './weather'

const day = (kind: string, more: Record<string, unknown>) => ({ kind, label: kind, short: `${kind} in short`, title: 't', body: 'b', links: [{ label: 'a link', url: 'https://example.org/' }], footer: '', ...more })
const soon = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString()
const SLOTS = [
  day('onthisday', { events: [{ year: 1846, text: 'Iowa is admitted.', url: 'https://example.org/iowa', place: 'Iowa' }, { year: 893, text: 'An earthquake destroys the city of Dvin.', url: '' }] }),
  day('word', { entry: { word: 'tenebrous', part: 'adjective', meaning: 'Dark.', origin: 'Latin.', use: 'A tenebrous alley.' } }),
  day('inspiration', { quote: { text: 'first', who: 'A', source: 's' } }),
  day('calendar', { agenda: { written: '6:01am', events: [{ start: soon(3), end: soon(4), title: 'Lunch', isAllDay: false }, { start: soon(-5), end: soon(-4), title: 'Already over', isAllDay: false }] } }),
  day('sky', {}),
]
const PANE = {
  plugin: 'on-deck', component: 'Pane', requestId: 'on-deck-daily', surface: 'desktop',
  props: { title: 'The Deck', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const
type World = { state: Record<string, any>; stored: Record<string, any>; asked: string[]; ran: string[] }
const world = (on: any, paneKind: string, answer: (url: string) => string = () => '{}', commands: string[] = []): World => {
  const state: Record<string, any> = { slots: SLOTS, paneKind, themeNow: '', bakeRev: 0 }
  const stored: Record<string, any> = {}
  const asked: string[] = []
  const ran: string[] = []
  on('state.get', (_: any, e: any) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_: any, e: any) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('store.get', (_: any, e: any) => ({ value: stored[e.key] }))
  on('store.set', (_: any, e: any) => {
    stored[e.key] = e.value
    return { value: undefined }
  })
  on('fs.read', (_: any, e: any) => ({ value: e.path.endsWith('quotes.json') ? '[{"text":"first","who":"A","source":"s"},{"text":"second","who":"B","source":"t"}]' : e.path.endsWith('.json') ? '[]' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><desc>art</desc></svg>' }))
  on('http.fetch', (_: any, e: any) => {
    asked.push(e.url)
    return { value: { status: 200, ok: true, headers: {}, text: answer(e.url) } }
  })
  on('command.list', () => ({ value: commands.map(name => ({ name, description: '' })) }))
  on('command.register', (_: any, e: any) => ({ value: { command: e.name } }))
  on('clock.after', () => new Promise<never>(() => {}))
  on('clock.every', () => ({ value: undefined }))
  on('tool.list', () => ({ value: [] }))
  on('ui.panes', () => ({ value: [] }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  on('theme.clear', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }))
  for (const command of commands) {
    on('command.run', { command }, (_: any, e: any) => {
      ran.push(`${e.command} ${e.args}`.trim())
      if (command === 'stadium') state.sceneUp = e.args === 'off' ? '' : 'stadium-rink'
      return { value: { text: '' } }
    })
  }
  return { state, stored, asked, ran }
}
const settle = async () => {
  for (let i = 0; i < 60; i++) await Promise.resolve()
}
const words = async (ui: any): Promise<string> => JSON.stringify((await ui.findAll({ type: 'Text' })).map((x: any) => x.children))
const drawn = async (ui: any): Promise<string> => (await ui.findAll({ type: 'Svg' })).map((x: any) => String(x.props.source)).join('')
const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

test('This Day leads with its scene and keeps every event', async ($, on) => {
  world(on, 'onthisday')
  const ui = await $.ui.mount(PANE)
  await settle()
  expect((await drawn(ui)).includes('Next stop: Iowa!')).toBe(true)
  const said = await words(ui)
  expect(said.includes('Iowa is admitted.') && said.includes('893') && said.includes('An earthquake destroys the city of Dvin.')).toBe(true)
  expect((await ui.findAll({ type: 'Link' })).length).toBe(1)
  await ui.unmount()
})

test('Next act brings the next quotation and leaves the other pages alone', async ($, on) => {
  const { state } = world(on, 'inspiration')
  const ui = await $.ui.mount(PANE)
  await settle()
  await ui.press({ key: 'quote-next' })
  await settle()
  expect(state.slots.find((s: any) => s.kind === 'inspiration').quote.text).toBe('second')
  expect(state.slots.find((s: any) => s.kind === 'word').entry.word).toBe('tenebrous')
  await ui.unmount()
})

test('the calendar leaves out what is over, a clear one says so, and Word has its scene', async ($, on) => {
  const { state } = world(on, 'calendar')
  let ui = await $.ui.mount(PANE)
  await settle()
  const said = await words(ui)
  expect(said.includes('One lunch and nothing else')).toBe(true)
  expect(said.includes('read at 6:01 am')).toBe(true)
  expect((await drawn(ui)).includes('Already over')).toBe(false)
  await ui.unmount()
  state.slots = SLOTS.map(s => (s.kind === 'calendar' ? { ...s, agenda: { written: '6:01am', events: [] } } : s))
  ui = await $.ui.mount(PANE)
  expect((await drawn(ui)).includes('Nothing booked') && (await words(ui)).includes('The next two weeks are clear.')).toBe(true)
  await ui.unmount()
  state.paneKind = 'word'
  ui = await $.ui.mount(PANE)
  expect((await drawn(ui)).includes('Bit gloomy. I like it.')).toBe(true)
  await ui.unmount()
})

test('nobody jokes about a grave subject', () => {
  for (const text of ['Flight 8501 crashes, killing all aboard.', 'An earthquake destroys the city of Dvin.', 'Mass protests erupt.']) expect(isGrave(text)).toBe(true)
  for (const text of ['Iowa is admitted as the 29th U.S. state.', 'The first municipally owned streetcars take to the streets in San Francisco.', 'An explorer reaches the pole.', 'Lunch']) expect(isGrave(text)).toBe(false)
  expect(timeScene(893, 'Dvin', 'DEC 28', true).source.includes('Next stop')).toBe(false)
  expect(dinerSays('Funeral for a friend').says).toBe('')
  expect(dinerSays('Dentist').says).toBe('')
  expect(dinerSays('Lunch').says).toBe('Usual table?')
})

test('the words that ship each have their line, a long quotation gets a taller stage, and the week fits one sentence', () => {
  expect(criticOf('Sincere') !== criticOf('something else')).toBe(true)
  const [short, long] = [micScene('Short.', 'A', 'B'), micScene('A long one, that goes on. '.repeat(9), 'A', 'B')]
  expect(short.height).toBe(322)
  expect(long.height > 400).toBe(true)
  expect(/NaN|undefined/.test(long.source)).toBe(false)
  const now = new Date(2030, 4, 6, 9) // a Monday
  const at = (d: number, title: string) => ({ start: new Date(2030, 4, d, 12).toISOString(), title, isAllDay: false })
  expect(weekSays([at(6, 'Lunch'), at(7, 'Lunch'), at(8, 'Lunch')], now)).toBe('Three lunches and nothing else this week.')
  expect(weekSays([at(6, 'Lunch'), at(7, 'Budget review')], now)).toBe('Two things this week.')
  expect(weekSays([], now)).toBe('Nothing on the calendar.')
})

// an answer of the forecast: 48 hours from today's first hour in the city, five days
const forecast = (atMs: number, more: { code?: number; cloud?: number } = {}): string => {
  const offset = -6 * 3600
  const start = new Date(atMs + offset * 1000).toISOString().slice(0, 10)
  const dayOf = (i: number) => new Date(Date.parse(`${start}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10)
  const time = Array.from({ length: 48 }, (_, i) => `${dayOf(Math.floor(i / 24))}T${String(i % 24).padStart(2, '0')}:00`)
  const all = <T,>(v: T, count = 48): T[] => Array.from({ length: count }, () => v)

  return JSON.stringify({
    utc_offset_seconds: offset,
    current: { temperature_2m: 58.3, apparent_temperature: 51.3, relative_humidity_2m: 17, weather_code: more.code ?? 3, wind_speed_10m: 2.7, wind_gusts_10m: 5.8, is_day: 1 },
    hourly: { time, temperature_2m: time.map((_, i) => 40 + i % 24), weather_code: all(0), precipitation_probability: all(0), cloud_cover: all(more.cloud ?? 10), is_day: all(1) },
    daily: { time: [0, 1, 2, 3, 4].map(dayOf), weather_code: all(61, 5), temperature_2m_max: all(62, 5), temperature_2m_min: all(41, 5), precipitation_probability_max: all(70, 5), uv_index_max: all(3, 5) },
  })
}
const warnings = (list: { event: string; ends: string }[]): string => JSON.stringify({ features: list.map(properties => ({ properties })) })

test('Sky asks for a place, then shows its weather and warnings, and asks again when told to', async ($, on) => {
  let alerts = warnings([])
  const PLACE = '{"results":[{"name":"Chicago","admin1":"Illinois","country_code":"US","latitude":41.85,"longitude":-87.65}]}'
  const { state, asked } = world(on, 'sky', url => (url.includes('geocoding') ? PLACE : url.includes('weather.gov') ? alerts : url.includes('open-meteo') ? forecast(Date.now()) : '{}'))
  let ui = await $.ui.mount(PANE)
  await settle()
  expect((await words(ui)).includes('Type your city or ZIP code')).toBe(true)
  expect((await drawn(ui)).includes('Sky tonight')).toBe(true)
  expect(asked.length).toBe(0) // no place, so nothing is asked of anyone
  await ui.unmount()

  await $.command.run({ ...RUN, command: 'deck', args: 'home Chicago' })
  state.slots = SLOTS
  ui = await $.ui.mount(PANE)
  const pics = await drawn(ui)
  expect(pics.includes('Chicago now') && pics.includes('58°') && pics.includes('feels like 51°') && pics.includes('Big gray blanket.')).toBe(true)
  const said = await words(ui)
  expect(said.includes('Next hours') && said.includes('Coming days') && said.includes('Humidity 17%') && said.includes('mph') && said.includes('Open-Meteo and the National Weather Service')).toBe(true)
  const forecasts = () => asked.filter(url => url.includes('//api.open-meteo')).length
  expect(forecasts()).toBe(1) // a fresh reading is not asked for again by a redraw

  alerts = warnings([{ event: 'High Wind Warning', ends: soon(5) }, { event: 'High Wind Warning', ends: soon(9) }, { event: 'Over', ends: soon(-1) }])
  await ui.press({ key: 'sky-refresh', link: { href: 'https://deck.local/sky/refresh' } })
  await settle()
  await ui.unmount()
  expect(forecasts()).toBe(2)
  ui = await $.ui.mount(PANE)
  const warned = await words(ui)
  expect(warned.split('High Wind Warning').length).toBe(2)
  expect(warned.includes('Over')).toBe(false)
  expect((await drawn(ui)).includes('Big gray blanket.')).toBe(false)
  // warnings that could not be read are not passed off as none
  alerts = 'no'
  await ui.press({ key: 'sky-refresh', link: { href: 'https://deck.local/sky/refresh' } })
  await settle()
  await ui.unmount()
  ui = await $.ui.mount(PANE)
  expect((await words(ui)).includes('warnings are not checked')).toBe(true)
  await ui.unmount()
})

test('outside the United States the weather is in Celsius, and no one is asked for warnings', async ($, on) => {
  const PLACE = '{"results":[{"name":"Oslo","country_code":"NO","latitude":59.91,"longitude":10.75}]}'
  const { state, asked } = world(on, 'sky', url => (url.includes('geocoding') ? PLACE : url.includes('open-meteo') ? forecast(Date.now()) : '{}'))
  await $.command.run({ ...RUN, command: 'deck', args: 'home Oslo' })
  state.slots = SLOTS
  const ui = await $.ui.mount(PANE)
  await settle()
  const pics = await drawn(ui)
  expect(pics.includes('Oslo now') && pics.includes('15°') && pics.includes('feels like 11°') && !pics.includes('58°')).toBe(true)
  const said = await words(ui)
  expect(said.includes('km/h') && !said.includes('National Weather Service')).toBe(true)
  expect(asked.some(url => url.includes('weather.gov'))).toBe(false)
  await ui.unmount()
})

test('weather readings: what is not one is refused, the hours are the city’s, and every code has a word', () => {
  expect(readWeather('', 1)).toBe(null)
  expect(readWeather('{"error":true}', 1)).toBe(null)
  expect(readAlerts('{"title":"Not Found"}')).toBe(null)
  expect(readAlerts('{"features":[]}')).toEqual([])
  expect([shown(58.3), shown(32, true), shown(31, true), shown(-40, true)].join(' ')).toBe('58 0 -1 -40')
  const at = Date.parse('2030-05-06T21:20:00Z') // 3:20 pm there
  const w = readWeather(forecast(at), at)
  expect(nextHours(w as any, at).map(h => h.at.slice(11, 13)).join(',')).toBe('17,19,21,23,01')
  expect(tonight(w as any, at).startsWith('Clear tonight')).toBe(true)
  expect(tonight(readWeather(forecast(at, { cloud: 95 }), at) as any, at).startsWith('Cloudy tonight')).toBe(true)
  for (const code of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]) expect(wordOf(code, true) === 'Mixed').toBe(false)
  expect([kindOf(0), kindOf(2), kindOf(48), kindOf(81), kindOf(86), kindOf(96), kindOf(1, 44), kindOf(63, 44)].join(',')).toBe('clear,partly,fog,rain,snow,storm,windy,rain')
  expect(weatherSays('clear', 113, true, false)).toBe('')
  expect(weatherSays('storm', 80, true, true)).toBe('')
})

test('Stadium has its tile only where it is installed; a press puts it up, and its scoreboard becomes a page', async ($, on) => {
  const { state, stored, ran } = world(on, 'themes', () => '{}', ['stadium'])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  state.slots = SLOTS
  let ui = await $.ui.mount(PANE)
  expect((await drawn(ui)).includes('The gallery')).toBe(true)
  await ui.press({ key: 'theme-link-stadium', link: { href: 'https://deck.local/theme/stadium' } })
  await settle()
  expect(ran.join(' | ')).toBe('stadium')
  expect(state.themeNow).toBe('stadium-rink')
  expect(stored.look).toBe('off')
  await ui.unmount()
  ui = await $.ui.mount(PANE)
  expect((await ui.find({ key: 'page-stadium' })) !== undefined).toBe(true)
  expect((await ui.find({ type: 'Markdown', text: '✓ Stadium' })) !== undefined).toBe(true)
  // another theme takes it off by its own command first, so that it does not come back with the next session
  await ui.press({ key: 'theme-link-googie', link: { href: 'https://deck.local/theme/googie' } })
  await settle()
  expect(ran.join(' | ')).toBe('stadium | stadium off')
  expect(state.themeNow).toBe('googie')
  await ui.unmount()
})

test('without the Stadium plugin its tile is not there', async ($, on) => {
  const { state } = world(on, 'themes')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  state.slots = SLOTS
  const ui = await $.ui.mount(PANE)
  expect(await ui.find({ key: 'theme-link-stadium' })).toBeUndefined()
  expect((await ui.find({ key: 'theme-link-googie' })) !== undefined).toBe(true)
  await ui.unmount()
})

const KITS = [['stadium', 'stadium'], ['stadium', 'stadium-hoops'], ['stadium', 'stadium-rink'], ['stadium', 'stadium-pitch'], ['stadium', 'stadium-rugby'], ['vegas', 'vegas-night'], ['googie', 'googie'], ['frozen', 'frozen'], ['reef', 'reef'], ['code-rain', 'code-rain'], ['code-rain', 'code-rain-pink']] as const
const isWhole = (svg: string): boolean => svg.startsWith('<svg ') && svg.endsWith('</svg>') && !/undefined|NaN/.test(svg) && svg.length < 131072

test('some themes stage the pages in their own style; every other one keeps the plain scenes', () => {
  for (const [id, key] of KITS) expect(kitOf(id, key)?.key).toBe(id === 'vegas' ? 'vegas' : key)
  for (const id of ['', 'patisserie', 'deckamp', 'paper', 'antfarm', 'borealis']) expect(kitOf(id, id)).toBeUndefined()
  expect(setsOf(undefined).wordScene === plain.wordScene).toBe(true)
})

test('every scene of every style is a whole picture with the facts in it', () => {
  const m = { name: 'full moon', lit: 99, toFull: 0, toNew: 14, phase: 0.5 }
  for (const [id, key] of [['', ''], ...KITS] as const) {
    const s = setsOf(kitOf(id, key))
    const word = s.wordScene('perspicacious', 'adjective').source
    const when = s.timeScene(1944, 'Montreal', 'DEC 28', false).source
    const grave = s.timeScene(1908, '', 'DEC 28', true).source
    const diner = s.dinerScene({ name: 'Quarterly planning meeting', when: 'Friday', time: '9:30 am', hour: 9, minute: 30 }).source
    const sky = s.weatherScene({ temp: 57, feels: 50, word: 'Cloudy', kind: 'cloudy', isDay: true, says: 'Big gray blanket.', phase: 0.5, place: 'Chicago now' }).source
    for (const one of [word, when, grave, diner, sky, s.micScene('A line to say.', 'Someone', 'Somewhere').source, s.dinerScene(null).source, s.roofScene(m).source, s.sunScene('6:50 am', '4:34 pm', '9 h 44 min').source, s.galleryScene('', '', 1).source, s.framed('', true)]) expect(isWhole(one)).toBe(true)
    expect(/perspicacious/i.test(word) && /adjective/.test(word)).toBe(true)
    expect(['1', '9', '4'].every(d => when.includes(`>${d}</text>`))).toBe(true)
    expect(diner.includes('Quarterly') && diner.includes('9:30 am')).toBe(true)
    expect(sky.includes('57°') && sky.includes('Cloudy') && sky.includes('feels like 50°')).toBe(true)
    // nobody plays slots, replays or quips over a grave event
    expect(/TIME MACHINE|INSTANT REPLAY|Time-o-rama|1908!|Montreal/.test(grave)).toBe(false)
  }
})

test('the menu shows the pages of the group you are in, and the plain links where there are no pictures', async ($, on) => {
  const { state } = world(on, 'word')
  const ui = await $.ui.mount(PANE)
  await settle()
  const has = async (one: any, key: string): Promise<boolean> => (await one.find({ key })) !== undefined
  for (const key of ['go-today', 'go-read', 'go-look', 'page-onthisday', 'page-word', 'page-inspiration']) expect(await has(ui, key)).toBe(true)
  // the pages of the other groups wait until you are there, and the Inbox is only where its plugin is
  for (const key of ['page-sky', 'page-themes', 'page-inbox']) expect(await has(ui, key)).toBe(false)
  await ui.press({ key: 'go-today' })
  await ui.unmount()
  expect(state.paneKind).toBe('calendar')
  const today = await $.ui.mount(PANE)
  await today.press({ key: 'page-sky' })
  await today.unmount()
  expect(state.paneKind).toBe('sky')
  const text = await $.ui.mount({ ...PANE, surface: 'terminal' } as never)
  expect((await text.findAll({ type: 'Markdown' })).length >= 3).toBe(true)
  await text.unmount()
})

test('the big button you are on is never the colour of little Claude, and only it plays', () => {
  const STADIUMS = ['stadium', 'stadium-hoops', 'stadium-rink', 'stadium-pitch', 'stadium-rugby'].map(key => ['stadium', key, '#ff8a1f'])
  const RAINS = ['code-rain', 'code-rain-red', 'code-rain-cyan', 'code-rain-amber', 'code-rain-violet', 'code-rain-pink'].map(key => ['code-rain', key, ''])
  for (const [theme = '', key = '', plate = ''] of [...STADIUMS, ['frozen', 'frozen', '#ffb35a'], ['vegas', 'vegas', '#b3122f'], ['googie', 'googie', '#ff4fa0'], ...RAINS]) {
    const menu = kitOf(theme, key)?.menu
    const hero = menu?.hero?.bind(menu)
    if (menu === undefined || hero === undefined) throw new Error(`no buttons for ${key}`)
    for (const id of ['today', 'read', 'look'])
      for (const mood of ['asks', 'busy', 'done', 'rests'] as const) {
        const now = hero(id, true, mood)
        const away = hero(id, false, mood)
        expect(/undefined|NaN/.test(now + away)).toBe(false)
        expect(now.length < 60_000 && now.includes('prefers-reduced-motion') && away.includes('prefers-reduced-motion')).toBe(true)
        // the theme's own colour is the name plate, not what stands behind the figure
        expect(now.lastIndexOf(`fill="${plate === '' ? menu.pageNow : plate}"`) > now.lastIndexOf('class="hop"')).toBe(true)
        expect(/\.(ball|wag|pace|dig|mug|fl|hand|hoop|deal|shot|copy)\{/.test(away)).toBe(false)
      }
    expect(hero('today', true, 'asks').includes('.wag{') && !hero('today', true, 'busy').includes('.wag{')).toBe(true)
  }
})
