import { expect, mock, test } from 'claude-code/testing'

import { gameNow, scoreCard, scoresIn, vivid, whenOf } from './cards'
import { EVERY, GAP_MS, NO_PICK, PLAIN, REST_MS, STAY_MS, activityOf, isOver, jobOf, keyOf, nextPick, pictureOf, poolOf, themed, wordsFor, workNow } from './choose'
import { THEMES, dressOf, inkOf, themeOf } from './outfits'
import { SIZE, actOf } from './pal'
import { poseNow, scoredNow } from './register'
import { fansOf, gameOf, liveOf, merged, readScores } from './scores'
import type { Activity } from './moods'
import type { Card } from './cards'
import type { ScoreGame, Scores, SidePick } from '../types'

const NOW = 1_798_512_000_000
const HOUR = 3_600_000
const game = (more: Partial<ScoreGame> = {}): ScoreGame => ({
  id: '1', sport: 'nfl', league: 'NFL', state: 'in', kickoff: NOW - HOUR, detail: '2:00 - 4th', note: '3rd & 19',
  away: { abbr: 'AAA', score: '10', isMine: false, key: 'a', hasBall: true }, home: { abbr: 'BBB', score: '17', isMine: true, key: 'b' }, ...more,
})
const colors: Scores['colors'] = { a: ['003c7f', 'c9243f'], b: ['0076b6', 'bbbbbb'] }
const CALM = { doneAt: 0, cheerAt: 0, cheer: '', waits: 0, waitAt: 0 }

/** Nothing of a card may stand outside it, and no line may be longer than its room. */
const fits = (c: Card): string => {
  const wrong: string[] = []
  const inside = (what: string, x: number, y: number, w: number, h: number): void => {
    if (x < -0.01 || y < -0.01 || x + w > c.w + 0.01 || y + h > c.h + 0.01) wrong.push(`${what} ${[x, y, w, h].map(v => v.toFixed(2)).join(' ')}`)
  }
  c.plates.forEach((p, i) => inside(`plate ${i}`, p.x, p.y, p.w, p.h))
  c.arts.forEach(a => inside(a.key, a.x, a.y, a.w * a.u, a.h * a.u * 0.491))
  c.lines.forEach(l => { inside(l.text, l.x, l.y, l.w, 1); if (l.text.length > l.w + 0.01) wrong.push(`long: ${l.text}`) })
  return wrong.join(' | ')
}

test('the card stays inside its edges, narrow and wide', () => {
  for (const w of [13, 15, 17]) {
    const big = game({ home: { ...game().home, abbr: 'LONG', score: '108' }, away: { ...game().away, score: '101' } })
    for (const g of [game(), big, game({ state: 'pre' }), game({ state: 'post', detail: 'Final/OT' }), game({ detail: "90'+12' - Second Half", note: '' })]) expect(fits(scoreCard(g, colors, w))).toBe('')
  }
})

test('every pose stays inside the picture', () => {
  for (const pose of ['sleep', 'idle', 'work', 'done', 'cheer', 'wave'] as const)
    for (const frame of actOf(pose, 3).frames) for (const [x, y, w, h] of frame) expect(x >= -0.01 && y >= -0.6 && x + w <= SIZE.w + 0.01 && y + h <= SIZE.h + 0.01 ? '' : `${pose} ${x} ${y} ${w} ${h}`).toBe('')
})

test('the mood: a score, then work, then a finished turn, then a message that came, then rest', () => {
  const d = { ...CALM, doneAt: NOW - 10_000, waits: 2, waitAt: NOW }
  expect(poseNow({ ...d, cheerAt: NOW - 1000 }, true, NOW)).toBe('cheer')
  expect(poseNow(d, true, NOW)).toBe('work')
  expect(poseNow(d, false, NOW)).toBe('done')
  expect(poseNow(d, false, NOW + 60_000)).toBe('wave')
  // he does not wave all day for the same messages, nor for none
  expect(poseNow(d, false, NOW + 200_000)).toBe('idle')
  expect(poseNow({ ...d, waits: 0 }, false, NOW + 60_000)).toBe('idle')
  expect(poseNow(d, false, NOW + HOUR)).toBe('sleep')
})

