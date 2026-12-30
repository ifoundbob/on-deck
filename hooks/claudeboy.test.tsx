import { expect, mock, test } from 'claude-code/testing'

import { CLAUDEBOY_COLORS, CLAUDEBOY_PROBLEMS } from './colors'
import { NO_TEMP, PHOSPHORS, phosphorKnobs, phosphorScene } from './claudeboy'
import type { PhosphorColor } from './claudeboy'

// Claude-Boy: its backdrop, and its Deck in the app's own engine, which refuses a tree it cannot draw.
const COLORS = Object.keys(PHOSPHORS) as PhosphorColor[]
const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const
const PANE = { plugin: 'on-deck', component: 'Pane', requestId: 'on-deck-daily', surface: 'desktop', props: { title: 'The Deck', isFocused: false, bodyColumns: 46, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } } as never
const PAGES = ['status', 'inbox', 'onthisday', 'word', 'inspiration', 'calendar', 'sky', 'radio', 'themes', 'scene']
const slot = (kind: string, more: Record<string, unknown> = {}) => ({ kind, label: kind, short: 's', title: 't', body: 'b', links: [{ label: 'A source', url: 'https://example.org/a' }], footer: '', ...more })
const soon = (hours: number): string => new Date(Date.now() + hours * 3600000).toISOString()
const SLOTS = [
  slot('onthisday', { events: [{ year: 1989, text: 'A concert hall opens.', url: 'https://example.org/b', place: 'Tokyo' }, { year: 1845, text: 'A state is admitted.' }] }),
  slot('word', { entry: { word: 'felicity', part: 'noun', meaning: 'Great happiness.', origin: 'Latin.', use: 'The felicity of two things at once.' } }),
  slot('inspiration', { quote: { text: 'In nature nothing exists alone.', who: 'Rachel Carson', source: 'Silent Spring (1962)' } }),
  slot('calendar', { agenda: { written: 'Tue 6:01am', events: [{ start: soon(3), end: soon(4), title: 'Planning meeting', where: 'Room 2' }, { start: soon(30), title: 'Lunch' }] } }),
  slot('sky'),
]
const seed = (on: any, more: Record<string, unknown> = {}, hasMac = true) => {
  const state: Record<string, any> = { themeNow: 'claudeboy', slots: SLOTS, slotIndex: 0, paneKind: 'status', boyPrefs: { color: 'green', style: 'glass' }, bakeRev: 0, ...more }
  const stored: Record<string, unknown> = {}, set: { backdrop?: { scene?: string }; colors?: unknown }[] = [], ran: string[] = []
  on('state.get', (_: unknown, e: any) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_: unknown, e: any) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('store.get', (_: unknown, e: any) => ({ value: stored[e.key] }))
  on('store.set', (_: unknown, e: any) => {
    stored[e.key] = e.value
    return { value: undefined }
  })
  on('theme.set', (_: unknown, e: any) => {
    set.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('theme.clear', () => ({ value: { isDrawn: false, reason: 'cleared' } }))
  on('ui.panes', () => ({ value: [] }))
  on('env.get', () => ({ value: hasMac ? '/home/someone' : undefined }))
  on('command.list', () => ({ value: ['inbox'].map(name => ({ name, description: '' })) as never }))
  on('command.run', { command: 'inbox' }, (_: unknown, e: any) => {
    ran.push(`${e.command} ${e.args}`.trim())
    return { text: '' }
  })
  on('fs.read', () => ({ value: '{}' }))
  mock.clock(on, { now: Date.now() })

  return { state, stored, set, ran }
}
const sources = async (ui: any): Promise<string[]> => (await ui.findAll({ type: 'Svg' })).map((one: any) => String(one.props.source))

test('five lights, each a still that fits a drawing, and app colours the desktop will paint', () => {
  expect(COLORS).toEqual(['green', 'amber', 'blue', 'white', 'red'])
  expect(CLAUDEBOY_PROBLEMS.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
  for (const color of COLORS) for (const style of ['glass', 'case'] as const) {
    const svg = phosphorScene(color, style), p = PHOSPHORS[color]
    expect(svg.length < 131072 && !/undefined|NaN/.test(svg)).toBe(true)
    ;[p.ground, p.lit, p.mid, p.ink, p.bright, p.deep].forEach((one, at) => expect(svg.includes(`<path d="M${at * 8} 995h8v5h-8Z" fill="${one}"/>`)).toBe(true))
    expect(CLAUDEBOY_COLORS[color] !== undefined).toBe(true)
  }
})

test('the scene is told the mood, the hour and the temperature of your place, or that there is none', () => {
  const rest = { style: 'glass', isDeckOpen: false, busy: false, waiting: false, trouble: false, isWin: false, at: 16 + 20 / 60, temp: 61.4, isMetric: false } as const
  expect(phosphorKnobs(rest)).toEqual({ mood: 0, win: 0, look: 0, hour: 16, minute: 20, temp: 61, metric: 0 })
  expect(phosphorKnobs({ ...rest, busy: true }).mood).toBe(1)
  expect(phosphorKnobs({ ...rest, waiting: true }).mood).toBe(2)
  expect(phosphorKnobs({ ...rest, busy: true, trouble: true }).mood).toBe(3)
  expect(phosphorKnobs({ ...rest, style: 'case', isDeckOpen: true, isWin: true, temp: null })).toEqual({ mood: 0, win: 1, look: 3, hour: 16, minute: 20, temp: NO_TEMP, metric: 0 })
  expect([phosphorKnobs({ ...rest, temp: -7.6, isMetric: true }).temp, phosphorKnobs({ ...rest, temp: -7.6, isMetric: true }).metric]).toEqual([-8, 1])
  for (let m = 0; m < 1440; m += 1) expect(phosphorKnobs({ ...rest, at: m / 60 }).minute).toBe(m % 60)
})

test('/claudeboy puts it up, takes a light and a frame in any order, keeps them, and draws the scene over the same still', async ($, on) => {
  const { state, stored, set } = seed(on, { themeNow: '' })
  const run = async (args: string, command = 'claudeboy') => String(((await $.command.run({ ...RUN, command, args } as never)) as { text?: string }).text)
  await run('')
  expect(set.at(-1)?.backdrop?.scene).toBe('claudeboy')
  expect((await run('case red')).includes('Red, in the metal case')).toBe(true)
  expect(JSON.parse(String(stored['claudeboy-prefs']))).toEqual({ color: 'red', style: 'case' })
  expect(set.at(-1)?.colors).toEqual(CLAUDEBOY_COLORS.red as never)
  // a word it does not know changes nothing
  expect((await run('plaid')).includes('does not know "plaid"')).toBe(true)
  expect(state.boyPrefs).toEqual({ color: 'red', style: 'case' })

  const drawn = async () => {
    const ui = await $.ui.mount({ plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'claudeboy', glass: false } } as never)
    const shader = (await ui.find({ type: 'Shader' } as never)) as any, still = (await ui.find({ type: 'Svg' })) as any
    await ui.unmount()
    return { values: shader?.props.values as Record<string, number>, source: String(still?.props.source) }
  }
  state.boySky = null
  await run('try busy')
  let now = await drawn()
  expect(now.source).toBe(phosphorScene('red', 'case'))
  expect([now.values.mood, now.values.win, now.values.look, now.values.temp]).toEqual([1, 0, 1, NO_TEMP])
  state.boySky = { temp: 14.2, isMetric: true }
  await run('try wait')
  now = await drawn()
  expect([now.values.mood, now.values.temp, now.values.metric]).toEqual([2, 14, 1])
  // a win leaves the still alone, so the scene goes on from where it is
  await run('The glass', 'jackpot')
  now = await drawn()
  expect([now.source === phosphorScene('red', 'case'), now.values.win]).toEqual([true, 1])
  await run('off')
  expect(stored.look).toBe('off')
})

test('every page of the Claude-Boy draws on its glass, under its four tabs', async ($, on) => {
  const { state } = seed(on)
  for (const page of PAGES) {
    state.paneKind = page
    const ui = await $.ui.mount(PANE)
    const all = await sources(ui)
    expect([page, all.some(one => one.includes('STATUS') && one.includes('LOOK')), all.length >= 3]).toEqual([page, true, true])
    // the wall's pictures are left out: any letters may stand in a picture's data
    expect(all.map(one => one.replace(/base64,[^"]*/g, '')).filter(one => one.length >= 131072 || /undefined|NaN/.test(one)).map(one => `${page} ${one.length}: ${/.{60}(?:undefined|NaN).{30}/.exec(one)?.[0]}`)).toEqual([])
    for (const key of ['crew-status', 'crew-themes']) expect((await ui.findAll({ key } as never)).length).toBe(1)
    await ui.unmount()
  }
})

test('five lights and two frames, each in its own colour alone', async ($, on) => {
  const { state } = seed(on)
  const seen = new Set<string>()
  for (const color of COLORS) for (const style of ['glass', 'case']) {
    Object.assign(state, { boyPrefs: { color, style } })
    const ui = await $.ui.mount(PANE)
    const all = await sources(ui)
    seen.add(`${all[0]?.length}:${all.join('').match(/#[0-9a-f]{6}/g)?.slice(0, 40).join('')}`)
    await ui.unmount()
  }
  expect(seen.size).toBe(10)
  // a colour nobody knows is green glass
  state.boyPrefs = { color: 'plaid', style: 3 }
  const ui = await $.ui.mount(PANE)
  expect((await sources(ui)).length > 2).toBe(true)
  await ui.unmount()
})

test('the Inbox is a page of its own here: its own buttons, drawn as keys, still do what they did', async ($, on) => {
  const { state, ran } = seed(on, { paneKind: 'inbox' })
  let pressed = 0
  on('ui.render', { plugin: 'inbox', component: 'page' } as never, (($: any, e: any) => {
    const { Box, Button, Svg, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Text weight="bold" color="claude">Email</Text>
        <Svg source={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><circle r="4" fill="hsl(200,55%,42%)"/><path fill="#EA4335"/></svg>'} alt="D" width={9} height={9} />
        <Button key="ask-m1" label="Ask Claude" variant="primary" onPress={() => { pressed += 1 }} />
      </Box>
    )
  }) as never)
  // whether the Inbox is loaded is asked as a session starts
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('ui.status', () => ({ value: undefined }) as never)
  on('command.register', (_: any, e: any) => ({ value: { command: e.name } }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true } as never)
  Object.assign(state, { paneKind: 'inbox', themeNow: 'claudeboy', slots: SLOTS })
  const ui = await $.ui.mount(PANE)
  const all = (await sources(ui)).join('')
  expect([all.includes('hsl('), all.includes('#EA4335'), all.includes('ASK CLAUDE')]).toEqual([false, false, true])
  await ui.press({ key: 'ask-m1', plugin: 'test' } as never)
  expect([pressed, ran.length, state.paneKind]).toEqual([1, 0, 'inbox']) // and no second pane beside it
  await ui.unmount()
})

test('the radio plays the Music app, and its places are where they are drawn', async ($, on) => {
  const { state } = seed(on, { paneKind: 'radio' })
  const sent: string[] = []
  on('process.run', (_: unknown, e: any) => {
    const isLook = e.argv[0] === '/bin/sh'
    sent.push(String(isLook ? e.argv[5] : e.argv[2]))
    return { value: { stdout: `${isLook ? `${Date.now() / 1000}\n` : ''}playing\n60\nfalse\n12.5\n188.9\nC1479E48DA8D8D92\nCanyon Static\nThe Night Shift\n`, stderr: '', exitCode: 0 } } as never
  })
  let ui = await $.ui.mount(PANE)
  const press = (key: string) => (ui as any).pointer({ type: 'down', x: 0, y: 0, button: 'left', in: key })
  await press('press-play')
  expect(sent.length > 0).toBe(true)
  await ui.unmount()
  ui = await $.ui.mount(PANE)
  expect((await sources(ui)).join('').includes('CANYON STATIC')).toBe(true)
  await press('press-pause')
  expect(sent.some(one => one.includes('pause'))).toBe(true)
  await press('crew-status')
  expect(state.paneKind).toBe('status')
  await ui.unmount()
})
