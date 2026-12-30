import { expect, test } from 'claude-code/testing'
import { reefBand } from './reefband'

const NOW = 1_798_500_000_000
const REST = { isBusy: false, isFeeding: false, isNight: false }
const bubbles = (svg: string): number => (svg.match(/class="rb-u"/g) ?? []).length

test('the floor of the tank is a whole picture in every mood, with more bubbles while Claude works and a night of its own', () => {
  const still = reefBand(NOW, REST).svg
  for (const now of [REST, { ...REST, isBusy: true }, { ...REST, isFeeding: true }, { ...REST, isNight: true }]) {
    const { svg } = reefBand(NOW, now)
    expect(svg.startsWith('<svg ') && svg.endsWith('</svg>') && !/undefined|NaN/.test(svg) && svg.length < 60_000).toBe(true)
    expect(svg.includes('prefers-reduced-motion')).toBe(true)
  }
  expect(bubbles(reefBand(NOW, { ...REST, isBusy: true }).svg) > bubbles(still)).toBe(true)
  expect(reefBand(NOW, { ...REST, isFeeding: true }).svg === still).toBe(false)
  expect(reefBand(NOW, { ...REST, isNight: true }).alt.includes('by night')).toBe(true)
})

test('on the Reef Tank the band follows the Deck: its light, its feeding, and Claude at work', async ($, on) => {
  const state: Record<string, unknown> = { scene: 'reef', reefPrefs: { light: 'day', tap: true } }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  const draw = async (): Promise<{ svg: string; alt: string }> => {
    const ui = await $.ui.mount({ plugin: 'claude-code', component: 'AbovePrompt', surface: 'desktop', props: { columns: 100, isFullscreen: false } } as never)
    const one = (await ui.find({ type: 'Svg' } as never)) as any
    await ui.unmount()

    return { svg: String(one?.props.source ?? ''), alt: String(one?.props.alt ?? '') }
  }
  const day = await draw()
  expect(day.alt.startsWith('The floor of the reef tank') && !day.alt.includes('by night')).toBe(true)
  state.busy = 1
  expect(bubbles((await draw()).svg) > bubbles(day.svg)).toBe(true)
  state.busy = 0
  state.reefPrefs = { light: 'night', tap: true }
  expect((await draw()).alt.includes('by night')).toBe(true)
  // another theme has no reef under it
  state.scene = 'paper'
  expect((await draw()).alt.includes('reef')).toBe(false)
})