test('the game that is picked, and how soon it is read again', () => {
  const next = game({ id: '2', state: 'pre', kickoff: NOW + 2 * HOUR })
  const over = game({ id: '3', state: 'post', ended: NOW - HOUR })
  expect(gameNow([next, over, game()], NOW)?.id).toBe('1')
  expect(gameNow([next, over, game()], NOW, '1')?.id).toBe('3')
  expect(gameNow([next, { ...over, ended: NOW - 3 * HOUR }], NOW)?.id).toBe('2')
  expect(gameNow([{ ...next, kickoff: NOW + 20 * HOUR }], NOW)).toBe(undefined)
  expect(scoresIn([next, game()], NOW)).toBe(40)
  expect(scoresIn([next], NOW)).toBe(900)
  expect(scoresIn([{ ...next, kickoff: NOW + 120_000 }], NOW)).toBe(120)
})

test('a kickoff is today, or a weekday; a finished game has no ball', () => {
  const noon = new Date(2026, 11, 28, 12).getTime()
  expect([whenOf(noon + 5 * HOUR, noon), whenOf(noon + 12.5 * HOUR, noon)].join()).toBe('Today 5:00 PM,Tue 12:30 AM')
  expect(scoreCard(game(), colors, 15).plates.length - scoreCard(game({ state: 'post' }), colors, 15).plates.length).toBe(1)
})

test('a cheer is for a team of yours, and only for points', () => {
  const at = (home: string, away: string): Scores => ({ at: 1, colors, games: [game({ home: { ...game().home, score: home }, away: { ...game().away, score: away } })] })
  expect(scoredNow(at('17', '10'), at('24', '10'))).toBe(vivid('0076b6'))
  expect(scoredNow(at('17', '10'), at('17', '17'))).toBe('')
  expect(scoredNow(null, at('17', '10'))).toBe('')
})

const world = (on: any, state: Record<string, any> = {}, stored: Record<string, any> = {}): Record<string, any> => {
  on('state.get', (_: any, e: any) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_: any, e: any) => { state[e.key] = e.value; return { value: { isSet: true, version: 2 } } })
  on('store.get', (_: any, e: any) => ({ value: stored[e.key] }))
  on('store.set', (_: any, e: any) => { stored[e.key] = e.value; return { value: undefined } })
  on('command.register', (_: any, e: any) => ({ value: { command: e.name } }))
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '' } }))
  return state
}
const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 }, command: 'sidekick' } as const
const site = (maxColumns: number, surface = 'desktop', isWorking = false) => ({ plugin: 'sidekick', component: 'BesidePrompt', requestId: 'site:beside', surface, props: { maxColumns, floatRows: 14, floatColumns: 132, isWorking, view: { agentId: null } } }) as never
const seen = async (ui: any): Promise<string> => {
  const [clients, texts] = [await ui.findAll({ type: 'Client' }), await ui.findAll({ type: 'Text' })]
  return [...clients.map((c: any) => String(c.key ?? c.props.key)), ...texts.map((t: any) => t.children.join(''))].join(' | ')
}

test('what stands beside the box: by room, by the switches, and nothing in the terminal', async ($, on) => {
  const state = world(on, { parts: { claude: true, score: true }, scores: { at: 1, colors, games: [game({ kickoff: Date.now() - HOUR })] }, days: CALM })
  const draw = async (e: never): Promise<string> => { const ui = await $.ui.mount(e); const got = await seen(ui); await ui.unmount(); return got }
  const all = await draw(site(15))
  // which of his ways to sleep it is, is the pick's to say; that it is the same at every drawing is a test of its own
  const asleep = (text: string): boolean => poolOf('sleep', '').some(id => text === `claude-${id}-0`)
  expect(asleep(all.split(' | ')[0] ?? '')).toBe(true)
  expect(['score-n2', 'LIVE', '3rd & 19'].filter(x => !all.includes(x)).join()).toBe('')
  const thinks = (await draw(site(15, 'desktop', true))).split(' | ')[0] ?? ''
  expect(poolOf('think', '').some(id => thinks === `claude-${id}-0`)).toBe(true)
  // a narrower side drops the card first, then him
  expect(asleep(await draw(site(11)))).toBe(true)
  expect(await draw(site(6))).toBe('')
  expect(await draw(site(15, 'terminal'))).toBe('')
  // a game that Stadium shows gets no card
  Object.assign(state, { sceneUp: 'stadium', view: { id: '1' } })
  expect((await draw(site(15))).includes('LIVE')).toBe(false)
  await $.command.run({ ...RUN, args: 'off' } as never)
  expect(await draw(site(15))).toBe('')
  // a sample shows whatever is off, and a word it does not know changes nothing
  await $.command.run({ ...RUN, args: 'try game' } as never)
  expect((await draw(site(15))).includes('HOME')).toBe(true)
  await $.command.run({ ...RUN, args: 'try somersault' } as never)
  expect(state.sample).toBe('game')
})

