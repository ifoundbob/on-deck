import { expect, test } from 'claude-code/testing'
import { kitOf } from './kits'
import { HELMET } from './reef/parts'
import { tankHead, tankScene } from './reef/tank'
import { figure } from './scenes'

const PANE = { plugin: 'on-deck', component: 'Pane', requestId: 'on-deck-daily', surface: 'desktop', props: { title: 'The Deck', isFocused: false, bodyColumns: 48, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } } as const

test('the friend tips the can when the tank is fed, the light is the tank’s own, and your turn is on his sign', async ($, on) => {
  const quote = { kind: 'inspiration', label: 'INSPIRATION', short: 's', title: 't', body: 'b', links: [], footer: 'f' }
  const state: Record<string, unknown> = { themeNow: 'reef', slots: [quote], slotIndex: 0, paneKind: 'tank', reefPrefs: { light: 'day', tap: true } }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('.json') ? '{"reef":"#0c2734"}' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"></svg>' }) as never)
  const drawn = async (): Promise<string> => {
    const ui = await $.ui.mount(PANE as never)
    const all = (await ui.findAll({ type: 'Svg' } as never)).map((one: any) => String(one.props.source)).join('')
    await ui.unmount()

    return all
  }
  const day = await drawn()
  expect(day.includes('REEF TANK') && day.includes('>Tank</text>') && !/Dinner!|by night|Your turn up there/.test(day)).toBe(true)
  state.reefFed = Date.now()
  expect((await drawn()).includes('Dinner!')).toBe(true)
  state.reefFed = 0
  state.reefPrefs = { light: 'night', tap: true }
  expect((await drawn()).includes('The tank by night')).toBe(true)
  state.pastryWait = Date.now()
  expect((await drawn()).includes('Your turn up there!')).toBe(true)
  // another theme has neither the tank on top nor its page
  state.themeNow = ''
  expect(/REEF TANK|>Tank<\/text>/.test(await drawn())).toBe(false)
})

test('the tank is a whole picture in every mood, and stands still when asked to', () => {
  for (const isFeeding of [true, false])
    for (const isNight of [true, false])
      for (const isAsking of [true, false])
        for (const svg of [tankHead({ isFeeding, isNight, isAsking }), tankScene({ isFeeding, isNight, isAsking }).source]) {
          expect(svg.startsWith('<svg ') && svg.endsWith('</svg>') && !/undefined|NaN/.test(svg) && svg.length < 60_000).toBe(true)
          expect(svg.includes('prefers-reduced-motion')).toBe(true)
          expect(svg.includes('class="wag"')).toBe(isAsking)
        }
})

test('its three menu buttons are three pictures, and the one for today holds up a sign when mail waits', () => {
  const menu = kitOf('reef', 'reef')?.menu
  const [today, read, look] = ['today', 'read', 'look'].map(id => menu?.hero?.(id, true, 'busy') ?? '')
  expect(new Set([today, read, look]).size).toBe(3)
  for (const one of [today, read, look]) expect(one !== '' && !/undefined|NaN/.test(one ?? '')).toBe(true)
  expect(menu?.hero?.('today', true, 'asks')).not.toBe(today)
  expect(menu?.hero?.('read', true, 'asks')).toBe(read)
})

test('the diving suit brings its own sleeves: no bare arm beside them, and never the word that asks for them', () => {
  for (const up of ['', 'l', 'r', 'lr'] as const) {
    const suited = figure('claude', 0, 0, { wear: HELMET, up })
    expect(suited.includes('sleeves')).toBe(false)
    expect(suited.includes('x="6.2"')).toBe(false)
    // a raised arm is a long sleeve, one that hangs a short one
    expect(suited.split('height="4.6" fill="#f7fbfd"').length - 1).toBe(up.length)
  }
  expect(figure('claude', 0, 0, { wear: '' }).includes('x="6.2"')).toBe(true)
})
