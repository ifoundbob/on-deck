import { courtSays, courtWhistle, pitchSays, pitchWhistle, rinkSays, rinkWhistle, rugbySays } from './calls'
import type { HoopStep, PitchStep, RinkStep, RugbyStep } from '../types'
import { expect, test } from 'claude-code/testing'
import { kit } from './bandkit'
import { scoreLine } from './board'
import { tellApart, findGame, keysOf, parseGame, parseSlate, isThin, placeIn, reached, shortPlay, viewAt } from './feed'
import { courtBand } from './courtband'
import { footballBand, saysOf } from './gameband'
import { speak } from './bandkit'
import { pitchBand } from './pitchband'
import { rinkBand } from './rinkband'
import { rugbyBand } from './rugbyband'
import { hoopLine } from './court'
import { hoopKeys, hoopViewAt, parseHoops } from './hoops'
import { parseRink, powerAt, rinkKeys, rinkTime, rinkViewAt } from './hockey'
import { periodName, playedAt } from './leagues'
import { rinkLine, rinkScene } from './rink'
import { pitchLine, pitchScene } from './pitch'
import { mergeBoards, parseRugby, rugbySummaryUrl, rugbyViewAt } from './rugby'
import { rugbyLine, rugbyScene } from './rugbyfield'
import { parseSoccer, pitchKeys, pitchViewAt } from './soccer'
import { anyGame, askEvery } from './register'

// An hour or two from now: the mod shows a play once its time has come, so with a fixed date these tests failed when it passed.
const WALL = Math.ceil(Date.now() / 3_600_000 + 1) * 3_600_000
const KICKOFF = new Date(WALL - 600_000).toISOString()
const play = (id: string, type: string, text: string, from: number, to: number, down: number, dist: number, home: number, away: number, at: number, extra: object = {}) => ({
  id, type: { text: type }, text, homeScore: home, awayScore: away, period: { number: 1 }, clock: { displayValue: '9:00' }, wallclock: new Date(WALL + at * 1000).toISOString(),
  scoringPlay: false, isTurnover: false, start: { yardLine: from, team: { id: '8' } }, end: { yardLine: to, down, distance: dist, possessionText: `MIN ${to}`, team: { id: '8' } }, ...extra,
})
// Chicago, away, coming down the field at Minnesota
const FEED = {
  header: { id: '1', competitions: [{ date: KICKOFF, status: { type: { state: 'in', shortDetail: '9:00 - 1st' } }, broadcasts: [{ media: { shortName: 'NBC' } }], competitors: [
    { id: '16', homeAway: 'home', team: { abbreviation: 'MIN', location: 'Minnesota', name: 'Vikings', color: '4f2683', alternateColor: 'ffc62f' } },
    { id: '8', homeAway: 'away', team: { abbreviation: 'CHI', location: 'Chicago', name: 'Bears', color: '0076b6', alternateColor: 'bbbbbb' } },
  ] }] },
  winprobability: [{ playId: 'b', homeWinPercentage: 0.4 }],
  drives: { previous: [], current: { team: { id: '8' }, plays: [
    play('a', 'Rush', 'Runner left tackle to MIN 30 for 5 yards.', 35, 30, 2, 5, 0, 0, 0),
    play('b', 'Pass Reception', 'Passer pass deep right to Catcher to MIN 8 for 22 yards <quick> & clean.', 30, 8, 1, 8, 0, 0, 40),
    play('c', 'Passing Touchdown', 'Passer pass short left to Catcher for 8 yards, TOUCHDOWN.', 8, 65, 1, 10, 0, 7, 80, { scoringPlay: true, scoringType: { displayName: 'Touchdown' } }),
  ] } },
}

test('the referee says what happened, in a bubble that stays in the picture', () => {
  const base = { ...parseGame(FEED)!.steps[0]!, isTurnover: false, scored: null, isTouchdown: false }
  const says = (o: object) => saysOf({ ...base, ...o }).words
  const run = { kind: 'rush', type: 'Rush', off: 'home', poss: 'home', from: 30, down: 2 }
  expect(says({ ...run, to: 35, text: 'Up the middle for 5 yards.' })).toBe('+5')
  expect(says({ ...run, to: 42, down: 1, text: 'Left end for 12 yards.' })).toBe('+12, first down!')
  expect(says({ ...run, to: 72, down: 1, text: 'Left end for 42 yards.' })).toBe('+42! Wow!')
  expect(says({ ...run, to: 30, text: 'Up the middle for no gain.' })).toBe('No gain')
  expect(says({ ...run, to: 23, kind: 'sack', type: 'Sack', text: 'Sacked for -7 yards.' })).toBe('Sack! \u22127')
  expect(saysOf({ ...base, ...run, to: 20, kind: 'penalty', type: 'Penalty', text: 'PENALTY on MIN, Holding, 10 yards.' } as typeof base)).toEqual({ words: 'Flag! \u221210', paper: '#ffe07a' })
  expect(says({ ...run, to: 30, kind: 'incomplete', type: 'Pass Incompletion' })).toBe('Incomplete!')
  expect(says({ kind: 'kick', type: 'Punt', text: 'Punts 45 yards, fair catch.' })).toBe('Fair catch!')
  expect(says({ kind: 'kick', type: 'Field Goal Missed', text: '52 yard field goal is No Good.' })).toBe('No good!')
  expect(says({ kind: 'kick', type: 'Field Goal Good', text: '', scored: 'home' })).toBe('It\u2019s good!')
  expect(says({ type: 'Passing Touchdown', scored: 'home', isTouchdown: true })).toBe('Touchdown!')
  expect(says({ type: 'Pass Interception Return', isTurnover: true })).toBe('Interception!')
  expect(says({ kind: 'pause', type: 'Two-minute warning', text: '' })).toBe('Two minutes!')
  expect(says({ kind: 'pause', type: 'End Period', text: '', period: 2 })).toBe('')
  // at either end he has no room behind him: the bubble goes over his head, and never out of the picture
  for (const x of [24, 60, 130, 500, 900, 976])
    for (const side of [1, -1] as const) {
      const [left = -1, wide = 0] = [/<rect x="([\d.-]+)"/, /width="([\d.]+)"/].map(r => Number(speak(x, 91, side, 'Turnover on downs!').match(r)?.[1]))
      expect(left >= 6 && left + wide <= 994.1).toBe(true)
    }
  expect(speak(100, 91, 1, '')).toBe('')
})