test('out of the box there is only him; the card comes when it is asked for, and on brings him back', async ($, on) => {
  const state = world(on, { scores: { at: 1, colors, games: [game({ kickoff: Date.now() - HOUR })] }, days: CALM, pick: { ...NO_PICK, key: 'sleep ', id: 'sleep' } })
  const draw = async (): Promise<string> => { const ui = await $.ui.mount(site(15)); const got = await seen(ui); await ui.unmount(); return got }
  const say = async (args: string): Promise<string> => String(((await $.command.run({ ...RUN, args } as never)) as any).text)
  expect(await draw()).toBe('claude-sleep-0')
  // with no teams picked it says where they come from
  expect((await say('score on')).includes('/stadium add')).toBe(true)
  // no teams, so no games are kept; once there are some, the card is there
  expect(await draw()).toBe('claude-sleep-0')
  state.scores = { at: 1, colors, games: [game({ kickoff: Date.now() - HOUR })] }
  expect((await draw()).includes('LIVE')).toBe(true)
  await say('off')
  expect(await draw()).toBe('')
  await say('on')
  expect(await draw()).toBe('claude-sleep-0')
})

// ---- the scores
const event = (id: string, state: string, home: string, away: string, score = ['7', '3']) => ({
  id, date: new Date(NOW - HOUR).toISOString(),
  competitions: [{ status: { type: { state, shortDetail: '5:00 - 2nd' } }, competitors: [{ homeAway: 'home', score: { displayValue: score[0] }, team: { id: '1', abbreviation: home } }, { homeAway: 'away', score: score[1], team: { id: '2', abbreviation: away } }] }],
})
test('the teams are the ones picked in Stadium, and a game out of the feed is read or left out', () => {
  expect(fansOf({ nfl: 'sf', rugby: 'IRE', nhl: 'a/../b' })).toEqual([{ sport: 'nfl', team: 'SF' }])
  expect(fansOf(undefined)).toEqual([])
  const fan = { sport: 'nfl', team: 'AAA' }
  const got = gameOf(event('9', 'in', 'AAA', 'BBB'), fan)!
  expect([got.league, got.state, got.home.score, got.away.score, got.home.isMine, got.away.isMine].join()).toBe('NFL,in,7,3,true,false')
  for (const odd of [undefined, {}, { competitions: [] }, event('9', 'in', 'CCC', 'BBB')]) expect(gameOf(odd, fan)).toBe(undefined)
  const now = liveOf(got, { ...event('9', 'in', 'AAA', 'BBB', ['14', '3']), competitions: [{ ...event('9', 'in', 'AAA', 'BBB', ['14', '3']).competitions[0], situation: { possession: '2', shortDownDistanceText: '1st & 10' } }] }, NOW)
  expect([now.home.score, now.away.hasBall, now.home.hasBall, now.note, now.ended].join()).toBe('14,true,false,1st & 10,')
  expect(liveOf(got, undefined, NOW)).toEqual(got)
  const over = liveOf(got, event('9', 'post', 'AAA', 'BBB'), NOW)
  expect(over.ended).toBe(NOW)
  // the team's page has moved on to its next game: the one that ended stays two hours
  const next = gameOf(event('10', 'pre', 'BBB', 'AAA'), fan)!
  expect(merged([over], [next], NOW + HOUR).map(g => g.id).join()).toBe('10,9')
  expect(merged([over], [next], NOW + 3 * HOUR).map(g => g.id).join()).toBe('10')
})
test('one file serves every thread, and a feed that does not answer is left alone for a while', async () => {
  let text = ''
  const asked: string[] = []
  let isUp = true
  const $ = {
    env: { get: async () => '/home/someone' }, ui: { log: () => {} },
    fs: { read: async () => { if (text === '') throw new Error('ENOENT'); return text }, write: async (_: string, body: string) => { text = body } },
    http: { fetch: async (url: string) => { asked.push(url); return isUp ? { ok: true, status: 200, text: JSON.stringify({ team: { id: '1', color: '112233', alternateColor: 'ffffff', nextEvent: [{ ...event('9', 'pre', 'AAA', 'BBB'), date: new Date(Date.now() + 48 * HOUR).toISOString() }] } }) } : { ok: false, status: 503, text: '' } } },
  } as never
  const fans = [{ sport: 'nfl', team: 'AAA' }]
  const first = await readScores($, fans, 60_000)
  expect([first.games.length, first.colors['nfl/1']?.join(), asked.join()].join(' ')).toBe('1 112233,ffffff https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/aaa')
  await readScores($, fans, 60_000)
  expect(asked.length).toBe(1)
  // other teams are another question
  await readScores($, [{ sport: 'nhl', team: 'AAA' }], 60_000)
  expect(asked.length).toBe(2)
  isUp = false
  await readScores($, [{ sport: 'nhl', team: 'AAA' }], 0)
  const tries = asked.length
  expect((await readScores($, [{ sport: 'nhl', team: 'AAA' }], 60_000)).games.length).toBe(1)
  expect(asked.length).toBe(tries)
})

