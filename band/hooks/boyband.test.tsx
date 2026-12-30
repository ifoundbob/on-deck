import { expect, test } from 'claude-code/testing'

import { boyBand, boyInks, inPhosphor, spell } from './boyband'

const NOW = 1_797_000_000_000
const REST = { isWorking: false, isWaiting: false, isTrouble: false, won: null, since: 0, took: 0 }
const BAND = { plugin: 'on-deck-band', component: 'AbovePrompt', requestId: 'above-prompt', surface: 'desktop', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 90, scroll: { offset: 0, bodyRows: 20 }, view: {} } } as const

test('on the Claude-Boy the band is the pulse in five lights and both frames, with how things stand and a clock', () => {
  const says = { 'STANDING BY': REST, WORKING: { ...REST, isWorking: true, since: NOW - 161_000 }, 'YOUR TURN': { ...REST, isWaiting: true, took: 252_000 }, TROUBLE: { ...REST, isWorking: true, isTrouble: true, isWaiting: true }, JACKPOT: { ...REST, won: 'Map <built> & installed' } }
  const seen = new Set<string>()
  for (const color of ['green', 'amber', 'blue', 'white', 'red'] as const) for (const frame of ['glass', 'case'] as const) for (const [word, now] of Object.entries(says)) {
    const { svg, alt } = boyBand(NOW, color, frame, now)
    seen.add(svg)
    expect(svg.startsWith('<svg ') && svg.endsWith('</svg>') && !/undefined|NaN/.test(svg) && svg.length < 30_000).toBe(true)
    expect(svg.includes('prefers-reduced-motion') && svg.includes(`>${word}</text>`) && alt.length > 0).toBe(true)
    expect((svg.match(/<svg/g) ?? []).length === (svg.match(/<\/svg>/g) ?? []).length).toBe(true)
  }
  expect(seen.size).toBe(50)
  // the clock turns by itself, and starts from where the turn is: 2 minutes 41 into it, the seconds' wheel stands at 1
  const work = boyBand(NOW, 'green', 'glass', says.WORKING).svg
  expect(work.includes('class="pb-s" style="animation-delay:-1.00s"') && work.includes('class="pb-m" style="animation-delay:-161.00s"')).toBe(true)
  expect(boyBand(NOW, 'green', 'glass', { ...says.WORKING, since: 0 }).svg.includes('pb-clock"')).toBe(false)
  expect(boyBand(NOW, 'green', 'glass', says['YOUR TURN']).svg.includes('TOOK 04:12')).toBe(true)
  expect(boyBand(NOW, 'green', 'glass', says.JACKPOT).svg.includes('Map &lt;built&gt; &amp; installed')).toBe(true)
  expect([spell(0), spell(59_400), spell(3_852_000)].join()).toBe('00:00,00:59,1:04:12')
  expect(inPhosphor('#ff5a4f', boyInks('red'))).toBe(boyInks('red').lamp)
})

test('the strip follows the Deck’s light and frame, times the turn, and writes nothing on any other theme', async ($, on) => {
  const state: Record<string, unknown> = {}, wrote: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    wrote.push(e.key)
    state[e.key] = e.value
    return { value: { isSet: true, version: wrote.length } }
  })
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }) as never)
  on('turn.complete', () => ({ text: 'Done.' }) as never)
  const look = async (): Promise<string> => {
    const ui = await $.ui.mount(BAND as never)
    const all = (await ui.findAll({ type: 'Svg' })).map(one => String(one.props.source)).join('')
    await ui.unmount()
    return all
  }
  state.scene = 'vegas'
  await $.turn.start({ text: 'go', turnId: 'one' } as never)
  await $.turn.complete({ answer: 'Done.' } as never)
  expect(wrote.filter(key => key === 'since' || key === 'took').join()).toBe('')

  state.scene = 'claudeboy'
  await $.turn.start({ text: 'go', turnId: 'two' } as never)
  expect(Number(state.since) > 0).toBe(true)
  Object.assign(state, { busy: 1, boyPrefs: { color: 'red', style: 'case' }, since: Date.now() - 252_000 })
  const work = await look()
  expect(work.includes('>WORKING</text>') && work.includes('pb-clock') && work.includes(boyInks('red').ink)).toBe(true)
  await $.turn.complete({ answer: 'Done.' } as never)
  expect([state.since, Number(state.took) >= 252_000]).toEqual([0, true])
  Object.assign(state, { busy: 0, pastryWait: Date.now() })
  expect((await look()).includes('TOOK 04:12')).toBe(true)
})