test('the other four referees speak too, from what the feed tells', () => {
  const rink = { kind: 'save', type: 'Shot', text: '', minutes: 0, isShootout: false, isPower: false, isShort: false }
  const ice = (o: object, isThird = false) => rinkSays({ ...rink, ...o } as unknown as RinkStep, isThird).words
  expect(ice({ kind: 'penalty', type: 'Tripping', minutes: 2 })).toBe('Two minutes, tripping!')
  expect(ice({ kind: 'penalty', type: 'Too Many Men on the Ice', minutes: 2 })).toBe('Two minutes, too many men!')
  expect(ice({ kind: 'miss', text: 'A Player Wrist Shot Hit Left Post' })).toBe('Off the post!')
  expect(ice({ kind: 'miss', text: 'A Player Snap Shot Wide Right' })).toBe('Wide!')
  expect(ice({ kind: 'goal' }, true)).toBe('Hat trick!')
  // a whistle after the play, and nothing once the puck is dropped
  expect([rinkWhistle('Icing', 'other'), rinkWhistle('Off-side', 'other'), rinkWhistle('Goalie Stopped', 'other'), rinkWhistle('A faceoff won', 'face')]).toEqual(['Icing!', 'Offside!', null, ''])

  const shot = { kind: 'shot', type: 'Jump Shot', text: '', isMade: true, isThree: false, isDunk: false, points: 2, clock: '4:10', at: null }
  const court = (o: object, isAndOne = false) => courtSays({ ...shot, ...o } as unknown as HoopStep, isAndOne).words
  expect(court({})).toBe('+2')
  expect(court({ isThree: true, points: 3, at: { x: 25, y: 24 } })).toBe('+3!')
  expect(court({ isThree: true, points: 3, at: { x: 25, y: 31 } })).toBe('+3, from way out!')
  expect(court({ isDunk: true, type: 'Alley Oop Dunk Shot' })).toBe('+2, alley-oop!')
  expect(court({ clock: '0.0' })).toBe('+2, at the buzzer!')
  expect(court({ isMade: false, text: 'A Center blocks A Guard \'s 3-foot layup' })).toBe('Blocked!')
  expect(court({ kind: 'foul', type: 'Shooting Foul' }, true)).toBe('And one!')
  expect(court({ kind: 'turnover', type: 'Shot Clock Turnover' })).toBe('Shot clock!')
  expect(courtWhistle('Coach\'s Challenge (Overturned)')).toBe('Overturned!')
  expect(courtWhistle('Substitution')).toBe(null)

  const kick = { kind: 'foul', type: 'Foul', text: '', isRed: false, isPenalty: false, isOwn: false, isShootout: false }
  const pitch = (o: object) => pitchSays({ ...kick, ...o } as unknown as PitchStep).words
  expect(pitch({})).toBe('Free kick!')
  expect(pitch({ type: 'Handball' })).toBe('Handball!')
  expect(pitch({ kind: 'goal', type: 'Goal - Header' })).toBe('Goal! What a header!')
  expect(pitch({ kind: 'card', type: 'Red Card', text: 'Second yellow card to A Player for a bad foul.', isRed: true })).toBe('Second yellow! Off you go!')
  expect(pitch({ kind: 'note', type: '', text: 'Fourth official has announced 1 minutes of added time.' })).toBe('+1 minute!')
  expect(pitch({ kind: 'note', type: '', text: 'VAR Decision: No Goal Leeds 1-0 Portsmouth.' })).toBe('No goal!')
  expect(pitchWhistle('Start Delay', 'Delay in match because of an injury A Player (Leeds).')).toBe('Physio, please!')

  const rugby = (kind: string) => rugbySays({ kind } as unknown as RugbyStep).words
  expect(['try', 'conversion', 'penalty', 'missed', 'yellow', 'other'].map(rugby)).toEqual(['Try! +5', 'It\u2019s good! +2', 'It\u2019s good! +3', 'No good!', 'Ten minutes!', ''])
})

test('the feed becomes plays, and the delay holds them back', () => {
  const g = parseGame(FEED)!
  expect(g.steps.length).toBe(3)
  expect(g.steps[2]!.scored).toBe('away')
  expect(g.steps[2]!.to).toBe(-4)
  expect(reached(g.steps, WALL + 60_000)).toBe(1)
  expect(reached(g.steps, WALL + 60_000 - 30_000)).toBe(0)
  expect(scoreLine(viewAt(g, 1, true, false), WALL)).toBe('CHI 0  –  MIN 0  ·  Q1 9:00  ·  CHI 1st & Goal at MIN 8')
  expect(parseGame({})).toBe(undefined)
  expect(findGame({ events: [{ id: '9', competitions: [{ competitors: [{ team: { abbreviation: 'CHI' } }] }] }] }, 'CHI')).toBe('9')
  expect(askEvery('in', 0, 1, 0)).toBe(10_000)
  expect(askEvery('in', 0, 1, 2)).toBe(40_000)
  expect(askEvery('post', 0, 1, 0)).toBe(Infinity)
})

test('the band of a football game', () => {
  const g = parseGame(FEED)!
  const at = (i: number, fan: string, isFresh = true) => footballBand(viewAt(g, i, isFresh, false), fan, WALL)!
  expect(at(0, 'CHI').svg).toMatch(/2nd &amp; 5 at MIN 30/)
  expect(at(0, 'CHI').alt).toBe('Chicago 0, Minnesota 0. Q1 9:00, 2nd & 5 at MIN 30. Runner left tackle to MIN 30 for 5 yards.')
  // a play's own words are the feed's: nothing in them is read as drawing
  expect(at(1, 'CHI').svg.includes('<quick>')).toBe(false)
  // his own side's touchdown gets the party, the other side's only the words, and once it is old news neither
  const count = (svg: string, what: string) => svg.split(what).length - 1
  expect(count(at(2, 'CHI').svg, 'class="fall"')).toBe(90)
  expect(count(at(2, 'MIN').svg, 'class="fall"')).toBe(0)
  expect(count(at(2, 'MIN').svg, '>TOUCHDOWN<')).toBe(2)
  expect(count(at(2, 'CHI', false).svg, '>TOUCHDOWN<')).toBe(1)
  // before the kickoff the stands fill up
  const empty = (minutes: number) => count(footballBand({ ...viewAt(g, -1, false, false), kickoff: WALL + minutes * 60_000 }, 'CHI', WALL)!.svg, '#2b3531')
  expect(empty(80) > empty(20) && empty(20) > empty(1)).toBe(true)
  expect(footballBand({ ...viewAt(g, 0, true, false), home: null }, 'CHI', WALL)).toBe(undefined)
})

