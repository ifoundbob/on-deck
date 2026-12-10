import { expect, test } from 'claude-code/testing'
import { vegasBand, vegasHour } from './vegasband'
import { rainBand } from './rainband'
import { ampBand } from './ampband'

const BAND = {
  plugin: 'on-deck-band', component: 'AbovePrompt', requestId: 'above-prompt', surface: 'desktop',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 90, scroll: { offset: 0, bodyRows: 20 }, view: {} },
} as const

test('it snows on the frozen lake alone, until it is turned off; Pressed Paper has its strip', async ($, on) => {
  const state: Record<string, unknown> = {}
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('store.set', () => ({ value: undefined }))
  on('turn.complete', () => ({ text: '' }) as never)
  on('ui.render', { component: 'Backdrop' }, ($, e) => {
    const { Svg } = $.ui.resolve(e) as any
    return <Svg isInteractive alt="a theme" source={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><rect width="9" height="9"/></svg>'} />
  })
  const other = { plugin: 'other', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'other', scene: 'x', glass: false } } as const
  const paper = { plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'paper', glass: false } } as const
  const theme = { plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'frozen', glass: false } } as const
  const drawn = async (site: typeof BAND | typeof theme | typeof other | typeof paper) => {
    const ui = await $.ui.mount(site as never)
    const all = (await ui.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
    await ui.unmount()
    return all
  }

  // any other theme: no snow, and the row is left to others
  expect((await drawn(other)).includes('sn-fall')).toBe(false)
  expect(await drawn(BAND)).toBe('')
  // Pressed Paper: no snow, its own strip of paper
  expect((await drawn(paper)).includes('sn-fall')).toBe(false)
  expect((await drawn(BAND)).includes('pb-pass')).toBe(true)
  // the frozen lake: snow falls and drifts on the message box
  expect((await drawn(theme)).includes('sn-fall')).toBe(true)
  expect((await drawn(BAND)).includes('url(#g)')).toBe(true)
  await $.turn.complete({ answer: 'Done.' } as never)
  expect(state.depth).toBe(1)
  await $.command.run({ origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 }, command: 'snow', args: '' })
  expect(state.isOn).toBe(false)
  expect((await drawn(theme)).includes('sn-fall')).toBe(false)
})

test('on the Googie scene the band is a neon road and no snow falls', async ($, on) => {
  // No theme.set heard (the theme went on before the mod loaded): the band goes by the scene the backdrop drew.
  const state: Record<string, unknown> = {}
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('ui.render', { component: 'Backdrop' }, ($, e) => {
    const { Svg } = $.ui.resolve(e) as any
    return <Svg isInteractive alt="a theme" source={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><rect width="9" height="9"/></svg>'} />
  })
  const theme = { plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'googie', glass: false } } as const
  const drawn = async (site: typeof BAND | typeof theme) => {
    const ui = await $.ui.mount(site as never)
    const all = (await ui.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
    await ui.unmount()
    return all
  }

  expect((await drawn(theme)).includes('sn-fall')).toBe(false)
  const band = await drawn(BAND)
  expect(band.includes('#ff4fa0')).toBe(true)
  expect(band.includes('url(#g)')).toBe(false)
})

test('on the Vegas scene the band follows the hour and no snow falls', async ($, on) => {
  const state: Record<string, unknown> = {}
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('ui.render', { component: 'Backdrop' }, ($, e) => {
    const { Svg } = $.ui.resolve(e) as any
    return <Svg isInteractive alt="a theme" source={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><rect width="9" height="9"/></svg>'} />
  })
  const theme = { plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'vegas', glass: false } } as const
  const drawn = async (site: typeof BAND | typeof theme) => {
    const ui = await $.ui.mount(site as never)
    const all = (await ui.findAll({ type: 'Svg' })).map(one => `${String(one.props.alt)}|${String(one.props.source)}`).join('')
    await ui.unmount()
    return all
  }

  expect((await drawn(theme)).includes('sn-fall')).toBe(false)
  const band = await drawn(BAND)
  expect(band.includes('Las Vegas') || band.includes('Fremont')).toBe(true)
  expect(band.includes('url(#g)')).toBe(false)
  // held at an hour with /vegas, the band follows it
  state.vegasHour = 'night'
  expect((await drawn(BAND)).includes('Fremont Street')).toBe(true)
  state.vegasHour = 'day'
  expect((await drawn(BAND)).includes('desert outside')).toBe(true)
  // each hour has its own band
  const day = vegasBand(0, 'day'), dusk = vegasBand(0, 'dusk'), night = vegasBand(0, 'night')
  expect(day.alt.includes('desert')).toBe(true)
  expect(dusk.svg.includes('vfar')).toBe(true)
  expect(night.svg.includes('vshow')).toBe(true)
  expect(vegasHour(new Date(2026, 0, 1, 12))).toBe('day')
  expect(vegasHour(new Date(2026, 0, 1, 18))).toBe('dusk')
  expect(vegasHour(new Date(2026, 0, 1, 23))).toBe('night')
})

test('on Code Rain the band is code piling up, in the colour picked', () => {
  const green = rainBand(0, 'green', 0)
  const deep = rainBand(8, 'amber', 0)
  expect(green.svg.includes('#3dff94')).toBe(true)
  expect(deep.svg.includes('#ffad26')).toBe(true)
  expect(deep.svg.length > green.svg.length).toBe(true)
  expect(green.svg.length < 131072).toBe(true)
  expect(green.alt.includes('white rabbit')).toBe(true)
})

test('on DECKAMP the band shows the song playing, in the skin picked, and holds still on pause', () => {
  const idle = ampBand(null, 'classic', 0)
  const on = ampBand({ title: 'Song <One>', artist: 'A & B', isPlaying: true, length: 215 }, 'sunset', 0)
  const held = ampBand({ title: 'Song <One>', artist: 'A & B', isPlaying: false, length: 215 }, 'sunset', 0)
  expect(idle.svg.includes('NOTHING PLAYING')).toBe(true)
  expect(on.svg.includes('A &amp; B - SONG &lt;ONE&gt;')).toBe(true)
  expect(on.svg.includes('3:35')).toBe(true)
  expect(held.svg.includes('animation-play-state:paused')).toBe(true)
  expect(on.svg.length < 131072).toBe(true)
})

test('on the Pâtisserie the band is a belt of treats that follows the shop, and goes when the belt is off', async ($, on) => {
  const state: Record<string, unknown> = { scene: 'patisserie', pastryPrefs: { fall: 'gentle', hour: 'night', belt: 'on' } }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  const drawn = async () => {
    const ui = await $.ui.mount(BAND as never)
    const all = (await ui.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
    await ui.unmount()
    return all
  }

  const band = await drawn()
  expect(band.includes('pb-run')).toBe(true)
  expect(band.includes('url(#g)')).toBe(false)
  expect(band.includes('.pb-dim{opacity:.5}')).toBe(true)
  state.pastryPrefs = { fall: 'gentle', hour: 'day', belt: 'off' }
  expect(await drawn()).toBe('')
})
