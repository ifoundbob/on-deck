import { expect, test } from 'claude-code/testing'

import { inPhosphor } from './claudeboy'
import { NO_PICK, PLAIN, pictureOf, themed, wordsFor } from './choose'

const NOW = 1_798_512_000_000
const SITE = { plugin: 'sidekick', component: 'BesidePrompt', requestId: 'site:beside', surface: 'desktop', props: { maxColumns: 15, floatRows: 14, floatColumns: 132, isWorking: false, view: {} } }
const LIGHTS = { green: ['#08190a', '#ffb347'], amber: ['#1a0d04', '#ff7e5c'], blue: ['#07111d', '#ffb347'], white: ['#111412', '#ffb347'], red: ['#1b0807', '#ffc44d'] } as const

test('on the Claude-Boy all he does is in the one light; only a waiting number, a team that scored and the lamps are not', () => {
  const colorsOf = (word: string, boy: string): Set<string> => new Set(pictureOf(word, { scene: 'claudeboy', boy, count: 3, color: '#0076b6' }).frames.flat().map(p => p[4]))
  const leans = (c: string, light: string): boolean => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
    return light === 'green' ? g > r && g > b : light === 'blue' ? b > r && b >= g : light === 'white' ? Math.max(r, g, b) - Math.min(r, g, b) < 24 : r > g && r > b
  }
  const wrong: string[] = []
  for (const [light, [dark, lamp]] of Object.entries(LIGHTS)) for (const word of [...PLAIN, ...themed('claudeboy')]) {
    const got = colorsOf(word, light)
    if (got.has('#d97757') || got.has('#2b1712') || !got.has(dark)) wrong.push(`${word} ${light}: ${[...got].join()}`)
    for (const c of got) if (c !== lamp && c !== '#0076b6' && !leans(c, light)) wrong.push(`${word} ${light}: ${c}`)
    if (got.has('#0076b6') !== (word === 'cheer' || word === 'banner')) wrong.push(`${word} ${light}: the team's colour`)
  }
  expect(wrong.slice(0, 5).join(' | ')).toBe('')
  // a light that is not known is green, and glass stays as clear as it was
  expect(JSON.stringify(pictureOf('idle', { scene: 'claudeboy', boy: 'plaid' }))).toBe(JSON.stringify(pictureOf('idle', { scene: 'claudeboy' })))
  const shade = (c: string): string => inPhosphor([[[0, 0, 1, 1, c]]], 'green')[0]?.[0]?.[4] ?? ''
  expect(shade('#8fdcff30')).toBe(`${shade('#8fdcff')}30`)
  // another theme's doing, tried here, keeps its own costume and colours
  expect(JSON.stringify(pictureOf('slot', { scene: 'claudeboy' }))).toBe(JSON.stringify(pictureOf('slot', { scene: 'vegas' })))
  expect(wordsFor('claude-boy').join()).toBe('wrist,meter,robot,flare,camp')
})

test('on screen he takes the light that is picked, and his own colours by the metal case', async ($, on) => {
  const state: Record<string, any> = { days: { doneAt: Date.now() - 60_000, cheerAt: 0, cheer: '', waits: 0, waitAt: 0 }, pick: { ...NO_PICK, at: NOW }, themeNow: 'claudeboy', boyPrefs: { color: 'red', style: 'glass' } }
  on('state.get', (_: any, e: any) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_: any, e: any) => { state[e.key] = e.value; return { value: { isSet: true, version: 2 } } })
  on('store.get', () => ({ value: undefined }))
  const frames = async (): Promise<string> => {
    const ui = await $.ui.mount(SITE as never)
    const got = JSON.stringify(((await ui.findAll({ type: 'Client' })) as any[]).map(one => one.props))
    await ui.unmount()
    return got
  }
  expect((await frames()).includes('#1b0807')).toBe(true)
  state.boyPrefs = { color: 'blue', style: 'glass' }
  const glass = await frames()
  expect(glass.includes('#07111d') && !glass.includes('#d97757')).toBe(true)
  state.boyPrefs = { color: 'blue', style: 'case' }
  const cased = await frames()
  expect(cased.includes('#d97757') && cased.includes('#2b1712')).toBe(true)
  // another theme never reads it
  state.themeNow = 'reef'
  expect((await frames()).includes('#07111d')).toBe(false)
})