test('the field, the band and the board draw each moment', async ($, on) => {
  const g = parseGame(FEED)!
  const state: Record<string, unknown> = { sceneUp: 'stadium' }
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  for (const at of [-1, 0, 1, 2, 3]) {
    state.view = viewAt(g, Math.min(at, 2), true, false)
    if (at === 3) state.prefs = { sport: 'nfl', game: '1', mine: { nfl: 'CHI' }, follow: { nfl: 'SF' }, delay: 0, band: true }
    const ui = await $.ui.mount({ plugin: 'stadium', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'stadium', scene: 'stadium', glass: false } } as never)
    expect(await ui.find({ type: 'Svg' } as never)).toBeDefined()
    await ui.unmount()
    const strip = await $.ui.mount({ plugin: 'stadium', component: 'AbovePrompt', requestId: 'above-prompt', surface: 'desktop', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 90, scroll: { offset: 0, bodyRows: 20 }, view: {} } } as never)
    // the seat that holds its room, and the game over it
    const drawn = (await strip.findAll({ type: 'Svg' } as never)) as any[]
    expect(drawn.length).toBe(2)
    expect(drawn[1].props.alt).toMatch(/Chicago/)
    expect(drawn[1].props.source.length < 131072 && !/undefined|NaN/.test(drawn[1].props.source)).toBe(true)
    await strip.unmount()
    const pane = await $.ui.mount({ plugin: 'stadium', component: 'Pane', requestId: 'stadium-board', surface: 'desktop', props: { title: 'Stadium', isFocused: false, bodyColumns: 48, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } } as never)
    // choose, delay and replay, and both sides to pick as a team of one's own until there is one
    expect((await pane.findAll({ type: 'Button' } as never)).length).toBe(at === 3 ? 3 : 5)
    await pane.unmount()
  }
})

test('the chooser lists the week, and a press follows that game', async ($, on) => {
  const state: Record<string, unknown> = { prefs: { sport: 'nfl', game: '', mine: { nfl: 'SF', nhl: 'TOR', rugby: 'IRE' }, follow: {}, delay: 0, band: true } }
  const store: Record<string, unknown> = {}
  const asked: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } } as never
  })
  on('store.get', (_, e) => ({ value: store[e.key] }) as never)
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  const side = (homeAway: string, abbreviation: string) => ({ homeAway, score: '0', team: { abbreviation, color: '224466' } })
  const event = (id: string, state: string, away: string, home: string) => ({ id, date: KICKOFF, status: { type: { state, shortDetail: 'x' } }, competitions: [{ competitors: [side('home', home), side('away', away)] }] })
  const BOARD = { events: [event('7', 'post', 'NYJ', 'ARI'), event('1', 'pre', 'CHI', 'MIN'), event('5', 'in', 'SF', 'LAC')] }
  on('http.fetch', (_, e) => {
    asked.push(e.url)
    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(e.url.includes('summary') ? FEED : BOARD) } } as never
  })
  expect(parseSlate(BOARD).map(g => g.id).join()).toBe('5,1,7')

  const PANE_AT = { plugin: 'stadium', component: 'Pane', requestId: 'stadium-board', surface: 'desktop', props: { title: 'Stadium', isFocused: false, bodyColumns: 48, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} } } as never
  const keyOf = async (ui: any, end: string): Promise<string> => {
    const keys = ((await ui.findAll({ type: 'Button' })) as any[]).map(b => String(b.key ?? b.props?.key ?? ''))
    const key = keys.find(k => k.endsWith(end))
    if (key === undefined) throw new Error(`no ${end} in: ${keys.join(' | ')}`)
    return key
  }
  const closed = await $.ui.mount(PANE_AT)
  await closed.press({ key: await keyOf(closed, '-gd-choose') })
  await closed.unmount()
  expect(state.isChoosing).toBe(true)
  // with teams of one's own it opens on those, one schedule for each
  for (let i = 0; i < 600 && !Array.isArray(state.mine); i++) await Promise.resolve()
  expect(asked.filter(u => u.includes('/schedule')).map(u => /teams\/(\w+)/.exec(u)![1]!.toUpperCase()).sort().join()).toBe('SF,TOR')
  expect(asked.some(u => u.includes('rugby/164205/scoreboard'))).toBe(true)
  const teams = await $.ui.mount(PANE_AT)
  await teams.press({ key: await keyOf(teams, '-gd-league-nfl') })
  for (let i = 0; i < 200 && !Array.isArray(state.slate); i++) await Promise.resolve()
  await teams.unmount()
  expect(state.shelf).toBe('nfl')
  const open = await $.ui.mount(PANE_AT)
  await open.press({ key: await keyOf(open, '-gd-game-1') })
  for (let i = 0; i < 200 && (state.view as { id?: string } | undefined)?.id !== '1'; i++) await Promise.resolve()
  await open.unmount()
  expect(state.isChoosing).toBe(false)
  expect(asked.some(u => u.includes('event=1'))).toBe(true)
  expect(JSON.parse(String(store.prefs)).game).toBe('1')
  expect((state.view as { id: string }).id).toBe('1')
})

// Boston at home, shooting at the right hoop
const hoop = (id: string, type: string, text: string, team: string, home: number, away: number, at: number, extra: object = {}) => ({
  id, type: { text: type }, text, team: { id: team }, homeScore: home, awayScore: away, period: { number: 1 }, clock: { displayValue: '11:00' }, wallclock: new Date(WALL + at * 1000).toISOString(),
  scoringPlay: false, shootingPlay: false, coordinate: { x: -214748340, y: -214748365 }, ...extra,
})
const COURT = {
  header: { id: '2', competitions: [{ date: KICKOFF, status: { type: { state: 'in' } }, competitors: [
    { id: '2', homeAway: 'home', team: { abbreviation: 'BOS', location: 'Boston', color: '008348' } },
    { id: '8', homeAway: 'away', team: { abbreviation: 'CHI', location: 'Chicago', color: '1d42ba' } },
  ] }] },
  plays: [
    hoop('a', 'Jump Shot', 'Cade Runner makes 26-foot three point jumper', '8', 0, 3, 0, { scoringPlay: true, shootingPlay: true, scoreValue: 3, coordinate: { x: 25, y: 26 } }),
    hoop('b', 'Layup Shot', "Big Man blocks Small Guard's layup", '2', 0, 3, 20, { shootingPlay: true, scoreValue: 2, coordinate: { x: 25, y: 2 } }),
    hoop('c', 'Defensive Rebound', 'Chicago defensive rebound', '8', 0, 3, 21),
    hoop('d', 'Free Throw - 1 of 2', 'Small Guard makes free throw 1 of 2', '2', 1, 3, 60, { scoringPlay: true, shootingPlay: true, scoreValue: 1 }),
    hoop('e', 'Substitution', 'One enters the game for another', '2', 1, 3, 40),
  ],
}
test('a basketball game becomes shots, runs and tallies', () => {
  const g = parseHoops(COURT, 'nba')!
  const v = hoopViewAt(g, 4, true, false)
  expect(v.hoops!.last.id).toBe('d')
  expect(v.isFresh).toBe(false)
  expect(hoopViewAt(g, 3, true, false).isFresh).toBe(true)
  expect(v.hoops!.shots.length).toBe(2)
  expect(v.hoops!.away.threes).toBe(1)
  expect(v.hoops!.home.tried).toBe(1)
  expect(g.steps[1]!.who).toBe('Small Guard')
  // a substitution written up late does not turn the clock back
  expect(reached(g.steps, WALL + 45_000)).toBe(2)
  expect(hoopLine(v, WALL)).toBe('CHI 3  –  BOS 1  ·  Q1 11:00')
  expect(playedAt('ncaam', { period: 2, clock: '20:00' })).toBe(1200)
  expect(playedAt('nba', { period: 5, clock: '5:00' })).toBe(2880)
  expect(periodName('ncaam', 3)).toBe('OT')
})