// ---- his moods
const ACTIVITIES: readonly Activity[] = ['idle', 'done', 'sleep', 'wave', 'cheer', 'crew', 'read', 'write', 'run', 'search', 'talk', 'paint', 'think']
const SCENES = ['', 'reef', 'vegas', 'stadium', 'stadium-hoops', 'stadium-rink', 'stadium-pitch', 'stadium-rugby', 'code-rain', 'frozen', 'googie', 'claudeboy']

test('there are enough of each: four for idle, done, sleep and wave, two for a cheer and for each kind of work', () => {
  const few = ACTIVITIES.filter(a => poolOf(a, '').length < (!['idle', 'done', 'sleep', 'wave'].includes(a) ? 2 : 4))
  expect(few.join()).toBe('')
  expect(ACTIVITIES.filter(a => !['idle', 'done', 'sleep', 'wave', 'cheer', 'crew'].includes(a)).flatMap(a => poolOf(a, '')).length >= 4).toBe(true)
  // every word shows one thing only, and the first six are still there
  expect(new Set(EVERY).size).toBe(EVERY.length)
  expect(['sleep', 'idle', 'work', 'done', 'cheer', 'wave'].filter(w => !PLAIN.includes(w)).join()).toBe('')
})

test('every picture on every theme stays inside, in six frames at most and 70 pieces a frame, at no less than two beats', () => {
  const wrong: string[] = []
  for (const word of EVERY) for (const scene of SCENES) {
    const act = pictureOf(word, { scene, count: 7 })
    if (act.frames.length > 6 || act.frames.length < 2 || act.hold < 2) wrong.push(`${word}: ${act.frames.length} frames, hold ${act.hold}`)
    act.frames.forEach((frame, i) => {
      if (frame.length > 70 || frame.length < 10) wrong.push(`${word} ${scene} ${i}: ${frame.length} pieces`)
      for (const [x, y, w, h, color] of frame) if (!(x >= -0.01 && y >= -0.51 && w > 0 && h > 0 && x + w <= SIZE.w + 0.01 && y + h <= SIZE.h + 0.01 && /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(color))) wrong.push(`${word} ${scene} ${i}: ${[x, y, w, h, color].join(' ')}`)
    })
  }
  expect(wrong.slice(0, 5).join(' | ')).toBe('')
})

