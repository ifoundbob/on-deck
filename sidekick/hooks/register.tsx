import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { FLAT } from './blocks'
import { gameNow, scoreCard, scoresIn, vivid } from './cards'
import { EVERY, NO_PICK, activityOf, isOver, jobOf, keyOf, nextPick, pictureOf, poolOf, wordsFor, workNow } from './choose'
import { themeOf } from './outfits'
import { SIZE } from './pal'
import { fansOf, readScores } from './scores'
import type { Card } from './cards'
import type { FlipProps } from './flip'
import type { Notes } from './choose'
import type { Pose } from './pal'
import type { ScoreGame, Scores, SideDays, SideParts, SideWork } from '../types'

// The Sidekick: a little Claude to the right of the message box, and a score card over him that is off until it is asked for.
// It asks no model anything. What he does for each activity is picked in choose.ts; on six of the themes he wears a costume
// and has doings of his own there (outfits.ts).

const parts = atom({ plugin: 'sidekick', key: 'parts' } as const, { claude: true, score: false } as SideParts)
const scores = atom({ plugin: 'sidekick', key: 'scores' } as const, null as Scores | null)
const days = atom({ plugin: 'sidekick', key: 'days' } as const, { doneAt: 0, cheerAt: 0, cheer: '', waits: 0, waitAt: 0 } as SideDays)
const work = atom({ plugin: 'sidekick', key: 'work' } as const, { isOn: false, kind: 'think' } as SideWork)
const helpers = atom({ plugin: 'sidekick', key: 'helpers' } as const, 0)
const pick = atom({ plugin: 'sidekick', key: 'pick' } as const, NO_PICK)
const sample = atom({ plugin: 'sidekick', key: 'sample' } as const, '')
// other plugins', read only
const stadium = atom({ plugin: 'stadium', key: 'sceneUp' } as const, '')
const watched = atom({ plugin: 'stadium', key: 'view' } as const, null as { id: string } | null)
const picks = atom({ plugin: 'stadium', key: 'prefs' } as const, { mine: {} } as { mine: Record<string, string> })
const letters = atom({ plugin: 'inbox', key: 'items' } as const, [] as { label: string }[])
const deckTheme = atom({ plugin: 'on-deck', key: 'themeNow' } as const, '')
const bandScene = atom({ plugin: 'on-deck-band', key: 'scene' } as const, '')
const rain = atom({ plugin: 'on-deck', key: 'rain' } as const, { ink: 'green' } as { ink: string })
const boyPrefs = atom({ plugin: 'on-deck', key: 'boyPrefs' } as const, { color: 'green', style: 'glass' } as { color: string; style: string })

const DONE_MS = 25_000 // how long he is glad that a turn is done
const CHEER_MS = 40_000
const WAVE_MS = 3 * 60_000 // how long he waves for a message, from when it came or from the end of the turn it came in
const SLEEP_MS = 5 * 60_000
const SAMPLE_MS = 45_000
const TOUR_MS = 4_000 // each one's time in /sidekick try all

/** What he does now. A score is worth a cheer whatever he is at; a new message is worth a wave once he is free. */
export const poseNow = (d: SideDays, isWorking: boolean, now: number): Pose =>
  now - d.cheerAt < CHEER_MS ? 'cheer' : isWorking ? 'work' : now - d.doneAt < DONE_MS ? 'done' : d.waits > 0 && now - d.waitAt < WAVE_MS ? 'wave' : now - d.doneAt < SLEEP_MS ? 'idle' : 'sleep'

/** A color of one of your teams that has scored since the last look, else ''. */
export const scoredNow = (before: Scores | null, after: Scores): string => {
  for (const g of after.games) {
    const old = before?.games.find(x => x.id === g.id)
    if (g.state === 'pre' || old === undefined || old.state === 'pre') continue
    for (const s of ['home', 'away'] as const) if (g[s].isMine && Number(g[s].score) > Number(old[s].score)) return vivid((after.colors[g[s].key] ?? ['', ''])[0])
  }

  return ''
}