test('a basketball game puts up the court, and football the field again', async ($, on) => {
  const state: Record<string, unknown> = { sceneUp: 'stadium' }
  const store: Record<string, unknown> = {}
  const asked: string[] = []
  const looks: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } } as never
  })
  on('store.get', (_, e) => ({ value: store[e.key] }) as never)
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  on('theme.set', (_, e) => {
    looks.push(String((e.backdrop as { scene?: string } | undefined)?.scene))
    return { value: { isDrawn: true, requestId: 'x' } } as never
  })
  const side = (homeAway: string, abbreviation: string) => ({ homeAway, score: '0', team: { abbreviation, color: '224466' } })
  const board = (id: string, home: string) => ({ events: [{ id, date: KICKOFF, status: { type: { state: 'in', shortDetail: 'x' } }, competitions: [{ competitors: [side('home', home), side('away', 'CHI')] }] }] })
  on('http.fetch', (_, e) => {
    asked.push(e.url)
    const isCourt = e.url.includes('basketball')
    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(e.url.includes('summary') ? (isCourt ? COURT : FEED) : isCourt ? board('2', 'BOS') : board('1', 'MIN')) } } as never
  })
  const said = await $.command.run({ command: 'stadium', args: 'nba CHI' } as never) as { text: string }
  expect(said.text).toContain('CHI at BOS')
  expect(state.sceneUp).toBe('stadium-hoops')
  expect(JSON.parse(String(store.prefs)).sport).toBe('nba')
  expect(JSON.parse(String(store.prefs)).follow.nba).toBe('CHI')
  const ui = await $.ui.mount({ plugin: 'stadium', component: 'Backdrop', requestId: 'backdrop', surface: 'desktop', props: { plugin: 'stadium', scene: 'stadium-hoops', glass: false } } as never)
  expect(JSON.stringify(await ui.findAll({ type: 'Svg' } as never))).toContain('url(#wood)')
  await ui.unmount()
  await $.command.run({ command: 'stadium', args: 'nfl CHI' } as never)
  expect(state.sceneUp).toBe('stadium')
  expect((state.view as { sport: string }).sport).toBe('nfl')
  expect(asked.some(u => u.includes('basketball/nba/summary?event=2'))).toBe(true)
  expect(looks.slice(-1)[0]).toBe('stadium')
})

// Chicago at home. In the first period the feed has them shooting left.
const puck = (id: string, type: string, team: string, period: number, clock: string, home: number, away: number, extra: object = {}) => ({
  id, type: { text: type }, text: `${type} by someone`, team: { id: team }, homeScore: home, awayScore: away, period: { number: period }, clock: { displayValue: clock }, wallclock: new Date(WALL).toISOString(),
  participants: [{ athlete: { displayName: 'Lucas Raymond' } }], strength: { text: 'Even Strength' }, ...extra,
})
const ICE = {
  header: { id: '3', season: { type: 2 }, competitions: [{ date: '2026-12-17T01:20Z', status: { type: { state: 'in' } }, competitors: [
    { id: '5', homeAway: 'home', team: { abbreviation: 'CHI', location: 'Chicago', color: 'ce1126' } },
    { id: '8', homeAway: 'away', team: { abbreviation: 'WSH', location: 'Washington', color: '041e42' } },
  ] }] },
  plays: [
    puck('a', 'Shot', '5', 1, '1:00', 0, 0, { coordinate: { x: -70, y: 10 } }),
    puck('b', 'Blocked', '5', 1, '2:00', 0, 0, { coordinate: { x: 60, y: 5 } }),
    puck('c', 'Tripping', '8', 1, '19:00', 0, 0, { type: { text: 'Tripping', penaltyMinutes: '2', penaltyType: 'Minor' } }),
    puck('d', 'Roughing', '8', 1, '19:30', 0, 0, { type: { text: 'Roughing', penaltyMinutes: '2', penaltyType: 'Minor' }, participants: [{ athlete: { displayName: 'Tom Wilson' } }] }),
    puck('e', 'Fighting', '8', 1, '19:40', 0, 0, { type: { text: 'Fighting', penaltyMinutes: '5', penaltyType: 'Major' } }),
    puck('f', 'Fighting', '5', 1, '19:40', 0, 0, { type: { text: 'Fighting', penaltyMinutes: '5', penaltyType: 'Major' } }),
    puck('g', 'Goal', '5', 2, '0:10', 1, 0, { coordinate: { x: 80, y: 2 }, scoringPlay: true, strength: { text: 'Power Play' }, text: 'Lucas Raymond Goal (9) Wrist Shot, assists: none' }),
    puck('h', 'Goal', '8', 3, '5:00', 1, 1, { coordinate: { x: 80, y: 2 }, scoringPlay: true, text: 'Lucas Raymond Goal (9), assists: none' }),
    puck('i', 'Goal', '5', 5, '0:00', 1, 0, { coordinate: { x: -80, y: 2 }, scoringPlay: true }),
    puck('j', 'End of Game', '', 5, '0:00', 1, 0),
  ],
}
test('a hockey game turns the ends, runs the power play and settles a shootout', () => {
  const g = parseRink(ICE)!
  // the home side always shoots right, whichever period; a block belongs to the one who shot
  expect(g.steps[0]!.at).toEqual({ x: 70, y: -10 })
  expect(g.steps[1]!.side).toBe('away')
  expect(g.steps[1]!.at!.x).toBe(-60)
  expect(g.steps[6]!.at!.x).toBe(80)
  const power = (i: number) => powerAt(g.steps.slice(0, i + 1), rinkTime(g.steps[i]!))
  expect(power(2)).toEqual({ side: 'home', left: 120, isTwo: false })
  // two men short, until the first is out; the fight changes nothing
  expect(power(5)).toEqual({ side: 'home', left: 80, isTwo: true })
  // the goal lets out the one with the least left
  expect(power(6)).toEqual({ side: 'home', left: 80, isTwo: false })
  // the own goal is no shot
  expect(rinkViewAt(g, 7, true, false).rink!.away.shots).toBe(0)
  const end = rinkViewAt(g, 9, true, false)
  expect(end.phase).toBe('final')
  expect(end.rink!.score).toEqual({ home: 2, away: 1 })
  expect(end.rink!.home.shots).toBe(2)
  expect(rinkLine(end, WALL)).toBe('WSH 1  –  CHI 2  ·  Final, SO  ·  0–1 in the shootout')
  expect(rinkLine(rinkViewAt(g, 2, true, false), WALL)).toContain('1ST 1:00  ·  CHI power play 2:00')
  expect(rinkScene(rinkViewAt(g, 6, true, false), 'CHI').svg).toContain('GOAL!')
})