test('the pick: the same state gives the same one, it is never the last one again, and in time each has its turn', () => {
  for (const theme of ['', ...THEMES] as const) for (const activity of ACTIVITIES) {
    let was: SidePick = { ...NO_PICK, at: NOW }
    const seen = new Set<string>()
    for (let i = 0; i < 90; i += 1) {
      const next = nextPick(was, activity, theme, NOW + i * 1000)
      // what a drawing works out before the pick is kept is the pick that is kept, whatever the time is by then
      expect(nextPick(was, activity, theme, NOW + i * 1000 + 77).id).toBe(next.id)
      if (next.id === was.id || !poolOf(activity, theme).includes(next.id)) throw new Error(`${activity} ${theme}: ${was.id} then ${next.id}`)
      seen.add(next.id)
      was = next
    }
    expect(seen.size).toBe(new Set(poolOf(activity, theme)).size)
  }
  // nor after something else came in between
  const first = nextPick({ ...NO_PICK, at: NOW }, 'paint', '', NOW)
  const back = nextPick(nextPick(first, 'think', '', NOW + 1), 'paint', '', NOW + 2)
  expect(back.id === first.id).toBe(false)
  expect([isOver(first, keyOf('paint', ''), NOW + STAY_MS - 1), isOver(first, keyOf('paint', ''), NOW + STAY_MS), isOver(first, keyOf('paint', 'vegas'), NOW), isOver(first, keyOf('done', ''), NOW)].join()).toBe('false,true,true,true')
})

test('what each tool is, by its name', () => {
  const table: Record<string, string> = {
    Read: 'read', Grep: 'read', Glob: 'read', Edit: 'write', Write: 'write', NotebookEdit: 'write', Bash: 'run', Monitor: 'run', WebSearch: 'search', WebFetch: 'search', Agent: 'talk', SendMessage: 'talk', AskUserQuestion: 'talk', ExitPlanMode: 'think',
    mcp__Claude_Browser__read_page: 'search', 'mcp__claude-in-chrome__navigate': 'search', mcp__art__generate_image: 'paint', mcp__visualize__show_widget: 'paint', mcp__easel__chart: 'paint', mcp__team__ask_agent: 'talk',
    mcp__x__slack_send_message: 'talk', mcp__x__research_context: 'search', 'mcp__cloud__list-pods': 'read', 'mcp__cloud__create-pod': 'write', mcp__Desktop_Commander__start_process: 'run', SomethingNew: 'run',
  }
  expect(Object.keys(table).filter(tool => jobOf(tool) !== table[tool]).map(tool => `${tool}: ${jobOf(tool)}`).join()).toBe('')
})

test('the kind of work changes every few seconds at most, and rest is thinking', () => {
  const n = { calls: 1, wants: 'read' as const, restAt: 0, kindAt: NOW }
  expect(workNow('think', n, NOW + 1000)).toEqual({ kind: 'think', wait: GAP_MS - 1000 })
  expect(workNow('think', n, NOW + GAP_MS)).toEqual({ kind: 'read', wait: 0 })
  expect(workNow('read', { ...n, calls: 0, restAt: NOW + 1000 }, NOW + 2000)).toEqual({ kind: 'read', wait: REST_MS - 1000 })
  expect(workNow('read', { ...n, calls: 0, restAt: NOW + 1000 }, NOW + 1000 + REST_MS)).toEqual({ kind: 'think', wait: 0 })
  expect(workNow('think', { ...n, calls: 0 }, NOW + HOUR)).toEqual({ kind: 'think', wait: 0 })
  // one that took a blink is shown all the same
  expect(workNow('think', { ...n, calls: 0, kindAt: 0, restAt: NOW }, NOW + 1)).toEqual({ kind: 'read', wait: REST_MS - 1 })
})

test('while helpers run he is with them, unless he has something else in hand', async ($, on) => {
  const all = (many: number): string => (['think', 'talk', 'read'] as const).map(kind => activityOf('work', kind, many)).concat((['idle', 'sleep', 'done', 'wave', 'cheer'] as const).map(p => activityOf(p, 'think', many))).join()
  expect(all(0)).toBe('think,talk,read,idle,sleep,done,wave,cheer')
  expect(all(2)).toBe('crew,crew,read,crew,crew,done,wave,cheer')
  const pieces = (many: number): number => pictureOf('crew', { count: many }).frames[1]?.length ?? 0
  expect(pieces(1) < pieces(2) && pieces(2) < pieces(3) && pieces(3) === pieces(8)).toBe(true)
  // counted as a helper starts and ends
  const state = world(on, { days: CALM, pick: { ...NO_PICK, at: NOW } })
  const clock = mock.clock(on, { now: NOW })
  const list = [{ id: 'a', status: 'running' }, { id: 'b', status: 'running' }, { id: 'c', status: 'completed' }]
  on('agent.list', () => ({ value: list }) as never)
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }) as never)
  await $.turn.start({ text: 'x', turnId: 't2', agentId: 'b' } as never)
  await clock.settle()
  expect(state.helpers).toBe(2)
  const ui = await $.ui.mount(site(15))
  expect(['claude-crew-2', 'claude-tower-2'].includes(await seen(ui))).toBe(true)
  await ui.unmount()
  list.length = 0
  await $.turn.complete({ turnId: 't2', agentId: 'b', answer: '', reason: 'end' } as never)
  await clock.settle()
  expect(state.helpers).toBe(0)
  expect(state.pick.key).toBe('sleep ')
})