let scoresAt = 0
let lastFans = ''
const loadScores = async ($: EngineInterface): Promise<void> => {
  const now = Date.now()
  // he cheers for a score too, so the scores are read for him as well as for the card
  const has = await read($, parts)
  const fans = fansOf((await read($, picks))?.mine)
  const who = JSON.stringify(fans)
  if (who !== lastFans) scoresAt = 0
  lastFans = who
  if (now < scoresAt || !(has.claude || has.score)) return
  const before = await read($, scores)
  if (fans.length === 0) {
    if (before !== null) await update($, scores, () => null)
    return
  }
  scoresAt = now + 60_000
  const wait = before === null ? 40 : scoresIn(before.games, now)
  try {
    const next = await readScores($, fans, Math.round(wait * 800))
    scoresAt = Date.now() + scoresIn(next.games, Date.now()) * 1000
    if (before !== null && next.at === before.at) return
    const color = scoredNow(before, next)
    await update($, scores, () => ({ at: next.at, games: next.games, colors: next.colors }))
    if (color !== '') await update($, days, d => ({ ...d, cheerAt: Date.now(), cheer: color }))
  } catch (error) {
    $.ui.log(`Sidekick: the scores: ${error instanceof Error ? error.message : String(error)}`)
  }
}
/** The messages in the Inbox that wait for an answer or something to do, counted as the Deck counts them. */
const countLetters = async ($: EngineInterface): Promise<void> => {
  const all = await read($, letters)
  const now = Array.isArray(all) ? all.filter(i => i.label === 'needs-reply' || i.label === 'needs-action').length : 0
  if (now !== (await read($, days)).waits) await update($, days, d => ({ ...d, waits: now, waitAt: now > (d.waits ?? 0) ? Date.now() : (d.waitAt ?? 0) }))
}

/** The scene of the theme that is up, '' for none. The Deck notes it, the band too, Stadium its own: any of them may be missing. */
const sceneNow = async ($: EngineInterface): Promise<string> => (await read($, deckTheme)) || (await read($, bandScene)) || (await read($, stadium))

/** How many helpers run now, for the small figures beside him. */
const count = async ($: EngineInterface): Promise<void> => {
  const now = Math.min(3, (await $.agent.list()).filter(a => a.status === 'running').length)
  if (now !== (await read($, helpers))) await update($, helpers, () => now)
}

/** Picks what he does now, where the last pick is for something else or has had its time. A drawing only reads it. */
const settle = async ($: EngineInterface): Promise<void> => {
  const { isOn, kind } = await read($, work)
  const [mood, theme] = [await read($, days), themeOf(await sceneNow($))]
  const now = Date.now()
  const activity = activityOf(poseNow(mood, isOn, now), kind, await read($, helpers))
  const key = keyOf(activity, theme)
  if (isOver(await read($, pick), key, now)) await update($, pick, was => (isOver(was, key, now) ? nextPick(was, activity, theme, now) : was))
}

// ---- what the main thread is at, from the names of its tools. These are notes for the timing only; the kind is in $.state.
const notes: Notes = { calls: 0, wants: 'think', restAt: 0, kindAt: 0 }
let isDue = false
const look = async ($: EngineInterface, isStart = false): Promise<void> => {
  const { isOn, kind } = await read($, work)
  // a timer or a tool that ends after the turn is over changes nothing
  if (!isOn && !isStart) return
  const next = workNow(kind, notes, Date.now())
  if (!isOn || next.kind !== kind) {
    notes.kindAt = Date.now()
    await update($, work, () => ({ isOn: true, kind: next.kind }))
    await settle($)
  }
  if (next.wait <= 0 || isDue) return
  isDue = true
  $.clock.after(next.wait, () => {
    isDue = false
    void look($).catch(() => {})
  })
}

// ---- samples, to see a doing or the card at any time: /sidekick try juggle
let tour = 0
/** Shows each word for a time, then nothing; a newer sample puts an end to it. */
const show = async ($: EngineInterface, words: readonly string[], each: number): Promise<void> => {
  const mine = (tour += 1)
  const step = async (i: number): Promise<void> => {
    if (mine !== tour) return
    await update($, sample, () => words[i] ?? '')
    if (i < words.length) $.clock.after(each, () => step(i + 1))
  }
  await step(0)
}
const GAME: ScoreGame = {
  id: 'sample', sport: 'nfl', league: 'NFL', state: 'in', kickoff: 0, detail: '2:00 - 4th', note: '3rd & 19',
  away: { abbr: 'AWAY', score: '10', isMine: false, key: 'a', hasBall: true }, home: { abbr: 'HOME', score: '17', isMine: true, key: 'b' },
}
const COLORS: Scores['colors'] = { a: ['3f7f5a', 'ffffff'], b: ['7a4fc0', 'ffffff'] }