test('two teams in one colour are told apart', () => {
  const team = (color: string, alt: string) => ({ id: '1', abbr: 'A', city: 'A', name: '', color, alt, record: '' })
  const red = team('#e30526', '#ffffff')
  const alsoRed = team('#d71830', '#0b1f41')
  expect(tellApart(alsoRed, red)[0].color).toBe('#0b1f41')
  expect(tellApart(red, alsoRed)[1].color).toBe('#0b1f41')
  expect(tellApart(red, team('#0080c6', '#ffc20e'))[1].color).toBe('#0080c6')
})

// Leeds at home. Places are in each side's own attacking terms.
const told = (sequence: number, id: string, type: string, team: string, text: string, minute: string, secs: number, at: number, extra: object = {}) => ({
  sequence, text, time: { displayValue: minute }, play: { id, type: { text: type }, text, period: { number: secs >= 2700 ? 2 : 1 }, clock: { value: secs, displayValue: minute }, team: { displayName: team }, participants: [{ athlete: { displayName: 'Sam Field' } }], wallclock: new Date(WALL + at * 1000).toISOString(), ...extra },
})
const GRASS = {
  header: { id: '4', competitions: [{ date: '2026-12-19T15:00Z', status: { type: { state: 'in' }, displayClock: "50'" }, competitors: [
    { id: '352', homeAway: 'home', score: '1', team: { abbreviation: 'LEE', location: 'Leeds', displayName: 'Leeds', color: 'c8142f', alternateColor: 'ffffff' } },
    { id: '358', homeAway: 'away', score: '0', team: { abbreviation: 'BOL', location: 'Bolton', displayName: 'Bolton Wanderers', color: 'ffffff', alternateColor: '1a1a1a' } },
  ] }] },
  commentary: [
    { sequence: 1, text: 'First Half begins.', time: { displayValue: '' } },
    told(2, 'a', 'Foul', 'Bolton Wanderers', 'Sam Field (Leeds) wins a free kick in the attacking half.', "3'", 150, 150, { fieldPositionX: 30, fieldPositionY: 20 }),
    told(3, 'a', 'Foul', 'Bolton Wanderers', 'Foul by Someone (Bolton Wanderers).', "3'", 150, 150),
    told(4, 'b', 'Goal', 'Leeds', 'Goal! Leeds 1, Bolton Wanderers 0. Sam Field (Leeds) right footed shot to the bottom left corner.', "10'", 590, 590, { fieldPositionX: 90, fieldPositionY: 40, fieldPosition2X: 100, fieldPosition2Y: 53 }),
    told(5, 'c', 'Own Goal', 'Bolton Wanderers', 'Own Goal by Sam Field, Leeds. Leeds 1, Bolton Wanderers 1.', "20'", 1190, 1190, { fieldPositionX: 90, fieldPositionY: 40, fieldPosition2X: 100, fieldPosition2Y: 50 }),
    told(6, 'd', 'VAR - Referee decision cancelled', 'Bolton Wanderers', 'VAR Decision: No Goal Leeds 1-0 Bolton Wanderers.', "22'", 1300, 1300),
    { sequence: 7, text: 'First Half ends, Leeds 1, Bolton Wanderers 0.', time: { value: 2700, displayValue: "45'+2'" } },
    { sequence: 8, text: 'Second Half begins Leeds 1, Bolton Wanderers 0.', time: { value: 2700, displayValue: "45'" } },
    told(9, 'e', 'Shot On Target', 'Bolton Wanderers', 'Attempt saved. Sam Field (Bolton Wanderers) header.', "50'", 2990, 3990, { fieldPositionX: 90, fieldPositionY: 40, fieldPosition2X: 99, fieldPosition2Y: 50 }),
  ],
}
test('a soccer match turns the ends, takes a goal back and keeps the clock', () => {
  const g = parseSoccer(GRASS)!
  expect(g.steps.map(s => s.kind).join()).toBe('note,foul,goal,goal,note,half,note,save')
  // told twice, kept once, in the words of the one who gave it
  expect(g.steps[1]!.text).toContain('Foul by')
  expect(g.steps[2]!.at).toEqual({ x: 42, y: -6.8 })
  expect(g.steps[7]!.at).toEqual({ x: -42, y: 6.8 })
  expect(g.away.color).toBe('#1a1a1a')
  const own = pitchViewAt(g, 3, true, false).pitch!
  expect(own.score).toEqual({ home: 1, away: 1 })
  expect(own.away.shots).toBe(0)
  const back = pitchViewAt(g, 4, true, false).pitch!
  expect(back.score).toEqual({ home: 1, away: 0 })
  expect(back.goals.length).toBe(1)
  expect(pitchLine(pitchViewAt(g, 5, true, false), WALL)).toBe('LEE 1  –  BOL 0  ·  Halftime')
  // the second half waits for its first play, not for the whistle of the first
  expect(reached(g.steps, WALL + 2000_000)).toBe(4)
  const now = pitchViewAt(g, 7, true, false)
  expect(pitchLine(now, WALL + 3990_000)).toBe('LEE 1  –  BOL 0  ·  50’')
  expect(pitchLine(now, WALL + 3990_000 + 5 * 60_000)).toBe('LEE 1  –  BOL 0  ·  55’')
  expect(pitchLine(now, WALL + 3990_000 + 90 * 60_000)).toBe('LEE 1  –  BOL 0  ·  90+’')
  expect(pitchScene(pitchViewAt(g, 2, true, false), 'LEE').svg).toContain('GOAL!')
  expect(pitchLine(pitchViewAt(g, -1, true, false), g.kickoff - 3_600_000)).toContain('LEE v BOL')
  expect(pitchLine(pitchViewAt(parseSoccer({ ...GRASS, commentary: [] })!, 0, false, false), WALL)).toBe('LEE 1  –  BOL 0  ·  50’')
})