test('the theme is read off the name of its scene', () => {
  expect(['vegas', 'stadium', 'stadium-rink', 'code-rain', 'frozen', 'googie', 'reef', 'paper', ''].map(themeOf).join()).toBe('vegas,stadium,stadium,rain,frozen,googie,reef,,')
  expect([inkOf('code-rain', 'cyan'), inkOf('code-rain', 'red'), inkOf('code-rain', 'nonsense')].join()).toBe('#33d9ff,#ff4b4b,#1aff6a')
})

for (const [theme, scene] of [['vegas', 'vegas'], ['stadium', 'stadium'], ['rain', 'code-rain'], ['frozen', 'frozen'], ['googie', 'googie'], ['reef', 'reef']] as const)
  test(`${theme}: a costume on what he always does, three doings or more of his own, one of them for a finished turn`, async ($, on) => {
    const colorsOf = (word: string, at: string): string[] => pictureOf(word, { scene: at }).frames.flat().map(p => p[4])
    const worn = [...dressOf(theme).hat, ...dressOf(theme).face, ...dressOf(theme).chest].map(p => p[4])
    expect(worn.length > 3).toBe(true)
    // the hat or the shades in idle, and something of the theme even where a doing brings its own hat
    expect(worn.filter(c => !colorsOf('idle', scene).includes(c)).join()).toBe('')
    expect(colorsOf('work', scene).some(c => worn.includes(c) && !colorsOf('work', '').includes(c))).toBe(true)
    expect(JSON.stringify(pictureOf('idle', { scene: 'antfarm' }))).toBe(JSON.stringify(pictureOf('idle')))
    const own = themed(theme)
    expect(own.length >= 3 && poolOf('idle', theme).some(w => own.includes(w)) && poolOf('done', theme).some(w => own.includes(w))).toBe(true)
    expect(ACTIVITIES.filter(a => poolOf(a, '').some(w => own.includes(w))).join()).toBe('')
    // on screen: the Deck's word for the theme, or the band's where there is no Deck; another theme is as none
    const state = world(on, { days: { ...CALM, doneAt: Date.now() - 60_000 }, pick: { ...NO_PICK, at: NOW }, themeNow: scene })
    const draw = async (): Promise<string> => { const ui = await $.ui.mount(site(15)); const got = await seen(ui); await ui.unmount(); return got }
    const drawn = await draw()
    expect(poolOf('idle', theme).some(id => drawn === `claude-${id}-0-${scene}`)).toBe(true)
    expect(await draw()).toBe(drawn)
    delete state.themeNow
    state.scene = scene
    expect(await draw()).toBe(drawn)
    state.scene = 'antfarm'
    const plain = await draw()
    expect(poolOf('idle', '').some(id => plain === `claude-${id}-0`)).toBe(true)
  })

test('a tool call goes on as it came, at once, and leaves nothing but its kind', async ($, on) => {
  const state = world(on, { days: CALM, work: { isOn: true, kind: 'think' }, pick: { ...NO_PICK, at: NOW } })
  const clock = mock.clock(on, { now: NOW })
  const heard: any[] = []
  on('tool.call', (_: any, e: any) => { heard.push(e); return { result: { stdout: 'forty-two', stderr: '' }, text: 'forty-two' } as never })
  const said = await ($ as any).tool.call({ tool: 'Bash', command: 'echo a-secret-word' } as never)
  expect(heard.length).toBe(1)
  expect(heard[0].command).toBe('echo a-secret-word')
  expect((said as any).text).toBe('forty-two')
  await clock.settle()
  expect(state.work).toEqual({ isOn: true, kind: 'run' })
  expect(poolOf('run', '').includes(state.pick.id)).toBe(true)
  expect(JSON.stringify(state).includes('secret')).toBe(false)
})

