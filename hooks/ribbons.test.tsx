import { expect, test } from 'claude-code/testing'

import { ampColors, paintIn, ribbonKnobs, ribbonScene } from './ribbons'

const SKIN = { file: 'Alpha.wsz', night: '#0d1b38', accent: '#6788c9', second: '#bbc9e7', bright: '#bbd2ff', glass: '#133576', ink: '#ffffff', bars: ['#6788c9', '#bbc9e7', '#ffffff'] }

test('a classic skin colours the app, DECKAMP takes it off again, and a new thread starts in it', async ($, on) => {
  const kept: Record<string, unknown> = { look: 'deckamp', 'deckamp-paint': SKIN, 'amp-skin': SKIN.file }
  const state: Record<string, unknown> = {}
  const themes: any[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } }
  })
  on('store.get', (_, e) => ({ value: kept[e.key] }))
  on('store.set', (_, e) => {
    kept[e.key] = e.value
    return { value: undefined }
  })
  on('ui.panes', () => ({ value: [] }))
  on('command.list', () => ({ value: [] }))
  on('theme.set', (_, e) => {
    themes.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  const run = (args: string) => $.command.run({ origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 }, command: 'deckamp', args } as never)
  state.ampPaint = SKIN
  await run('')
  expect(themes.at(-1)?.backdrop.scene).toBe('deckamp')
  expect(themes.at(-1)?.backdrop.glass.tint).toBe(SKIN.night)
  expect(JSON.stringify(themes.at(-1)?.colors)).toContain('DECKAMP, in a skin')
  // one of DECKAMP's own four takes the classic skin off
  await run('sunset')
  expect(kept['deckamp-paint']).toBe(null)
  expect(kept['amp-skin']).toBe('')
  expect(state.ampPaint).toBe(null)
  expect(themes.at(-1)?.backdrop.glass.tint).toBe('#0d0610')
  expect(JSON.stringify(themes.at(-1)?.colors)).not.toContain('in a skin')
})

test('the ribbons follow the song and a win by their knobs alone', async ($, on) => {
  const state: Record<string, unknown> = { ampPaint: SKIN }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  const drawn = async () => {
    const ui = await $.ui.mount({ plugin: 'on-deck', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'on-deck', scene: 'deckamp', glass: false } } as never)
    const shader = (await ui.find({ type: 'Shader' }))?.props as { values: Record<string, number> } | undefined
    const still = (await ui.find({ type: 'Svg' }))?.props as { source: string }
    await ui.unmount()
    return { shader, source: still.source }
  }
  let now = await drawn()
  expect(now.source).toBe(ribbonScene(SKIN))
  expect(now.shader?.values).toEqual({ play: 0, bpm: 100, win: 0 })
  state.playing = { title: 'A song', artist: 'B', isPlaying: true, position: 3, length: 200, readAt: Date.now(), bpm: 126 }
  now = await drawn()
  expect(now.shader?.values).toEqual({ play: 1, bpm: 126, win: 0 })
  expect(now.source).toBe(ribbonScene(SKIN)) // the still never changes with the song, so the ribbons are not started again
  // the still is the same, so the ribbons go on from where they are
  state.won = { what: 'The ribbons', at: Date.now() }
  now = await drawn()
  expect(now.shader?.values).toEqual({ play: 1, bpm: 126, win: 1 })
  expect(now.source).toBe(ribbonScene(SKIN))
  // one left standing by a reload is over all the same
  state.won = { what: 'The ribbons', at: Date.now() - 11_000 }
  expect((await drawn()).shader?.values.win).toBe(0)
  // without a skin they are DECKAMP's own
  state.won = null
  state.ampPaint = null
  expect((await drawn()).source).not.toContain(SKIN.accent)
})

test('a skin that says something else than colours is not worn', async () => {
  expect(paintIn(SKIN)).toEqual(SKIN)
  for (const odd of [null, undefined, 'red', { ...SKIN, night: '"/><script>' }, { ...SKIN, bright: '#fff' }, { ...SKIN, file: 3 }, { ...SKIN, ink: undefined }, { ...SKIN, bars: ['#ffffff'] }, { ...SKIN, bars: ['#ffffff', '#ffffff', 'url(#a)'] }, { file: 'a' }]) expect(paintIn(odd)).toBe(null)
  expect(ribbonKnobs({ isPlaying: true, bpm: 900 })).toEqual({ play: 1, bpm: 240, win: 0 })
  expect(ribbonKnobs(undefined)).toEqual({ play: 0, bpm: 100, win: 0 })
  // a white skin cannot make the app unreadable
  expect(JSON.stringify(ampColors({ night: '#ffffff', accent: '#ffffff', second: '#ffffff', bright: '#ffffff' }))).toContain('DECKAMP')
})