const entry = (type: string, team: string, secs: number, home: number, away: number, who: string) => ({ type: { text: type }, team: { id: team }, clock: { value: secs }, period: { number: secs > 2400 ? 2 : 1 }, homeScore: home, awayScore: away, participants: [{ athlete: { displayName: who } }] })
const FIFTEEN = (state: string, home: string) => ({
  header: { id: '5', competitions: [{ date: '2026-11-21T15:00Z', status: { type: { state }, displayClock: "58'" }, competitors: [
    { id: '5', homeAway: 'home', score: home, team: { abbreviation: 'NZL', location: 'New Zealand', color: '336600' } },
    { id: '3', homeAway: 'away', score: '3', team: { abbreviation: 'IRE', location: 'Ireland', color: '009900' } },
  ] }], },
})
test('a rugby match lists its scores, pairs its changes and says when the feed is short', () => {
  const full = FIFTEEN('post', '7')
  ;(full.header.competitions[0] as any).details = [entry('penalty goal', '3', 300, 0, 3, 'A Kicker'), entry('try', '5', 1200, 5, 3, 'Cheslin Kolbe'), entry('conversion', '5', 1260, 7, 3, 'A Boot'), entry('player substituted', '5', 2900, 7, 3, 'Old Man'), entry('substitute on', '5', 2900, 7, 3, 'New Man'), entry('yellow card', '3', 3000, 7, 3, 'Bad Man')]
  const g = parseRugby(full)!
  expect(g.steps.map(s => s.kind).join()).toBe('penalty,try,conversion,sub,yellow,end')
  expect(g.steps[3]!.text).toBe('Change for New Zealand: New Man on, Old Man off.')
  expect(g.isPartial).toBe(false)
  const v = rugbyViewAt(g, 4, true, false)
  expect(v.rugby!.home.halves).toEqual([7, 0])
  expect(v.rugby!.off).toEqual([{ side: 'away', who: 'Bad Man', isRed: false }])
  expect(rugbyLine(rugbyViewAt(g, 5, true, false), WALL)).toBe('NZL 7  –  IRE 3  ·  Full time')
  expect(rugbyScene(rugbyViewAt(g, 1, true, false), 'NZL').svg).toContain('TRY!')
  // nothing told of the match but its score
  const bare = parseRugby(FIFTEEN('post', '24'))!
  expect(bare.isPartial).toBe(true)
  expect(rugbyViewAt(bare, 0, false, false).rugby!.score).toEqual({ home: 24, away: 3 })
  expect(rugbyLine(rugbyViewAt(parseRugby(FIFTEEN('in', '24'))!, 0, false, false), WALL)).toBe('NZL 24  –  IRE 3  ·  58’')
  expect(rugbySummaryUrl('164205.603505')).toContain('/rugby/164205/summary?event=603505')
  const two = mergeBoards([{ competition: '2', board: { events: [{ id: '9', date: '2027-10-02' }] } }, { competition: '1', board: { events: [{ id: '8', date: '2026-11-21' }, { id: '9', date: '2027-10-02' }] } }])
  expect(two.events.map(e => e.id).join()).toBe('1.8,2.9')
})


test('each of the other sports has a band of its own', async ($, on) => {
  const count = (svg: string, what: string) => svg.split(what).length - 1
  // hockey: a power play with its clock, his side's goal loud and the other's small, the shootout's winner
  const ice = parseRink(ICE)!
  const rink = (i: number, fan: string) => rinkBand(rinkViewAt(ice, i, true, false), fan, WALL)!
  expect(rink(2, 'CHI').svg).toContain('>CHI power play<')
  expect(rink(2, 'CHI').svg).toContain('>2:00<')
  expect(count(rink(6, 'CHI').svg, 'class="fall"')).toBe(80)
  expect(count(rink(6, 'WSH').svg, 'class="fall"')).toBe(0)
  expect(rink(9, 'CHI').svg).toContain('>CHICAGO WINS<')
  // basketball
  const wood = parseHoops(COURT, 'nba')!
  expect(courtBand(hoopViewAt(wood, 4, true, false), 'CHI', WALL)!.alt).toMatch(/^Chicago 3, Boston 1\. /)
  // soccer: an own goal, and the goal that is taken back
  const grass = parseSoccer(GRASS)!
  const pitch = (i: number, now = WALL) => pitchBand(pitchViewAt(grass, i, true, false), 'LEE', now)!
  expect(pitch(2).svg).toContain('>GOAL<')
  expect(pitch(3).svg).toContain('>Own goal<')
  expect(pitch(4).svg).toContain('>Goal ruled out<')
  expect(pitch(5).svg).toContain('>HALF-TIME<')
  expect(pitch(7, WALL + 3990_000 + 5 * 60_000).svg).toContain('>55’<')
  // rugby: the try, and the ten minutes in the bin
  const full = FIFTEEN('in', '7')
  ;(full.header.competitions[0] as any).details = [entry('penalty goal', '3', 300, 0, 3, 'A Kicker'), entry('try', '5', 1200, 5, 3, 'Cheslin Kolbe'), entry('conversion', '5', 1260, 7, 3, 'A Boot'), entry('yellow card', '3', 3000, 7, 3, 'Bad Man')]
  const field = parseRugby(full)!
  const rugby = (i: number) => rugbyBand(rugbyViewAt(field, i, true, false), 'NZL', WALL)!
  expect(rugby(1).svg).toContain('>TRY<')
  expect(rugby(3).svg).toMatch(/>\d+ min</)
  // every moment of each, whoever is the fan, with nothing told of the match too
  const bare = parseRugby(FIFTEEN('in', '24'))!
  const mute = parseSoccer({ ...GRASS, commentary: [] })!
  const views = [
    ...ice.steps.map((_, i) => [rinkBand, rinkViewAt(ice, i, true, false)] as const), ...wood.steps.map((_, i) => [courtBand, hoopViewAt(wood, i, true, false)] as const),
    ...grass.steps.map((_, i) => [pitchBand, pitchViewAt(grass, i, true, false)] as const), ...field.steps.map((_, i) => [rugbyBand, rugbyViewAt(field, i, true, false)] as const),
    [rinkBand, rinkViewAt(ice, -1, false, false)], [courtBand, hoopViewAt(wood, -1, false, false)], [pitchBand, pitchViewAt(grass, -1, false, false)], [rugbyBand, rugbyViewAt(field, -1, false, false)],
    [rugbyBand, rugbyViewAt(bare, 0, false, false)], [pitchBand, pitchViewAt(mute, 0, false, false)],
  ] as const
  for (const [band, v] of views) {
    const { svg, alt } = band(v, 'CHI', WALL)!
    expect(svg.length < 131072 && !/undefined|NaN|Infinity/.test(svg + alt)).toBe(true)
    expect(band({ ...v, home: null }, 'CHI', WALL)).toBe(undefined)
  }
  // and it stands above the message box
  const state: Record<string, unknown> = { 'stadium.sceneUp': 'stadium' }
  on('state.get', (_, e) => ({ value: { value: state[`${e.plugin}.${e.key}`], version: `${e.plugin}.${e.key}` in state ? 1 : 0 } }))
  for (const [v, says] of [[rinkViewAt(ice, 6, true, false), /Washington/], [hoopViewAt(wood, 3, true, false), /Boston/], [pitchViewAt(grass, 2, true, false), /Leeds/], [rugbyViewAt(field, 1, true, false), /New Zealand/]] as const) {
    state['stadium.view'] = v
    const ui = await $.ui.mount({ plugin: 'stadium', component: 'AbovePrompt', requestId: 'above-prompt', surface: 'desktop', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 90, scroll: { offset: 0, bodyRows: 20, contentRows: 20 } } } as never)
    const drawn = (await ui.findAll({ type: 'Svg' } as never)) as any[]
    expect(drawn.length).toBe(2)
    expect(drawn[1].props.alt).toMatch(says)
    await ui.unmount()
  }
})

