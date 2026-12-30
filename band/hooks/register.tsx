import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { calm } from './calm'
import { DEEPEST, TALL, WIDE, drift, snowfall } from './flakes'
import { auroraBand, isBandSky } from './auroraband'
import { emberBand } from './emberband'
import { semiBand } from './semiband'
import { sparkleBand } from './sparkleband'
import { roadside } from './roadside'
import { isBandInk, rainBand } from './rainband'
import { ampBand, isBandSkin, wornInks } from './ampband'
import { antBand } from './antband'
import { boyBand, isBoyInk } from './boyband'
import { reefBand } from './reefband'
import { cutBand } from './cutband'
import { BAND_WIDE, pastryBand } from './pastryband'
import { INKS, paperBand } from './paperband'
import type { Ink } from './paperband'
import type { FarmLight } from './antband'
import { vegasBand, vegasHour } from './vegasband'
import type { VegasHour } from './vegasband'

const isOn = atom({ plugin: 'on-deck-band', key: 'isOn' } as const, true)
// A drawing that says how it fills its frame is given the band's height; any other keeps its own proportions.
const tallOf = (source: string): { height?: number } => (source.slice(0, source.indexOf('>')).includes('preserveAspectRatio') ? { height: TALL } : {})
// It snows a little deeper with every finished turn, until the pile is as deep as it gets.
const depth = atom({ plugin: 'on-deck-band', key: 'depth' } as const, 0)
// The scene behind the chat, heard as a theme is set: on Googie the band is a desert at dusk and no snow falls on the desert.
const scene = atom({ plugin: 'on-deck-band', key: 'scene' } as const, '')
const isDesert = (now: string): boolean => now === 'googie'
// On Vegas the band is the mix: the desert by day, the Strip at dusk, Fremont Street at night; no snow.
const isVegas = (now: string): boolean => now === 'vegas'
// The hour /vegas holds Vegas at, so the band follows the sky: absent or 'auto', the clock.
const VEGAS_HOLD = { plugin: 'on-deck', key: 'vegasHour' } as const
const VEGAS_PHASE = { plugin: 'on-deck', key: 'vegasPhase' } as const
const vegasHeld = async ($: any): Promise<VegasHour | undefined> => {
  const { value } = await $.state.get(VEGAS_HOLD)
  if (value === 'day' || value === 'dusk' || value === 'night') return value
  // not held: the Deck's phase by the real sun in Las Vegas, once it has read one
  const live = (await $.state.get(VEGAS_PHASE)).value
  return live === 'day' || live === 'dusk' || live === 'night' ? live : undefined
}
// On Code Rain the band is code piling up instead of snow, in the rain's colour. ('matrix' and 'matrix-red' are legacy
// ids, accepted for old saved state.)
const isRain = (now: string): boolean => now === 'code-rain' || now === 'code-rain-red' || now === 'matrix' || now === 'matrix-red'
const RAIN = { plugin: 'on-deck', key: 'rain' } as const
const rainInk = async ($: any, now: string) => {
  if (now.endsWith('red')) return 'red' as const
  const { value } = await $.state.get(RAIN)
  return isBandInk(value?.ink) ? value.ink : 'green'
}
// On DECKAMP the band is a player display: the song the Deck hears, in the skin picked with /deckamp or the classic Winamp
// skin the player wears. While the jackpot show is on, the ticker says what was won.
const isAmp = (now: string): boolean => now === 'deckamp'
const playing = atom({ plugin: 'on-deck', key: 'playing' } as const, null)
const ampSkin = atom({ plugin: 'on-deck', key: 'amp' } as const, 'classic')
const ampPaint = atom({ plugin: 'on-deck', key: 'ampPaint' } as const, null)
const jackpot = atom({ plugin: 'on-deck', key: 'won' } as const, null)
// On the Ant Farm the band is a file of ants marching along the grass with their loads. It dims with the farm's sky (an
// hour held by /antfarm, else the real sun over Las Vegas), and on a win the lead ant carries a coin while winged ants fly up.
const isFarm = (now: string): boolean => now === 'antfarm'
const farmLight = async ($: any): Promise<FarmLight> => {
  const held = (await $.state.get({ plugin: 'on-deck', key: 'farmHour' })).value
  if (typeof held === 'number' && held >= 0) return held >= 7.5 && held < 17.6 ? 'day' : (held >= 5.5 && held < 7.5) || (held >= 17.6 && held < 19.5) ? 'dusk' : 'night'
  const live = (await $.state.get(VEGAS_PHASE)).value
  return live === 'day' || live === 'dusk' || live === 'night' ? live : 'day'
}
const isWinning = async ($: any): Promise<boolean> => {
  const party = (await $.state.get({ plugin: 'on-deck', key: 'party' })).value
  return typeof party === 'number' && party > 0
}
// On Cutline the band is a strip of the arena, riders racing along it with their walls of light.
const isCutline = (now: string): boolean => now === 'cutline'
// On the remixes of the Theme Examples themes the band is a strip of the scene in its style and colour: northern lights
// on Aurora Borealis, firelight on Ember Hearth, the specimen sheet on Semicolony, the sea or the cove on Sea Sparkle.
const REMIXES = ['borealis', 'hearth', 'semi', 'sparkle'] as const
type Remix = (typeof REMIXES)[number]
const isRemix = (now: string): now is Remix => (REMIXES as readonly string[]).includes(now)
const rAuroraColor = atom({ plugin: 'on-deck', key: 'auroraColor' } as const, 'original')
const rAuroraStyle = atom({ plugin: 'on-deck', key: 'auroraStyle' } as const, 'soft')
const rEmberColor = atom({ plugin: 'on-deck', key: 'emberColor' } as const, 'original')
const rEmberStyle = atom({ plugin: 'on-deck', key: 'emberStyle' } as const, 'soft')
const rSparkleColor = atom({ plugin: 'on-deck', key: 'sparkleColor' } as const, 'original')
const rSparkleStyle = atom({ plugin: 'on-deck', key: 'sparkleStyle' } as const, 'soft')
const rSemiColor = atom({ plugin: 'on-deck', key: 'semiColor' } as const, 'original')
const remixBand = async ($: any, now: Remix) => {
  const ink = now === 'borealis' ? await read($, rAuroraColor) : now === 'hearth' ? await read($, rEmberColor) : now === 'semi' ? await read($, rSemiColor) : await read($, rSparkleColor)
  const style = now === 'borealis' ? await read($, rAuroraStyle) : now === 'hearth' ? await read($, rEmberStyle) : now === 'sparkle' ? await read($, rSparkleStyle) : 'soft'
  const isNum = (v: unknown): number => (typeof v === 'number' ? v : 0)
  const mood = { busy: isNum(await read($, busy)) > 0, waiting: isNum(await read($, pastryWait)) > 0, isWin: await isWinning($), isSoft: style !== 'scenic' }
  const sky = isBandSky(ink) ? ink : 'original'
  return now === 'borealis' ? auroraBand(Date.now(), sky, mood) : now === 'hearth' ? emberBand(Date.now(), sky, mood) : now === 'semi' ? semiBand(Date.now(), sky, mood) : sparkleBand(Date.now(), sky, mood)
}
// On the Pâtisserie the band is the bakery's conveyor belt of pink treats. It follows the shop's settings and moods, kept
// by the Deck: the hour (by the clock, night from 7 in the evening to 7 in the morning), the sprinkles, the belt itself
// (off: no band at all), Claude at work, the next word the person's, and the sprinkles after a long job.
const isPatisserie = (now: string): boolean => now === 'patisserie'
const SPRINKLES_MS = 9_000
const pastryPrefs = atom({ plugin: 'on-deck', key: 'pastryPrefs' } as const, { fall: 'gentle', hour: 'clock', belt: 'on' } as const)
const busy = atom({ plugin: 'on-deck', key: 'busy' } as const, 0)
const pastryWait = atom({ plugin: 'on-deck', key: 'pastryWait' } as const, 0)
const pastryParty = atom({ plugin: 'on-deck', key: 'pastryParty' } as const, 0)
const pastryMood = async ($: any): Promise<Parameters<typeof pastryBand>[0] | undefined> => {
  const prefs: { fall?: unknown; hour?: unknown; belt?: unknown } | undefined = await read($, pastryPrefs)
  if (prefs?.belt === 'off') return undefined
  const now = Date.now()
  const held = prefs?.hour === 'day' || prefs?.hour === 'night' ? prefs.hour : undefined
  const h = new Date(now).getHours()
  const num = (v: unknown): number => (typeof v === 'number' ? v : 0)
  const party = num(await read($, pastryParty))
  return {
    hour: held ?? (h >= 19 || h < 7 ? 'night' : 'day'),
    fall: prefs?.fall === 'off' || prefs?.fall === 'lively' ? prefs.fall : 'gentle',
    busy: num(await read($, busy)) > 0,
    waitingSince: num(await read($, pastryWait)),
    party: party > 0 && now - party < SPRINKLES_MS,
    now,
  }
}
// Pressed Paper: a strip of the same paper, in the ink and shade the Deck keeps.
const isPaper = (now: string): boolean => now === 'paper'
const paperPrefs = atom({ plugin: 'on-deck', key: 'paperPrefs' } as const, { ink: 'pink', shade: 3, motion: 'gentle', band: 'on' } as const)
const paperParty = atom({ plugin: 'on-deck', key: 'paperParty' } as const, 0)
const deckBusy = atom({ plugin: 'on-deck', key: 'busy' } as const, 0)
const paperMood = async ($: any): Promise<Parameters<typeof paperBand>[0] | undefined> => {
  const prefs: { ink?: unknown; shade?: unknown; motion?: unknown; band?: unknown } | undefined = await read($, paperPrefs)
  if (prefs?.band === 'off') return undefined
  const num = (v: unknown): number => (typeof v === 'number' ? v : 0)
  const ink: Ink = (INKS as readonly unknown[]).includes(prefs?.ink) ? (prefs?.ink as Ink) : 'pink'
  const now = Date.now()
  const party = num(await read($, paperParty))
  return { ink, shade: num(prefs?.shade) || 3, busy: num(await read($, deckBusy)) > 0, waiting: num(await read($, pastryWait)) > 0, trouble: false, party: party > 0 && now - party < 12_000, still: prefs?.motion === 'still', now, partyAt: party }
}
// Snow falls, and drifts on the message box, on the Frozen Lake alone: every other theme keeps the
// row above the message box to its own band, or leaves it empty.
// On the Claude-Boy the band is a strip of the instrument's own glass with the backdrop's pulse on it: how things stand on the
// left, a clock for the turn on the right, in the light and the frame the Deck keeps.
const isBoy = (now: string): boolean => now === 'claudeboy'
const boyPrefs = atom({ plugin: 'on-deck', key: 'boyPrefs' } as const, { color: 'green', style: 'glass' })
const boyTrouble = atom({ plugin: 'on-deck', key: 'pastryTrouble' } as const, 0)
// When the turn began and how long the last one took, in milliseconds; written on the Claude-Boy alone, which alone reads them.
const since = atom({ plugin: 'on-deck-band', key: 'since' } as const, 0)
const took = atom({ plugin: 'on-deck-band', key: 'took' } as const, 0)
const boyStrip = async ($: any) => {
  const prefs: { color?: unknown; style?: unknown } | undefined = await read($, boyPrefs)
  const isUp = (value: unknown): boolean => typeof value === 'number' && value > 0
  const won = (await read($, jackpot))?.what ?? ((await isWinning($)) ? '' : null)
  return boyBand(Date.now(), isBoyInk(prefs?.color) ? prefs.color : 'green', prefs?.style === 'case' ? 'case' : 'glass', {
    isWorking: isUp(await read($, busy)), isWaiting: isUp(await read($, pastryWait)), isTrouble: isUp(await read($, boyTrouble)), won, since: await read($, since), took: await read($, took),
  })
}
// On the Reef Tank the band is the floor of the tank, and does what the living tank behind the chat does: more bubbles while
// Claude works, the fish hurry when they are fed, and the light is the one the Deck keeps.
const isReef = (now: string): boolean => now === 'reef'
const REEF_FED_MS = 12_000
const reefPrefs = atom({ plugin: 'on-deck', key: 'reefPrefs' } as const, { light: 'clock' })
const reefFed = atom({ plugin: 'on-deck', key: 'reefFed' } as const, 0)
const reefStrip = async ($: any) => {
  const light = ((await read($, reefPrefs)) as { light?: unknown } | undefined)?.light
  const [fed, work, now] = [await read($, reefFed), await read($, busy), new Date()]
  const hour = light === 'day' ? 12 : light === 'dusk' ? 17.8 : light === 'night' ? 22 : now.getHours() + now.getMinutes() / 60

  return reefBand(now.getTime(), { isBusy: typeof work === 'number' && work > 0, isFeeding: typeof fed === 'number' && fed > 0 && now.getTime() - fed < REEF_FED_MS, isNight: hour < 6.6 || hour > 18.4 })
}
const isFrozen = (now: string): boolean => now === 'frozen'
// The scene the backdrop last drew, for a session where the theme was set before this mod (re)loaded and no
// theme.set has come since. Only a note for the band to read: a drawing may not write state.
let drawnScene = ''
const sceneNow = async ($: any): Promise<string> => (await read($, scene)) || drawnScene
const SNOW = snowfall()
// The most characters a drawing may have.
const MOST = 131072