test('a helper\'s tools are not his, and a tool with no turn running changes nothing', async ($, on) => {
  const state = world(on, { days: CALM, work: { isOn: true, kind: 'think' }, pick: { ...NO_PICK, at: NOW } })
  const clock = mock.clock(on, { now: NOW })
  on('tool.call', () => ({ result: {}, text: 'ok' }) as never)
  await ($ as any).tool.call({ tool: 'Edit', file_path: 'a', old_string: 'b', new_string: 'c', agentId: 'helper-1' } as never)
  await clock.settle()
  expect(state.work).toEqual({ isOn: true, kind: 'think' })
  state.work = { isOn: false, kind: 'think' }
  await ($ as any).tool.call({ tool: 'Edit', file_path: 'a', old_string: 'b', new_string: 'c' } as never)
  await clock.settle()
  expect(state.work).toEqual({ isOn: false, kind: 'think' })
})

test('a tool call goes on even where nothing can be kept', async ($, on) => {
  on('state.get', () => { throw new Error('no state') })
  mock.clock(on, { now: NOW })
  on('tool.call', () => ({ result: {}, text: 'fine' }) as never)
  expect(((await ($ as any).tool.call({ tool: 'Read', file_path: 'a' } as never)) as any).text).toBe('fine')
})

test('a turn: he thinks as it starts, is glad when it ends, and nothing flashes by where the app is a moment behind', async ($, on) => {
  const state = world(on, { days: CALM, pick: { ...NO_PICK, at: NOW } })
  const clock = mock.clock(on, { now: NOW })
  on('turn.start', (_: any, e: any) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: 'done' }) as never)
  const draw = async (isWorking: boolean): Promise<string> => { const ui = await $.ui.mount(site(15, 'desktop', isWorking)); const got = await seen(ui); await ui.unmount(); return got }
  const before = await draw(true)
  await $.turn.start({ text: 'hello', turnId: 't1' } as never)
  await clock.settle()
  expect(state.work).toEqual({ isOn: true, kind: 'think' })
  expect(await draw(true)).toBe(before)
  expect(before).toBe(`claude-${state.pick.id}-0`)
  const ending = await draw(false)
  await $.turn.complete({ turnId: 't1', answer: 'done', reason: 'end' } as never)
  expect(state.pick.key).toBe('done ')
  expect(state.work.isOn).toBe(false)
  expect([ending, await draw(true), await draw(false)].join()).toBe(Array(3).fill(`claude-${state.pick.id}-0`).join())
})

test('/sidekick try: any word, a theme\'s in its own costume, and all of them in turn until stop', async ($, on) => {
  const state = world(on, { days: CALM })
  const clock = mock.clock(on, { now: NOW })
  const draw = async (): Promise<string> => { const ui = await $.ui.mount(site(15)); const got = await seen(ui); await ui.unmount(); return got }
  const run = async (args: string): Promise<string> => { const said: any = await $.command.run({ ...RUN, args } as never); return String(said.text) }
  for (const word of ['sleep', 'work', 'juggle', 'slot', 'fishing']) {
    await run(`try ${word}`)
    expect(await draw()).toBe(`claude-${word}-2`)
  }
  await clock.advance(45_000)
  expect(state.sample).toBe('')
  expect((await run('try googie')).includes('carhop')).toBe(true)
  const seenWords = [state.sample]
  for (let i = 0; i < 4; i += 1) { await clock.advance(4_000); seenWords.push(state.sample) }
  expect(seenWords.join()).toBe([...themed('googie'), ''].join())
  expect((await run('try all')).startsWith(`${EVERY.length} samples`)).toBe(true)
  await clock.advance(8_000)
  expect(state.sample).toBe(EVERY[2])
  await run('try stop')
  await clock.advance(20_000)
  expect(state.sample).toBe('')
  expect(wordsFor('themes').length).toBe(THEMES.flatMap(themed).length)
})