test('a thin copy is passed over and our place is kept', () => {
  const of = (...ids: string[]) => ids.map((id, i) => ({ id, wall: WALL + i }))
  expect(isThin(of('a', 'b', 'c', 'd'), of('kickoff'))).toBe(true)
  expect(isThin(of('a', 'b', 'c', 'd'), of('a', 'b', 'c'))).toBe(false)
  expect(isThin(of('kickoff'), of())).toBe(false)
  expect(placeIn(of('a', 'b', 'c'), 2, of('x', 'a', 'b', 'c', 'd'), WALL + 99)).toBe(3)
  expect(placeIn(of('a', 'b', 'c'), 2, of('a', 'b'), WALL + 99)).toBe(1)
  expect(placeIn(of('kickoff'), 0, of('a'), WALL + 99)).toBe(-1)
  expect(placeIn(of('kickoff'), 0, of('a', 'b', 'c', 'd'), WALL + 99)).toBe(3)
})

test('key plays: scores, turnovers, missed kicks and a stop on downs, in a few words', () => {
  const drives = { previous: [
    { team: { id: '8' }, displayResult: 'Interception', plays: [play('i', 'Pass Interception Return', '(Shotgun) J.Goff pass deep left intended for A.St. Brown INTERCEPTED by H.Smith [B.Murphy] at MIN 29. H.Smith pushed ob at MIN 36 for 7 yards (S.LaPorta).', 35, 36, 1, 10, 0, 0, 0, { isTurnover: true })] },
    { team: { id: '16' }, displayResult: 'Downs', plays: [play('d1', 'Rush', 'A.Jones up the middle to CHI 40 for 1 yard (B.Smith).', 41, 40, 4, 1, 0, 0, 20, { start: { yardLine: 41, team: { id: '16' } }, end: { yardLine: 40, down: 1, distance: 10, possessionText: 'CHI 40', team: { id: '8' } } }), play('d2', 'Timeout', 'Timeout #1 by CHI at 05:00.', 40, 40, 0, 0, 0, 0, 25)] },
    { team: { id: '8' }, displayResult: 'Missed FG', plays: [play('m', 'Field Goal Missed', 'J.Bates 52 yard field goal is No Good, Hit Right Upright, Center-H.Hughes, Holder-J.Fox.', 34, 34, 0, 0, 0, 0, 40)] },
  ], current: FEED.drives.current }
  const g = parseGame({ ...FEED, drives })!
  const keys = keysOf(g.steps)
  expect(keys.map(k => `${k.side} ${k.label}`)).toEqual(['away Interception', 'home Turnover on downs', 'away Missed FG', 'away Touchdown'])
  expect(keys[0]!.note).toBe('Goff pass deep left intended for St. Brown intercepted by Smith at MIN 29. Smith pushed ob at MIN 36 for 7 yards.')
  expect(keys[2]!.note).toBe('Bates 52 yard field goal is No Good, Hit Right Upright.')
  expect(keys[3]!.isScore).toBe(true)
  expect(shortPlay('B.Purdy sacked at LAC 9 for -7 yards (K.Mack). FUMBLES (K.Mack) [K.Mack], RECOVERED by LAC-J.Caldwell at LAC 9.')).toBe('Purdy sacked at LAC 9 for -7 yards. Fumbles, recovered by LAC Caldwell at LAC 9.')
  // the delay holds key plays back with everything else
  expect(viewAt(g, 0, false, false).keys!.length).toBe(1)
})

test('the other sports: runs and late lead changes, penalties that give a power play, a penalty saved', () => {
  const shot = (side: 'home' | 'away', points: number, home: number, away: number, clock: string, period = 1, who = 'Some One') =>
    ({ id: `${home}-${away}`, kind: 'shot', type: 'Jump Shot', text: '', side, home, away, wall: 0, win: null, isMade: true, points, isThree: points === 3, isDunk: false, who, at: null, period, clock, isQuiet: false }) as any
  const plays = [shot('away', 2, 0, 2, '11:00'), shot('away', 3, 0, 5, '10:30'), shot('away', 3, 0, 8, '10:00'), shot('home', 2, 2, 8, '9:30', 1, 'Anthony Edwards'), shot('home', 3, 5, 8, '3:00', 4), shot('home', 2, 7, 8, '2:00', 4), shot('home', 2, 9, 8, '1:30', 4)]
  const got = hoopKeys('nba', plays, { home: 'MIN', away: 'LAL' })
  expect(got.keys.map(k => k.label)).toEqual(['8–0 run', 'Takes the lead', '9–0 run'])
  expect(got.keys[0]!.note).toBe('0–0 to 8–0, Q1 11:00 to 10:00. Ended by EDWARDS.')
  expect(got.head).toBe('Lead changes 1 · Ties 0 · Biggest lead LAL 8, MIN 1')

  const pen = (id: string, side: 'home' | 'away', secs: number, minutes: number) =>
    ({ id, kind: 'penalty', type: 'Tripping', text: `${id} Tripping`, side, home: 0, away: 0, soHome: 0, soAway: 0, wall: 0, who: id, goalie: '', at: null, period: 1, secs, minutes, isPower: false, isShort: false, isMajor: false, isBenched: false, isShootout: false, isQuiet: false }) as any
  const rink = rinkKeys([pen('A', 'home', 100, 2), pen('B', 'away', 100, 2), pen('C', 'away', 400, 2)], false, { home: 'TOR', away: 'SJ' })
  expect(rink.keys.map(k => `${k.side} ${k.label}`)).toEqual(['away Penalty, 2 min'])

  const kick = { id: 'p', kind: 'save', type: 'Penalty - Saved', text: 'Penalty saved! Someone fails to capitalise.', side: 'home', home: 0, away: 0, soHome: 0, soAway: 0, wall: 0, who: 'Someone', with: '', at: null, to: null, period: 1, secs: 600, minute: '10’', isRed: false, isPenalty: true, isOwn: false, isShootout: false, isQuiet: false } as any
  const pitch = pitchKeys([kick], { home: 'LEE', away: 'BIR' })
  expect(pitch.keys[0]!.label).toBe('Penalty saved')
  expect(pitch.head).toBe('Shots on target: LEE 1 of 1, BIR 0 of 0')
})