const WORDS = { claude: ['claude', 'pal'], score: ['score', 'scores', 'game'] } as const
const HELP = '/sidekick on or off for the little Claude (off hides the card too); /sidekick score on adds a score card, score off takes it away; /sidekick try followed by a word shows a sample: game; all, themes, vegas, stadium, rain, frozen, googie, reef or claudeboy for one after the other; stop; or one of ' + EVERY.join(', ') + '.'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: 'sidekick', description: 'The little Claude beside the message box: on, off, or try a mood (try all shows every one). Can add a score card' })
    const kept = await $.store.get('parts')
    if (typeof kept === 'object' && kept !== null) await update($, parts, p => ({ ...p, ...(kept as Partial<SideParts>) }))
    // only the desktop app has the room at the sides
    if (!(await $.session.surfaces()).includes('desktop')) return started
    // the first pick follows from the time, so that no two sessions begin alike
    if ((await read($, pick)).n === 0) await update($, pick, p => ({ ...p, at: Date.now() }))
    void settle($).catch(() => {})
    void loadScores($).catch(() => {})
    $.clock.every(10_000, () => {
      void (async () => {
        await loadScores($)
        // a mood that runs out gets its next doing here, and is drawn again for it
        if ((await read($, parts)).claude) {
          await count($).catch(() => {})
          await countLetters($).catch(() => {})
          await settle($)
        }
      })().catch(() => {})
    })

    return started
  })

  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) {
      Object.assign(notes, { calls: 0, wants: 'think', restAt: 0 })
      void look($, true).catch(() => {})
    } else void count($).then(() => settle($)).catch(() => {})

    return next(e)
  })
  // Only looks: the call goes on first, as it came, and nothing here is waited for. Of the tool, only its name is read.
  on('tool.call', ($, e, next) => {
    const going = next(e)
    if (e.agentId === undefined) {
      Object.assign(notes, { calls: notes.calls + 1, wants: jobOf(e.tool) })
      const over = (): void => {
        Object.assign(notes, { calls: Math.max(0, notes.calls - 1), restAt: Date.now() })
        void look($).catch(() => {})
      }
      void look($).catch(() => {})
      void going.then(over, over)
    }

    return going
  })
  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      notes.calls = 0
      // a message that came while he worked gets its wave now
      await update($, days, d => ({ ...d, doneAt: Date.now(), waitAt: d.waitAt > d.doneAt ? Date.now() : d.waitAt }))
      await update($, work, () => ({ isOn: false, kind: 'think' as const }))
      await settle($)
    } else void count($).then(() => settle($)).catch(() => {})

    return done
  })

  on('command.run', { command: 'sidekick' }, async ($, e) => {
    const [first = '', second = ''] = e.args.trim().toLowerCase().split(/\s+/)
    if (first === 'try') {
      const words = second === 'game' ? [second] : wordsFor(second)
      if (second === 'stop') {
        await show($, [], 0)

        return { text: 'Back to what he was at.' }
      }
      if (words.length === 0) return { text: HELP }
      await show($, words, words.length === 1 ? SAMPLE_MS : TOUR_MS)

      return { text: words.length === 1 ? `A sample of "${second}" for 45 seconds.` : `${words.length} samples, ${TOUR_MS / 1000} seconds each (/sidekick try stop ends it): ${words.join(', ')}.` }
    }
    const isOn = (second === '' ? first : second) !== 'off'
    const one = (Object.keys(WORDS) as (keyof SideParts)[]).find(k => (WORDS[k] as readonly string[]).includes(first))
    if (one === undefined && first !== 'on' && first !== 'off') return { text: HELP }
    const next: SideParts = one === undefined ? (isOn ? { ...(await read($, parts)), claude: true } : { claude: false, score: false }) : { ...(await read($, parts)), [one]: isOn }
    await update($, parts, () => next)
    await $.store.set('parts', next)
    scoresAt = 0
    if (isOn) void loadScores($).catch(() => {})
    const up = [next.claude ? 'the little Claude' : '', next.score ? 'the score card' : ''].filter(x => x !== '')
    const hasNoTeams = next.score && fansOf((await read($, picks))?.mine).length === 0

    return { text: up.length === 0 ? 'The Sidekick is off. /sidekick on brings it back.' : `On: ${up.join(', ')}.${hasNoTeams ? ' The card shows the teams you add in the Stadium plugin, such as /stadium add nfl SF.' : ''}` }
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    // the desktop draws parts of a cell; the terminal would round these pictures to nothing
    if (e.surface !== 'desktop') return next(e)
    const { Box, Client, Text } = $.ui.resolve(e)
    const { maxColumns: side, floatRows: up, isWorking } = e.props
    const [has, now, trying] = [await read($, parts), Date.now(), await read($, sample)]
    const u = Math.min(0.56, (side - 0.6) / SIZE.w)
    const isRoomy = u >= 0.36
    const mood = await read($, days)
    const scene = await sceneNow($)
    const theme = themeOf(scene)
    const { isOn, kind } = await read($, work)
    // The app's word that a turn runs and the turn's own events do not come in the same instant. In between he is glad that
    // it is done, or already at work, and nothing flashes by.
    const pose = poseNow(isOn && !isWorking ? { ...mood, doneAt: now } : mood, isWorking && (isOn || now - mood.doneAt > 5_000), now)
    const crew = await read($, helpers)
    const activity = activityOf(pose, kind, crew)
    // Where the pick is not for this yet, this is the one that settle() is about to make of it.
    const was = await read($, pick)
    const picked = was.key === keyOf(activity, theme) ? was : nextPick(was, activity, theme, now)
    const isTrying = EVERY.includes(trying)
    const doing = isTrying ? trying : picked.id
    const many = isTrying ? (poolOf('crew', '').includes(trying) ? 3 : 2) : activity === 'wave' ? mood.waits : activity === 'crew' ? crew : 0
    const boy = await read($, boyPrefs)
    const act = pictureOf(doing, { scene, rain: (await read($, rain))?.ink ?? 'green', boy: boy?.color ?? 'green', isCased: boy?.style === 'case', count: many, ...(mood.cheer === '' ? {} : { color: mood.cheer }) })

    // the card: 15 wide, 17 where there is more room, none where there is less than 13
    const wide = Math.min(17, side)
    const list = await read($, scores)
    const shown = (await read($, stadium)) === '' ? '' : ((await read($, watched))?.id ?? '')
    const game = trying === 'game' ? GAME : has.score && list !== null ? gameNow(list.games, now, shown) : undefined
    const board = wide < 13 || game === undefined ? null : scoreCard(game, trying === 'game' ? COLORS : (list?.colors ?? {}), wide)
    if ((!has.claude || !isRoomy) && board === null) return next(e)

    const picture = (key: string, p: FlipProps) => <Client key={key} module="./flip.tsx" props={p} width={p.w * p.u} height={p.h * p.u * FLAT} />
    const card = (c: Card, id = 'score') => (
      <Box key={id} position="absolute" anchor="above" bottom={0.5} left={0} width={c.w} height={Math.min(up, c.h)} backgroundColor={c.fill} borderStyle="round" borderColor={c.edge}>
        {c.plates.map((p, i) => <Box key={`${id}-p${i}`} position="absolute" left={p.x} top={p.y} width={p.w} height={p.h} backgroundColor={p.color} />)}
        {c.arts.map(a => <Box key={`${id}-${a.key}`} position="absolute" left={a.x} top={a.y}>{picture(`${id}-${a.key}`, { frames: a.frames, hold: a.hold, u: a.u, w: a.w, h: a.h })}</Box>)}
        {c.lines.map((l, i) => (
          <Box key={`${id}-l${i}`} position="absolute" left={l.x} top={l.y} width={l.w} justifyContent={l.at === 'center' ? 'center' : l.at === 'right' ? 'flex-end' : 'flex-start'}>
            <Text color={l.color} bold={l.isBold === true} wrap="truncate">{l.text}</Text>
          </Box>
        ))}
      </Box>
    )
    return (
      <Box width={has.claude && isRoomy ? SIZE.w * u : 0} height={has.claude && isRoomy ? SIZE.h * u * FLAT : 0}>
        {has.claude && isRoomy ? picture(['claude', doing, many, ...(theme === '' ? [] : [scene])].join('-'), { frames: act.frames, hold: act.hold, u, w: SIZE.w, h: SIZE.h, canPet: true }) : null}
        {board === null ? null : card(board)}
      </Box>
    )
  })
}