/** The theme's own drawing with snow added to it, wherever in the tree that drawing is. */
const snowed = (tree: any): any => {
  if (Array.isArray(tree)) return tree.map(snowed)
  if (tree === null || typeof tree !== 'object') return tree
  const source = tree.props?.source
  if (tree.type === 'Svg' && typeof source === 'string') {
    const end = source.lastIndexOf('</svg>')
    return end < 0 || source.length + SNOW.length > MOST ? tree : { ...tree, props: { ...tree.props, source: source.slice(0, end) + SNOW + source.slice(end) } }
  }

  return tree.children === undefined ? tree : { ...tree, children: snowed(tree.children) }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // A name another plugin already holds is refused: the band still starts without the command.
    try {
      await $.command.register({ name: 'snow', description: 'Snow on and off. "/snow shovel" clears the message box.' })
    } catch (error) {
      $.ui.log(`/snow was not registered: ${error instanceof Error ? error.message : String(error)}`)
    }
    const kept = await $.store.get('isOn')
    await update($, isOn, () => kept !== false)

    return next(e)
  })

  on('command.run', { command: 'snow' }, async ($, e) => {
    const want = e.args.trim().toLowerCase()
    if (want === 'shovel') {
      await update($, depth, () => 0)
      return { text: 'Shoveled. It is still snowing.' }
    }
    const now = want === 'on' ? true : want === 'off' ? false : !(await read($, isOn))
    await $.store.set('isOn', now)
    await update($, isOn, () => now)

    return { text: now ? 'Let it snow.' : 'The snow has stopped. /snow brings it back.' }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && isBoy(await sceneNow($))) await update($, since, () => Date.now())

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    const began = e.agentId === undefined ? await read($, since) : 0
    if (began > 0) {
      await update($, took, () => Math.max(0, Date.now() - began))
      await update($, since, () => 0)
    }
    if (e.agentId === undefined && (await read($, depth)) < DEEPEST) await update($, depth, deep => Math.min(DEEPEST, deep + 1))
    // A theme set before this mod (re)loaded is only known from the backdrop's drawing: note it here, where a write may happen.
    if (drawnScene !== '' && (await read($, scene)) === '') await update($, scene, () => drawnScene)

    return done
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const tree = await next(e)
    if (typeof e.props.scene === 'string' && !e.props.scene.includes('fireworks')) drawnScene = e.props.scene

    return (await read($, isOn)) && isFrozen(await sceneNow($)) ? snowed(tree) : tree
  })

  // Which scene is up. A fireworks show passes over the theme and is not counted.
  on('theme.set', async ($, e, next) => {
    const now = e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : ''
    if (!now.includes('fireworks') && (await read($, scene)) !== now) await update($, scene, () => now)

    return next(e)
  })
  // A clear turned away ('kept', the end of a show over a Deck theme) leaves the scene standing.
  on('theme.clear', async ($, e, next) => {
    const cleared = await next(e)
    if (cleared.value?.requestId !== 'kept') {
      drawnScene = ''
      await update($, scene, () => '')
    }

    return cleared
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' || e.props.hasSurvey || !(await read($, isOn))) return next(e)
    const { Box, Svg } = $.ui.resolve(e)
    const now = await sceneNow($)
    if (isPaper(now)) {
      const mood = await paperMood($)
      if (mood === undefined) return next(e)
      const band = paperBand(mood)
      return (
        <Box flexDirection="column" height={1} flexShrink={0}>
          <Box position="absolute" bottom={-0.7} left={-1} right={-1} flexDirection="column">
            <Svg source={calm(band.svg)} alt={band.alt} width={BAND_WIDE} {...tallOf(band.svg)} />
          </Box>
        </Box>
      )
    }
    if (isPatisserie(now)) {
      const mood = await pastryMood($)
      if (mood === undefined) return next(e)
      const band = pastryBand(mood)
      return (
        <Box flexDirection="column" height={1} flexShrink={0}>
          <Box position="absolute" bottom={-0.7} left={-1} right={-1} flexDirection="column">
            <Svg source={calm(band.svg)} alt={band.alt} width={BAND_WIDE} {...tallOf(band.svg)} />
          </Box>
        </Box>
      )
    }
    const vegas = isBoy(now) ? await boyStrip($) : isReef(now) ? await reefStrip($) : isRemix(now) ? await remixBand($, now) : isCutline(now) ? cutBand(Date.now(), await isWinning($)) : isFarm(now) ? antBand(Date.now(), await farmLight($), await isWinning($))
      : isVegas(now) ? vegasBand(Date.now(), (await vegasHeld($)) ?? vegasHour())
      : isRain(now) ? rainBand(await read($, depth), await rainInk($, now), Date.now())
      : isAmp(now) ? await (async () => {
        const heard = await read($, playing)
        const skin = await read($, ampSkin)
        return ampBand(heard === null ? null : { title: heard.title, artist: heard.artist, isPlaying: heard.isPlaying, length: heard.length }, wornInks(await read($, ampPaint)) ?? (isBandSkin(skin) ? skin : 'classic'), Date.now(), (await read($, jackpot))?.what ?? '')
      })() : undefined
    if (vegas === undefined && !isDesert(now) && !isFrozen(now)) return next(e)

    const strip = vegas ?? (isDesert(now)
      ? { svg: roadside(), alt: 'A strip of desert at dusk above the message box, saguaros and all, crossed now and then by a tumbleweed, a roadrunner, a coyote, a jackrabbit or a gila monster, with a little saucer looping over it' }
      : { svg: drift(await read($, depth)), alt: 'Snow piling up above the message box' })
    // The drawing is taller than its row. It stands on the strip's bottom edge and rises from there, so that none of it is cut.
    return (
      <Box flexDirection="column" height={1} flexShrink={0}>
        <Box position="absolute" bottom={-0.7} left={-1} right={-1} flexDirection="column">
          <Svg source={calm(strip.svg)} alt={strip.alt} width={WIDE} {...tallOf(strip.svg)} />
        </Box>
      </Box>
    )
  })

  // The snow lies on the message box, so its row goes last.
  on('ui.render', { component: 'AbovePromptList' }, ($, e, next) => {
    const rows = e.props.rows

    return next({ ...e, props: { ...e.props, rows: [...rows.filter(row => row.plugin !== 'on-deck-band'), ...rows.filter(row => row.plugin === 'on-deck-band')] } })
  })
}