test('plain /stadium goes to the fan\'s team that is playing now, and to the sport last followed when none is', async ($, on) => {
  const state: Record<string, any> = { prefs: { sport: 'ncaaf', game: '', mine: { nfl: 'CHI', ncaaf: 'OSU' }, follow: { nfl: 'SF' }, delay: 0, band: true } }
  const live = new Set<string>(['chi'])
  let isDown = false
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } } as never
  })
  on('store.get', () => ({ value: undefined }) as never)
  on('store.set', () => ({ value: undefined }) as never)
  on('clock.after', () => new Promise<never>(() => {}))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'backdrop' } }) as never)
  const game = (id: string, us: string, isLive: boolean) => ({ id, date: KICKOFF, status: { type: { state: isLive ? 'in' : 'post' } }, competitions: [{ status: { type: { state: isLive ? 'in' : 'post' } }, competitors: [{ homeAway: 'home', team: { abbreviation: us } }, { homeAway: 'away', team: { abbreviation: 'XX' } }] }] })
  on('http.fetch', (_, e) => {
    const team = /teams\/(\w+)\/schedule/.exec(e.url)?.[1] ?? ''
    if (isDown && team !== '') return { value: { status: 500, ok: false, headers: {}, text: '' } } as never
    const body = e.url.includes('summary') ? FEED : team !== '' ? { events: [game(team === 'chi' ? '1' : `9${team}`, team.toUpperCase(), live.has(team))] } : { events: [game('1', 'CHI', true), game('9osu', 'OSU', live.has('osu')), game('9tor', 'TOR', live.has('tor'))] }
    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify(body) } } as never
  })
  const say = async (args: string) => ($ as any).command.run({ command: 'stadium', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })
  await say('')
  expect([state.prefs.sport, state.prefs.follow.nfl, state.view.sport].join()).toBe('nfl,CHI,nfl')
  // a sport named, or a team, is what is meant, whoever is playing
  await say('cfb')
  expect(state.prefs.sport).toBe('ncaaf')
  // two at once: the sport last followed
  live.add('osu')
  await say('')
  expect(state.prefs.sport).toBe('ncaaf')
  // none playing, or no schedule to be had: as before
  live.clear()
  await say('')
  expect(state.prefs.sport).toBe('ncaaf')
  live.add('chi')
  isDown = true
  await say('on')
  expect(state.prefs.sport).toBe('ncaaf')
})

test('two blue sides: the home side is all blue, the visitors all white with their second colour', () => {
  const team = (color: string, alt: string) => ({ id: '1', abbr: 'A', city: 'A', name: '', color, alt, record: '' })
  const [blue, navy, red] = [team('#0076b6', '#bbbbbb'), team('#003c7f', '#c9243f'), team('#e31837', '#ffb612')]
  expect(kit('gh', blue, true, navy).includes('#e8ecef')).toBe(false)
  const away = kit('ga', navy, false, blue)
  expect(away.includes('#003c7f')).toBe(false)
  expect(away.split('#c9243f').length).toBe(3)
  // no second colour that shows: silver
  expect(kit('ga', team('#003c7f', '#ffffff'), false, blue).includes('#c3cbd2')).toBe(true)
  // red against blue: as it was
  expect(kit('gh', blue, true, red).includes('#e8ecef')).toBe(true)
  expect(kit('ga', red, false, blue).includes('fill="#e31837"')).toBe(true)
})

test('with no team of its own it takes the game that is on, and a team is added once the feed has it', async ($, on) => {
  const state: Record<string, unknown> = {}
  const store: Record<string, unknown> = {}
  const asked: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[e.key], version: e.key in state ? 1 : 0 } }))
  on('state.set', (_, e) => {
    state[e.key] = e.value
    return { value: { isSet: true, version: 2 } } as never
  })
  on('store.get', (_, e) => ({ value: store[e.key] }) as never)
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'x' } }) as never)
  const side = (homeAway: string, abbreviation: string) => ({ homeAway, score: '0', team: { abbreviation, color: '224466' } })
  const event = (id: string, is: string, away: string, home: string) => ({ id, date: KICKOFF, status: { type: { state: is, shortDetail: 'x' } }, competitions: [{ competitors: [side('home', home), side('away', away)] }] })
  const BOARD = { events: [event('7', 'post', 'NYJ', 'ARI'), event('4', 'pre', 'SF', 'LAC'), event('1', 'in', 'CHI', 'MIN')] }
  on('http.fetch', (_, e) => {
    asked.push(e.url)
    const isMissing = e.url.includes('/teams/xyz/')
    return { value: { status: isMissing ? 400 : 200, ok: !isMissing, headers: {}, text: JSON.stringify(e.url.includes('summary') ? FEED : BOARD) } } as never
  })
  expect([anyGame(parseSlate(BOARD), false), anyGame(parseSlate(BOARD), true), anyGame([], false)]).toEqual(['1', '7', undefined])
  const say = async (args: string) => ((await $.command.run({ command: 'stadium', args } as never)) as { text: string }).text
  const mine = () => JSON.parse(String(store.prefs)).mine

  expect(await say('')).toContain('CHI at MIN')
  expect(asked.some(u => u.includes('event=1'))).toBe(true)
  expect(await say('add nfl XYZ')).toContain('XYZ was not found in the NFL')
  expect(await say('add nfl chi')).toContain('CHI is your team in the NFL')
  expect(mine()).toEqual({ nfl: 'CHI' })
  // another team's game can be followed, and a plain /stadium goes back to one's own
  await say('sf')
  expect(JSON.parse(String(store.prefs)).follow.nfl).toBe('SF')
  expect(mine()).toEqual({ nfl: 'CHI' })
  await say('')
  expect(JSON.parse(String(store.prefs)).follow.nfl).toBe('CHI')
  expect(await say('remove nfl')).toContain('CHI is no longer your team')
  expect(mine()).toEqual({})
  expect(await say('nonsense')).toContain('Try /stadium')
})
