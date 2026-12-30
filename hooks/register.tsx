import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { LOOKS, RULE, WON, isName } from './looks'
import type { Name } from './looks'
import { KEYS, TABS, listFoot, searchBar, listRows, mixer, onScreen, playerKeys, playerTop, tabStrip } from './player'
import type { Track } from './player'
import {
  BANDS, LOOK, PLAYLISTS, SEARCH, SHARED_MS, UPCOMING, actScript, isChanged, isOver, mixOf, parsePlaylists, parseSong, parseSongs, parseUpcoming, playlistScript, rankSongs, readScript, secondsIn,
  songScript, songsScript,
} from './music'
import type { Found, Mix, Playlist, Song, SongList } from './music'
import { calm } from './calm'
import { clubOf, told } from './club'
import { parsePack, skinPlace } from './skinned'
import type { SkinPack } from './skinned'
import { crewMenu, lineMenu, skinnedMenu } from './skinned-menu'
import { CONNECTORS, isSong, parseFound, parseQueue, spotifyAct, spotifyPlay, spotifyRead } from './spotify'
import { THEMES } from './theme-list'
import type { DeckTheme } from './theme-list'
import { DECKAMP_SKINS, JACKPOT_MS, PAINTS } from './deckamp'
import type { DeckampSkin, DeckampSong } from './deckamp'
import { ampColors, paintIn, ribbonKnobs, ribbonScene } from './ribbons'
import type { RibbonPaint } from './ribbons'
import { codeRainScene } from './code-rain'
import type { RainInk } from './code-rain'
import { DECKAMP_COLORS, DECKAMP_EMBER_COLORS, DECKAMP_GLACIER_COLORS, DECKAMP_SUNSET_COLORS, CODE_RAIN_AMBER_COLORS, CODE_RAIN_COLORS, CODE_RAIN_CYAN_COLORS, CODE_RAIN_PINK_COLORS, CODE_RAIN_RED_COLORS, CODE_RAIN_VIOLET_COLORS } from './colors'
import { FROZEN_DAYCLOSED, FROZEN_DAYOPEN } from './frozen/still'
import { CUTLINE_STILL } from './cutline'
import { PHOSPHORS, PHOSPHOR_WORDS, isPhosphor, isPhosphorStyle, phosphorKnobs, phosphorScene } from './claudeboy'
import { CLEAR, boyBack, boyCalendar, boyDay, boyKey, boyLines, boyPane, boyQuote, boyRadio, boyScene, boySky, boyStatus, boyTint, boyUi, boyWord, inset, readBoy, repaint } from './boy'
import type { Boy } from './boy'
import type { BoyTab, FootNow, StatusNow } from './boy-art'
import type { StatusLine } from './boy-pages'
import { shopWindow } from './patisserie'
import { INKS as PAPER_INKS, SHADES as PAPER_SHADES, chromeOf, paintOf, paperSheet } from './paper'
import { tankCard, tankTile } from './reef/card'
import { tankHead, tankScene } from './reef/tank'
import type { TankNow } from './reef/tank'
import { makeColors } from './make-colors.js'
import { AURORA_PAINTS, AURORA_SOFT, auroraScene, auroraSoft, isAuroraColor, isAuroraStyle, isBallet } from './aurora'
import type { AuroraColor, AuroraStyle } from './aurora'
import { EMBER_BARBIE, EMBER_PAINTS, emberIsLight, emberScene, emberSoft } from './ember'
import { COLONY_PAPERS, colonyKnobs, colonyStill } from './colony'
import { COVE_PAINTS, SPARKLE_INKS, sparkleIsLight, sparkleKnobs, sparkleScene, sparkleStill } from './sparkle'
import {
  AURORA_AMBER_COLORS, AURORA_BALLET_COLORS, AURORA_CYAN_COLORS, AURORA_GREEN_COLORS, AURORA_ORIGINAL_COLORS, AURORA_PINK_COLORS, AURORA_VIOLET_COLORS,
  EMBER_AMBER_COLORS, EMBER_CYAN_COLORS, EMBER_GREEN_COLORS, EMBER_ORIGINAL_COLORS, EMBER_PINK_COLORS, EMBER_VIOLET_COLORS,
  SEMI_PAPER_AMBER_COLORS, SEMI_PAPER_CYAN_COLORS, SEMI_PAPER_GREEN_COLORS, SEMI_PAPER_ORIGINAL_COLORS, SEMI_PAPER_PINK_COLORS, SEMI_PAPER_VIOLET_COLORS,
  SPARKLE_AMBER_COLORS, SPARKLE_CYAN_COLORS, SPARKLE_GREEN_COLORS, SPARKLE_ORIGINAL_COLORS, SPARKLE_PINK_COLORS, SPARKLE_VIOLET_COLORS,
} from './colors'
import { CLAUDEBOY_COLORS, PATISSERIE_PROBLEMS } from './colors'
import { kitOf } from './kits'
import { houseMenu } from './menu'
import type { MenuGroup, MenuPage } from './menu'
import { isGrave } from './scenes'
import { TONES, dayName, drawCalendar, drawDay, drawGallery, drawQuote, drawSky, drawWord, hm as timeOf, themeFrame, weatherLine } from './stage'
import type { StageKind } from './stage'
import { FRESH_MS, OLD_MS, alertsUrl, readAlerts, readWeather, shown, weatherUrl, wordOf } from './weather'
import type { Weather } from './weather'
import type { AmpPaint, BoySettings, DeckPlaying, DeckWon, LiveSky, PaperSettings, PatisserieSettings, ReefSettings, SphereShow, VegasHold, VegasPhase } from '../types'
import type { DeckEvent, DeckLimit, DeckSlot, DeckUsage, DeckView } from '../types'

// The Deck: a usage gauge above the prompt, and a side pane of daily pages. It also brings its own themes.
const PLUGIN = 'on-deck'
const usage = atom({ plugin: 'on-deck', key: 'usage' } as const, null)
const view = atom({ plugin: 'on-deck', key: 'mode' } as const, 'strip')
const slots = atom({ plugin: 'on-deck', key: 'slots' } as const, [])
const slotIndex = atom({ plugin: 'on-deck', key: 'slotIndex' } as const, 0)
// The Inbox plugin's items, read only: the row's ✉ button shows how many need you. Empty where Inbox is not installed.
const inboxItems = atom({ plugin: 'inbox', key: 'items' } as const, [] as { label: string }[])
let hasInbox = false
// The Stadium plugin, where it is installed: its tile on the Themes page, and its scoreboard as a page while its field is up.
let hasStadium = false
const isStadiumId = (id: string): boolean => id.startsWith('stadium')
const STADIUM_UP = { plugin: 'stadium', key: 'sceneUp' } as const
const STADIUM_TINTS: Record<string, string> = { stadium: '#0b1710', 'stadium-hoops': '#170e08', 'stadium-rink': '#0a141c', 'stadium-pitch': '#081a10', 'stadium-rugby': '#0f180c' }
const STADIUM_BALLS: Record<string, string> = { 'stadium-hoops': '🏀', 'stadium-rink': '🏒', 'stadium-pitch': '⚽', 'stadium-rugby': '🏉' }
// The page that shows: a page's kind, 'themes' or 'scene', or '' to follow the rotation.
const paneKind = atom({ plugin: 'on-deck', key: 'paneKind' } as const, '')
// Only there to redraw the pane when something outside the atoms has changed.
const bakeRev = atom({ plugin: 'on-deck', key: 'bakeRev' } as const, 0)
// The theme showing behind the chat, by its id; '' for none.
const themeNow = atom({ plugin: 'on-deck', key: 'themeNow' } as const, '')
const isDeckOpen = atom({ plugin: 'on-deck', key: 'isDeckOpen' } as const, false)
// What was just won and when, while the jackpot show is on, else null: DECKAMP's ribbons play it, its player and band
// celebrate, and the band above the message box says what was won.
const won = atom({ plugin: 'on-deck', key: 'won' } as const, null as DeckWon)
const isWonNow = (one: DeckWon | undefined): boolean => typeof one?.at === 'number' && Date.now() - one.at < JACKPOT_MS
// A theme of another mod's stands.
const hasOther = atom({ plugin: 'on-deck', key: 'hasOther' } as const, false)
// Vegas: the clock's hour (the sky, the Sphere and the Deck follow it), the hour it may be held at, what the Sphere shows,
// and the time a fireworks show began (0: none).
const clockAt = atom({ plugin: 'on-deck', key: 'clock' } as const, 0)
const vegasHour = atom({ plugin: 'on-deck', key: 'vegasHour' } as const, 'auto' as VegasHold)
const sphere = atom({ plugin: 'on-deck', key: 'sphere' } as const, 'show' as SphereShow)
const party = atom({ plugin: 'on-deck', key: 'party' } as const, 0)
const SHOW_MS = 8600
const HOLD_AT: Record<VegasHold, number | undefined> = { auto: undefined, day: 12, dusk: 18.3, night: 23 }
const clockHour = (): number => {
  const now = new Date()
  return now.getHours() + now.getMinutes() / 60
}
const tickClock = async ($: any): Promise<void> => {
  const at = clockHour()
  if (Math.abs((await read($, clockAt)) - at) > 0.01) await update($, clockAt, () => at)
}
// Live: the weather and the sun in Las Vegas for Vegas and Googie (Open-Meteo, no key). A failed read keeps the last.
const sky = atom({ plugin: 'on-deck', key: 'sky' } as const, null as LiveSky)
const vegasPhase = atom({ plugin: 'on-deck', key: 'vegasPhase' } as const, null as VegasPhase | null)
const WEATHER = 'https://api.open-meteo.com/v1/forecast?latitude=36.17&longitude=-115.14&current=cloud_cover,precipitation,wind_speed_10m,weather_code&daily=sunrise,sunset&timezone=America%2FLos_Angeles&forecast_days=1&wind_speed_unit=mph'
const clockOf = (iso: unknown): number => {
  const m = /T(\d\d):(\d\d)/.exec(String(iso))
  return m === null ? NaN : Number(m[1]) + Number(m[2]) / 60
}
// A URL's body as text, read through the app ($.http.fetch): no curl or other program is needed, on any system. It
// rejects where the request cannot be made or runs past its time, as a spawn did.
const fetchText = async ($: any, url: string, timeoutMs: number, headers?: Record<string, string>): Promise<string> =>
  String((await $.http.fetch(url, { timeoutMs, ...(headers === undefined ? {} : { headers }) }))?.text ?? '')
let trying = false
let real: LiveSky = null
const readSky = async ($: any): Promise<void> => {
  try {
    const d = JSON.parse(await fetchText($, WEATHER, 8000))
    const c = d.current
    const code = Number(c.weather_code ?? 0)
    const rise = clockOf(d.daily?.sunrise?.[0])
    const set = clockOf(d.daily?.sunset?.[0])
    if (!Number.isFinite(rise) || !Number.isFinite(set) || set <= rise) return
    // rain: the gauge, or the code's own word for drizzle, rain, showers or a storm
    const coded = code >= 95 ? 0.9 : code >= 80 ? 0.7 : code >= 61 ? 0.6 : code >= 51 ? 0.3 : 0
    real = {
      cloud: Math.min(1, Math.max(0, Number(c.cloud_cover ?? 0) / 100)),
      wet: Math.min(1, Math.max(coded, Number(c.precipitation ?? 0) / 4)),
      wind: Math.min(1, Math.max(0, Number(c.wind_speed_10m ?? 0) / 30)),
      storm: code >= 95 ? 1 : 0,
      rise, set, at: Date.now(),
    }
    if (trying) return
    await update($, sky, () => real)
    await setPhase($)
  } catch {
    // offline: the last sky stands, or none
  }
}
/** The clock hour as a scene wants it: today's real sunrise lands on the scene's sunrise, the real sunset on its sunset. */
const sunHour = (h: number, s: LiveSky, sceneRise: number, sceneSet: number): number => {
  if (s === null) return h
  if (h >= s.rise && h < s.set) return sceneRise + ((h - s.rise) / (s.set - s.rise)) * (sceneSet - sceneRise)
  const night = 24 - (s.set - s.rise)
  const into = (h - s.set + 24) % 24
  return (sceneSet + (into / night) * (24 - (sceneSet - sceneRise))) % 24
}
const VEGAS_SUN = [6.6, 18.3] as const
const GOOGIE_SUN = [7, 16.9] as const
// The Ant Farm: where its sun comes up and goes down, the hour /antfarm holds it at (-1 follows the clock), and the
// weather on its one ladder: 0 to 2 cloud, 2 to 3 rain, 3 to 4 a storm.
const ANTFARM_SUN = [6.5, 18.5] as const
const farmHour = atom({ plugin: 'on-deck', key: 'farmHour' } as const, -1)
// Pâtisserie: the shop answers the session. While Claude works (busy, shared with the other themes) a cake is piped; the
// cloche lifts when the next word is the person's (pastryWait: since when, for WAIT_MS); the top macaron wobbles while a
// tool has failed for TROUBLE_MS (pastryTrouble); a turn of LONG_TURN_MS or more ends in sprinkles (pastryParty: when they
// began). Its settings are kept in the store as JSON.
const pastryWait = atom({ plugin: 'on-deck', key: 'pastryWait' } as const, 0)
const pastryTrouble = atom({ plugin: 'on-deck', key: 'pastryTrouble' } as const, 0)
const pastryParty = atom({ plugin: 'on-deck', key: 'pastryParty' } as const, 0)
const PASTRY_DEFAULTS: PatisserieSettings = { fall: 'gentle', hour: 'clock', belt: 'on' }
const pastryPrefs = atom({ plugin: 'on-deck', key: 'pastryPrefs' } as const, PASTRY_DEFAULTS)
const PASTRY_PREFS = 'patisserie-prefs'
const LONG_TURN_MS = 90_000
const SPRINKLES_MS = 9_000
const WAIT_MS = 5 * 60_000
const TROUBLE_MS = 6_000
// 'clock': night from 7 in the evening to 7 in the morning, by this computer's clock
const pastryHour = (p: PatisserieSettings, now: number): 'day' | 'night' => {
  if (p.hour === 'day' || p.hour === 'night') return p.hour
  const h = new Date(now).getHours()
  return h >= 19 || h < 7 ? 'night' : 'day'
}
// The sprinkles last SPRINKLES_MS even if the timer that ends them was lost (a reload drops timers but keeps the atoms).
const isSprinkling = (at: number, now: number): boolean => at > 0 && now - at < SPRINKLES_MS
const isPastry = (v: unknown): v is Partial<PatisserieSettings> => typeof v === 'object' && v !== null
const loadPastry = async ($: any): Promise<void> => {
  const kept = await $.store.get(PASTRY_PREFS)
  if (typeof kept === 'string') {
    try {
      const got: unknown = JSON.parse(kept)
      if (isPastry(got)) {
        const next = { ...PASTRY_DEFAULTS, ...got }
        await update($, pastryPrefs, () => ({
          fall: next.fall === 'off' || next.fall === 'lively' ? next.fall : 'gentle',
          hour: next.hour === 'day' || next.hour === 'night' ? next.hour : 'clock',
          belt: next.belt === 'off' ? 'off' : 'on',
        }))
      }
    } catch {
      // a bad value: the defaults
    }
  }
  const at = await read($, pastryParty)
  if (at > 0 && !isSprinkling(at, Date.now())) await update($, pastryParty, () => 0)
}
const choosePastry = async ($: any, change: Partial<PatisserieSettings>): Promise<PatisserieSettings> => {
  const next = { ...(await read($, pastryPrefs)), ...change }
  await update($, pastryPrefs, () => next)
  await $.store.set(PASTRY_PREFS, JSON.stringify(next))
  return next
}
/** The sprinkle shower over the shop. */
const sprinkle = async ($: any): Promise<void> => {
  const at = Date.now()
  await update($, pastryParty, () => at)
  $.clock.after(SPRINKLES_MS, async () => {
    if ((await read($, pastryParty)) === at) await update($, pastryParty, () => 0)
  })
}
// Messages as pastry-box cards: soft rounded corners, a pink edge, a little shadow; headings in an italic serif.
const PASTRY_STYLE = {
  Heading: { fontFamily: ['serif'], italic: true, color: '#d63f7a' },
  UserMessage: { radius: 20, paddingX: 16, paddingY: 10, shadow: { x: 0, y: 2, blur: 8, color: '#b0406a33' } },
  AssistantMessage: { backgroundColor: 'surface-1', radius: 18, padding: 16, borderColor: '#efb3c8', borderWidth: 1, shadow: { x: 0, y: 3, blur: 10, color: '#b0406a26' } },
  ToolUse: { backgroundColor: 'surface-2', radius: 12, paddingX: 8 },
} as const
/** Puts the Pâtisserie's look on, with its message styles where the app takes them; a build that doesn't take a style yet gets the colours and the shop alone. */
/** Puts a look on with message styles where the app takes them; a build that doesn't take a style yet gets the colours and the scene alone. */
const setStyled = async ($: any, look: any, style: unknown): Promise<{ isDrawn: boolean; reason?: string }> => {
  try {
    return await $.theme.set({ ...look, style })
  } catch (error) {
    $.ui.log(String(error))
    return $.theme.set(look)
  }
}
const setPastry = async ($: any, look: any): Promise<{ isDrawn: boolean; reason?: string }> => {
  const unpainted = PATISSERIE_PROBLEMS.find(line => line.startsWith("Desktop won't paint"))
  if (unpainted !== undefined) $.ui.log(unpainted)
  try {
    return await $.theme.set({ ...look, style: PASTRY_STYLE })
  } catch (error) {
    $.ui.log(String(error))
    return $.theme.set(look)
  }
}
// Reef Tank: a saltwater aquarium. It reads the shared moods (busy, pastryWait, pastryTrouble): bubbles while Claude works,
// the fish at the glass when the next word is the person's, all of them low while a tool has failed. Food drops after a long
// job or a win, and each helper at work brings three baby fish. Its settings are kept in the store as JSON.
const REEF_DEFAULTS: ReefSettings = { light: 'clock', tap: true }
const reefPrefs = atom({ plugin: 'on-deck', key: 'reefPrefs' } as const, REEF_DEFAULTS)
const reefFed = atom({ plugin: 'on-deck', key: 'reefFed' } as const, 0)
const reefHelpers = atom({ plugin: 'on-deck', key: 'reefHelpers' } as const, 0)
const REEF_PREFS = 'reef-prefs'
const REEF_FEED_MS = 12_000
// the helpers at work now, by id
const reefAtWork = new Set<string>()
const REEF_LIGHTS = ['clock', 'day', 'dusk', 'night'] as const
const REEF_HOURS = { day: 12, dusk: 17.8, night: 22 } as const
const REEF_WORDS = { clock: 'By the clock', day: 'Always day', dusk: 'Always dusk', night: 'Always night' } as const
const reefHour = (p: ReefSettings): number => (p.light === 'clock' ? clockHour() : REEF_HOURS[p.light])
const isFeedingAt = (at: number, now: number): boolean => at > 0 && now - at < REEF_FEED_MS
// The tank on top of the Deck does what the one behind the chat does. Drawn again only when one of the three changes.
const tankNow = async ($: any): Promise<TankNow> => {
  const h = reefHour(await read($, reefPrefs))

  return { isFeeding: isFeedingAt(await read($, reefFed), Date.now()), isNight: h < 6.6 || h > 18.4, isAsking: (await read($, pastryWait)) > 0 }
}
let tankTop = { key: '', source: '' }
const tankTopNow = async ($: any): Promise<string> => {
  const now = await tankNow($)
  const key = JSON.stringify(now)
  if (tankTop.key !== key) tankTop = { key, source: calm(tankHead(now)) }

  return tankTop.source
}
const loadReef = async ($: any): Promise<void> => {
  const kept = await $.store.get(REEF_PREFS)
  if (typeof kept === 'string') {
    try {
      const got = JSON.parse(kept) as Partial<ReefSettings>
      const light = REEF_LIGHTS.find(one => one === got?.light) ?? 'clock'
      await update($, reefPrefs, () => ({ light, tap: got?.tap !== false }))
    } catch {
      // a bad value: the defaults
    }
  }
  if ((await read($, reefFed)) > 0) await update($, reefFed, () => 0)
}
const chooseReef = async ($: any, change: Partial<ReefSettings>): Promise<void> => {
  const next = { ...(await read($, reefPrefs)), ...change }
  await update($, reefPrefs, () => next)
  await $.store.set(REEF_PREFS, JSON.stringify(next))
}
/** A pinch of food; one still falling is let finish. */
const feedReef = async ($: any): Promise<void> => {
  const at = Date.now()
  if (isFeedingAt(await read($, reefFed), at)) return
  await update($, reefFed, () => at)
  $.clock.after(REEF_FEED_MS, async () => {
    if ((await read($, reefFed)) === at) await update($, reefFed, () => 0)
  })
}
// Claude-Boy: the screen of an old wrist instrument in one of five phosphors, plain glass or in a metal case. It reads the
// shared moods (busy, pastryWait, pastryTrouble) and the weather of the place set for the Sky page.
const BOY_DEFAULTS: BoySettings = { color: 'green', style: 'glass' }
const boyPrefs = atom({ plugin: 'on-deck', key: 'boyPrefs' } as const, BOY_DEFAULTS)
const boyOutside = atom({ plugin: 'on-deck', key: 'boySky' } as const, null as { temp: number; isMetric: boolean } | null)
const BOY_PREFS = 'claudeboy-prefs'
const loadBoy = async ($: any): Promise<void> => {
  const kept = await $.store.get(BOY_PREFS)
  if (typeof kept !== 'string') return
  try {
    const got = JSON.parse(kept) as { color?: unknown; style?: unknown } | null
    await update($, boyPrefs, () => ({ color: isPhosphor(got?.color) ? got.color : 'green', style: isPhosphorStyle(got?.style) ? got.style : 'glass' }))
  } catch {
    // a bad value: the defaults
  }
}
const BOY_STILLS = new Map<string, string>()
const boyStill = ({ color, style }: BoySettings): string => {
  const key = `${color}-${style}`
  const still = BOY_STILLS.get(key) ?? phosphorScene(color, style)
  BOY_STILLS.set(key, still)

  return still
}
// Pressed Paper: one ink, any of eleven in ten shades. It reads the shop's moods (the shared busy,
// pastryWait and pastryTrouble, kept whatever the theme), and has petals of its own after a long job (paperParty).
const PAPER_DEFAULTS: PaperSettings = { ink: 'pink', shade: 3, motion: 'gentle', band: 'on' }
const paperPrefs = atom({ plugin: 'on-deck', key: 'paperPrefs' } as const, PAPER_DEFAULTS)
const paperParty = atom({ plugin: 'on-deck', key: 'paperParty' } as const, 0)
const PAPER_PREFS = 'paper-prefs'
const PETALS_MS = 12_000
type PaperInk = PaperSettings['ink']
const isPaperInk = (v: unknown): v is PaperInk => (PAPER_INKS as readonly unknown[]).includes(v)
const loadPaper = async ($: any): Promise<void> => {
  const kept = await $.store.get(PAPER_PREFS)
  if (typeof kept === 'string') {
    try {
      const got = JSON.parse(kept) as Partial<Record<keyof PaperSettings, unknown>>
      const shade = typeof got.shade === 'number' && got.shade >= 1 && got.shade <= PAPER_SHADES ? Math.round(got.shade) : PAPER_DEFAULTS.shade
      await update($, paperPrefs, () => ({ ink: isPaperInk(got.ink) ? got.ink : 'pink', shade, motion: got.motion === 'still' ? 'still' : 'gentle', band: got.band === 'off' ? 'off' : 'on' }))
    } catch {
      // a bad value: the defaults
    }
  }
}
const choosePaper = async ($: any, change: Partial<PaperSettings>): Promise<PaperSettings> => {
  const next = { ...(await read($, paperPrefs)), ...change }
  await update($, paperPrefs, () => next)
  await $.store.set(PAPER_PREFS, JSON.stringify(next))
  return next
}
const petals = async ($: any): Promise<void> => {
  const at = Date.now()
  await update($, paperParty, () => at)
  $.clock.after(PETALS_MS, async () => {
    if ((await read($, paperParty)) === at) await update($, paperParty, () => 0)
  })
}
// The app in the ink: its surfaces, words and accent follow the shade more gently than the paper does.
const paperColors = (ink: PaperInk, shade: number) => {
  const c = chromeOf(ink, shade)
  const { theme } = makeColors({ label: `Pressed Paper (${ink} ${shade})`, roles: { accent: c.accent }, only: 'light', light: { gray: { anchors: { 'surface-0': c.s0, 'surface-1': c.s1, 'surface-2': c.s2, 'text-primary': c.t0, 'text-secondary': c.t1, 'text-muted': c.t2 } } } })
  return { ...theme, inputs: { ...theme.inputs, light: { ...theme.inputs?.light, 'bg-user-message': c.bubble, 'text-user-message': c.t0 } as const } }
}
const paperStyle = (ink: PaperInk, shade: number) => ({
  Heading: { fontFamily: ['serif'], color: chromeOf(ink, shade).accent },
  UserMessage: { radius: 14, paddingX: 14, paddingY: 9 },
  AssistantMessage: { backgroundColor: 'surface-2', radius: 12, padding: 16, borderColor: paintOf(ink, shade).mid, borderWidth: 1, shadow: { x: 0, y: 2, blur: 8, color: `${paintOf(ink, shade).deep}22` } },
  ToolUse: { backgroundColor: 'surface-1', radius: 10, paddingX: 8 },
})
// The Deck's own slice of the sheet: the paper in its ink, a fine grain and a soft spray of leaf shadows.
const paperArt = (ink: PaperInk, shade: number): string => {
  const c = paintOf(ink, shade)
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 958" width="380" height="958">' +
    `<defs><filter id="dk-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.1"/></filter>` +
    `<radialGradient id="dk-leaf" cx="40%" cy="50%" r="60%"><stop offset="0" stop-color="${c.deep}" stop-opacity=".18"/><stop offset="1" stop-color="${c.deep}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="dk-edge" x2="0" y2="1"><stop offset="0" stop-color="${c.deep}" stop-opacity=".06"/><stop offset=".5" stop-color="${c.deep}" stop-opacity="0"/><stop offset="1" stop-color="${c.deep}" stop-opacity=".1"/></linearGradient></defs>` +
    `<rect width="380" height="958" fill="${c.paper}"/><rect width="380" height="958" filter="url(#dk-grain)" opacity=".14"/><rect width="380" height="958" fill="url(#dk-edge)"/>` +
    `<g transform="translate(400 -20) rotate(140)"><path d="M0 0Q140 -18 280 10" fill="none" stroke="${c.deep}" stroke-opacity=".08" stroke-width="5"/>` +
    [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.94].map((t, i) => `<path d="M0 0C9 -8 26 -9 38 0C26 9 9 8 0 0Z" transform="translate(${Math.round(280 * t)} ${Math.round(-18 * 4 * t * (1 - t) + 10 * t)}) rotate(${i % 2 ? 45 : -45}) scale(1.7)" fill="url(#dk-leaf)"/>`).join('') +
    '</g></svg>'
}
const FARM_HOURS: Readonly<Record<string, number>> = { dawn: 6.7, day: 12, dusk: 18.3, night: 23 }
const weatherLadder = (s: LiveSky): number => (s === null ? 0.3 : s.storm > 0.5 ? 3 + Math.min(1, s.wet) : s.wet > 0.05 ? 2 + s.wet : s.cloud * 2)
const loadFarm = async ($: any): Promise<void> => {
  const held = await $.store.get('antfarm-hour')
  await update($, farmHour, () => (typeof held === 'number' ? held : -1))
}
// The colony: its seed and when it started. It fills over a day, then the next colony moves in.
const COLONY_KEY = 'antfarm-colony'
const COLONY_DAY = 24 * 60 * 60_000
type Colony = { seed: number; at: number }
const isColony = (v: unknown): v is Colony => typeof v === 'object' && v !== null && typeof (v as Colony).seed === 'number' && typeof (v as Colony).at === 'number'
const startColony = async ($: any): Promise<void> => {
  if (!isColony(await $.store.get(COLONY_KEY))) await $.store.set(COLONY_KEY, { seed: Math.floor(Math.random() * 1000), at: Date.now() })
}
// Each whole day since the colony started gives the next one, worked out without writing.
const colonyOf = async ($: any): Promise<{ seed: number; age: number }> => {
  const kept = await $.store.get(COLONY_KEY).catch(() => undefined)
  const colony: Colony = isColony(kept) ? kept : { seed: 0, at: Date.now() }
  const days = Math.max(0, (Date.now() - colony.at) / COLONY_DAY)
  return { seed: (colony.seed + Math.floor(days)) % 1000, age: days - Math.floor(days) }
}
// 1 while Claude is working (a main turn is running): the colony comes out and digs faster.
const busy = atom({ plugin: 'on-deck', key: 'busy' } as const, 0)
const farmPhase = async ($: any): Promise<'day' | 'dusk' | 'night'> => {
  const held = await read($, farmHour)
  const h = held >= 0 ? held : sunHour(clockHour(), await read($, sky), ...ANTFARM_SUN)
  return h >= 7.5 && h < 17.6 ? 'day' : (h >= 5.5 && h < 7.5) || (h >= 17.6 && h < 19.5) ? 'dusk' : 'night'
}
const setPhase = async ($: any): Promise<void> => {
  const s = await read($, sky)
  if (s === null) return
  const h = clockHour()
  const p: VegasPhase = h >= s.rise + 0.6 && h < s.set - 0.4 ? 'day' : (h >= s.rise - 0.9 && h < s.rise + 0.6) || (h >= s.set - 0.4 && h < s.set + 1) ? 'dusk' : 'night'
  if ((await read($, vegasPhase)) !== p) await update($, vegasPhase, () => p)
}
// /vegas weather tries a sky; live gives it back to the feed.
const TRIES: Readonly<Record<string, { cloud: number; wet: number; wind: number; storm: number }>> = {
  clear: { cloud: 0, wet: 0, wind: 0.1, storm: 0 },
  cloudy: { cloud: 0.55, wet: 0, wind: 0.35, storm: 0 },
  overcast: { cloud: 1, wet: 0, wind: 0.3, storm: 0 },
  rain: { cloud: 0.95, wet: 0.7, wind: 0.5, storm: 0 },
  storm: { cloud: 1, wet: 1, wind: 0.9, storm: 1 },
}
const hm = (h: number): string => `${Math.floor(h) % 12 === 0 ? 12 : Math.floor(h) % 12}:${String(Math.round((h % 1) * 60)).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
const tryWeather = async ($: any, word: string): Promise<string> => {
  if (word === 'live' || word === '') {
    trying = false
    await readSky($)
    const s = await read($, sky)
    return s === null ? 'Vegas follows the live weather, once it can be read.' : `Vegas follows the live weather in Las Vegas: ${Math.round(s.cloud * 100)}% cloud${s.wet > 0 ? ', rain' : ''}${s.storm > 0 ? ', a storm' : ''}; sunrise ${hm(s.rise)}, sunset ${hm(s.set)}.`
  }
  const look = TRIES[word]
  if (look === undefined) return 'Try /vegas weather clear, cloudy, overcast, rain or storm; /vegas weather live goes back to the real sky.'
  trying = true
  const base = real ?? { cloud: 0, wet: 0, wind: 0.2, storm: 0, rise: 6.6, set: 16.9, at: Date.now() }
  await update($, sky, () => ({ ...base, ...look }))
  return `Vegas tries ${word} weather. /vegas weather live goes back to the real sky.`
}
const loadVegas = async ($: any): Promise<void> => {
  const held = await $.store.get('vegas-hour')
  const shows = await $.store.get('vegas-sphere')
  await update($, vegasHour, () => (held === 'day' || held === 'dusk' || held === 'night' ? held : 'auto'))
  await update($, sphere, () => (shows === 'emoji' || shows === 'off' ? shows : 'show'))
}
/** The Vegas fireworks: over the Strip, for a few seconds. */
const fireworksShow = async ($: any): Promise<void> => {
  const was = await read($, party)
  if (was !== 0 && Date.now() - was < SHOW_MS + 1000) return
  const at = Date.now()
  await update($, party, () => at)
  $.clock.after(SHOW_MS, async () => {
    if ((await read($, party)) === at) await update($, party, () => 0)
  })
}
// A show left standing by a reload (its timer lost with the old copy) ends on time anyway: the new copy picks up the
// timer for what is left, or ends it now.
const settleShow = async ($: any): Promise<void> => {
  const prize = await read($, won)
  if (typeof prize?.at === 'number') {
    isWin = true
    $.clock.after(Math.max(0, JACKPOT_MS - (Date.now() - prize.at)), () => endWin($, prize.at))
  }
  const was = await read($, party)
  if (was === 0) return
  const left = SHOW_MS - (Date.now() - was)
  if (left <= 0) {
    await update($, party, () => 0)
    return
  }
  $.clock.after(left, async () => {
    if ((await read($, party)) === was) await update($, party, () => 0)
  })
}
const isVegasOn = async ($: any): Promise<boolean> => (await chosen($)) === 'vegas' && !(await read($, hasOther))
const isPastryOn = async ($: any): Promise<boolean> => (await chosen($)) === 'patisserie' && !(await read($, hasOther))
const isReefOn = async ($: any): Promise<boolean> => (await chosen($)) === 'reef' && !(await read($, hasOther))
const isBoyOn = async ($: any): Promise<boolean> => (await chosen($)) === 'claudeboy' && !(await read($, hasOther))
const isPaperOn = async ($: any): Promise<boolean> => (await chosen($)) === 'paper' && !(await read($, hasOther))
// The themes that draw their own fireworks: Vegas, Googie and the Frozen Lake.
// Our versions of four Theme Examples themes (Apache-2.0): Aurora Borealis, Ember Hearth and Sea Sparkle each have a style,
// the Original (Theme Examples' own, ported) or our Remix, and all four a colour. Semicolony is the Original alone.
type Remix = 'borealis' | 'hearth' | 'semi' | 'sparkle'
const auroraColor = atom({ plugin: 'on-deck', key: 'auroraColor' } as const, 'original' as AuroraColor)
const auroraStyle = atom({ plugin: 'on-deck', key: 'auroraStyle' } as const, 'soft' as AuroraStyle)
const emberColor = atom({ plugin: 'on-deck', key: 'emberColor' } as const, 'original' as AuroraColor)
const emberStyle = atom({ plugin: 'on-deck', key: 'emberStyle' } as const, 'soft' as AuroraStyle)
const sparkleColor = atom({ plugin: 'on-deck', key: 'sparkleColor' } as const, 'original' as AuroraColor)
const sparkleStyle = atom({ plugin: 'on-deck', key: 'sparkleStyle' } as const, 'soft' as AuroraStyle)
const semiColor = atom({ plugin: 'on-deck', key: 'semiColor' } as const, 'original' as AuroraColor)
const REMIX_COLOR_WORDS: Readonly<Record<AuroraColor, string>> = { original: 'Classic', pink: 'Pink', violet: 'Violet', cyan: 'Cyan', amber: 'Amber', green: 'Green' }
const REMIX_STYLE_WORDS: Readonly<Record<AuroraStyle, string>> = { soft: 'Original', scenic: 'Remix' }
const AURORA_THEME_COLORS = { original: AURORA_ORIGINAL_COLORS, pink: AURORA_PINK_COLORS, violet: AURORA_VIOLET_COLORS, cyan: AURORA_CYAN_COLORS, amber: AURORA_AMBER_COLORS, green: AURORA_GREEN_COLORS } as const
const EMBER_THEME_COLORS = { original: EMBER_ORIGINAL_COLORS, pink: EMBER_PINK_COLORS, violet: EMBER_VIOLET_COLORS, cyan: EMBER_CYAN_COLORS, amber: EMBER_AMBER_COLORS, green: EMBER_GREEN_COLORS } as const
const SEMI_PAPER_COLORS = { original: SEMI_PAPER_ORIGINAL_COLORS, pink: SEMI_PAPER_PINK_COLORS, violet: SEMI_PAPER_VIOLET_COLORS, cyan: SEMI_PAPER_CYAN_COLORS, amber: SEMI_PAPER_AMBER_COLORS, green: SEMI_PAPER_GREEN_COLORS } as const
const SPARKLE_THEME_COLORS = { original: SPARKLE_ORIGINAL_COLORS, pink: SPARKLE_PINK_COLORS, violet: SPARKLE_VIOLET_COLORS, cyan: SPARKLE_CYAN_COLORS, amber: SPARKLE_AMBER_COLORS, green: SPARKLE_GREEN_COLORS } as const
const colorIn = (v: unknown): AuroraColor => (isAuroraColor(v) ? v : 'original')
const styleIn = (v: unknown): AuroraStyle => (isAuroraStyle(v) ? v : 'soft')
const loadRemix = async ($: any): Promise<void> => {
  const ac = colorIn(await $.store.get('aurora-color'))
  const as = styleIn(await $.store.get('aurora-style'))
  const ec = colorIn(await $.store.get('ember-color'))
  const es = styleIn(await $.store.get('ember-style'))
  const pc = colorIn(await $.store.get('sparkle-color'))
  const ps = styleIn(await $.store.get('sparkle-style'))
  const sc = colorIn(await $.store.get('semi-color'))
  await update($, auroraColor, () => ac)
  await update($, auroraStyle, () => as)
  await update($, emberColor, () => ec)
  await update($, emberStyle, () => es)
  await update($, sparkleColor, () => pc)
  await update($, sparkleStyle, () => ps)
  await update($, semiColor, () => sc)
}
// Where each remix keeps its colour and style.
const REMIX_KEYS: Readonly<Record<Remix, { color: string; style?: string }>> = {
  borealis: { color: 'aurora-color', style: 'aurora-style' },
  hearth: { color: 'ember-color', style: 'ember-style' },
  semi: { color: 'semi-color' },
  sparkle: { color: 'sparkle-color', style: 'sparkle-style' },
}
const isRemix = (v: unknown): v is Remix => v === 'borealis' || v === 'hearth' || v === 'semi' || v === 'sparkle'
const SHADED = new Set(['claudeboy', 'vegas', 'googie', 'frozen', 'code-rain', 'antfarm', 'cutline', 'borealis', 'hearth', 'semi', 'sparkle'])
const isShadedOn = async ($: any): Promise<boolean> => SHADED.has((await chosen($)) ?? '') && !(await read($, hasOther))
// The Frozen Lake's hour (held with /frozen dawn, day, dusk or night) and the tap toys of the lake and of Googie.
const HOURS: Readonly<Record<string, number>> = { night: 23, dawn: 7.3, morning: 9.5, day: 12, noon: 12, afternoon: 14.5, dusk: 16.6, evening: 18.5 }
// Code Rain: its colour, its pace and its tap toy, each kept in the store; the band and the Deck's pane wear the colour too.
const INKS: readonly RainInk[] = ['green', 'red', 'cyan', 'amber', 'violet', 'pink']
const isInk = (v: unknown): v is RainInk => typeof v === 'string' && (INKS as readonly string[]).includes(v)
type Pace = 'calm' | 'steady' | 'urgent'
const PACE: Readonly<Record<Pace, number>> = { calm: 0, steady: 0.5, urgent: 1 }
// The code's columns, a cell's width and height in points on the 1600 x 1000 drawing: wide is the first look.
type Width = 'thin' | 'narrow' | 'medium' | 'wide'
const WIDTHS: Readonly<Record<Width, readonly [number, number]>> = { thin: [10, 14], narrow: [14, 18], medium: [18, 21], wide: [24, 24] }
const isWidth = (v: unknown): v is Width => v === 'thin' || v === 'narrow' || v === 'medium' || v === 'wide'
const RAIN_HUES: Readonly<Record<RainInk, { colors: typeof CODE_RAIN_COLORS; tint: string }>> = {
  green: { colors: CODE_RAIN_COLORS, tint: '#030c07' },
  red: { colors: CODE_RAIN_RED_COLORS, tint: '#0d0304' },
  cyan: { colors: CODE_RAIN_CYAN_COLORS, tint: '#030a0d' },
  amber: { colors: CODE_RAIN_AMBER_COLORS, tint: '#0d0803' },
  violet: { colors: CODE_RAIN_VIOLET_COLORS, tint: '#0a050d' },
  pink: { colors: CODE_RAIN_PINK_COLORS, tint: '#0d0409' },
}
const STILLS = new Map<RainInk, string>()
const rainStill = (ink: RainInk): string => {
  const kept = STILLS.get(ink)
  if (kept !== undefined) return kept
  const made = codeRainScene(ink)
  STILLS.set(ink, made)
  return made
}
const rain = atom({ plugin: 'on-deck', key: 'rain' } as const, { ink: 'green' as RainInk, pace: 'steady' as Pace, width: 'narrow' as Width, toy: true })
const loadRain = async ($: any): Promise<void> => {
  const ink = await $.store.get('rain-color')
  const pace = await $.store.get('rain-pace')
  const width = await $.store.get('rain-width')
  const toy = (await $.store.get('rain-toy')) !== 'off'
  await update($, rain, () => ({ ink: isInk(ink) ? ink : 'green', pace: pace === 'calm' || pace === 'urgent' ? pace : 'steady', width: isWidth(width) ? width : 'narrow', toy }))
}
const lakeAt = atom({ plugin: 'on-deck', key: 'lakeAt' } as const, -1)
// The player theme's id before 1.21.0, for carrying saved choices over.
const FORMER = ['bo', 'bamp'].join('')
// DECKAMP's skin (kept as 'deckamp-skin'), its colours, and the song playing, as the player last heard it.
const amp = atom({ plugin: 'on-deck', key: 'amp' } as const, 'classic' as DeckampSkin)
const isSkin = (v: unknown): v is DeckampSkin => typeof v === 'string' && (DECKAMP_SKINS as readonly string[]).includes(v)
// The colours of the classic Winamp skin the player wears, or null in one of DECKAMP's own four. The ribbons behind the chat,
// the app and the band take them. Kept in the store, so a new thread starts in them.
const ampPaint = atom({ plugin: 'on-deck', key: 'ampPaint' } as const, null as AmpPaint)
const AMP_PAINT_KEY = 'deckamp-paint'
/** What the ribbons are painted with. */
const ribbonPaint = async ($: any): Promise<RibbonPaint> => {
  const { ground, gold, led } = PAINTS[(await read($, amp)) as DeckampSkin]

  return (await read($, ampPaint)) ?? { night: ground, accent: gold, second: led, bright: led }
}
const loadAmp = async ($: any): Promise<void> => {
  const worn = paintIn(await $.store.get(AMP_PAINT_KEY))
  await update($, ampPaint, () => worn)
  let kept = await $.store.get('deckamp-skin')
  if (kept === null || kept === undefined) {
    const old = await $.store.get(`${FORMER}-skin`)
    if (isSkin(old)) {
      kept = old
      await $.store.set('deckamp-skin', old)
    }
  }
  await update($, amp, () => (isSkin(kept) ? kept : 'classic'))
}
const SKIN_COLORS: Readonly<Record<DeckampSkin, typeof DECKAMP_COLORS>> = { classic: DECKAMP_COLORS, sunset: DECKAMP_SUNSET_COLORS, glacier: DECKAMP_GLACIER_COLORS, ember: DECKAMP_EMBER_COLORS }
const playing = atom({ plugin: 'on-deck', key: 'playing' } as const, null as DeckPlaying)
/** The song as the picture wants it: where it is now, in seconds. */
const songOf = (heard: DeckPlaying): DeckampSong | undefined => {
  if (heard === null || heard.title === '') return undefined
  const elapsed = heard.position + (heard.isPlaying ? Math.max(0, Date.now() - heard.readAt) / 1000 : 0)
  return { title: heard.title, artist: heard.artist, isPlaying: heard.isPlaying, elapsed: heard.length > 0 ? Math.min(elapsed, heard.length) : elapsed, length: heard.length, bpm: heard.bpm ?? 0 }
}
// The pane wears the backdrop's own dark, by the skin.
let ampGround = PAINTS.classic.ground
const toys = atom({ plugin: 'on-deck', key: 'toys' } as const, { lake: true, googie: true, farm: true, line: true })
const loadLake = async ($: any): Promise<void> => {
  const held = await $.store.get('frozen-hour')
  await update($, lakeAt, () => (typeof held === 'number' ? held : -1))
  const lake = (await $.store.get('frozen-toy')) !== 'off'
  const googie = (await $.store.get('googie-toy')) !== 'off'
  const farm = (await $.store.get('antfarm-toy')) !== 'off'
  const line = (await $.store.get('cutline-toy')) !== 'off'
  await update($, toys, () => ({ lake, googie, farm, line }))
}
const SLOT_PANE = 'on-deck-daily'
const BLUE = '#6aa9d8'
const ROTATE_MS = 5 * 60000
type Home = { name: string; lat: number; lon: number; country?: string }
// Where Sky works out sunrise and sunset and reads the weather. Set with "/deck home <city or ZIP>" or on the Sky page.
let home: Home | undefined
let dayShift = 0 // "/deck shuffle" picks different items for this session
let builtFor = ''
let isClearDue = false

const todayKey = (): string => {
  const d = new Date()

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const short = (text: string, max: number): string => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`)

const dayNumber = (): number => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) + dayShift

const clock12 = (d: Date): string => {
  const h = d.getHours()
  const m = d.getMinutes()

  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`
}

// Sunrise and sunset from the standard sunrise equation; good to a couple of minutes.
const sunTimes = (lat: number, lon: number): { rise: Date; set: Date } | null => {
  const rad = Math.PI / 180
  const noon = new Date()
  noon.setHours(12, 0, 0, 0)
  const jd = noon.getTime() / 86400000 + 2440587.5
  const n = Math.round(jd - 2451545.0 + lon / 360)
  const jstar = n - lon / 360
  const M = (((357.5291 + 0.98560028 * jstar) % 360) + 360) % 360
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad)
  const lam = (((M + C + 180 + 102.9372) % 360) + 360) % 360
  const transit = 2451545.0 + jstar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lam * rad)
  const sinDec = Math.sin(lam * rad) * Math.sin(23.4397 * rad)
  const cosDec = Math.cos(Math.asin(sinDec))
  const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sinDec) / (Math.cos(lat * rad) * cosDec)
  if (cosW < -1 || cosW > 1) return null
  const w = Math.acos(cosW) / rad
  const toDate = (j: number): Date => new Date((j - 2440587.5) * 86400000)

  return { rise: toDate(transit - w / 360), set: toDate(transit + w / 360) }
}

const moon = (): { name: string; lit: number; toFull: number; toNew: number; phase: number } => {
  const SYNODIC = 29.530588853
  const jd = Date.now() / 86400000 + 2440587.5
  const age = (((jd - 2451550.1) % SYNODIC) + SYNODIC) % SYNODIC
  const f = age / SYNODIC
  const names = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent']

  return {
    name: names[Math.floor(f * 8 + 0.5) % 8] ?? 'moon',
    lit: Math.round(((1 - Math.cos(2 * Math.PI * f)) / 2) * 100),
    toFull: Math.round((((SYNODIC / 2 - age) % SYNODIC) + SYNODIC) % SYNODIC),
    toNew: Math.round(SYNODIC - age),
    phase: f,
  }
}

// for the day with rise and set marked. An almanac page: serif italic for the phase, small sans for the figures.
// Palette: night #10152f to dusk #232a55, moonlight #f3ecd8, moon shadow #232b52, sun amber #f0b35c, ink #aab2d6.
const skySvg = (m: { name: string; lit: number; toFull: number; toNew: number; phase: number }, sun: { rise: Date; set: Date } | null, place: string): string => {
  const W = 340
  const H = 620
  const cx = 170
  const cy = 176
  const R = 88
  const k = (1 - Math.cos(2 * Math.PI * m.phase)) / 2 // lit fraction, 0..1
  const waxing = m.phase < 0.5
  const rx = (R * Math.abs(1 - 2 * k)).toFixed(2)
  // Lit shape for a waxing moon (lit on the right): the right limb, then the terminator back up.
  // Crescent: the terminator bows right (sweep 0). Gibbous: it bows left (sweep 1). Waning is the mirror image.
  const lit = `M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx} ${cy + R} A ${rx} ${R} 0 0 ${k < 0.5 ? 0 : 1} ${cx} ${cy - R} Z`
  const flip = waxing ? '' : ` transform="translate(${2 * cx} 0) scale(-1 1)"`
  // Stars: fixed positions from a small generator, kept clear of the moon and the lower third.
  let seed = 7
  const rnd = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648

    return seed / 2147483648
  }
  let stars = ''
  for (let i = 0; i < 80; i += 1) {
    const x = 14 + rnd() * (W - 28)
    const y = 14 + rnd() * 430
    const r = 0.5 + rnd() * 1.1
    const o = 0.25 + rnd() * 0.6
    if (Math.hypot(x - cx, y - cy) < R + 16) continue
    if ((y > 292 && y < 382 && x > 40 && x < 300) || (y < 48 && x > 110 && x < 230)) continue // keep stars off the lettering
    const twinkle = i % 3 === 0 ? `<animate attributeName="opacity" values="${o.toFixed(2)};${(o * 0.2).toFixed(2)};${o.toFixed(2)}" dur="${(3 + rnd() * 4).toFixed(1)}s" begin="${(rnd() * 5).toFixed(1)}s" repeatCount="indefinite"/>` : ''
    stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#e8ecff" opacity="${o.toFixed(2)}">${twinkle}</circle>`
  }
  const serif = `font-family="Iowan Old Style, Palatino, Georgia, serif" font-style="italic"`
  const sans = `font-family="-apple-system, system-ui, Helvetica, sans-serif"`
  const nameLines = `<text x="${cx}" y="322" ${serif} font-size="31" fill="#f3ecd8" text-anchor="middle">${m.name}</text>`
  const next = m.toFull <= m.toNew ? `full in ${m.toFull} day${m.toFull === 1 ? '' : 's'}` : `new in ${m.toNew} day${m.toNew === 1 ? '' : 's'}`

  // The sun's day: a low arc over a horizon line, rise at the left foot and set at the right.
  const baseY = 520
  const x0 = 56
  const x1 = 284
  const mid = (x0 + x1) / 2
  const arcH = 92
  let sunPart = ''
  if (sun !== null) {
    const dayMs = sun.set.getTime() - sun.rise.getTime()
    const hm = (ms: number): string => `${Math.floor(ms / 3600000)}h ${String(Math.round((ms % 3600000) / 60000)).padStart(2, '0')}m`
    sunPart =
      `<path d="M ${x0} ${baseY} A ${(x1 - x0) / 2} ${arcH} 0 0 1 ${x1} ${baseY}" fill="none" stroke="#f0b35c" stroke-width="1.4" stroke-dasharray="2 6" stroke-linecap="round" opacity="0.75"/>` +
      `<circle cx="${mid}" cy="${baseY - arcH}" r="22" fill="url(#sunGlow)" opacity="0.8"/><circle cx="${mid}" cy="${baseY - arcH}" r="6.5" fill="#f6c06a"/>` +
      `<circle cx="${x0}" cy="${baseY}" r="3" fill="#f0b35c"/><circle cx="${x1}" cy="${baseY}" r="3" fill="#f0b35c"/>` +
      `<text x="${x0}" y="${baseY + 24}" ${sans} font-size="13" fill="#f3ecd8" text-anchor="middle">${clock12(sun.rise)}</text>` +
      `<text x="${x0}" y="${baseY + 40}" ${sans} font-size="10.5" fill="#aab2d6" text-anchor="middle" letter-spacing="0.4">sunrise</text>` +
      `<text x="${x1}" y="${baseY + 24}" ${sans} font-size="13" fill="#f3ecd8" text-anchor="middle">${clock12(sun.set)}</text>` +
      `<text x="${x1}" y="${baseY + 40}" ${sans} font-size="10.5" fill="#aab2d6" text-anchor="middle" letter-spacing="0.4">sunset</text>` +
      `<text x="${mid}" y="${baseY + 24}" ${sans} font-size="13" fill="#f0b35c" text-anchor="middle">${hm(dayMs)}</text>` +
      `<text x="${mid}" y="${baseY + 40}" ${sans} font-size="10.5" fill="#aab2d6" text-anchor="middle" letter-spacing="0.4">of daylight</text>`
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<defs>` +
    `<linearGradient id="night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10152f"/><stop offset="0.78" stop-color="#232a55"/><stop offset="1" stop-color="#3b3157"/></linearGradient>` +
    `<radialGradient id="halo"><stop offset="0.55" stop-color="#f3ecd8" stop-opacity="0.22"/><stop offset="1" stop-color="#f3ecd8" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="sunGlow"><stop offset="0" stop-color="#f6c06a" stop-opacity="0.75"/><stop offset="1" stop-color="#f6c06a" stop-opacity="0"/></radialGradient>` +
    `<clipPath id="litClip"><path d="${lit}"${flip}/></clipPath>` +
    `</defs>` +
    `<rect width="${W}" height="${H}" rx="16" fill="url(#night)"/>` +
    stars +
    `<circle cx="${cx}" cy="${cy}" r="${R + 46}" fill="url(#halo)" opacity="${(0.25 + 0.75 * k).toFixed(2)}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#232b52" stroke="#39416f" stroke-width="1"/>` +
    `<path d="${lit}"${flip} fill="#f3ecd8"/>` +
    `<g clip-path="url(#litClip)" fill="#8b8676" opacity="0.2">` +
    `<ellipse cx="${cx - 20}" cy="${cy - 24}" rx="20" ry="15"/><ellipse cx="${cx + 18}" cy="${cy - 6}" rx="13" ry="18"/><ellipse cx="${cx - 8}" cy="${cy + 26}" rx="22" ry="12"/><circle cx="${cx + 34}" cy="${cy + 30}" r="7"/>` +
    `</g>` +
    nameLines +
    `<text x="${cx}" y="350" ${sans} font-size="15" fill="#f3ecd8" text-anchor="middle">${m.lit}% lit</text>` +
    `<text x="${cx}" y="371" ${sans} font-size="12.5" fill="#aab2d6" text-anchor="middle">${next}</text>` +
    `<line x1="22" y1="${baseY}" x2="${W - 22}" y2="${baseY}" stroke="#aab2d6" stroke-width="1" opacity="0.35"/>` +
    sunPart +
    `<text x="${cx}" y="36" ${sans} font-size="10.5" fill="#aab2d6" letter-spacing="1.6" text-anchor="middle">${place.toUpperCase()}</text>` +
    `</svg>`
  )
}

const esc = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Break text into lines of about `max` characters at word boundaries; at most `limit` lines, the last one cut with an ellipsis.
const wrap = (text: string, max: number, limit = 99): string[] => {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if (line !== '' && (line + ' ' + word).length > max) {
      lines.push(line)
      line = word
    } else {
      line = line === '' ? word : `${line} ${word}`
    }
  }
  if (line !== '') lines.push(line)
  if (lines.length <= limit) return lines
  const kept = lines.slice(0, limit)
  kept[limit - 1] = `${(kept[limit - 1] ?? '').replace(/[\s,;:.]+$/, '')}…`

  return kept
}

const otdSvg = (events: { year: number; text: string }[]): { source: string; height: number } => {
  const W = 340
  const now = new Date()
  const day = now.getDate()
  const month = now.toLocaleDateString('en-US', { month: 'long' })
  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' })
  const serif = `font-family="Iowan Old Style, Palatino, Georgia, serif"`
  const sans = `font-family="-apple-system, system-ui, Helvetica, sans-serif"`
  const yr = (y: number): string => (y < 0 ? `${-y} BC` : String(y))
  const lead = events[0]
  let body = ''
  let y = 168
  if (lead !== undefined) {
    body += `<text x="26" y="${y}" ${serif} font-size="40" fill="#c9a45c">${esc(yr(lead.year))}</text>`
    y += 30
    for (const ln of wrap(lead.text, 37, 9)) {
      body += `<text x="26" y="${y}" ${serif} font-size="16.5" fill="#ece6d6">${esc(ln)}</text>`
      y += 23
    }
  }
  y += 18
  const railTop = y
  const railX = 74
  let rows = ''
  for (const ev of events.slice(1, 7)) {
    const lines = wrap(ev.text, 34, 4)
    rows += `<circle cx="${railX}" cy="${y - 4}" r="3.2" fill="#12261f" stroke="#c9a45c" stroke-width="1.4"/>`
    rows += `<text x="${railX - 12}" y="${y}" ${sans} font-size="12.5" font-weight="600" fill="#c9a45c" text-anchor="end">${esc(yr(ev.year))}</text>`
    lines.forEach((ln, i) => {
      rows += `<text x="${railX + 14}" y="${y + i * 17}" ${sans} font-size="12.5" fill="${i === 0 ? '#ece6d6' : '#c3cbbf'}">${esc(ln)}</text>`
    })
    y += lines.length * 17 + 15
  }
  const railBottom = y - 22
  const H = y + 14

  return {
    height: H,
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<rect width="${W}" height="${H}" rx="16" fill="#12261f"/>` +
      `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="9" fill="none" stroke="#c9a45c" stroke-width="0.8" opacity="0.35"/>` +
      `<text x="26" y="104" ${serif} font-size="92" fill="#ece6d6" letter-spacing="-2">${day}</text>` +
      `<text x="${day > 9 ? 138 : 86}" y="72" ${serif} font-style="italic" font-size="27" fill="#c9a45c">${esc(month)}</text>` +
      `<text x="${day > 9 ? 139 : 87}" y="96" ${sans} font-size="11" fill="#8fa59a" letter-spacing="1.4">${esc(weekday.toUpperCase())}</text>` +
      `<line x1="26" y1="118" x2="${W - 26}" y2="118" stroke="#c9a45c" stroke-width="0.8" opacity="0.5"/>` +
      body +
      (events.length > 1 ? `<line x1="${railX}" y1="${railTop - 4}" x2="${railX}" y2="${railBottom}" stroke="#c9a45c" stroke-width="1" opacity="0.55"/>` : '') +
      rows +
      `</svg>`,
  }
}

const wordSvg = (w: { word: string; part: string; meaning: string; origin: string; use: string }): { source: string; height: number } => {
  const W = 340
  const serif = `font-family="Iowan Old Style, Palatino, Georgia, serif"`
  const sans = `font-family="-apple-system, system-ui, Helvetica, sans-serif"`
  const size = w.word.length > 14 ? 32 : w.word.length > 11 ? 38 : 46
  let y = 150
  let body = ''
  for (const ln of wrap(w.meaning, 34, 8)) {
    body += `<text x="26" y="${y}" ${serif} font-size="17" fill="#f0e6dc">${esc(ln)}</text>`
    y += 24
  }
  y += 20
  body += `<text x="26" y="${y}" ${sans} font-size="10.5" fill="#d9a08a" letter-spacing="1.8">ORIGIN</text>`
  y += 20
  for (const ln of wrap(w.origin, 44, 9)) {
    body += `<text x="26" y="${y}" ${sans} font-size="12.5" fill="#d6c6c0">${esc(ln)}</text>`
    y += 18
  }
  y += 18
  body += `<text x="26" y="${y}" ${sans} font-size="10.5" fill="#d9a08a" letter-spacing="1.8">IN USE</text>`
  y += 22
  const useLines = wrap(w.use, 36, 6)
  body += `<rect x="26" y="${y - 14}" width="2" height="${useLines.length * 21 - 2}" fill="#d9a08a" opacity="0.8"/>`
  for (const ln of useLines) {
    body += `<text x="40" y="${y}" ${serif} font-style="italic" font-size="15" fill="#f0e6dc">${esc(ln)}</text>`
    y += 21
  }
  const H = y + 16

  return {
    height: H,
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<defs><clipPath id="card"><rect width="${W}" height="${H}" rx="16"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" rx="16" fill="#2b1416"/>` +
      `<g clip-path="url(#card)"><text x="${W - 18}" y="196" ${serif} font-size="250" fill="#d9a08a" opacity="0.09" text-anchor="end">${esc(w.word.charAt(0).toUpperCase())}</text></g>` +
      `<text x="26" y="38" ${sans} font-size="10.5" fill="#a98a86" letter-spacing="1.8">WORD OF THE DAY</text>` +
      `<text x="26" y="${size > 40 ? 88 : 84}" ${serif} font-size="${size}" fill="#f0e6dc">${esc(w.word)}</text>` +
      `<text x="27" y="112" ${serif} font-style="italic" font-size="15" fill="#d9a08a">${esc(w.part)}</text>` +
      `<line x1="26" y1="124" x2="86" y2="124" stroke="#d9a08a" stroke-width="1.2"/>` +
      body +
      `</svg>`,
  }
}
const quoteSvg = (q: { text: string; who: string; source: string }): { source: string; height: number } => {
  const W = 340
  const serif = `font-family="Iowan Old Style, Palatino, Georgia, serif"`
  const sans = `font-family="-apple-system, system-ui, Helvetica, sans-serif"`
  const n = q.text.length
  const size = n <= 60 ? 27 : n <= 120 ? 21.5 : 17.5
  const per = n <= 60 ? 21 : n <= 120 ? 27 : 33
  const lead = Math.round(size * 1.36)
  let y = 124
  let body = ''
  for (const ln of wrap(q.text, per, 14)) {
    body += `<text x="28" y="${y}" ${serif} font-size="${size}" fill="#efe3c8">${esc(ln)}</text>`
    y += lead
  }
  y += 14
  body += `<line x1="${W - 64}" y1="${y - 8}" x2="${W - 28}" y2="${y - 8}" stroke="#e8795a" stroke-width="1.6"/>`
  y += 16
  body += `<text x="${W - 28}" y="${y}" ${sans} font-size="12.5" font-weight="600" fill="#efe3c8" letter-spacing="1.3" text-anchor="end">${esc(q.who.toUpperCase())}</text>`
  y += 20
  for (const ln of wrap(q.source, 42, 3)) {
    body += `<text x="${W - 28}" y="${y}" ${serif} font-style="italic" font-size="13.5" fill="#8fb0b3" text-anchor="end">${esc(ln)}</text>`
    y += 18
  }
  const H = y + 14

  return {
    height: H,
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<rect width="${W}" height="${H}" rx="16" fill="#0f2a33"/>` +
      `<text x="20" y="132" ${serif} font-size="150" fill="#e8795a">“</text>` +
      body +
      `</svg>`,
  }
}
const calSvg = (a: { written: string; events: DeckEvent[] }): { source: string; height: number } => {
  const W = 340
  const serif = `font-family="Iowan Old Style, Palatino, Georgia, serif"`
  const sans = `font-family="-apple-system, system-ui, Helvetica, sans-serif"`
  const first = a.events[0]
  if (first === undefined) return { source: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="80"><rect width="${W}" height="80" rx="16" fill="#221a30"/></svg>`, height: 80 }
  const at = new Date(first.start)
  const until = at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const span = (ev: { start: string; end?: string }): string => {
    if (ev.end === undefined) return ''
    const m = Math.round((new Date(ev.end).getTime() - new Date(ev.start).getTime()) / 60000)

    return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 === 0 ? '' : ` ${m % 60}m`}`
  }
  let y = 156
  let top = ''
  for (const ln of wrap(first.title, 27, 3)) {
    top += `<text x="26" y="${y}" ${serif} font-size="21" fill="#ece8f5">${esc(ln)}</text>`
    y += 27
  }
  const meta = [span(first), first.where ?? ''].filter(x => x !== '').join('  |  ')
  if (meta !== '') {
    top += `<text x="26" y="${y - 2}" ${sans} font-size="12" fill="#9d93b8">${esc(meta)}</text>`
    y += 18
  }
  y += 8
  top += `<line x1="26" y1="${y}" x2="${W - 26}" y2="${y}" stroke="#b9a7e6" stroke-width="0.8" opacity="0.4"/>`
  y += 30
  let rows = ''
  let lastDay = ''
  a.events.forEach((ev, i) => {
    const d = new Date(ev.start)
    const dayKey = d.toDateString()
    if (dayKey !== lastDay) {
      if (lastDay !== '') y += 12
      rows += `<text x="26" y="${y}" ${sans} font-size="10.5" fill="#b9a7e6" letter-spacing="1.8">${esc(d.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase())}  ${d.getDate()}</text>`
      y += 24
      lastDay = dayKey
    }
    const lines = wrap(ev.title, 28, 2)
    const h = Math.max(36, lines.length * 17 + 18)
    const isLunch = /lunch/i.test(ev.title)
    rows += `<text x="84" y="${y}" ${sans} font-size="12.5" fill="${isLunch ? '#9d93b8' : '#ece8f5'}" text-anchor="end">${ev.isAllDay ? 'all day' : esc(clock12(d))}</text>`
    rows += `<text x="84" y="${y + 15}" ${sans} font-size="10.5" fill="#9d93b8" text-anchor="end">${esc(span(ev))}</text>`
    rows += `<rect x="96" y="${y - 12}" width="3" height="${h - 10}" rx="1.5" fill="${i === 0 ? '#f2b99b' : '#b9a7e6'}" opacity="${isLunch ? 0.35 : 0.9}"/>`
    lines.forEach((ln, k) => {
      rows += `<text x="110" y="${y + k * 17}" ${sans} font-size="13" fill="${isLunch ? '#9d93b8' : '#ece8f5'}">${esc(ln)}</text>`
    })
    if (ev.where !== undefined && lines.length === 1) rows += `<text x="110" y="${y + 15}" ${sans} font-size="10.5" fill="#9d93b8">${esc(ev.where)}</text>`
    y += h
  })
  const H = y + 8

  return {
    height: H,
    source:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<rect width="${W}" height="${H}" rx="16" fill="#221a30"/>` +
      `<text x="26" y="38" ${sans} font-size="10.5" fill="#9d93b8" letter-spacing="1.8">NEXT</text>` +
      `<text x="${W - 26}" y="38" ${sans} font-size="10.5" fill="#9d93b8" text-anchor="end">as of ${esc(a.written)}</text>` +
      `<text x="26" y="72" ${serif} font-style="italic" font-size="22" fill="#f2b99b">${esc(at.toLocaleDateString('en-US', { weekday: 'long' }))}</text>` +
      `<text x="26" y="120" ${serif} font-size="46" fill="#ece8f5" letter-spacing="-1">${first.isAllDay ? 'All day' : esc(clock12(at))}</text>` +
      `<text x="${W - 26}" y="120" ${sans} font-size="13" fill="#b9a7e6" text-anchor="end">${esc(until)}</text>` +
      top +
      rows +
      `</svg>`,
  }
}
const KIND: Record<DeckSlot['kind'], { emoji: string; tab: string; bg: string }> = {
  onthisday: { emoji: '📜', tab: 'On This Day', bg: '#12261f' },
  word: { emoji: '📖', tab: 'WotD', bg: '#2b1416' },
  inspiration: { emoji: '✒️', tab: 'Inspiration', bg: '#0f2a33' },
  calendar: { emoji: '📅', tab: 'Calendar', bg: '#221a30' },
  sky: { emoji: '🌙', tab: 'Sky', bg: '#10152f' },
}

const pageCache = new Map<string, { source: string; height: number }>()
const daily = (kind: string, make: () => { source: string; height: number }): { source: string; height: number } => {
  const day = `${todayKey()}+${dayShift}`
  for (const k of [...pageCache.keys()]) if (!k.startsWith(day)) pageCache.delete(k)
  const key = `${day}:${kind}`
  const have = pageCache.get(key)
  if (have !== undefined) return have
  const made = make()
  pageCache.set(key, made)

  return made
}

const parse = (text: string): any => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const readList = async ($: any, name: string): Promise<any[]> => {
  try {
    const list = parse(await $.fs.read(`${$.plugin.root}/data/${name}.json`))

    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

/** The next two weeks from the Google Calendar that is connected to Claude; undefined when there is none, or it wants a sign-in. */
const readCalendar = async ($: any): Promise<DeckEvent[] | undefined> => {
  try {
    const tools = (await $.tool.list()) as { name: string }[]
    for (const tool of tools) {
      const server = /^mcp__(.+)__list_events$/.exec(tool.name)?.[1]
      if (server === undefined) continue
      const local = (d: Date): string => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
      const until = new Date(Date.now() + 14 * 86400000)
      const answer = await $.mcp.call(server, 'list_events', { startTime: local(new Date()), endTime: local(until), orderBy: 'startTime', pageSize: 20 })
      const found = parse((answer.content ?? []).map((block: any) => (block.type === 'text' ? block.text : '')).join(''))
      if (answer.isError === true || found === undefined) continue

      return (Array.isArray(found.events) ? found.events : [])
        .filter((ev: any) => ev.status !== 'cancelled' && (ev.start?.dateTime ?? ev.start?.date) !== undefined)
        .map((ev: any): DeckEvent => ({
          start: String(ev.start.dateTime ?? `${ev.start.date}T00:00:00`),
          ...(ev.end?.dateTime === undefined ? {} : { end: String(ev.end.dateTime) }),
          title: String(ev.summary ?? 'Busy'),
          ...(ev.location ? { where: short(String(ev.location).split('\n')[0] ?? '', 34) } : {}),
          isAllDay: ev.start.dateTime === undefined,
        }))
    }
  } catch {
    // no connector in this session
  }

  return undefined
}

const loadHome = async ($: any): Promise<void> => {
  const kept = (await $.store.get('home')) as Home | undefined
  if (kept !== undefined && typeof kept.lat === 'number') home = kept
}
// The weather where you are, for the Sky page. One reading serves every open session (it is in the store) and is asked for again
// once it is 15 minutes old; a failed try waits three minutes and keeps the last reading.
let weather: Weather | null = null
let weatherKey = ''
let weatherAsked = 0
let isAskingWeather = false
const loadWeather = async ($: any, isForced = false): Promise<void> => {
  const place = home
  if (place === undefined || isAskingWeather) return
  const now = Date.now()
  const key = `${place.lat},${place.lon}`
  if (key !== weatherKey) [weather, weatherKey, weatherAsked] = [null, key, 0]
  if (!isForced && ((weather !== null && now - weather.at < FRESH_MS) || now - weatherAsked < 3 * 60000)) return
  isAskingWeather = true
  const isUs = place.country === undefined || place.country === 'US'
  const take = (r: { at: number; body: string; alerts?: any }): Weather | null => readWeather(r.body, r.at, !isUs, r.alerts)
  try {
    const kept = (await $.store.get('weather')) as { key: string; at: number; body: string; alerts?: any } | undefined
    if (kept?.key === key && (weather === null || kept.at > weather.at)) weather = take(kept)
    if (isForced || weather === null || now - weather.at >= FRESH_MS) {
      weatherAsked = now
      const [body, alerts] = await Promise.all([
        fetchText($, weatherUrl(place.lat, place.lon), 8000),
        isUs ? fetchText($, alertsUrl(place.lat, place.lon), 6000, { 'user-agent': 'deck-mod/1.0 (desktop widget)' }).then(readAlerts, () => null) : undefined,
      ])
      const read = { key, at: now, body, ...(alerts === undefined ? {} : { alerts }) }
      const got = take(read)
      if (got !== null && weatherKey === key) {
        weather = got
        await $.store.set('weather', read)
      }
    }
  } catch {
    // no answer: the last reading stays, with its hour on it
  } finally {
    isAskingWeather = false
  }
  await tellOutside($)
  await update($, bakeRev, n => n + 1)
}
/** The reading the Claude-Boy's dial shows; none once it is too old to be now. */
const tellOutside = async ($: any): Promise<void> => {
  const next = home === undefined || weather === null || Date.now() - weather.at > OLD_MS ? null : { temp: shown(weather.temp, weather.isMetric), isMetric: weather.isMetric }
  const was = await read($, boyOutside)
  if (was?.temp !== next?.temp || was?.isMetric !== next?.isMetric) await update($, boyOutside, () => next)
}
const setHome = async ($: any, city: string): Promise<string> => {
  if (city === '') return 'Type a city or ZIP code after it, such as: /deck home Chicago, or /deck home 60601'
  try {
    // A US ZIP code (12345 or 12345-6789) is looked up as a postal code in the US.
    const zip = /^(\d{5})(-\d{4})?$/.exec(city.trim())
    const name = zip === null ? city : (zip[1] ?? city)
    const found = await fetchText($, `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1${zip === null ? '' : '&countryCode=US'}`, 8000)
    const hit = parse(found)?.results?.[0]
    if (hit === undefined) return zip === null ? `No city called "${city}" was found.` : `No place with the ZIP code ${name} was found.`
    home = { name: String(hit.name), lat: Number(hit.latitude), lon: Number(hit.longitude), ...(hit.country_code ? { country: String(hit.country_code) } : {}) }
    await $.store.set('home', home)
    pageCache.clear()
    if (await isBoyOn($)) void loadWeather($).catch(() => {})
    await refreshSlots($, true)

    return `Sky now shows sunrise, sunset and the weather for ${home.name}${hit.admin1 ? `, ${hit.admin1}` : ''}.`
  } catch {
    return 'The city could not be looked up. Try again in a minute.'
  }
}

type Event = { year: number; text: string; url: string; place?: string }
/** The place an event names, where one of its articles is about a place on the map. */
const placeOf = (ev: any): string => {
  const names: string[] = (Array.isArray(ev.pages) ? ev.pages : []).filter((p: any) => p?.coordinates !== undefined).map((p: any) => String(p.titles?.normalized ?? ''))

  return names.find(name => name !== '' && String(ev.text).includes(name)) ?? ''
}
/** Wikipedia's "on this day" list, asked for once a day. */
const readEvents = async ($: any): Promise<Event[]> => {
  const now = new Date()
  const key = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`
  const kept = (await $.store.get('events')) as { key: string; list: Event[] } | undefined
  if (kept?.key === key) return kept.list
  try {
    const feed = await fetchText($, `https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/events/${key}`, 15000, { 'user-agent': 'deck-mod/1.0 (desktop widget)' })
    const found = parse(feed)?.events
    const list: Event[] = (Array.isArray(found) ? found : []).map((ev: any) => ({ year: Number(ev.year), text: String(ev.text), url: String(ev.pages?.[0]?.content_urls?.desktop?.page ?? ''), place: placeOf(ev) }))
    if (list.length > 0) await $.store.set('events', { key, list })

    return list
  } catch {
    return []
  }
}

const buildSlots = async ($: any): Promise<DeckSlot[]> => {
  const out: DeckSlot[] = []
  const day = dayNumber()
  const now = new Date()

  const past = await readEvents($)
  // The page leads with a gentle event, as the little figures joke about it; the grave ones keep their place in the list.
  const calm = past.filter(ev => !isGrave(ev.text))
  const from = calm.length > 0 ? calm : past
  const lead = from[day % Math.max(1, from.length)]
  if (lead !== undefined) {
    // The list runs newest first; the others are taken evenly across it, so the page steps back through the centuries.
    const others = past.filter(ev => ev !== lead)
    const rest = others.length <= 7 ? others : Array.from({ length: 7 }, (_, i) => others[Math.floor(((i + 0.5) * others.length) / 7)] as Event)
    out.push({
      kind: 'onthisday',
      label: 'On This Day',
      short: `${lead.year}: ${lead.text}`,
      title: `${now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, ${lead.year}`,
      body: [lead, ...rest].map(ev => `- **${ev.year}** ${ev.text}`).join('\n'),
      links: [lead, ...rest].filter(ev => ev.url !== '').slice(0, 6).map(ev => ({ label: `${ev.year}: ${short(ev.text, 70)}`, url: ev.url })),
      footer: 'From Wikipedia\'s "On this day" feed.',
      events: [lead, ...rest].map(({ year, text, url, place }, i) => ({ year, text, url, ...(i === 0 && place !== undefined ? { place } : {}) })),
    })
  }

  const words: any[] = await readList($, 'words')
  if (words.length > 0) {
    const w = words[day % words.length]
    out.push({
      kind: 'word',
      label: 'Word of the Day',
      short: `${w.word}: ${w.meaning}`,
      title: w.word,
      body: `*${w.part}*\n\n${w.meaning}\n\n**Origin**\n\n${w.origin}\n\n**In use**\n\n${w.use}`,
      links: [{ label: `"${w.word}" on Wiktionary`, url: `https://en.wiktionary.org/wiki/${encodeURIComponent(String(w.word))}` }],
      footer: 'From the word list in the mod (data/words.json). Add your own there.',
      entry: { word: String(w.word), part: String(w.part), meaning: String(w.meaning), origin: String(w.origin), use: String(w.use) },
    })
  }
  const quotes: any[] = await readList($, 'quotes')
  if (quotes.length > 0) {
    const q = quotes[day % quotes.length]
    out.push({
      kind: 'inspiration',
      label: 'Inspiration',
      short: `"${q.text}" ${q.who}`,
      title: q.who,
      body: `> ${q.text}\n\n${q.who}, ${q.source}`,
      links: [],
      footer: 'From the quote list in the mod (data/quotes.json). Add your own there.',
      quote: { text: String(q.text), who: String(q.who), source: String(q.source) },
    })
  }

  const events = await readCalendar($)
  const when = (ev: DeckEvent): string => {
    const d = new Date(ev.start)
    const name = d.toDateString() === now.toDateString() ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })

    return ev.isAllDay ? name : `${name} ${clock12(d)}`
  }
  const first = events?.[0]
  out.push({
    kind: 'calendar',
    label: 'Calendar',
    short: first === undefined ? (events === undefined ? 'Not connected' : 'Nothing coming up') : `${when(first)} ${first.title}`,
    title: first?.title ?? (events === undefined ? 'Your calendar goes here' : 'Nothing coming up'),
    body:
      events === undefined ? 'Connect Google Calendar in Settings, Connectors. Then type `/deck refresh`.'
      : first === undefined ? 'The next two weeks are clear.'
      : events.slice(0, 8).map(ev => `- ${when(ev)}: ${ev.title}`).join('\n'),
    links: [],
    footer: events === undefined ? '' : 'From your Google Calendar. Read again every half hour.',
    ...(events === undefined ? {} : { agenda: { written: clock12(now), events: events.slice(0, 11) } }),
  })

  // The moon and sun are worked out here; the weather is read for the place you set.
  const sun = home === undefined ? null : sunTimes(home.lat, home.lon)
  const m = moon()
  await loadWeather($)
  out.push({
    kind: 'sky',
    label: 'Sky Tonight',
    short: `${m.name}, ${m.lit}% lit${sun === null ? '' : `, sunset ${clock12(sun.set)}`}`,
    title: `${m.name}, ${m.lit}% lit`,
    body: `${m.name}, ${m.lit}% of the disc lit. Full moon in about ${m.toFull} days; new moon in about ${m.toNew} days.`,
    links: [],
    footer: home === undefined ? 'For sunrise, sunset and the weather, type your city or ZIP code below, or /deck home and the place.' : `Calculated for ${home.name}; times are good to a couple of minutes. Weather from Open-Meteo.`,
    ...(weather === null ? {} : { weather: weatherLine(weather, Date.now()) }),
  })

  return out
}

let themeErr = ''
// The Themes page's settings sub-page: each theme's own command words, as rows of links. A press runs the command.
type SettingRow = { label: string; options: [string, string][] }
const HOURS4: [string, string][] = [['Dawn', 'dawn'], ['Day', 'day'], ['Dusk', 'dusk'], ['Night', 'night'], ['Follow the clock', 'auto']]
const HOURS6: [string, string][] = [['Dawn', 'dawn'], ['Morning', 'morning'], ['Noon', 'noon'], ['Afternoon', 'afternoon'], ['Dusk', 'dusk'], ['Night', 'night'], ['Follow the clock', 'auto']]
const TOY: SettingRow = { label: 'Toy', options: [['On', 'toy on'], ['Off', 'toy off']] }
const FIRE: SettingRow = { label: 'Show', options: [['Fireworks', 'fireworks']] }
// The remixes: Theme Examples' Original or our Remix, and a colour.
const STYLE: SettingRow = { label: 'Style', options: [['Original', 'original'], ['Remix', 'remix']] }
const COLOUR: SettingRow = { label: 'Colour', options: [['Classic', 'classic'], ['Pink', 'pink'], ['Violet', 'violet'], ['Cyan', 'cyan'], ['Amber', 'amber'], ['Green', 'green']] }
const THEME_SETTINGS: Record<string, SettingRow[]> = {
  vegas: [
    { label: 'Time', options: [['Day', 'day'], ['Dusk', 'dusk'], ['Night', 'night'], ['Follow the clock', 'auto']] },
    { label: 'Weather', options: [['Live', 'weather live'], ['Clear', 'weather clear'], ['Cloudy', 'weather cloudy'], ['Overcast', 'weather overcast'], ['Rain', 'weather rain'], ['Storm', 'weather storm']] },
    { label: 'Sphere', options: [['Show', 'sphere show'], ['Emoji', 'sphere emoji'], ['Off', 'sphere off']] },
    FIRE,
  ],
  googie: [TOY, FIRE],
  frozen: [{ label: 'Time', options: HOURS4 }, TOY, FIRE],
  'code-rain': [
    { label: 'Colour', options: [['Green', 'green'], ['Red', 'red'], ['Cyan', 'cyan'], ['Amber', 'amber'], ['Violet', 'violet'], ['Pink', 'pink']] },
    { label: 'Pace', options: [['Calm', 'calm'], ['Steady', 'steady'], ['Urgent', 'urgent']] },
    { label: 'Columns', options: [['Thin', 'thin'], ['Narrow', 'narrow'], ['Medium', 'medium'], ['Wide', 'wide']] },
    TOY,
    FIRE,
  ],
  deckamp: [{ label: 'Skin', options: [['Classic', 'classic'], ['Sunset', 'sunset'], ['Glacier', 'glacier'], ['Ember', 'ember']] }],
  antfarm: [
    { label: 'Colony', options: [['A new colony', 'new']] },
    { label: 'Time', options: HOURS4 },
    { label: 'Weather', options: [['Live', 'weather live'], ['Clear', 'weather clear'], ['Cloudy', 'weather cloudy'], ['Rain', 'weather rain'], ['Storm', 'weather storm']] },
    TOY,
    FIRE,
  ],
  claudeboy: [
    { label: 'Light', options: [['Green', 'green'], ['Amber', 'amber'], ['Ice blue', 'blue'], ['Paper white', 'white'], ['Red', 'red']] },
    { label: 'Frame', options: [['Glass', 'glass'], ['Metal case', 'case']] },
    { label: 'Show', options: [['Fireworks', 'fireworks']] },
    { label: 'Try', options: [['Busy', 'try busy'], ['Wait', 'try wait'], ['Trouble', 'try trouble']] },
  ],
  reef: [
    { label: 'Light', options: [['Follow the clock', 'clock'], ['Day', 'day'], ['Dusk', 'dusk'], ['Night', 'night']] },
    { label: 'Food', options: [['Feed the fish', 'feed']] },
    { label: 'Tap the water to feed', options: [['On', 'tap on'], ['Off', 'tap off']] },
    { label: 'Try', options: [['Busy', 'try busy'], ['Wait', 'try wait'], ['Trouble', 'try trouble'], ['Helpers', 'try helpers']] },
  ],
  cutline: [TOY, { label: 'Show', options: [['Victory lap', 'fireworks']] }],
  borealis: [STYLE, COLOUR, FIRE],
  hearth: [STYLE, COLOUR, FIRE],
  sparkle: [STYLE, COLOUR, FIRE],
  semi: [COLOUR, FIRE],
  patisserie: [
    { label: 'Time', options: [['Clock', 'clock'], ['Day', 'day'], ['Night', 'night']] },
    { label: 'Sprinkles', options: [['Off', 'sprinkles off'], ['Gentle', 'sprinkles gentle'], ['Lively', 'sprinkles lively']] },
    { label: 'Belt', options: [['On', 'belt on'], ['Off', 'belt off']] },
    { label: 'Try', options: [['Busy', 'try busy'], ['Wait', 'try wait'], ['Trouble', 'try trouble'], ['Party', 'try party']] },
  ],
  paper: [
    { label: 'Ink', options: ['red', 'orange', 'gold', 'green', 'teal', 'blue', 'violet', 'pink', 'sage', 'slate', 'sand'].map(i => [i.charAt(0).toUpperCase() + i.slice(1), i] as [string, string]) },
    { label: 'Shade', options: Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)] as [string, string]) },
    { label: 'Motion', options: [['Gentle', 'gentle'], ['Still', 'still']] },
    { label: 'Strip', options: [['On', 'strip on'], ['Off', 'strip off']] },
    { label: 'Try', options: [['Busy', 'try busy'], ['Wait', 'try wait'], ['Trouble', 'try trouble'], ['Party', 'try party']] },
  ],
}
let themeAdmin = false
// "Check for updates" on the Themes page: the version on GitHub against this copy's; when newer, the same steps as
// /plugin marketplace update on-deck and /plugin update, run through the claude command. A new session picks it up.
let updateNote = ''
const RELEASE = 'https://raw.githubusercontent.com/ifoundbob/on-deck/main/.claude-plugin/plugin.json'
const newer = (a: string, b: string): boolean => {
  const x = a.split('.').map(Number)
  const y = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  return false
}
const checkUpdate = async ($: any): Promise<void> => {
  updateNote = 'Checking…'
  await update($, bakeRev, n => n + 1)
  const manual = 'To update by hand, type /plugin marketplace update on-deck, then /plugin update on-deck@on-deck, and start a new session.'
  let mine = '0.0.0'
  let latest = ''
  try {
    mine = String(parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`))?.version ?? '0.0.0')
    latest = String(parse(await fetchText($, RELEASE, 8000))?.version ?? '')
  } catch {
    latest = ''
  }
  if (latest === '') updateNote = `GitHub could not be reached, so the update could not be checked. ${manual}`
  else if (!newer(latest, mine)) updateNote = `The Deck is up to date (${mine}).`
  else {
    // The update itself, apart from the check: where the claude command cannot be started from here (an npm install on
    // Windows is claude.cmd, which does not start without a shell) the note still says what is out and how to get it.
    try {
      const steps = [['plugin', 'marketplace', 'update', 'on-deck'], ['plugin', 'update', 'on-deck@on-deck'], ['plugin', 'update', 'on-deck-band@on-deck'], ['plugin', 'install', 'inbox@on-deck'], ['plugin', 'update', 'inbox@on-deck'], ['plugin', 'update', 'stadium@on-deck'], ['plugin', 'update', 'sidekick@on-deck']]
      let ok = true
      for (const step of steps) {
        const r = await $.process.run(['claude', ...step], { timeoutMs: 120000 })
        // the Band, the Inbox, Stadium and Sidekick are optional: only the marketplace and the Deck itself must succeed. Inbox is installed
        // first, for copies from before the Deck brought it in (an install of one already there just fails quietly).
        if (Number(r.exitCode ?? 0) !== 0 && !['on-deck-band@on-deck', 'inbox@on-deck', 'stadium@on-deck', 'sidekick@on-deck'].includes(step[2] ?? '')) ok = false
      }
      updateNote = ok ? `Updated from ${mine} to ${latest}. Start a new session to use it.` : `${latest} is out (you have ${mine}), but the update did not finish. ${manual}`
    } catch {
      updateNote = `${latest} is out (you have ${mine}), but the update could not be run from here. ${manual}`
    }
  }
  await update($, bakeRev, n => n + 1)
}
let homeNote = ''
let themeNote = ''
const runSetting = async ($: any, command: string, args: string): Promise<void> => {
  try {
    const out = (await runOwn($, command, args)) ?? (await $.command.run({ command, args }))
    themeNote = out?.text ?? ''
  } catch (error) {
    themeNote = `That setting could not be applied: ${error instanceof Error ? error.message : String(error)}`
  }
  await update($, bakeRev, n => n + 1)
}

// The app paints a side pane solid, so the scene behind the chat cannot show through it. The Deck draws its own slice of
type Skin = { art: string; head?: string; tint: string; isLight: boolean }
let skinOf = { id: '', key: '', skin: undefined as Skin | undefined }
// The Vegas slice follows the hour: day, dusk and night, each its own picture and pane colour.
type Phase = 'day' | 'dusk' | 'night'
const PHASE_TINT: Record<Phase, string> = { day: '#1d3a5c', dusk: '#3a2a34', night: '#0b0a14' }
const phaseNow = async ($: any): Promise<Phase> => {
  const held = await read($, vegasHour)
  if (held !== 'auto') return held
  const live = await read($, vegasPhase)
  if (live !== null) return live
  const h = clockHour()
  return h >= 7.5 && h < 17 ? 'day' : (h >= 5 && h < 7.5) || (h >= 17 && h < 19.5) ? 'dusk' : 'night'
}
// Its header: a deckle-edged label of lighter paper on the sheet, a pressed sprig in the ink across its corner, THE DECK
// set in the ink and the ink's name under it.
const mixHex = (a: string, b: string, t: number): string => {
  const n = (h: string, i: number): number => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
  return `#${[0, 1, 2].map(i => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('')}`
}
const paperHead = (ink: string, shade: number): string => {
  const pt = paintOf(ink as any, shade)
  const ch = chromeOf(ink as any, shade)
  const c = { paper: pt.paper, deep: pt.deep, accent: ch.accent, muted: ch.t2 }
  const label = mixHex(c.paper, '#ffffff', 0.62)
  const sprig = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((t, i) => {
    const x = Math.round(150 * t)
    const y = Math.round(-30 * t)
    const side = i % 2 ? 1 : -1
    return `<path d="M0 0C6 -6 18 -7 27 0C18 7 6 6 0 0Z" transform="translate(${x} ${y}) rotate(${side * 52 - 12}) scale(${(1.1 - t * 0.5).toFixed(2)})" fill="${c.deep}"/>`
  }).join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 236" width="380" height="236">' +
    `<defs><filter id="ph-deckle" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>` +
    `<filter id="ph-shadow" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="5"/></filter>` +
    `<filter id="ph-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.1"/></filter>` +
    `<clipPath id="ph-card"><rect x="34" y="40" width="312" height="150" rx="3"/></clipPath></defs>` +
    `<rect x="36" y="46" width="312" height="150" rx="3" fill="${c.deep}" opacity=".22" filter="url(#ph-shadow)"/>` +
    `<g filter="url(#ph-deckle)"><rect x="34" y="40" width="312" height="150" rx="3" fill="${label}"/>` +
    `<rect x="34" y="40" width="312" height="150" filter="url(#ph-grain)" opacity=".12" clip-path="url(#ph-card)"/></g>` +
    `<g opacity=".5" transform="translate(352 194) rotate(-118) scale(.56)"><path d="M0 0Q80 -14 160 -34" fill="none" stroke="${c.deep}" stroke-width="1.6" stroke-linecap="round"/>${sprig}</g>` +
    `<text x="196" y="106" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="30" letter-spacing="7" fill="${c.deep}">THE DECK</text>` +
    `<path d="M136 122H188M204 122H256" stroke="${c.deep}" stroke-opacity=".45" stroke-width="1"/><path d="M196 118L200 122L196 126L192 122Z" fill="${c.accent}"/>` +
    `<text x="196" y="148" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="16" fill="${c.accent}">pressed paper</text>` +
    `<text x="196" y="170" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="10" letter-spacing="3" fill="${c.muted}">${ink.toUpperCase()}  &#183;  SHADE ${shade}</text>` +
    '</svg>'
}
// The pages' cards on the paper are the ink itself, deep, in a few close shades, with a pale deckled line inside them.
let paperCards: string[] = []
let paperLine = '#ffffff'
const paperEdge = (w: number, h: number, rx: number): string =>
  `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="${Math.max(rx - 4, 2)}" fill="none" stroke="${paperLine}" stroke-width="1" stroke-opacity=".38" stroke-dasharray="14 3 6 2"/>`
// The remixes' pane slices and headers, one for each style and colour; the pane takes the slice's tint, and each card a
// line of the scene's two lights along its top edge (Semicolony's cards are the sheet's ink).
const REMIX_TINT: Readonly<Record<string, Record<string, string>>> = {
  borealis: { original: '#090b22', pink: '#461934', violet: '#0d0822', cyan: '#060f22', amber: '#120b06', green: '#06100c' },
  'borealis-soft': { original: '#14123a', pink: '#ec74b4', violet: '#1e1240', cyan: '#0c1e3a', amber: '#2a1a0c', green: '#0c2418' },
  hearth: { original: '#1c0b0e', pink: '#220b18', violet: '#160b22', cyan: '#0a1520', amber: '#1c140a', green: '#0b1c0e' },
  'hearth-soft': { original: '#2a0d12', pink: '#ef86bf', violet: '#1a0d2a', cyan: '#0d1a2a', amber: '#2a1a0d', green: '#0d2a14' },
  sparkle: { original: '#071428', pink: '#3a1430', violet: '#120c2a', cyan: '#05182a', amber: '#18110a', green: '#08180f' },
  'sparkle-soft': { original: '#090e1c', pink: '#f7a8d0', violet: '#0c0918', cyan: '#050d16', amber: '#110b05', green: '#06100a' },
  'semi-soft': { original: '#f1ece0', pink: '#f7a6cf', violet: '#ebe4f8', cyan: '#def1f5', amber: '#f7ebcf', green: '#e3f1df' },
}
const REMIX_LIGHTS: Readonly<Record<Remix, Record<string, readonly [string, string]>>> = {
  borealis: { original: ['#5dffb5', '#9f7bff'], pink: ['#ff8cc6', '#ffa6dc'], violet: ['#a77bff', '#ff7bd5'], cyan: ['#4fe3ff', '#7b9fff'], amber: ['#ffc04d', '#ff6a4d'], green: ['#5dff7a', '#c7ff5d'] },
  hearth: { original: ['#ffc27a', '#ff7a2a'], pink: ['#ffc8e2', '#ff5fa8'], violet: ['#e2c8ff', '#b06aff'], cyan: ['#c8f4ff', '#2ad4ff'], amber: ['#ffe0a0', '#ffb02a'], green: ['#c8ffd2', '#3aff6a'] },
  sparkle: { original: ['#c8fff0', '#5ff0d0'], pink: ['#ffe0f0', '#ff7ac0'], violet: ['#ece0ff', '#b88cff'], cyan: ['#d0f6ff', '#4fdcff'], amber: ['#fff0c8', '#ffc050'], green: ['#d8ffe0', '#6cff8a'] },
  semi: { original: ['#e6c26b', '#ee8fb3'], pink: ['#ff8cc6', '#e6c26b'], violet: ['#c9a0ff', '#73cce0'], cyan: ['#6fe0ff', '#99d685'], amber: ['#ffc05a', '#f29e66'], green: ['#8cf09a', '#e6c26b'] },
}
const SEMI_CARDS: Readonly<Record<string, readonly string[]>> = {
  original: ['#3c4254', '#454b5e', '#353b4c'], pink: ['#6b2546', '#5e1f3c', '#72294f'], violet: ['#463872', '#3e3166', '#4f407e'],
  cyan: ['#1d4e5e', '#184452', '#235868'], amber: ['#5e4212', '#53390e', '#684a16'], green: ['#2c5228', '#264822', '#325c2e'],
}
let remixInk = 'original'
const remixEdge = (w: number, h: number, rx: number): string => {
  const lights = isRemix(skinOf.id) ? REMIX_LIGHTS[skinOf.id] : REMIX_LIGHTS.borealis
  const [a, b] = lights[remixInk] ?? lights.original ?? ['#5dffb5', '#9f7bff']
  const id = `re${w}x${h}`
  return `<defs><linearGradient id="${id}"><stop offset="0" stop-color="${a}" stop-opacity="0"/><stop offset=".2" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient></defs>` +
    `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${rx}" fill="none" stroke="#dfe8ff" stroke-width="1" stroke-opacity=".16"/>` +
    `<path d="M${rx} 1.5H${w - rx}" stroke="url(#${id})" stroke-width="7" stroke-opacity=".25" stroke-linecap="round"/>` +
    `<path d="M${rx} 1.5H${w - rx}" stroke="url(#${id})" stroke-width="2" stroke-linecap="round"/>`
}
const remixSkin = async ($: any, id: Remix): Promise<Skin | undefined> => {
  const c = id === 'borealis' ? await read($, auroraColor) : id === 'hearth' ? await read($, emberColor) : id === 'sparkle' ? await read($, sparkleColor) : await read($, semiColor)
  const isSoft = id === 'semi' || (id === 'borealis' ? await read($, auroraStyle) : id === 'hearth' ? await read($, emberStyle) : await read($, sparkleStyle)) === 'soft'
  const base = `${id}${isSoft ? '-soft' : ''}`
  const tail = c === 'original' ? '' : `-${c}`
  const key = `${base}${tail}`
  if (skinOf.key === key) return skinOf.skin
  remixInk = c
  let skin: Skin | undefined
  try {
    const dir = `${$.plugin.root}/data/theme-art`
    const isLight = id === 'semi' || (isSoft && c === 'pink')
    skin = { art: await $.fs.read(`${dir}/${key}.svg`), head: await $.fs.read(`${dir}/${base}-head${tail}.svg`), tint: REMIX_TINT[base]?.[c] ?? '#141317', isLight }
  } catch {
    skin = undefined
  }
  skinOf = { id, key, skin }
  return skin
}
// A theme's frame is as tall as the pane, so what moves in it moves on the slow beat (calm.ts).
// A theme's frame is as tall as the pane, so what moves in it moves on the slow beat (calm.ts).
const loadSkin = async ($: any, id: string): Promise<Skin | undefined> => {
  const skin = await readSkin($, id)
  if (skin !== undefined && !calmed.has(skin)) {
    skin.art = calm(skin.art)
    if (skin.head !== undefined) skin.head = calm(skin.head)
    calmed.add(skin)
  }

  return skin
}
const calmed = new WeakSet<Skin>() // a frame kept from an earlier theme is not slowed twice
// The Claude-Boy's pane is drawn whole by boy.tsx: its frame, its tabs and its pages, in the light and the frame chosen.
const boySkin = async ($: any): Promise<Skin> => {
  const boy = await readBoy($)
  const key = boyKey(boy)
  if (skinOf.key === key && skinOf.skin !== undefined) return skinOf.skin
  const skin: Skin = { art: boyBack(boy), tint: boyTint(boy), isLight: false }
  skinOf = { id: 'claudeboy', key, skin }

  return skin
}
const readSkin = async ($: any, id: string): Promise<Skin | undefined> => {
  if (id === 'claudeboy') return boySkin($)
  if (isRemix(id)) return remixSkin($, id)
  // Stadium's pane is the ground its scene is on, under a scoreboard between two banks of lights.
  const lit = STADIUM_TINTS[id]
  if (lit !== undefined) {
    if (skinOf.key === id) return skinOf.skin
    let skin: Skin | undefined
    try {
      const dir = `${$.plugin.root}/data/theme-art`
      skin = { art: await $.fs.read(`${dir}/${id}.svg`), head: await $.fs.read(`${dir}/${id}-head.svg`), tint: lit, isLight: false }
    } catch {
      skin = undefined
    }
    skinOf = { id: 'stadium', key: id, skin }

    return skin
  }
  // Pressed Paper's slice is drawn here, in the ink and shade chosen.
  if (id === 'paper') {
    const p = await read($, paperPrefs)
    const key = `paper-${p.ink}-${p.shade}`
    if (skinOf.key !== key) {
      const pt = paintOf(p.ink, p.shade)
      paperCards = [mixHex(pt.deep, '#000000', 0.12), pt.deep, mixHex(pt.deep, pt.mid, 0.14), mixHex(pt.deep, '#000000', 0.22)]
      paperLine = mixHex(pt.paper, '#ffffff', 0.5)
      skinOf = { id, key, skin: { art: paperArt(p.ink, p.shade), head: paperHead(p.ink, p.shade), tint: pt.paper, isLight: true } }
    }
    return skinOf.skin
  }
  const phase = id === 'vegas' ? await phaseNow($) : id === 'antfarm' ? await farmPhase($) : undefined
  // Code Rain's slice and terminal header follow its colour.
  const ink = id === 'code-rain' ? (await read($, rain)).ink : undefined
  const key = ink !== undefined ? (ink === 'green' ? id : `${id}-${ink}`) : phase === undefined ? id : `${id}-${phase}`
  if (skinOf.key === key) return skinOf.skin
  const theme = THEMES.find(t => t.id === id)
  let skin: Skin | undefined
  if (theme !== undefined) {
    try {
      const dir = `${$.plugin.root}/data/theme-art`
      const tints = JSON.parse(await $.fs.read(`${dir}/tints.json`)) as Record<string, string>
      skin = { art: await $.fs.read(`${dir}/${key}.svg`), tint: ink !== undefined ? RAIN_HUES[ink].tint : phase === undefined ? (tints[id] ?? '#141317') : PHASE_TINT[phase], isLight: theme.window === 'light' }
      // A terminal over the rain at the top of the pane, playing the sessions in data/terminal-sessions.json.
      if (ink !== undefined) skin.head = await $.fs.read(`${dir}/code-rain-head-${ink}.svg`)
      if (id === 'antfarm') skin.head = await $.fs.read(`${dir}/antfarm-head-${phase}.svg`)
      if (id === 'cutline') skin.head = await $.fs.read(`${dir}/cutline-head.svg`)
      if (id === 'patisserie') skin.head = await $.fs.read(`${dir}/patisserie-head.svg`)
    } catch {
      skin = undefined // no slice for this theme: the pages keep their own colours
    }
  }
  skinOf = { id, key, skin }

  return skin
}
// A page's own colour, or the theme's tint over the scene: light where the page is drawn as a card, heavier ('cc') where
// plain text sits straight on the scene.
const paneTint = (color: string, isThemed: boolean, veil = '40'): string => (isThemed && skinOf.id === 'claudeboy' ? CLEAR : isThemed && skinOf.id === 'deckamp' ? `${clubNow().paint.night}f2` : isThemed ? `${skinOf.skin?.tint ?? color}${veil}` : color)
// On the Pâtisserie each card is piped: a raspberry-pink edge with a bead border of white icing inside it.
const pipedEdge = (w: number, h: number, rx: number): string =>
  `<g fill="none"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${rx}" stroke="#e9709c" stroke-width="2.4"/>` +
  `<rect x="6.5" y="6.5" width="${w - 13}" height="${h - 13}" rx="${Math.max(rx - 4, 2)}" stroke="#fffaf3" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="0 6.5"/>` +
  `<rect x="6.5" y="7.6" width="${w - 13}" height="${h - 13}" rx="${Math.max(rx - 4, 2)}" stroke="#e9a0b9" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="0 6.5" opacity=".5"/></g>`
// The Pâtisserie's cards are raspberry and plum, one shade for each page colour.
// On Code Rain each card is the rain's own dark, lined in its colour like a terminal window, glowing faintly.
const RAIN_CARDS: Readonly<Record<string, { code: string; back: string }>> = {
  green: { code: '#3dff94', back: '#020a06' }, red: { code: '#ff3b46', back: '#0b0203' }, cyan: { code: '#33d9ff', back: '#02080b' },
  amber: { code: '#ffad26', back: '#0a0602' }, violet: { code: '#b366ff', back: '#07030b' }, pink: { code: '#ff5fa8', back: '#0b0307' },
}
const rainCard = (): { code: string; back: string } => RAIN_CARDS[skinOf.key === 'code-rain' ? 'green' : skinOf.key.replace(/^code-rain-/, '')] ?? RAIN_CARDS.green!
const rainEdge = (w: number, h: number, rx: number): string => {
  const { code } = rainCard()
  return `<g fill="none"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${rx}" stroke="${code}" stroke-width="6" stroke-opacity=".1"/>` +
    `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="${rx}" stroke="${code}" stroke-width="1.3" stroke-opacity=".7"/></g>`
}
// On the Reef Tank each card is a pane of aquarium glass, a bright lip along its top.
const reefEdge = (w: number, h: number, rx: number): string =>
  `<g fill="none"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${rx}" stroke="#7fd4ee" stroke-opacity=".5" stroke-width="1.5"/><path d="M${rx + 4} 2.5H${w - rx - 4}" stroke="#e6fbff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/></g>`
const PINK_CARDS = ['#6b2546', '#5e1f3c', '#72294f', '#5a2142', '#663050']
const glass = (source: string, isThemed: boolean, isLight = skinOf.skin?.isLight === true): string =>
  isThemed && skinOf.id === 'deckamp'
    ? onScreen(source)
    : isThemed
      ? source.replace(/<rect width="(\d+)" height="(\d+)" rx="(16|10)" fill="([^"]+)"( \/>|\/>|>)?/g, (_m: string, w: string, h: string, rx: string, fill: string, end: string | undefined) => {
          const isPink = skinOf.id === 'patisserie'
          const isPaper = skinOf.id === 'paper' && paperCards.length > 0
          const isSemi = skinOf.id === 'semi'
          const isRemixed = isRemix(skinOf.id)
          const isPinkSoft = skinOf.key.endsWith('-soft-pink')
          const cards = isPaper ? paperCards : isSemi ? (SEMI_CARDS[remixInk] ?? PINK_CARDS) : PINK_CARDS
          const tone = (isPink || isPaper || isSemi || isPinkSoft) && fill.startsWith('#') ? (cards[[...fill].reduce((n, c) => n + c.charCodeAt(0), 0) % cards.length] ?? fill) : skinOf.id === 'code-rain' ? rainCard().back : skinOf.id === 'reef' ? '#08202f' : fill
          const card = `<rect width="${w}" height="${h}" rx="${rx}" fill="${tone}" fill-opacity="${isLight ? 0.94 : 0.86}"`
          if (skinOf.id === 'code-rain' && end !== undefined && end !== '>') return `${card}/>${rainEdge(Number(w), Number(h), Number(rx))}`
          if (skinOf.id === 'reef' && end !== undefined && end !== '>') return `${card}/>${reefEdge(Number(w), Number(h), Number(rx))}`
          if (isRemixed && end !== undefined && end !== '>') return `${card}/>${remixEdge(Number(w), Number(h), Number(rx))}`
          if (isPaper && end !== undefined && end !== '>') return `${card}/>${paperEdge(Number(w), Number(h), Number(rx))}`
          return isPink && end !== undefined && end !== '>' ? `${card}/>${pipedEdge(Number(w), Number(h), Number(rx))}` : `${card}${end ?? ''}`
        })
      : source
const openPane = async ($: any): Promise<unknown> => {
  const skin = await loadSkin($, await read($, themeNow))
  await update($, isDeckOpen, () => true)

  return $.ui.open({ id: SLOT_PANE, title: 'The Deck', ...(skin === undefined ? {} : { backgroundColor: skin.tint }) })
}
// Notes the theme, and opens a pane that is up once more so its frame takes the theme's colour.
const noteTheme = async ($: any, id: string): Promise<void> => {
  if ((await read($, themeNow)) === id) return
  await update($, themeNow, () => id)
  if ((await $.ui.panes()).some((pane: any) => pane.id === SLOT_PANE && pane.isShown)) await openPane($)
}

const themeSvg = (t: DeckTheme, isOn: boolean): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 164 104" width="164" height="104"><image href="data:image/jpeg;base64,${t.thumb}" x="2" y="2" width="160" height="100" preserveAspectRatio="xMidYMid slice"/>` +
  `<rect x="1.5" y="1.5" width="161" height="101" rx="3" fill="none" stroke="${isOn ? '#ffc24a' : '#ffffff'}" stroke-opacity="${isOn ? 1 : 0.25}" stroke-width="${isOn ? 3 : 1}"/></svg>`

// ---- Putting a theme on. A mod may not hear its own calls, so each one is also noted here. ----
const chosen = async ($: any): Promise<Name | undefined> => {
  let kept = await $.store.get('look')
  // The player theme had another name before 1.21.0: a choice kept under it is carried over once.
  if (kept === FORMER) {
    kept = 'deckamp'
    await $.store.set('look', kept)
  }
  // Code Rain, Red became Code Rain in red.
  if (kept === 'code-rain-red') {
    await $.store.set('look', 'code-rain')
    await $.store.set('rain-color', 'red')
    return 'code-rain'
  }

  return isName(kept) ? kept : undefined
}
const hear = async ($: any, scene: string): Promise<void> => {
  // A show passes by: it is no one's choice of theme.
  if (scene.includes('fireworks')) return
  await update($, hasOther, () => scene !== '' && !isName(scene))
  await noteTheme($, scene)
}
// A look's theme; Code Rain wears its colour.
const themeOf = async ($: any, name: Name) => {
  const { theme } = LOOKS[name]
  if (name === 'deckamp') {
    const skin = await read($, amp)
    ampGround = PAINTS[skin].ground
    const worn = await read($, ampPaint)
    return { ...theme, backdrop: { scene: 'deckamp', glass: { blur: 8, tint: worn?.night ?? ampGround, opacity: 0.55 } }, colors: worn === null ? SKIN_COLORS[skin] : ampColors(worn) }
  }
  if (name === 'claudeboy') {
    const { color } = await read($, boyPrefs)
    return { ...theme, backdrop: { scene: 'claudeboy', glass: { blur: 8, tint: PHOSPHORS[color].ground, opacity: 0.6 } }, colors: CLAUDEBOY_COLORS[color] }
  }
  if (name === 'paper') {
    const p = await read($, paperPrefs)
    return { ...theme, backdrop: { scene: 'paper', glass: { blur: 8, tint: paintOf(p.ink, p.shade).paper, opacity: 0.45 } }, colors: paperColors(p.ink, p.shade) }
  }
  if (name === 'borealis') {
    const c = await read($, auroraColor)
    const st = await read($, auroraStyle)
    if (isBallet(c, st)) return { ...theme, backdrop: { scene: 'borealis', glass: { blur: 18, tint: '#f7a8d0', opacity: 0.4 } }, overrideColorScheme: 'light' as const, colors: AURORA_BALLET_COLORS }
    const glass = st === 'soft' ? { blur: 18, tint: AURORA_SOFT[c].tint, opacity: 0.3 } : { blur: 8, tint: AURORA_PAINTS[c].sky1, opacity: 0.5 }
    return { ...theme, backdrop: { scene: 'borealis', glass }, colors: AURORA_THEME_COLORS[c] }
  }
  if (name === 'hearth') {
    const c = await read($, emberColor)
    const st = await read($, emberStyle)
    if (emberIsLight(c, st)) return { ...theme, backdrop: { scene: 'hearth', glass: { blur: 14, tint: EMBER_BARBIE.tint, opacity: 0.4 } }, overrideColorScheme: 'light' as const, colors: AURORA_BALLET_COLORS }
    const glass = st === 'soft' ? { blur: 12, tint: EMBER_PAINTS[c].tint, opacity: 0.3 } : { blur: 8, tint: EMBER_PAINTS[c].sky1, opacity: 0.5 }
    return { ...theme, backdrop: { scene: 'hearth', glass }, colors: EMBER_THEME_COLORS[c] }
  }
  if (name === 'sparkle') {
    const c = await read($, sparkleColor)
    const st = await read($, sparkleStyle)
    if (sparkleIsLight(c, st)) return { ...theme, backdrop: { scene: 'sparkle', glass: { blur: 16, tint: SPARKLE_INKS.pink.tint, opacity: 0.5 } }, overrideColorScheme: 'light' as const, colors: AURORA_BALLET_COLORS }
    const glass = st === 'soft' ? { blur: 16, tint: SPARKLE_INKS[c].tint, opacity: 0.6 } : { blur: 8, tint: COVE_PAINTS[c].tint, opacity: 0.5 }
    return { ...theme, backdrop: { scene: 'sparkle', glass }, overrideColorScheme: 'dark' as const, colors: SPARKLE_THEME_COLORS[c] }
  }
  if (name === 'semi') {
    const c = await read($, semiColor)
    return { ...theme, backdrop: { scene: 'semi', glass: { blur: 16, tint: COLONY_PAPERS[c].paper, opacity: 0.6 } }, overrideColorScheme: 'light' as const, colors: SEMI_PAPER_COLORS[c] }
  }
  if (name !== 'code-rain') return theme
  const hue = RAIN_HUES[(await read($, rain)).ink]
  return { ...theme, backdrop: { scene: 'code-rain', glass: { blur: 8, tint: hue.tint, opacity: 0.55 } }, colors: hue.colors }
}
const putOn = async ($: any, name: Name): Promise<{ isDrawn: boolean; reason?: string }> => {
  const look = await themeOf($, name)
  const paper = name === 'paper' ? await read($, paperPrefs) : undefined
  const set = name === 'patisserie' ? await setPastry($, look) : paper !== undefined ? await setStyled($, look, paperStyle(paper.ink, paper.shade)) : await $.theme.set(look)
  await hear($, name)
  // the hour and the temperature on its two dials
  if (name === 'claudeboy') void tickClock($).then(() => loadWeather($)).catch(() => {})

  return set
}
const takeOff = async ($: any): Promise<void> => {
  await $.store.set('look', 'off')
  await $.theme.clear()
  await hear($, '')
}
const pickLook = async ($: any, name: Name): Promise<{ isDrawn: boolean; reason?: string }> => {
  await $.store.set('look', name)

  return putOn($, name)
}
/** The jackpot of DECKAMP or the Claude-Boy, if one of them is the theme that stands now. */
const celebrate = async ($: any, what: string): Promise<boolean> => {
  const on = await chosen($)
  if ((on !== 'deckamp' && on !== 'claudeboy') || (await read($, hasOther))) return false
  // The scene plays it itself (ribbons/scene.ts, claudeboy/scene.ts), so the theme is neither set nor cleared.
  const at = Date.now()
  await update($, won, () => ({ what: what.replace(/[*_`]/g, '').trim().slice(0, 44) || 'Nicely done', at }))
  isWin = true
  await update($, bakeRev, n => n + 1)
  $.clock.after(JACKPOT_MS, () => endWin($, at))

  return true
}

async function endWin($: any, at: number): Promise<void> {
  if ((await read($, won))?.at !== at) return
  isWin = false
  await update($, won, () => null)
  await update($, bakeRev, n => n + 1)
}

// Theme Examples keeps its own choice for the project, so it is cleared before one of ours goes on; otherwise it would come back.
const pickTheme = async ($: any, id: string): Promise<void> => {
  themeErr = ''
  try {
    const known = new Set((await $.command.list()).map((c: { name: string }) => c.name))
    if (known.has('custom-theme')) await $.command.run({ command: 'custom-theme', args: 'off' })
    // Stadium is a plugin of its own: it goes up and off by its own command, and says which ground is up.
    if (known.has('stadium') && isStadiumId(await read($, themeNow)) && id !== 'stadium') await $.command.run({ command: 'stadium', args: 'off' })
    if (id === 'stadium') {
      await $.store.set('look', 'off')
      await $.command.run({ command: 'stadium', args: '' })
      const ground = (await $.state.get(STADIUM_UP)).value
      if (typeof ground === 'string' && isStadiumId(ground)) {
        await update($, hasOther, () => true)
        await noteTheme($, ground)
      }
    } else if (isName(id)) {
      // The app's own reason when no client draws the theme, shown on the page as the typed command says it.
      const set = await pickLook($, id)
      if (!set.isDrawn) themeErr = `${LOOKS[id].title} is on, but nothing draws it yet: ${set.reason ?? 'the app gave no reason'}`
    } else await takeOff($)
  } catch (error) {
    themeErr = `That theme could not be set: ${error instanceof Error ? error.message : String(error)}`
  }
  await update($, bakeRev, n => n + 1)
}

const refreshSlots = async ($: any, force = false) => {
  const key = `${todayKey()}+${dayShift}`
  if (!force && builtFor === key && (await read($, slots)).length > 0) return
  const built = await buildSlots($)
  builtFor = key
  await update($, slots, () => built)
}

/** The next quotation in the list, for this session. */
const nextQuote = async ($: any): Promise<void> => {
  const quotes: any[] = await readList($, 'quotes')
  if (quotes.length === 0) return
  await update($, slots, (list: DeckSlot[]) => list.map(one => {
    if (one.kind !== 'inspiration') return one
    const q = quotes[(quotes.findIndex(x => String(x.text) === one.quote?.text) + 1) % quotes.length]

    return { ...one, short: `"${q.text}" ${q.who}`, title: String(q.who), body: `> ${q.text}\n\n${q.who}, ${q.source}`, quote: { text: String(q.text), who: String(q.who), source: String(q.source) } }
  }))
}

const VIEWS: DeckView[] = ['both', 'strip', 'line', 'off']
const GREEN = '#5fb37a'
const AMBER = '#d9a441'
const RED = '#e0605a'
const MUTED = '#8a8f98'
// On a light theme the same colours go darker, so that they read on a pale ground.
const DARKER: Record<string, string> = { '#5fb37a': '#17683a', '#d9a441': '#7a5200', '#e0605a': '#a8241f', '#8a8f98': '#4a4f57', '#5aa9ff': '#0b57b0', '#6aa9d8': '#0b57b0' }
const ink = (color: string, isLight: boolean): string => (isLight ? (DARKER[color] ?? color) : color)

const tone = (percent: number): string => (percent >= 85 ? RED : percent >= 60 ? AMBER : GREEN)

// its quarter is fully used: 25% ●○○○, 50% ●●○○, 75% ●●●○, 100% ●●●●. Under 25% all four are empty.
const DOTS = 5
const bar = (percent: number, cells = DOTS): string => {
  const p = Math.max(0, Math.min(100, percent))
  const filled = Math.min(cells, Math.floor((p / 100) * cells + 1e-9))

  return '●'.repeat(filled) + '○'.repeat(cells - filled)
}

// Each dot changes shape and colour as its own quarter is used up:
//   green dot    ●  untouched
//   green circle ○  being used
//   red circle   ○  more than half of that dot's share used
//   red dot      ●  used up
// Fifths are used left to right: 1-10% green circle, above 10% to under 20% red circle, 20% red dot; later dots stay green until their turn.
type Dot = { glyph: string; color: string }
const dots = (percent: number, cells = DOTS): Dot[] => {
  const p = Math.max(0, Math.min(100, percent))
  const per = 100 / cells
  const out: Dot[] = []
  for (let i = 0; i < cells; i += 1) {
    const used = Math.max(0, Math.min(per, p - i * per)) / per
    if (used <= 0) out.push({ glyph: '●', color: GREEN })
    else if (used >= 1 - 1e-9) out.push({ glyph: '●', color: RED })
    else if (used > 0.5) out.push({ glyph: '○', color: RED })
    else out.push({ glyph: '○', color: GREEN })
  }

  return out
}

const label = (kind: string): string =>
  kind === 'five_hour' ? '5h' : kind === 'seven_day' ? 'week' : kind.replace(/_/g, ' ')

const resets = (iso: string | undefined, now: number): string => {
  if (iso === undefined) return ''
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const h = at.getHours()
  const m = at.getMinutes()
  const time = `${h % 12 === 0 ? 12 : h % 12}${m === 0 ? '' : `:${String(m).padStart(2, '0')}`}${h < 12 ? 'am' : 'pm'}`
  const isToday = at.getTime() - now < 20 * 3600 * 1000 && at.getDate() === new Date(now).getDate()
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][at.getDay()] ?? ''

  return isToday ? time : `${day} ${time}`
}

// the week is 15, 30, 45, 60, 75, 90, then everything left on the last day (100). `left` is what remains of the
// allowance through today: positive = room left today, negative = over pace.
const DAILY = 15
const MARK_GLYPH = '❱'
const MARK = '#5aa9ff' // the day marker in the weekly gauge: blue, because amber and red already mean warning
const pace = (percentUsed: number, resetsAt: string | undefined, now: number): { left: number; day: number } | null => {
  if (resetsAt === undefined) return null
  const end = new Date(resetsAt).getTime()
  if (Number.isNaN(end)) return null
  const start = end - 7 * 24 * 3600 * 1000
  const day = Math.max(0, Math.min(6, Math.floor((now - start) / (24 * 3600 * 1000))))
  const allowed = day >= 6 ? 100 : DAILY * (day + 1)

  return { left: Math.round(allowed - percentUsed), day: day + 1 }
}

// window, then the week; context is drawn last.
const rank = (kind: string): number => (kind === 'seven_day' ? 2 : kind === 'five_hour' ? 1 : 0)

const pack = (m: {
  rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[]
  context: { percent?: number }
  cost?: { usd: number }
}): DeckUsage => ({
  limits: m.rateLimits.map(r => ({ kind: r.kind, percentUsed: r.percentUsed, resetsAt: r.resetsAt })),
  contextPercent: m.context.percent,
  usd: m.cost?.usd,
})

// Shares the reading with other apps on this Mac (a desktop widget, say):
// ~/.claude/deck-cache/usage.json, shape = pack() + updatedAt. At most one write per 30 s, tmp file then mv.
// Never awaited, so a slow shell cannot hold up a reply.
let usageCachedAt = 0
let usageWaiting: DeckUsage | null = null
const cacheUsage = ($: any, u: DeckUsage): void => {
  if (u.limits.length === 0) return // no reading yet: keep the last real one on disk
  const t = Date.now()
  if (t - usageCachedAt < 30_000) {
    // A reading inside the 30 s is written when they are up, so the last one of a turn is not lost.
    const isFirst = usageWaiting === null
    usageWaiting = u
    if (isFirst) {
      $.clock.after(30_000 - (t - usageCachedAt) + 50, () => {
        const last = usageWaiting
        usageWaiting = null
        if (last !== null) cacheUsage($, last)
      })
    }
    return
  }
  usageCachedAt = t
  usageWaiting = null
  const body = JSON.stringify({ ...u, updatedAt: new Date(t).toISOString() })
  // The tmp name carries the shell's pid: two sessions may write at once.
  const sh = 'mkdir -p ~/.claude/deck-cache && printf %s "$1" > ~/.claude/deck-cache/usage.json.tmp.$$ && mv ~/.claude/deck-cache/usage.json.tmp.$$ ~/.claude/deck-cache/usage.json'
  try {
    void Promise.resolve($.process.run(['sh', '-c', sh, 'sh', body], { timeoutMs: 5000 })).catch(() => {})
  } catch {
    // no shell here: the gauge still works, only the shared file is skipped
  }
}

const footer = (u: DeckUsage | null): string | undefined => {
  if (u === null) return undefined
  const parts = u.limits.map(l => `${label(l.kind)} ${bar(l.percentUsed)} ${Math.round(l.percentUsed)}%`)
  if (u.contextPercent !== undefined) parts.push(`ctx ${Math.round(u.contextPercent)}%`)

  return parts.length > 0 ? parts.join(' | ') : undefined
}

const paint = async ($: any) => {
  const v = await read($, view)
  $.ui.status(v === 'both' || v === 'line' ? footer(await read($, usage)) : undefined)
}

// With the DECKAMP theme the Deck is the player: its buttons run the Music app, and its list turns the Deck's pages or picks a
// playlist.
let isWin = false // while the jackpot show is on (`won`)
let isListShown = true
let song: Song | undefined // what the Music app is doing; undefined while it is closed
let playlists: Playlist[] = []
let tab: string = 'songs' // what the list shows: the song that plays and those after it, the playlists, or a search
let opened: Playlist | undefined // the folder or playlist that is open
let songs: Found[] = []
let found: Found[] = []
let listPage = 0
let musicNote = ''
let findNote = '' // what the last search or list had to say; the 4-second check leaves it alone
let isMixerShown = true
let mix: Mix = { isOn: true, bands: mixOf('') }
let mixStep = 0
let isLoading = false
// The songs DECKAMP plays one after another: after a song that was picked by itself, Music stops or plays any other.
let line: SongList | undefined
// What the app itself plays from, asked again with every song while the SONGS tab can be seen.
let upcoming: (SongList & { now: string }) | undefined
let nextAsked = { id: '', times: 0, isBusy: false }
let areListsRead = false
const SONGS_SHOWN = 8
let isEnding = false
const ROWS_SHOWN = 12
// Which app DECKAMP runs. `undefined` until the kept choice has been read.
let source: 'apple' | 'spotify' | undefined
let spotifyLists: Found[] = []
const SIGN_IN = 'To see your playlists, sign in to Spotify in Settings, Connectors.'
const readNow = (): string => (source === 'spotify' ? spotifyRead : readScript)
const actNow = (button: string, part = 0): string => (source === 'spotify' ? spotifyAct(button, part) : actScript(button, part)) ?? readNow()
const songNow = (id: string): string => (source === 'spotify' ? spotifyPlay(id) : songScript(id)) ?? readNow()
const loadSource = async ($: any): Promise<void> => {
  if (source === undefined) source = (await $.store.get('music-source')) === 'spotify' ? 'spotify' : 'apple'
}
/** The connector's names to try: the one this session's own tools carry, then the known ones. */
const connectorNames = async ($: any): Promise<string[]> => {
  try {
    const tools = (await $.tool.list()) as { name: string }[]
    const here = tools.flatMap(one => /^mcp__(.+)__generate_playlist$/.exec(one.name)?.[1] ?? [])
    return [...new Set([...here, ...CONNECTORS])]
  } catch {
    return [...CONNECTORS]
  }
}
/** Asks Claude's Spotify connector. The answer is undefined when it wants a sign-in or is not in this session. */
const callSpotify = async ($: any, tool: string, words: Record<string, unknown>): Promise<string | undefined> => {
  let heard: string | undefined
  for (const server of await connectorNames($)) {
    let isSignIn = false
    try {
      const answer = await $.mcp.call(server, tool, words)
      const text = (answer.content ?? []).map((block: any) => (block.type === 'text' ? block.text : '')).join('')
      if (answer.isError !== true) heard = text
      isSignIn = /authenticat/i.test(text) && answer.isError === true
    } catch (error) {
      isSignIn = /authenticat/i.test(String(error))
    }
    if (heard !== undefined || isSignIn) break
  }

  return heard
}
const askSpotify = async ($: any, words: string): Promise<Found[] | undefined> => {
  const heard = await callSpotify($, 'search', { prompt: words.slice(0, 900), language: 'en-US', limit: 20 })

  return heard === undefined ? undefined : parseFound(heard)
}

// The player drives the Music or Spotify app with AppleScript, which only a Mac has. The system is read once (at
// session.start, or at the first press after a reload); anywhere else nothing is spawned and the player says why its
// buttons do nothing. Where the system is not reported the player tries, as it always did.
let isMac: boolean | undefined
const onMac = async ($: any): Promise<boolean> => {
  if (isMac !== undefined) return isMac
  try {
    const system = (await $.session.info())?.platform
    isMac = system !== 'windows' && system !== 'wsl' && system !== 'linux'
  } catch {
    isMac = true
  }
  if (!isMac) musicNote = NEEDS_MAC

  return isMac
}
const NEEDS_MAC = "The player's buttons need a Mac: they drive the Music or Spotify app there. The theme and its bars still work here."
/** The club DECKAMP's pages are staged in, in the colours of the skin that is on. */
const clubNow = () => clubOf(ampPack, ampGround)

// ---- Classic Winamp skins: any .wsz in ~/Music/Winamp Skins. Nothing is shipped with the plugin. '' is DECKAMP's own look. ----
const OWN_LOOK = ''
let skinFiles: string[] = []
let skinsAt = 0
let ampPack: SkinPack | undefined
let skinsRead: Promise<void> | undefined
let skinNote = ''
const skinFolder = async ($: any): Promise<string> => `${(await $.env.get('HOME')) ?? ''}/Music/Winamp Skins`
const listSkins = async ($: any): Promise<void> => {
  skinsAt = Date.now()
  try {
    const all = (await $.fs.list(await skinFolder($))) as { name: string; kind: string }[]
    skinFiles = all.filter(one => one.kind !== 'directory' && /^[^.].*\.wsz$/i.test(one.name)).map(one => one.name).sort((one, two) => one.localeCompare(two))
  } catch {
    skinFiles = []
  }
}
/** Puts a skin on. False, and a line that says why, when it cannot be read; the look then stays as it is. */
const wearSkin = async ($: any, file: string): Promise<boolean> => {
  if (file === OWN_LOOK) {
    ampPack = undefined
    return true
  }
  let why = 'the skin could not be read'
  try {
    // The desktop app's own PATH may lack Homebrew's folder.
    const run = 'PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" exec node "$@"'
    const done = await $.process.run(['/bin/sh', '-c', run, 'sh', `${$.plugin.root}/tools/skin-pack.mjs`, `${await skinFolder($)}/${file}`], { timeoutMs: 20000 })
    const pack = done.exitCode === 0 ? parsePack(String(done.stdout ?? '')) : undefined
    if (pack !== undefined) {
      ampPack = pack
      return true
    }
    why = String(done.stderr ?? '').trim().split('\n')[0]?.slice(0, 120) || why
  } catch { /* the line below says it */ }
  skinNote = `${file}: ${why}`

  return false
}
/** Hands the ribbons, the app and the band the colours of the skin that is on, once for each change. Never from a drawing, which may write nothing. */
let paintTold: string | undefined
const tellPaint = async ($: any): Promise<void> => {
  if (paintTold === (ampPack?.file ?? OWN_LOOK)) return
  paintTold = ampPack?.file ?? OWN_LOOK
  const { paint } = clubNow()
  const next = ampPack === undefined ? null : paintIn({ file: ampPack.file, ...told(paint) })
  if (JSON.stringify(next) === JSON.stringify((await read($, ampPaint)) ?? null)) return
  await $.store.set(AMP_PAINT_KEY, next)
  await update($, ampPaint, () => next)
  if ((await chosen($)) === 'deckamp' && !(await read($, hasOther))) await putOn($, 'deckamp')
}
/** What the player needs before it is drawn: the skins there are, and the one that was on last time. */
const readySkins = async ($: any): Promise<void> => {
  // Two drawings at once wait for the same reading, so neither shows the wrong look.
  skinsRead ??= (async () => {
    await listSkins($)
    const kept = await $.store.get('amp-skin')
    if (typeof kept === 'string' && skinFiles.includes(kept)) await wearSkin($, kept)
    if ((await $.store.get('amp-list')) === 'folded') isListShown = false
    await loadKept($)
  })()
  await skinsRead.catch(() => {})
  // A skin dropped in the folder later shows up by itself.
  if (Date.now() - skinsAt > 20000) await listSkins($)
}
/** The next skin, or the one before; DECKAMP's own look is one of the round. One that cannot be read is passed over. */
const turnSkin = async ($: any, by: 1 | -1): Promise<void> => {
  await listSkins($)
  skinNote = ''
  const round = [OWN_LOOK, ...skinFiles]
  let at = Math.max(0, round.indexOf(ampPack?.file ?? OWN_LOOK))
  for (let tried = 0; tried < round.length; tried += 1) {
    at = (at + by + round.length) % round.length
    if (await wearSkin($, round[at] ?? OWN_LOOK)) break
  }
  await $.store.set('amp-skin', ampPack?.file ?? OWN_LOOK)
  await tellPaint($)
}

/** Takes a classic skin off, for one of DECKAMP's own four. */
const bareSkin = async ($: any): Promise<void> => {
  ampPack = undefined
  skinNote = ''
  paintTold = OWN_LOOK
  await $.store.set('amp-skin', OWN_LOOK)
  await $.store.set(AMP_PAINT_KEY, null)
}

const askApp = async ($: any, argv: string[]): Promise<string> => {
  if (!(await onMac($))) {
    musicNote = NEEDS_MAC

    return ''
  }
  const trouble = `${source === 'spotify' ? 'Spotify' : 'The Music app'} did not answer. If it keeps happening, look at Privacy & Security, Automation, in System Settings.`
  try {
    const done = await $.process.run(argv, { timeoutMs: 45000 })
    musicNote = done.exitCode === 0 || done.exitCode === undefined ? '' : trouble

    return String(done.stdout ?? '')
  } catch {
    musicNote = trouble

    return ''
  }
}
const askMusic = async ($: any, script: string, ...words: string[]): Promise<string> => askApp($, ['osascript', '-e', script, ...words])
/** What the player says, and when. `isShared`: another open thread's look will do while it is fresh (music.ts, LOOK). */
const lookAtPlayer = async ($: any, script: string, isShared: boolean): Promise<Song | undefined> => {
  const file = `${(await $.env.get('HOME')) ?? ''}/.claude/deck-cache/song-${source ?? 'apple'}.txt`
  if (isShared) {
    try {
      const { mtimeMs } = await $.fs.stat(file)
      if (Math.abs(Date.now() - mtimeMs) < SHARED_MS) return parseSong(String(await $.fs.read(file)), mtimeMs)
    } catch {
      // nobody has looked yet
    }
  }
  const out = await askApp($, ['/bin/sh', '-c', LOOK, 'look', file, script, isShared ? 'share' : 'now'])
  const cut = out.indexOf('\n')

  return parseSong(out.slice(cut + 1), Number(out.slice(0, cut)) * 1000 || Date.now())
}
/** Hands the song on to the backdrop and the band: only a change of song, of play and pause, or a jump in where it is. */
const tellSong = async ($: any): Promise<void> => {
  const now: DeckPlaying = song === undefined || song.name === '' ? null : { title: song.name, artist: song.artist, isPlaying: song.isPlaying, position: song.position, length: song.length, readAt: song.readAt, bpm: song.bpm }
  const was = await read($, playing)
  if (now === null && was === null) return
  if (now !== null && was !== null && now.title === was.title && now.artist === was.artist && now.isPlaying === was.isPlaying) {
    const drift = Math.abs(now.position - (was.position + (was.isPlaying ? (now.readAt - was.readAt) / 1000 : 0)))
    if (drift < 3) return
  }
  await update($, playing, () => now)
}
const hearMusic = async ($: any, script: string, isShared = false): Promise<void> => {
  const next = await lookAtPlayer($, script, isShared)
  const was = song
  if (!isChanged(was, next)) return
  song = next
  await tellSong($)
  if (next !== undefined && next.id !== was?.id) mix = { ...mix, bands: mixOf(next.id) }
  await update($, bakeRev, n => n + 1)
  if (line !== undefined && script === readNow() && isOver(was, next)) await stepLine($, 1)
}
const playLine = async ($: any, list: SongList): Promise<void> => {
  line = list
  await hearMusic($, songNow(list.songs[list.at]?.id ?? ''))
}
/** The next or previous song of the line. Shuffled, it is any other one. */
const stepLine = async ($: any, by: number): Promise<void> => {
  if (line === undefined) return
  const { songs: all, at } = line
  const to = song?.isShuffled === true && all.length > 1 ? (at + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length : at + by
  if (to < 0 || to >= all.length) line = undefined
  else await playLine($, { ...line, at: to })
}
/** The list the song that plays is in: the one the Deck plays, or the one the app told of. */
const listNow = (): SongList | undefined => {
  const id = song?.id ?? ''
  if (id === '') return undefined
  for (const list of [line, upcoming]) {
    if (list === undefined) continue
    if (list.songs[list.at]?.id === id) return list
    // The next song of the same list, before the app has been asked again.
    const after = list.songs.findIndex((one, at) => at > list.at && one.id === id)
    const at = after >= 0 ? after : list.songs.findIndex(one => one.id === id)
    if (at >= 0) return { ...list, at }
  }

  return undefined
}
/** Asks the app what it plays from, once for each song, and once more if it did not say. Trouble is no news here: the list then shows the song alone. */
const hearNext = async ($: any): Promise<void> => {
  const id = song?.id ?? ''
  if (song === undefined || id === '' || tab !== 'songs' || !isListShown || nextAsked.isBusy) return
  if (upcoming?.now === id || line?.songs[line.at]?.id === id) return
  if (nextAsked.id === id && nextAsked.times >= 2) return
  nextAsked = { id, times: nextAsked.id === id ? nextAsked.times + 1 : 1, isBusy: true }
  let next: typeof upcoming
  try {
    if (source === 'spotify') {
      const heard = await callSpotify($, 'get_queue', {})
      next = heard === undefined ? undefined : parseQueue(heard, song)
    } else {
      // The first thread to notice a new song asks, and the others read its answer, as for the song itself (music.ts, LOOK).
      const file = `${(await $.env.get('HOME')) ?? ''}/.claude/deck-cache/next-apple.txt`
      try {
        const { mtimeMs } = await $.fs.stat(file)
        if (Math.abs(Date.now() - mtimeMs) < 60000) next = parseUpcoming(String(await $.fs.read(file)))
      } catch {
        // nobody has asked yet
      }
      if (next?.now !== id) {
        const out = String((await $.process.run(['/bin/sh', '-c', LOOK, 'look', file, UPCOMING, 'share'], { timeoutMs: 20000 })).stdout ?? '')
        next = parseUpcoming(out.slice(out.indexOf('\n') + 1))
      }
    }
  } catch {
    // it is asked once more at the next look
  }
  nextAsked = { ...nextAsked, isBusy: false }
  if (next?.now === id) upcoming = next
  await update($, bakeRev, n => n + 1)
}
const songRows = (list: readonly Found[]): Track[] => list.map(one => ({ id: `song-${one.id}`, name: one.name, note: one.artist }))
const listOf = (folder: string): Playlist[] => playlists.filter(one => one.folder === folder)
const listRow = (one: Playlist): Track => ({ id: `open-${one.id}`, name: one.isFolder ? `▸ ${one.name}` : one.name, note: one.isFolder ? `${listOf(one.id).length} inside` : '' })
/** What the tab holds: the songs, or the folders and playlists. */
const musicHeld = (): Track[] => {
  if (tab === 'search') return songRows(found)
  if (source === 'spotify') return spotifyLists.map(one => ({ id: `open-${one.id}`, name: one.name, note: '' }))
  if (opened !== undefined && !opened.isFolder) return songRows(songs)

  return listOf(opened?.id ?? '').map(listRow)
}
const EVERYTHING: Track = { id: 'go-everything', name: '▶ Shuffle all my songs', note: '' }
/** The SONGS tab: what plays, where from, and what comes after it. With no music on, the playlists as they were last read; reading them afresh would open the Music app. */
const songsNow = (): { rows: Track[]; now: string } => {
  if (song === undefined || song.id === '') {
    const held = source === 'spotify' ? spotifyLists.map(one => ({ id: `open-${one.id}`, name: one.name, note: '' })) : listOf('').map(listRow)
    return { rows: [{ id: 'go-none', name: 'Nothing is playing', note: '' }, ...(source === 'spotify' ? [] : [EVERYTHING]), ...held.slice(0, SONGS_SHOWN - 2), { id: 'go-lists', name: held.length === 0 ? '▸ Look through my playlists' : '▸ All my playlists', note: '' }], now: '' }
  }
  const list = listNow()
  if (list === undefined) {
    const app = source === 'spotify' ? 'Spotify' : 'Music'
    const isAsked = nextAsked.id === song.id && nextAsked.times >= 2 && !nextAsked.isBusy
    return { rows: [{ id: 'go-now', name: song.name, note: song.artist }, { id: 'go-none', name: isAsked ? `${app} does not say what comes next` : 'Asking what comes next…', note: '' }], now: 'go-now' }
  }
  const from = Math.max(0, Math.min(list.at - 1, list.songs.length - SONGS_SHOWN))
  const isKnown = list.count > 0
  const songRow = (one: Found, i: number): Track => ({ id: `next-${from + i}`, name: isKnown ? `${list.first + from + i}. ${one.name}` : one.name, note: one.artist })

  return {
    rows: [
      { id: list.listId === '' ? 'go-none' : `open-${list.listId}`, name: list.listId === '' ? list.title : `▸ ${list.title}`, note: !isKnown ? '' : song.isShuffled ? 'shuffled' : `${list.first + list.at} of ${list.count}` },
      ...list.songs.slice(from, from + SONGS_SHOWN).map(songRow),
    ],
    now: `next-${list.at}`,
  }
}
/** The list's rows: a page of what the tab holds, and a last row that turns the page. */
const musicRows = (): Track[] => {
  const all = musicHeld()
  const pages = Math.ceil(all.length / ROWS_SHOWN)
  const head: Track[] =
    tab === 'search' ? (found.length > 1 ? [{ id: 'go-found', name: `▶ Play all ${found.length}`, note: '' }] : [])
    : source === 'spotify' ? []
    : opened === undefined ? [EVERYTHING]
    : [{ id: 'go-back', name: `◀ ${playlists.find(one => one.id === opened?.folder)?.name ?? 'All playlists'}`, note: '' }, ...(opened.isFolder ? [] : [{ id: 'go-all', name: `▶ Play all of ${opened.name}`, note: '' }])]
  const rows = [...head, ...all.slice(listPage * ROWS_SHOWN, (listPage + 1) * ROWS_SHOWN)]
  if (pages > 1) rows.push({ id: 'go-more', name: listPage + 1 < pages ? 'More ▶' : 'Back to the first page', note: `${listPage + 1} of ${pages}` })
  if (isLoading) rows.push({ id: 'go-none', name: 'Reading your playlists, about 15 seconds…', note: '' })
  else if (tab === 'lists' && source === 'spotify' && all.length === 0) rows.push({ id: 'go-none', name: 'No playlists yet', note: '' })
  else if (tab === 'search' && found.length === 0) rows.push({ id: 'go-none', name: 'Type a song, artist or album above', note: '' })

  return rows
}
const keepPlaylists = async ($: any): Promise<void> => {
  const fresh = parsePlaylists(await askMusic($, PLAYLISTS))
  isLoading = false
  areListsRead = fresh.length > 0
  if (areListsRead) {
    playlists = fresh
    await $.store.set('playlists', fresh)
  }
  await update($, bakeRev, n => n + 1)
}
/** The playlists as they were last time. This asks the Music app nothing. */
const loadKept = async ($: any): Promise<void> => {
  if (playlists.length > 0) return
  const kept = await $.store.get('playlists')
  if (Array.isArray(kept)) playlists = kept as Playlist[]
}
/** The playlists, as they were last time at once, and read afresh behind that. */
const loadPlaylists = async ($: any): Promise<void> => {
  if (source === 'spotify') {
    if (spotifyLists.length > 0) return
    const lists = await askSpotify($, 'my playlists')
    spotifyLists = (lists ?? []).filter(one => one.id.startsWith('spotify:playlist:'))
    findNote = lists === undefined ? SIGN_IN : ''
    return
  }
  if (areListsRead) return
  areListsRead = true
  await loadKept($)
  isLoading = playlists.length === 0
  void keepPlaylists($)
}
const TRACK_NAMES: readonly (readonly [string, string])[] = [
  ['onthisday', 'On This Day'], ['word', 'Word of the Day'], ['inspiration', 'Inspiration'], ['calendar', 'Calendar'], ['sky', 'Sky'], ['themes', 'Themes'],
]
const tracksOf = (list: readonly DeckSlot[]): Track[] =>
  TRACK_NAMES.flatMap(([id, name]) => {
    const slot = list.find(one => one.kind === id)

    // A page that could not be built is left out.
    return id !== 'themes' && slot === undefined ? [] : [{ id, name, note: slot?.short ?? 'DECKAMP' }]
  })
// The page that shows when none is held: the one the rotation is on.
const turningTo = (list: readonly DeckSlot[], index: number): string => list[((index % list.length) + list.length) % list.length]?.kind ?? ''

const playerMenu = (ui: any, list: readonly DeckSlot[], now: string, isHeld: boolean, onSearch: (words: string) => void, pageName = 'Just the scene'): any => {
  const { Box, Client, Svg } = ui
  const tracks = tracksOf(list)
  const { rows, now: rowNow } = tab === 'songs' ? songsNow() : { rows: musicRows(), now: `song-${song?.id ?? ''}` }
  const rowsAlt = rows.map((one, row) => (tab === 'songs' ? `${one.id === rowNow ? 'Now: ' : ''}${one.name}` : `${row + 1}. ${one.name}`)).join(', ')
  const track = tracks.find(one => one.id === now)
  const playing = song !== undefined && song.id !== '' ? `${song.artist === '' ? '' : `${song.artist} - `}${song.name}` : track === undefined ? pageName : `${track.name}${track.note === '' ? '' : ` - ${short(track.note, 60)}`}`
  const isStill = song === undefined || song.id === '' ? isHeld : !song.isPlaying
  const note = musicNote !== '' ? musicNote : findNote !== '' ? findNote : skinNote
  if (ampPack !== undefined) {
    return skinnedMenu(ui, clubNow(), ampPack, { playing, isHeld: isStill, isWin, song, source: source ?? 'apple', isListShown, isMixerShown, mix, tab, rows, now: rowNow, rowsAlt, note, onSearch })
  }
  const hasSkins = skinFiles.length > 0
  let edge = 0

  return (
    <Box flexDirection="column" alignItems="center" rowGap={0}>
      <Box flexDirection="column" flexShrink={0}>
        <Svg source={calm(playerTop(playing, isStill, 0, isWin, song, Date.now()))} alt={`Playing: ${playing}`} />
        {/* The volume and the song's place, over the drawn sliders. */}
        <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column">
          <Box height="64%" />
          <Box height="18%" flexDirection="row" alignItems="stretch">
            <Box width="40%" />
            <Box width="25%" flexDirection="column">
              <Client key="press-volume" module="./hit.tsx" flexGrow={1} />
            </Box>
          </Box>
          <Box height="18%" flexDirection="row" alignItems="stretch">
            <Box width="3%" />
            <Box width="94%" flexDirection="column">
              <Client key="press-seek" module="./hit.tsx" flexGrow={1} />
            </Box>
          </Box>
        </Box>
      </Box>
      <Box flexDirection="column" flexShrink={0}>
        <Svg source={playerKeys(isListShown, song?.isShuffled, isMixerShown)} alt={KEYS.map(one => one.alt).join(', ')} />
        <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="row" alignItems="stretch">
          {KEYS.flatMap(one => {
            const gap = one.x - edge
            edge = one.x + one.wide

            return [
              ...(gap === 0 ? [] : [<Box key={`gap-${one.id}`} width={`${gap}%`} />]),
              <Box key={`key-${one.id}`} width={`${one.wide}%`} flexDirection="column" hover={{ backgroundColor: '#ffffff30' }}>
                <Client key={`press-${one.id}`} module="./hit.tsx" flexGrow={1} />
              </Box>,
            ]
          })}
        </Box>
      </Box>
      {lineMenu(ui, clubNow(), 'DECKAMP', source ?? 'apple', hasSkins)}
      {isMixerShown ? (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={mixer(mix)} alt={`Equalizer, ${mix.isOn ? 'on' : 'off'}`} />
          <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column">
            <Box height="30%" flexDirection="row" alignItems="stretch">
              <Box width="3%" />
              <Box key="area-mixon" width="12%" flexDirection="column" hover={{ backgroundColor: '#ffffff30' }}>
                <Client key="press-mixon" module="./hit.tsx" flexGrow={1} />
              </Box>
              <Box width="59%" />
              <Box key="area-presets" width="23%" flexDirection="column" hover={{ backgroundColor: '#ffffff30' }}>
                <Client key="press-presets" module="./hit.tsx" flexGrow={1} />
              </Box>
            </Box>
            <Box height="56%" flexDirection="row" alignItems="stretch">
              <Box width="3%" />
              {BANDS.flatMap((name, band) => [
                <Box key={`mix-${name}`} width={band === 0 ? '8%' : '6%'} flexDirection="column">
                  <Client key={`band-${band}`} module="./hit.tsx" flexGrow={1} />
                </Box>,
                ...(band === 0 ? [<Box key="mix-gap" width="17%" />] : []),
              ])}
            </Box>
          </Box>
        </Box>
      ) : null}
      {/* The tabs stay when PL folds the list, so any of them opens it again. */}
      {'Client' in ui ? (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={tabStrip(isListShown ? tab : '')} alt={TABS.map(([, name]) => name).join(', ')} />
          <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="row" alignItems="stretch">
            <Box width="2%" />
            {TABS.map(([id]) => (
              <Box key={`area-${id}`} width="32%" flexDirection="column" hover={{ backgroundColor: '#ffffff30' }}>
                <Client key={`tab-${id}`} module="./hit.tsx" flexGrow={1} />
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      {isListShown && tab === 'search' && 'Input' in ui ? (
        <Box flexDirection="column" flexShrink={0}>
          {/* A Box's width counts characters, not pixels, so the drawn bar sets the size. */}
          <Svg source={searchBar()} alt="Search" />
          <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="row" alignItems="center" justifyContent="center">
            <ui.Input key="music-search" placeholder="Song, artist or album" submitLabel="search" onSubmit={onSearch} />
          </Box>
        </Box>
      ) : null}
      {isListShown ? (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={listRows(rows, rowNow)} alt={rowsAlt} />
          <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column" alignItems="stretch">
            {rows.map(one => (
              // A click area is never shorter than a line of text. In a narrow pane the rows are, so each one cuts its own off.
              <Box key={`row-${one.id}`} flexGrow={1} flexShrink={1} minHeight={0} overflow="hidden" flexDirection="column" hover={{ backgroundColor: '#27e03c26' }}>
                <Client key={`track-${one.id}`} module="./hit.tsx" flexGrow={1} />
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      <Svg source={listFoot()} alt="" />
      {note === '' ? null : <ui.Text color="warning">{note}</ui.Text>}
    </Box>
  )
}

const searchMusic = async ($: any, words: string): Promise<void> => {
  const wanted = words.trim().replace(/^-+/, '')
  if (wanted === '') return
  await loadSource($)

  findNote = `Searching for "${wanted}"…`
  await update($, bakeRev, n => n + 1)
  if (source === 'spotify') {
    const heard = await askSpotify($, wanted)
    found = heard ?? []
    findNote = heard === undefined ? 'Spotify search did not answer. Check Spotify in Settings, Connectors.' : ''
  } else {
    found = rankSongs(parseSongs(await askMusic($, SEARCH, wanted), 4), wanted)
    findNote = ''
  }
  listPage = 0
  if (found.length === 0 && findNote === '') findNote = `Nothing matches "${wanted}".`
  await update($, bakeRev, n => n + 1)
}

/** Turns to a page of the Deck's menu; the inbox is a pane of its own. */
const openPage = async ($: any, k: string): Promise<void> => {
  if (k === 'inbox' && skinOf.id !== 'claudeboy') await $.command.run({ command: 'inbox', args: '' })
  else await update($, paneKind, () => k)
}
/** PL folds the list away and opens it, and a new thread's Deck finds it as it was left. */
const foldList = async ($: any, isFolded: boolean): Promise<void> => {
  isListShown = !isFolded
  await $.store.set('amp-list', isFolded ? 'folded' : 'open')
}
/** The songs of a search or a playlist, to be played one after another from the first. */
const lineOf = (all: Found[]): SongList => ({ title: tab === 'search' ? 'Found songs' : (opened?.name ?? ''), listId: tab === 'search' ? '' : (opened?.id ?? ''), first: 1, count: all.length, songs: all, at: 0 })
const pressPlayer = async ($: any, element: string, atX: number, atY: number): Promise<void> => {
  const [, page] = /^(?:crew|page)-([a-z]+)$/.exec(element) ?? []
  if (page !== undefined) return openPage($, page)
  const [x, y] = ampPack === undefined || skinOf.id === 'claudeboy' ? [atX, atY] : skinPlace(element, atX, atY)
  const [, kind = '', id = ''] = /^(press|track|tab|band)-(.+)$/.exec(element) ?? []
  const [, what = '', which = ''] = /^(go|open|song|next)-(.+)$/.exec(id) ?? []
  const show = async (next: string): Promise<void> => {
    if (next === 'lists' && tab === 'lists') opened = undefined
    tab = next
    listPage = 0
    findNote = ''
    if (!isListShown) await foldList($, false)
    if (tab === 'lists') await loadPlaylists($)
  }

  await loadSource($)
  // The name has an arrow at each end; the left one goes back.
  if (id === 'skin') await turnSkin($, x < 0.2 ? -1 : 1)
  else if (id === 'apple' || id === 'spotify') {
    if (id !== source) {
      // Two songs at once is nobody's idea of music.
      if (song?.isPlaying === true) await askMusic($, actNow('pause'))
      source = id
      song = undefined
      await tellSong($)
      line = undefined
      upcoming = undefined
      opened = undefined
      found = []
      listPage = 0
      musicNote = ''
      findNote = ''
      await $.store.set('music-source', id)
      await hearMusic($, readNow())
      if (tab === 'lists') await loadPlaylists($)
    }
  } else if (kind === 'tab') await show(id)
  else if (kind === 'band') mix = { ...mix, bands: mix.bands.map((level, band) => (band === Number(id) ? 12 - y * 24 : level)) }
  else if (which === 'lists' && what === 'go') await show('lists')
  else if (source === 'spotify' && (what === 'open' || (what === 'song' && !isSong(which)))) {
    // A playlist, an album or an artist plays as a whole.
    line = undefined
    await hearMusic($, songNow(which))
  } else if (what === 'open') {
    // The list that plays can be newer than the playlists as they were last read.
    opened = playlists.find(one => one.id === which) ?? { id: which, name: listNow()?.title ?? 'Playlist', folder: '', isFolder: false }
    listPage = 0
    if (tab === 'songs') await show('lists')
    songs = opened === undefined || opened.isFolder ? [] : parseSongs(await askMusic($, songsScript(which) ?? readScript))
  } else if (what === 'song') {
    const all = (tab === 'search' ? found : songs).filter(one => source !== 'spotify' || isSong(one.id))
    await playLine($, { ...lineOf(all), at: Math.max(0, all.findIndex(one => one.id === which)) })
  } else if (what === 'next') {
    const list = listNow()
    if (list?.songs[Number(which)] !== undefined) await playLine($, { ...list, at: Number(which) })
  } else if (which === 'back') opened = playlists.find(one => one.id === opened?.folder)
  else if (which === 'found') await playLine($, lineOf(found.filter(one => source !== 'spotify' || isSong(one.id))))
  else if (which === 'everything') {
    line = undefined
    await hearMusic($, actNow('everything'))
  }
  else if (which === 'more') listPage = (listPage + 1) * ROWS_SHOWN >= musicHeld().length ? 0 : listPage + 1
  else if (which === 'all') {
    line = undefined
    await hearMusic($, playlistScript(opened?.id ?? '') ?? readScript)
  } else if (id === 'list') await foldList($, isListShown)
  else if (id === 'mixer') isMixerShown = !isMixerShown
  else if (id === 'mixon') mix = { ...mix, isOn: !mix.isOn }
  else if (id === 'presets') {
    mixStep += 1
    mix = { ...mix, bands: mixOf(song?.id ?? '', mixStep) }
  }
  else if (id === 'eject') await show('lists')
  else if (line !== undefined && (id === 'next' || id === 'prev')) await stepLine($, id === 'next' ? 1 : -1)
  else if (kind === 'press') {
    if (id === 'stop') line = undefined
    await hearMusic($, actNow(id, x))
  }
  if (which === 'back') listPage = 0
  await update($, bakeRev, n => n + 1)
  void hearNext($).catch(() => {})
}

// ---- What the Claude-Boy shows round the pages and on two of its own: the gauges of Status, the Radio, the tabs and the foot.
const boyNeed = async ($: any): Promise<number> => (hasInbox ? (await read($, inboxItems)).filter(i => i.label === 'needs-reply' || i.label === 'needs-action').length : 0)
const boyStatusNow = async ($: any): Promise<StatusNow> => {
  const u = await read($, usage)
  const now = await $.clock.now()
  const ends = (l: DeckLimit | undefined): number => (l?.resetsAt === undefined ? NaN : new Date(l.resetsAt).getTime())
  const share = (l: DeckLimit | undefined, ms: number): number => (Number.isNaN(ends(l)) ? -1 : Math.max(0, Math.min(1, (ends(l) - now) / ms)))
  const leftOf = (l: DeckLimit): number => Math.max(0, 100 - l.percentUsed)
  const week = u?.limits.find((l: DeckLimit) => l.kind === 'seven_day')
  const hours = u?.limits.find((l: DeckLimit) => l.kind === 'five_hour')
  const today = week === undefined ? null : pace(week.percentUsed, week.resetsAt, now)
  const until = resets(week?.resetsAt, now).trim()
  const isOver = today !== null && today.left < 0
  const isTrouble = (await read($, pastryTrouble)) > 0

  return {
    week: week === undefined ? null : { left: leftOf(week), even: share(week, 7 * 86400000) }, hours: hours === undefined ? null : { left: leftOf(hours), even: share(hours, 5 * 3600000) },
    today: today === null ? null : { left: Math.abs(today.left), share: DAILY, isOver }, full: u?.contextPercent ?? null, helpers: await read($, reefHelpers),
    line: [until === '' ? '' : `RESETS ${until.toUpperCase()}`, isTrouble ? 'A STEP FAILED' : isOver ? 'OVER PACE' : week === undefined ? 'NO READING YET' : 'ALL WELL'].filter(x => x !== '').join(' · '), warn: '',
    mood: isTrouble ? 'failed' : (await read($, busy)) > 0 ? 'busy' : (await boyNeed($)) > 0 ? 'asks' : (await read($, pastryWait)) > 0 ? 'done' : 'rests',
  }
}
/** What each page has to say today, in a line. */
const boyToday = async ($: any, list: readonly DeckSlot[]): Promise<StatusLine[]> => {
  const of = (kind: DeckSlot['kind']): DeckSlot | undefined => list.find(one => one.kind === kind)
  const now = new Date()
  const next = of('calendar')?.agenda?.events.find(ev => new Date(ev.start).getTime() > now.getTime())
  const at = next === undefined ? now : new Date(next.start)
  const need = await boyNeed($)
  const [event, word, quote] = [of('onthisday')?.events?.[0], of('word')?.entry?.word, of('inspiration')?.quote?.who]
  const out = await read($, boyOutside)
  const day = at.toDateString() === now.toDateString() ? '' : `${dayName(at, now)}, `
  const line = (page: string, name: string, text: string, isLoud = false): StatusLine => ({ page, name, text, isLoud })

  return [
    ...(hasInbox ? [line('inbox', 'Inbox', need === 0 ? 'Nothing needs you' : `${need} need${need === 1 ? 's' : ''} you`, need > 0)] : []),
    ...(of('calendar')?.agenda === undefined ? [] : [line('calendar', 'Calendar', next === undefined ? 'Nothing booked' : `${day}${/T00:00/.test(next.start) ? '' : `${timeOf(at)} `}${next.title}`)]),
    line('sky', 'Sky', home === undefined ? 'Set your city or ZIP code' : out === null || weather === null ? home.name : `${out.temp}°, ${wordOf(weather.code, weather.isDay, weather.gust).toLowerCase()}`),
    ...(event === undefined ? [] : [line('onthisday', 'This Day', `${event.year}: ${event.text}`)]),
    ...(word === undefined ? [] : [line('word', 'Word', word)]),
    ...(quote === undefined ? [] : [line('inspiration', 'Quote', quote)]),
  ]
}
const boyHeard = () => ({ id: song?.id ?? '', name: song?.name ?? '', artist: song?.artist ?? '', isPlaying: song?.isPlaying === true, at: song === undefined ? 0 : secondsIn(song, Date.now()), length: song?.length ?? 0, volume: song?.volume ?? 0, isShuffled: song?.isShuffled === true, source: source ?? 'apple', note: musicNote !== '' ? musicNote : findNote })
const boyRadioPage = ($: any, ui: any, boy: Boy): any => {
  const { rows, now } = tab === 'songs' ? songsNow() : { rows: musicRows(), now: `song-${song?.id ?? ''}` }

  return boyRadio(ui, boy.p, { now: boyHeard(), tab, rows, row: now, onSearch: (words: string) => void searchMusic($, words) })
}
const boyFrame = async ($: any): Promise<{ tabs: BoyTab[]; now: string; foot: FootNow }> => {
  const list = await read($, slots)
  const want = await read($, paneKind)
  const turn = list.length === 0 ? undefined : list[(((await read($, slotIndex)) % list.length) + list.length) % list.length]
  const day = list.find(one => one.kind === want)?.kind ?? turn?.kind ?? 'sky'
  const now = want === 'radio' ? tab : ['status', 'inbox', 'themes', 'scene'].includes(want) ? want : list.length === 0 ? '' : day
  const page = (k: string, name: string, count = 0) => ({ k, name, count, isOff: false, press: `page-${k}` })
  const data = (k: DeckSlot['kind'], name: string) => ({ ...page(k, name), isOff: !list.some(one => one.kind === k) })
  const list3 = (k: string, name: string) => ({ ...page(k, name), press: `tab-${k}` })
  const need = await boyNeed($)
  const week = (await read($, usage))?.limits.find((l: DeckLimit) => l.kind === 'seven_day')
  const heard = boyHeard()

  return {
    now,
    tabs: [
      { id: 'status', name: 'STATUS', press: 'crew-status', count: need, pages: [page('status', 'Gauges'), ...(hasInbox ? [page('inbox', 'Inbox', need)] : [])] },
      { id: 'today', name: 'DATA', press: `crew-${day}`, count: 0, pages: [data('onthisday', 'This Day'), data('word', 'Word'), data('inspiration', 'Quote'), data('calendar', 'Calendar'), data('sky', 'Sky')] },
      // the player needs a Mac's Music or Spotify app
      ...(isMac === false ? [] : [{ id: 'radio', name: 'RADIO', press: 'crew-radio', count: 0, pages: [list3('songs', 'Songs'), list3('lists', 'Playlists'), list3('search', 'Search')] }]),
      { id: 'look', name: 'LOOK', press: 'crew-themes', count: 0, pages: [page('themes', 'Themes'), page('scene', 'Scene')] },
    ],
    foot: {
      page: want, isWorking: (await read($, busy)) > 0, waiting: need, isFault: (await read($, pastryTrouble)) > 0, week: week === undefined ? null : Math.max(0, 1 - week.percentUsed / 100),
      volume: song === undefined ? null : heard.volume / 100, part: heard.length > 0 ? Math.min(1, heard.at / heard.length) : 0,
    },
  }
}

const drawPage = async ($: any, e: any, isThemed: boolean): Promise<any> => {
  const raw = $.ui.resolve(e)
  // the Claude-Boy's pages are drawn on its glass, inside its own frame
  const boy = isThemed && skinOf.id === 'claudeboy' && 'Client' in raw ? await readBoy($) : undefined
  const ui: any = boy === undefined ? raw : boyUi(raw, boy.p)
  const PAD = boy === undefined ? 2 : 4
  const { Box, Text, Link, Markdown } = ui
  const Svg = 'Svg' in ui ? ui.Svg : undefined // the terminal has no vector element; it gets the text version
  const Input = 'Input' in ui ? (ui as any).Input : undefined
  const list = await read($, slots)
  if (boy !== undefined) {
    // its own pages need none of the day's
    await read($, bakeRev)
    const kind = await read($, paneKind)
    if (kind === 'radio' && isMac !== false) return boyRadioPage($, ui, boy)
    if (kind === 'status') return <Box flexDirection="column" rowGap={0.5} paddingBottom={1}>{[boyStatus(ui, boy.p, await boyStatusNow($)), boyLines(ui, boy.p, await boyToday($, list))]}</Box>
    if (kind === 'inbox' && hasInbox) {
      // the Inbox plugin draws it, with its own buttons; an older one has no such page
      const drawn = await ($.ui as any).render({ plugin: 'inbox', component: 'page', props: { place: 'deck' } }).catch(() => undefined)

      return <Box flexDirection="column" paddingBottom={1}>{inset(ui, 'p-inbox', drawn?.type === 'Box' ? repaint(boy.p, drawn) : <Text>The Inbox needs an update to open here. Until then, /inbox opens it.</Text>)}</Box>
    }
  }
  if (list.length === 0) {
    return (
      <Box flexDirection="column" padding={PAD}>
        <Text dimColor>Nothing loaded yet. Try /deck refresh.</Text>
      </Box>
    )
  }
  await read($, bakeRev) // read so the pane redraws when thumbnails or the Needs You list change
  const want = await read($, paneKind)
  const rotAt = (((await read($, slotIndex)) % list.length) + list.length) % list.length
  const wantAt = list.findIndex(one => one.kind === want)
  const at = wantAt >= 0 ? wantAt : rotAt
  const s = list[at]
  const isReef = (await read($, themeNow)) === 'reef'
  const isStadium = isStadiumId(await read($, themeNow))
  const special = want === 'themes' || (want === 'stadium' && isStadium) || (want === 'tank' && isReef) || (want === 'scene' && isThemed) ? want : ''
  if (s === undefined) return <Text dimColor>Nothing to show.</Text>
  // each; the page being shown is bold and not a link.
  const ROWS: DeckSlot['kind'][][] = [
    ['onthisday', 'word', 'inspiration'],
    ['calendar', 'sky'],
  ]
  const tabText = (kinds: DeckSlot['kind'][]): string =>
    kinds
      .filter(k => list.some(one => one.kind === k))
      .map(k => (special === '' && k === s.kind ? `**${KIND[k].emoji} ${KIND[k].tab}**` : `[${KIND[k].emoji} ${KIND[k].tab}](https://deck.local/tab/${k})`))
      .join('  ·  ')
  const go = (link: { href: string }): void => {
    const kind = link.href.split('/tab/')[1] ?? ''
    if (kind !== '') void update($, paneKind, () => kind)
  }
  // unit tall comes out as a thick bar on the desktop.
  const hairline = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 3" width="220" height="3"><line x1="0" y1="1.5" x2="220" y2="1.5" stroke="#ffffff" stroke-opacity="0.32" stroke-width="0.8"/></svg>`
  const tabRow = (kinds: DeckSlot['kind'][], r: number) => (
    <Box key={`tabrow-${r}`} flexDirection="row" justifyContent="center">
      <Markdown key={`tabs-${r}`} text={tabText(kinds)} onLinkPress={go} />
    </Box>
  )
  const plainTabs = (
    <Box flexDirection="column" alignItems="center" rowGap={1}>
      {tabRow(ROWS[0] ?? [], 0)}
      {Svg === undefined ? null : <Svg source={hairline} alt="divider" width={220} height={3} />}
      {tabRow(ROWS[1] ?? [], 1)}
      <Box flexDirection="row" justifyContent="center">
        <Markdown key="tabs-themes" text={[['themes', '🎨 Themes'], ...(isStadium ? [['stadium', `${STADIUM_BALLS[skinOf.key] ?? '🏈'} Stadium`]] : []), ...(isReef ? [['tank', '🐠 Tank']] : []), ...(isThemed ? [['scene', '🌃 Just the scene']] : [])].map(([k, label]) => (special === k ? `**${label}**` : `[${label}](https://deck.local/tab/${k})`)).join('  ·  ')} onLinkPress={go} />
      </Box>
    </Box>
  )
  // DECKAMP's own menu is a music club in the colours of the skin that is on (club.ts), with the player under it.
  const isPlayer = isThemed && skinOf.id === 'deckamp' && 'Client' in ui && Svg !== undefined && e.surface !== 'terminal'
  if (isPlayer) await readySkins($)
  // Three big buttons, and under them the pages of the one you are in. The terminal draws no pictures: it keeps the links.
  const kit = isPlayer ? clubNow().kit : isThemed ? kitOf(skinOf.id, skinOf.key) : undefined
  const inboxNeed = hasInbox ? (await read($, inboxItems)).filter(i => i.label === 'needs-reply' || i.label === 'needs-action').length : 0
  const page = (k: string, name: string, art: string, count = 0): MenuPage => ({ k, name, art, count, isOff: false })
  const days = (rows: readonly (readonly [DeckSlot['kind'], string, string])[]): MenuPage[] => rows.filter(([k]) => list.some(one => one.kind === k)).map(([k, name, art]) => page(k, name, art))
  const group = (id: string, name: string, tint: string, dress: MenuGroup['dress'], mood: MenuGroup['mood'], pages: MenuPage[]): MenuGroup[] =>
    pages.length === 0 ? [] : [{ id, name, tint, dress, mood, to: (pages.find(p => special === '' && p.k === s.kind) ?? pages[0])?.k ?? '', pages }]
  const groups: MenuGroup[] = [
    ...group('today', 'Today', '#5a9fe8', 'today', inboxNeed > 0 ? 'asks' : 'busy', [...days([['calendar', 'Calendar', 'calendar'], ['sky', 'Sky', 'moon']]), ...(hasInbox ? [page('inbox', 'Inbox', 'mail', inboxNeed)] : [])]),
    ...group('read', 'Read', '#8f86ea', 'writer', 'busy', days([['onthisday', 'This Day', 'scroll'], ['word', 'Word', 'book'], ['inspiration', 'Quote', 'quote']])),
    ...group('look', 'Look', '#f09ac8', 'painter', 'busy', [
      page('themes', 'Themes', 'palette'), ...(isThemed ? [page('scene', 'Scene', 'night')] : []), ...(isStadium ? [page('stadium', 'Stadium', 'football')] : []), ...(isReef ? [page('tank', 'Tank', 'fish')] : []),
    ]),
  ]
  const pressMenu = (k: string): void => void openPage($, k)
  const ownMenu = Svg === undefined || e.surface === 'terminal' || !('Button' in ui) ? plainTabs : houseMenu(ui, groups, special === '' ? s.kind : special, isThemed && skinOf.skin?.isLight === true, pressMenu, kit)
  // In DECKAMP the band stands on the player, in the place of the big buttons.
  const pageNow = special === '' ? s.kind : special
  const crew = { mood: inboxNeed > 0 ? 'asks' : 'busy', isPlaying: song?.isPlaying === true, isWin, bpm: song?.bpm ?? 0 } as const
  const deckamp = (): any => (
    <Box flexDirection="column" alignItems="center" rowGap={0} flexShrink={0}>
      {crewMenu(ui, clubNow(), groups, pageNow, crew)}
      {playerMenu(ui, list, pageNow, want !== '', words => void searchMusic($, words), groups.flatMap(one => one.pages).find(one => one.k === pageNow)?.name)}
    </Box>
  )
  const tabs = boy !== undefined ? null : isPlayer ? deckamp() : ownMenu
  // The staged pages: a scene with little Claude and a friend on top, cards below. DECKAMP has them where it has its player.
  const isStaged = Svg !== undefined && !(isThemed && skinOf.id === 'deckamp' && kit === undefined)
  const stageLook = { isThemed, isLight: isThemed && skinOf.skin?.isLight === true, kit, isNarrow: boy !== undefined }
  const onStage = (kind: StageKind, kids: any[]): any => (
    <Box flexDirection="column" padding={PAD} rowGap={1.25} backgroundColor={paneTint(TONES[kind].ground, isThemed)} minHeight="100%">
      {tabs}
      {kids}
    </Box>
  )
  // Your place, for the weather, sunrise and sunset: a city or ZIP code
  const askHome = (key: string): any => Input === undefined ? null : (
    <Box key={key} flexDirection="column" rowGap={0.5}>
      <Input
        key={key}
        placeholder={home === undefined ? 'Your city or ZIP code, for Sky' : `Your place: ${home.name} (type to change)`}
        submitLabel="set"
        onSubmit={(value: string) => {
          void setHome($, value.trim()).then(text => {
            homeNote = text
            return update($, bakeRev, n => n + 1)
          })
        }}
      />
      {homeNote === '' ? null : <Text dimColor>{homeNote}</Text>}
    </Box>
  )
  // The Stadium plugin's own chooser, scoreboard and controls
  if (special === 'stadium') {
    let board: any = null
    try {
      board = await ($.ui as any).render({ plugin: 'stadium', component: 'board', props: { place: 'deck' } })
    } catch { /* the plugin went away, or an app without placed components */ }

    return (
      <Box flexDirection="column" padding={2} rowGap={1}>
        {tabs}
        {board ?? <Text dimColor>The scoreboard is not loaded. Try /stadium.</Text>}
      </Box>
    )
  }
  // Reef Tank: who lives there and what they are up to, and the tank's controls
  if (special === 'tank' && Svg !== undefined) {
    const p = await read($, reefPrefs)
    const isFeeding = isFeedingAt(await read($, reefFed), Date.now())
    const at = reefHour(p)
    const card = tankCard({
      isBusy: (await read($, busy)) > 0,
      isWaiting: (await read($, pastryWait)) > 0,
      isTrouble: (await read($, pastryTrouble)) > 0,
      isFeeding,
      isNight: at < 6.6 || at > 18.4,
      helpers: await read($, reefHelpers),
    })
    const { Button } = ui as any
    const row = (name: string, label: string, source: string, onPress: () => void) =>
      Button === undefined ? null : (
        <Button key={`tank-${name}`} plain label={label} onPress={onPress}>
          <Svg source={source} alt={label} width={340} />
        </Button>
      )
    const after = REEF_LIGHTS[(REEF_LIGHTS.indexOf(p.light) + 1) % REEF_LIGHTS.length] ?? 'clock'
    const view = tankScene(await tankNow($))
    return (
      <Box flexDirection="column" padding={2} rowGap={2}>
        {tabs}
        <Svg source={calm(view.source)} alt="Tiny Claude in the tank, and his friend looking in" width={340} height={view.height} />
        <Svg source={card.source} alt={card.alt} width={340} />
        <Box flexDirection="column">
          {row('feed', 'Feed the fish', tankTile('feed', 'Feed the fish', isFeeding ? 'dinner is served' : '', isFeeding), () => void feedReef($))}
          {row('light', `Tank light: ${REEF_WORDS[p.light]}. Press for the next`, tankTile('light', 'Tank light', REEF_WORDS[p.light], p.light !== 'clock'), () => void chooseReef($, { light: after }))}
          {row('tap', `Tap the water to feed: ${p.tap ? 'on' : 'off'}`, tankTile('tap', 'Tap the water to feed', p.tap ? 'On' : 'Off', false), () => void chooseReef($, { tap: !p.tap }))}
        </Box>
      </Box>
    )
  }
  if (special === 'scene') {
    if (boy !== undefined) return boyScene(ui, boy.p)
    return (
      <Box flexDirection="column" padding={2}>
        {tabs}
      </Box>
    )
  }
  if (special === 'themes' && Svg !== undefined) {
    const now = await read($, themeNow)
    const rows = THEME_SETTINGS[now]
    const isUp = (t: DeckTheme): boolean => t.id === now || (t.id === 'stadium' && isStadiumId(now))
    const all = [...THEMES.filter(t => t.id !== 'stadium' || hasStadium)]
    const nowTheme = all.find(isUp)
    const nowTitle = nowTheme?.title ?? 'Theme'
    const press = (link: { href: string }): void => {
      const set = link.href.split('/set/')[1]
      if (set !== undefined) {
        const [cmd, args] = set.split('/').map(decodeURIComponent)
        if (cmd !== undefined && cmd !== '') void runSetting($, cmd, args ?? '')
        return
      }
      const id = link.href.split('/theme/')[1] ?? ''
      if (id === 'update') {
        void checkUpdate($)
        return
      }
      if (id === 'admin' || id === 'back') {
        themeAdmin = id === 'admin'
        themeNote = ''
        void update($, bakeRev, n => n + 1)
      } else if (id !== '') void pickTheme($, id)
    }
    const L = (label: string, id: string): string => `[${label}](https://deck.local/theme/${id})`
    const tint = paneTint('#1a1722', isThemed, '66')
    if (themeAdmin && rows !== undefined) {
      const S = (label: string, args: string): string => `[${label}](https://deck.local/set/${encodeURIComponent(now)}/${encodeURIComponent(args)})`
      return (
        <Box flexDirection="column" padding={PAD} rowGap={2} backgroundColor={tint} minHeight="100%">
          {tabs}
          <Box flexDirection="row" justifyContent="center">
            <Markdown key="theme-back" text={`${L('‹ All themes', 'back')}   ·   **⚙️ ${nowTitle} settings**`} onLinkPress={press} />
          </Box>
          {rows.map(r => (
            <Box key={`set-${r.label}`} flexDirection="column" rowGap={0}>
              <Text bold>{r.label}</Text>
              <Markdown key={`set-row-${r.label}`} text={r.options.map(([label, args]) => S(label, args)).join('  ·  ')} onLinkPress={press} />
            </Box>
          ))}
          {themeNote === '' ? null : <Text dimColor>{themeNote}</Text>}
          <Text size="caption" dimColor>
            The same words work as a command: /{now} and a word.
          </Text>
        </Box>
      )
    }
    const Client = 'Client' in ui ? ui.Client : undefined
    const hit = (t: DeckTheme) => isUp(t) || Client === undefined ? null : (
      <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column">
        <Client key={`theme-pick-${t.id}`} module="./hit.tsx" flexGrow={1} />
      </Box>
    )
    const name = (t: DeckTheme) => <Markdown key={`theme-link-${t.id}`} text={isUp(t) ? `**✓ ${t.title}**` : L(t.title, t.id)} onLinkPress={press} />
    const tile = (t: DeckTheme) => isStaged ? themeFrame(ui, t, isUp(t), hit(t), name(t), kit) : (
      <Box key={`theme-${t.id}`} flexDirection="column" alignItems="center" rowGap={0}>
        {/* the picture takes a press too: a clear area over it, heard in ui.message */}
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={themeSvg(t, isUp(t))} alt={t.title} width={164} height={104} />
          {hit(t)}
        </Box>
        {name(t)}
      </Box>
    )
    const grid = (list: DeckTheme[]) =>
      list.flatMap((t, i) => {
        const pair = list[i + 1]

        return i % 2 === 1
          ? []
          : [
              <Box key={`theme-row-${t.id}`} flexDirection="row" columnGap={1} justifyContent={pair === undefined ? 'flex-start' : isStaged ? 'space-between' : 'center'}>
                {tile(t)}
                {pair === undefined ? null : tile(pair)}
              </Box>,
            ]
      })

    const settings = rows === undefined ? null : <Markdown key="theme-admin" text={L(`⚙️ ${nowTitle} settings`, 'admin')} onLinkPress={press} />
    const off = <Markdown key="theme-off" text={L('Turn the theme off', 'off')} onLinkPress={press} />
    const more = <Link key="theme-more" href="https://github.com/anthropics/claude-plugins-official/tree/main/plugins/theme-examples" label="More themes, from Anthropic" />
    const updates = <Markdown key="deck-update" text={L('⟳ Check for updates', 'update')} onLinkPress={press} />
    const updated = updateNote === '' ? null : <Text key="deck-updated" dimColor>{updateNote}</Text>
    if (isStaged) {
      const others = all.filter(t => !isUp(t))

      return onStage('themes', drawGallery(ui, stageLook, {
        canvas: (nowTheme ?? all[0])?.thumb ?? '', name: nowTheme?.title ?? '', wall: others[dayNumber() % Math.max(1, others.length)]?.thumb ?? '', turn: dayNumber(),
        ours: grid(all), count: all.length, settings, error: themeErr, more: [off, more], deck: [askHome('deck-home'), updates, updated],
      }))
    }

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={tint} minHeight="100%">
        {tabs}
        {themeErr === '' ? null : <Text color="warning">{themeErr}</Text>}
        {rows === undefined ? null : (
          <Box flexDirection="row" justifyContent="center">
            {settings}
          </Box>
        )}
        {grid(all)}
        <Box flexDirection="row" justifyContent="center">
          {off}
        </Box>
        {more}
        <Box flexDirection="column" rowGap={1}>
          <Text bold>The Deck</Text>
          {askHome('deck-home')}
          {updates}
          {updated}
        </Box>
        <Text size="caption" dimColor>
          A theme goes on once Claude is done with its turn.
        </Text>
      </Box>
    )
  }
  // Sky Tonight is drawn: the picture is the page, so it replaces the heading and the text.
  if (s.kind === 'sky' && Svg !== undefined) {
    const m = moon()
    const sun = home === undefined ? null : sunTimes(home.lat, home.lon)
    void loadWeather($).catch(() => {})
    if (boy !== undefined) return boySky(ui, boy.p, { ...m, phase: Math.round(m.phase * 100) / 100 }, sun, home?.name ?? '', weather, isAskingWeather, new Date(), () => void loadWeather($, true).catch(() => {}), askHome('sky-home'))
    if (isStaged) return onStage('sky', drawSky(ui, stageLook, { ...m, phase: Math.round(m.phase * 100) / 100 }, sun, home?.name ?? '', weather, isAskingWeather, new Date(), () => void loadWeather($, true).catch(() => {}), askHome('sky-home')))

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed)} minHeight="100%">
        {tabs}
        <Svg source={glass(daily('sky', () => ({ source: skySvg(m, sun, home?.name ?? ''), height: 620 })).source, isThemed)} alt={`Sky tonight: ${s.short}`} width={340} height={620} />
        {s.weather === undefined ? null : <Text>{`${home?.name ?? 'Here'} now: ${s.weather}`}</Text>}
        {askHome('sky-home')}
        <Text size="caption" dimColor>
          {s.footer}
        </Text>
      </Box>
    )
  }

  // Calendar: the planner page.
  if (s.kind === 'calendar' && Svg !== undefined && s.agenda !== undefined && (isStaged || s.agenda.events.length > 0)) {
    const agenda = s.agenda
    if (boy !== undefined) return boyCalendar(ui, boy.p, agenda, new Date())
    if (isStaged) return onStage('calendar', drawCalendar(ui, stageLook, agenda, new Date()))
    const page = calSvg(agenda)

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed)} minHeight="100%">
        {tabs}
        <Svg source={glass(page.source, isThemed)} alt={`Calendar: ${s.short}`} width={340} height={page.height} />
        <Text size="caption" dimColor>
          {s.footer}
        </Text>
      </Box>
    )
  }
  // Inspiration: the quotation page.
  if (s.kind === 'inspiration' && Svg !== undefined && s.quote !== undefined) {
    const quote = s.quote
    if (boy !== undefined) return boyQuote(ui, boy.p, quote, () => void nextQuote($))
    if (isStaged) return onStage('inspiration', drawQuote(ui, stageLook, quote, () => void nextQuote($)))
    const made = () => quoteSvg(quote)
    const page = daily('inspiration', made)

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed)} minHeight="100%">
        {tabs}
        <Svg source={glass(page.source, isThemed)} alt={s.short} width={340} height={page.height} />
        <Text size="caption" dimColor>
          {s.footer}
        </Text>
      </Box>
    )
  }
  // Word of the Day: the dictionary page, then a link to the full entry.
  if (s.kind === 'word' && Svg !== undefined && s.entry !== undefined) {
    const entry = s.entry
    if (boy !== undefined) return boyWord(ui, boy.p, s, entry)
    if (isStaged) return onStage('word', drawWord(ui, stageLook, s, entry))
    const made = () => wordSvg(entry)
    const page = daily('word', made)

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed)} minHeight="100%">
        {tabs}
        <Svg source={glass(page.source, isThemed)} alt={`Word of the day: ${s.short}`} width={340} height={page.height} />
        {s.links.map((l, i) => (
          <Link key={`word-${i}`} href={l.url} label={l.label} />
        ))}
        <Text size="caption" dimColor>
          {s.footer}
        </Text>
      </Box>
    )
  }
  // On This Day is drawn too: the almanac page, then the same events as links to read more.
  if (s.kind === 'onthisday' && Svg !== undefined && s.events !== undefined && s.events.length > 0) {
    const events = s.events
    if (boy !== undefined) return boyDay(ui, boy.p, events, new Date())
    if (isStaged) return onStage('onthisday', drawDay(ui, stageLook, events, new Date()))
    const made = () => otdSvg(events)
    const page = daily('onthisday', made)

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed)} minHeight="100%">
        {tabs}
        <Svg source={glass(page.source, isThemed)} alt={`On this day: ${s.short}`} width={340} height={page.height} />
        <Box flexDirection="column" rowGap={1}>
          <Text size="footnote" color={ink(MUTED, isThemed && skinOf.skin?.isLight === true)}>
            Read more
          </Text>
          {s.links.map((l, i) => (
            <Link key={`otd-${i}`} href={l.url} label={l.label} />
          ))}
        </Box>
        <Text size="caption" dimColor>
          {s.footer}
        </Text>
      </Box>
    )
  }

  return (
    <Box flexDirection="column" padding={PAD} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed, 'cc')} minHeight="100%">
      {tabs}
      <Box flexDirection="column" rowGap={1}>
        <Text size="footnote" color={ink(BLUE, isThemed && skinOf.skin?.isLight === true)} bold>
          {s.label}
        </Text>
        <Text size="title" weight="semibold">
          {s.title}
        </Text>
      </Box>
      <Markdown text={s.body} />
      {s.links.length === 0 ? null : (
        <Box flexDirection="column" rowGap={1}>
          <Text size="footnote" color={ink(MUTED, isThemed && skinOf.skin?.isLight === true)}>
            Read more
          </Text>
          {s.links.map((l, i) => (
            <Link key={`link-${s.kind}-${i}`} href={l.url} label={l.label} />
          ))}
        </Box>
      )}
      <Text size="caption" dimColor>
        {s.footer}
      </Text>
    </Box>
  )
}

const answer = async ($: any, name: Name, args: string): Promise<{ text: string }> => {
  if (args.trim().toLowerCase() === 'off') {
    await takeOff($)

    return { text: 'The theme is off.' }
  }
  // A command cannot run another one, so another mod's theme is cleared as the next turn ends.
  isClearDue = await read($, hasOther)
  const set = await pickLook($, name)

  return { text: set.isDrawn ? `${LOOKS[name].title} is on.` : `${LOOKS[name].title} is on, but nothing draws it yet: ${set.reason}` }
}

// The theme commands' handlers, at the top of the file so the settings links run them straight: a command the Deck runs
// on itself with $.command.run is not answered by its own hook on every build of the app.
const run_deckamp = async ($: any, e: { args: string }): Promise<any> => {
  const word = e.args.trim().toLowerCase()
  const skin = DECKAMP_SKINS.find(id => id === word || PAINTS[id].title.toLowerCase() === word)
  if (skin === undefined) return answer($, 'deckamp', e.args)
  await $.store.set('deckamp-skin', skin === 'classic' ? null : skin)
  await bareSkin($)
  await loadAmp($)
  const done = await answer($, 'deckamp', '')
  await update($, bakeRev, n => n + 1)
  return { text: `${done.text.replace(/\.$/, '')}, in the ${PAINTS[skin].title} skin.` }
}

const run_code_rain = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (isInk(first)) {
    await $.store.set('rain-color', first === 'green' ? null : first)
    await loadRain($)
    const done = await answer($, 'code-rain', '')
    return { text: `${done.text.replace(/\.$/, '')}, in ${first}.` }
  }
  if (first === 'calm' || first === 'steady' || first === 'urgent') {
    await $.store.set('rain-pace', first === 'steady' ? null : first)
    await loadRain($)
    return { text: `The code falls at a ${first} pace.` }
  }
  if (isWidth(first)) {
    await $.store.set('rain-width', first === 'narrow' ? null : first)
    await loadRain($)
    return { text: `The code falls in ${first} columns.` }
  }
  if (first === 'toy' && (second === 'on' || second === 'off')) {
    await $.store.set('rain-toy', second === 'off' ? 'off' : null)
    await loadRain($)
    return { text: second === 'off' ? 'Tapping the rain does nothing now.' : 'Tap the rain to send a ripple through it.' }
  }
  if (first === 'fireworks') {
    if (!(await isShadedOn($))) return { text: 'Type /code-rain first.' }
    await fireworksShow($)
    return { text: 'Fireworks made of code.' }
  }
  return answer($, 'code-rain', e.args)
}

const run_frozen = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first !== undefined && (first in HOURS || first === 'auto')) {
    await $.store.set('frozen-hour', first === 'auto' ? null : HOURS[first])
    await loadLake($)
    return { text: first === 'auto' ? 'The lake follows the clock again.' : `The lake is held at ${first}.` }
  }
  if (first === 'toy' && (second === 'on' || second === 'off')) {
    await $.store.set('frozen-toy', second === 'off' ? 'off' : null)
    await loadLake($)
    return { text: second === 'off' ? 'Snowballs and cracks are off.' : 'Tap the ice: a quick tap throws a snowball, a held press cracks it.' }
  }
  if (first === 'fireworks') {
    if (!(await isShadedOn($))) return { text: 'Type /frozen first.' }
    await fireworksShow($)
    return { text: 'Fireworks over the lake.' }
  }
  return answer($, 'frozen', e.args)
}

const run_antfarm = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first === 'weather') return { text: (await tryWeather($, second ?? '')).replace(/^Vegas/, 'The farm') }
  if (first !== undefined && (first in FARM_HOURS || first === 'auto')) {
    await $.store.set('antfarm-hour', first === 'auto' ? null : FARM_HOURS[first])
    await loadFarm($)
    return { text: first === 'auto' ? 'The farm follows the clock again.' : `The farm is held at ${first}.` }
  }
  if (first === 'toy' && (second === 'on' || second === 'off')) {
    await $.store.set('antfarm-toy', second === 'off' ? 'off' : null)
    await loadLake($)
    return { text: second === 'off' ? 'Tapping the farm does nothing now.' : 'Tap the farm to drop a crumb for the ants.' }
  }
  if (first === 'fireworks') {
    if (!(await isShadedOn($))) return { text: 'Type /antfarm first.' }
    await fireworksShow($)
    return { text: 'The nuptial flight: winged ants pour out and spiral into the sky.' }
  }
  if (first === 'new') {
    const was = await colonyOf($)
    await $.store.set(COLONY_KEY, { seed: (was.seed + 1) % 1000, at: Date.now() })
    const done = await answer($, 'antfarm', '')
    return { text: `${done.text} A new colony has moved in.` }
  }
  if (e.args.trim().toLowerCase() !== 'off') await startColony($)
  return answer($, 'antfarm', e.args)
}

const run_patisserie = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first === 'clock' || first === 'day' || first === 'night') {
    await choosePastry($, { hour: first })
    return { text: first === 'clock' ? 'The shop follows the clock: the lamps come on at 7 in the evening and it dims until 7 in the morning.' : `The shop is held at ${first === 'day' ? 'day' : 'night, its lamps lit'}.` }
  }
  if (first === 'sprinkles' && (second === 'off' || second === 'gentle' || second === 'lively')) {
    await choosePastry($, { fall: second })
    return { text: second === 'off' ? 'No sprinkles after a long job.' : `Sprinkles after a long job: ${second}.` }
  }
  if (first === 'belt' && (second === 'on' || second === 'off')) {
    await choosePastry($, { belt: second })
    return { text: second === 'off' ? 'The treat belt above the message box is off.' : 'The treat belt runs above the message box.' }
  }
  if (first === 'try') {
    if (!(await isPastryOn($))) await answer($, 'patisserie', '')
    if (second === 'party') {
      await sprinkle($)
      return { text: 'Sprinkles!' }
    }
    if (second === 'busy') await update($, busy, () => 1)
    else if (second === 'wait') await update($, pastryWait, () => Date.now())
    else if (second === 'trouble') await update($, pastryTrouble, () => 1)
    else return { text: 'Try busy, wait, trouble or party.' }
    $.clock.after(30_000, async () => {
      if (second === 'busy') await update($, busy, () => 0)
      if (second === 'wait') await update($, pastryWait, () => 0)
      if (second === 'trouble') await update($, pastryTrouble, () => 0)
    })
    const what = second === 'busy' ? 'The cake is being piped.' : second === 'wait' ? 'The cloche lifts.' : 'The top macaron wobbles.'
    return { text: `${what} (30 seconds)` }
  }
  const done = await answer($, 'patisserie', e.args)
  return e.args.trim() === '' ? { text: `${done.text} A cake is piped while Claude works, the cloche lifts when it's your turn, and sprinkles fall when a long job is done.` } : done
}

const run_paper = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first === 'off') return answer($, 'paper', 'off')
  if (first === 'still' || first === 'gentle') {
    await choosePaper($, { motion: first })
    return { text: first === 'still' ? 'The sheet is held still.' : 'The leaf shadows sway and the light drifts again.' }
  }
  if (first === 'strip' && (second === 'on' || second === 'off')) {
    await choosePaper($, { band: second })
    return { text: second === 'off' ? 'No paper strip above the message box.' : 'The paper strip runs above the message box.' }
  }
  if (first === 'try') {
    if (!(await isPaperOn($))) await answer($, 'paper', '')
    if (second === 'party') {
      await petals($)
      return { text: 'Petals!' }
    }
    if (second === 'busy') await update($, busy, () => 1)
    else if (second === 'wait') await update($, pastryWait, () => Date.now())
    else if (second === 'trouble') await update($, pastryTrouble, () => 1)
    else return { text: 'Try busy, wait, trouble or party.' }
    $.clock.after(30_000, async () => {
      if (second === 'busy') await update($, busy, () => 0)
      if (second === 'wait') await update($, pastryWait, () => 0)
      if (second === 'trouble') await update($, pastryTrouble, () => 0)
    })
    const what = second === 'busy' ? 'A breeze stirs the leaves.' : second === 'wait' ? 'The light pools warm in the corner.' : 'A cloud passes over.'
    return { text: `${what} (30 seconds)` }
  }
  // an ink and a shade, in either order: /paper blue 6, /paper 8, /paper teal
  const ink = isPaperInk(first) ? first : isPaperInk(second) ? second : undefined
  const n = Number(isPaperInk(first) ? second : first)
  const shade = Number.isInteger(n) && n >= 1 && n <= PAPER_SHADES ? n : undefined
  if (ink !== undefined || shade !== undefined) await choosePaper($, { ...(ink === undefined ? {} : { ink }), ...(shade === undefined ? {} : { shade }) })
  const done = await answer($, 'paper', '')
  const p = await read($, paperPrefs)
  return { text: `${done.text} ${p.ink[0]?.toUpperCase() ?? ''}${p.ink.slice(1)}, shade ${p.shade} of ${PAPER_SHADES}. The leaves stir while Claude works, the light pools warm when it's your turn, and petals fall when a long job is done.` }
}

const run_remix = async ($: any, name: Remix, e: { args: string }): Promise<any> => {
  const said = e.args.trim().toLowerCase()
  const keys = REMIX_KEYS[name]
  if (said === 'fireworks') {
    if (!(await isShadedOn($))) return { text: `Type /${LOOKS[name].command} first.` }
    await fireworksShow($)
    return { text: 'Fireworks!' }
  }
  const styled: AuroraStyle | undefined = keys.style === undefined ? undefined : said === 'original' ? 'soft' : said === 'remix' ? 'scenic' : undefined
  if (styled !== undefined && keys.style !== undefined) {
    await $.store.set(keys.style, styled === 'soft' ? null : styled)
    await loadRemix($)
    const done = await answer($, name, '')
    return { text: `${done.text} Style: ${REMIX_STYLE_WORDS[styled]}.` }
  }
  const word = said === 'classic' || said === 'original' ? 'original' : said
  if (isAuroraColor(word)) {
    await $.store.set(keys.color, word === 'original' ? null : word)
    await loadRemix($)
    const done = await answer($, name, '')
    return { text: `${done.text} Colour: ${REMIX_COLOR_WORDS[word]}.` }
  }
  return answer($, name, e.args)
}

// A command answers within QUICK_MS. On a slow machine (or behind another plugin's hooks) the app stops waiting for a
// reply long before a theme has been saved and redrawn, and says no hook answered; so
// where the work runs long the reply goes first and the work finishes after it.
const QUICK_MS = 250
const quick = async ($: any, work: Promise<any>, command: string, args: string): Promise<any> => {
  let late: ((v: any) => void) | undefined
  const fallback = new Promise<any>(resolve => {
    late = resolve
  })
  $.clock.after(QUICK_MS, () => late?.({ text: `/${`${command} ${args}`.trim()}: done in a moment.` }))
  return Promise.race([work.catch((err: unknown) => ({ text: `/${command} failed: ${String(err)}` })), fallback])
}

// /deck diag: what the app answers when a theme is set, for a computer where a theme is on and nothing shows. It reads
// the versions and the system, sets a plain gradient ground (no scene, so no hook draws anything), then the theme that
// is on (or the Frozen Lake) as a scene, and leaves things as they were. Each step stands alone: one that fails is a
// line of the report. The work can outlast the app's wait for a reply, so the report is kept: a second /deck diag reads it.
let diagReport: { at: number; text: string } | undefined
let diagRun: Promise<string> | undefined
const diagnose = async ($: any): Promise<string> => {
  const lines: string[] = []
  const told = (set: any): string => (set?.isDrawn === true ? 'the app says it is drawn' : `not drawn: ${set?.reason ?? 'the app gave no reason'}`)
  const step = async (label: string, work: () => Promise<string>): Promise<void> => {
    try {
      lines.push(`${label}: ${await work()}`)
    } catch (error) {
      lines.push(`${label}: failed (${error instanceof Error ? error.message : String(error)})`)
    }
  }
  await step('On Deck', async () => String(parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`))?.version ?? 'version not found'))
  await step('Claude Code', async () => {
    const v = await $.session.version()

    return `${v?.version ?? 'version not reported'}${v?.builtAt ? `, built ${v.builtAt}` : ''}`
  })
  await step('System', async () => {
    const info = await $.session.info()

    return [info?.platform ?? 'not reported', info?.isHosted ? 'hosted' : '', info?.isWorkspaceRemote ? 'remote workspace' : '', info?.isScreenReader ? 'screen reader mode' : ''].filter(one => one !== '').join(', ')
  })
  let was: Name | undefined
  let other = false
  try {
    was = await chosen($)
    other = (await read($, hasOther)) === true
  } catch {
    // not known: the checks run as if no theme were on
  }
  if (other) {
    lines.push("Theme checks skipped: another mod's theme is on. Take it off (for Theme Examples, /custom-theme off), then type /deck diag again.")

    return lines.join('\n')
  }
  await step('1. A plain gradient, no scene', async () => told(await $.theme.set({ backdrop: { gradient: { stops: ['surface-0', 'surface-2'] } } })))
  const name: Name = was ?? 'frozen'
  await step(`2. A scene (${LOOKS[name].title})`, async () => told(await putOn($, name)))
  if (was === undefined) await step('Afterwards', async () => {
    await $.theme.clear()

    return 'no theme was on, so the theme is off again'
  })
  else lines.push(`Afterwards: ${LOOKS[was].title} is on, as before.`)
  lines.push('A "not drawn" line gives the app\'s own reason. If both say drawn and the window still shows no picture, the app took the theme and is not painting the backdrop on this computer: see "If a theme shows nothing" in the README.')

  return lines.join('\n')
}
const run_diag = async ($: any): Promise<{ text: string }> => {
  if (diagRun === undefined && diagReport !== undefined && Date.now() - diagReport.at < 120_000) {
    const { text } = diagReport
    diagReport = undefined

    return { text }
  }
  diagRun ??= diagnose($)
    .catch((error: unknown) => `The check failed: ${error instanceof Error ? error.message : String(error)}`)
    .then(text => {
      diagReport = { at: Date.now(), text }
      diagRun = undefined
      for (const one of text.split('\n')) $.ui.log(`deck diag: ${one}`)

      return text
    })
  const text = await Promise.race([diagRun, new Promise<undefined>(resolve => $.clock.after(QUICK_MS, () => resolve(undefined)))])
  if (text === undefined) return { text: 'The check is running. Type /deck diag again in a few seconds to read what it found.' }
  diagReport = undefined

  return { text }
}

const run_fireworks = async ($: any, e: { args: string }): Promise<{ text: string } | undefined> => {
  if (await celebrate($, e.args)) return { text: 'Jackpot!' }
  if (await isShadedOn($)) {
    await fireworksShow($)
    return { text: 'Fireworks!' }
  }
  if (await isPastryOn($)) {
    await sprinkle($)
    return { text: 'Sprinkles!' }
  }
  if (await isPaperOn($)) {
    await petals($)
    return { text: 'Confetti and petals!' }
  }
  if (await isReefOn($)) {
    await feedReef($)
    return { text: 'Dinner time!' }
  }
  return undefined
}

const run_reef = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first === 'clock' || first === 'day' || first === 'dusk' || first === 'night') {
    await chooseReef($, { light: first })
    return { text: first === 'clock' ? 'The tank light follows the clock.' : `The tank light is held at ${first}. /reef clock follows the clock again.` }
  }
  if (first === 'tap' && (second === 'on' || second === 'off')) {
    await chooseReef($, { tap: second === 'on' })
    return { text: second === 'on' ? 'Tap the water to feed the fish.' : 'Tapping the water does nothing now.' }
  }
  if (first === 'feed' || first === 'try') {
    if (first === 'try' && second !== 'busy' && second !== 'wait' && second !== 'trouble' && second !== 'helpers') return { text: 'Try busy, wait, trouble or helpers.' }
    const up = (await isReefOn($)) ? undefined : await answer($, 'reef', '')
    const note = up === undefined || up.text === 'Reef Tank is on.' ? '' : ` ${up.text}`
    if (first === 'feed') {
      await feedReef($)
      return { text: `Dinner time.${note}` }
    }
    // a try stands alone: the mood the session is really in comes back with the next turn
    await update($, busy, () => (second === 'busy' ? 1 : 0))
    await update($, pastryWait, () => (second === 'wait' ? Date.now() : 0))
    await update($, pastryTrouble, () => (second === 'trouble' ? 1 : 0))
    if (second === 'helpers') await update($, reefHelpers, () => 2)
    $.clock.after(30_000, async () => {
      if (second === 'busy') await update($, busy, () => 0)
      if (second === 'wait') await update($, pastryWait, () => 0)
      if (second === 'trouble') await update($, pastryTrouble, () => 0)
      if (second === 'helpers') await update($, reefHelpers, () => Math.min(reefAtWork.size, 4))
    })
    const what = second === 'busy' ? 'Bubbles.' : second === 'wait' ? 'Here they come to the glass.' : second === 'trouble' ? 'They go low and keep still.' : 'Six baby fish join the school.'
    return { text: `${what} (30 seconds)${note}` }
  }
  return answer($, 'reef', e.args)
}

const run_claudeboy = async ($: any, e: { args: string }): Promise<any> => {
  const words = e.args.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const [first, second] = words
  if (first === 'fireworks') {
    if (!(await isBoyOn($))) return { text: 'Type /claudeboy first.' }
    await fireworksShow($)
    return { text: 'Rings of light over the valley.' }
  }
  if (first === 'try') {
    if (second !== 'busy' && second !== 'wait' && second !== 'trouble') return { text: 'Try busy, wait or trouble.' }
    const up = (await isBoyOn($)) ? undefined : await answer($, 'claudeboy', '')
    // a try stands alone: the mood the session is really in comes back with the next turn
    await update($, busy, () => (second === 'busy' ? 1 : 0))
    await update($, pastryWait, () => (second === 'wait' ? Date.now() : 0))
    await update($, pastryTrouble, () => (second === 'trouble' ? 1 : 0))
    const what = second === 'busy' ? 'The pulse runs quickly: this is how it looks while Claude works.' : second === 'wait' ? 'The pulse slows and the amber lamp breathes: it is your turn.' : 'The picture leans and dims: a step has failed.'
    return { text: `${up === undefined || up.text === 'Claude-Boy is on.' ? '' : `${up.text} `}${what} It ends with your next message.` }
  }
  const next = { ...(await read($, boyPrefs)) }
  const said: string[] = []
  for (const word of words.filter(one => one !== 'off')) {
    const color = ({ ice: 'blue', paper: 'white' } as Record<string, string>)[word] ?? word
    const style = word === 'metal' ? 'case' : word
    if (isPhosphor(color)) next.color = color
    else if (isPhosphorStyle(style)) next.style = style
    else said.push(word)
  }
  if (said.length > 0) return { text: `The Claude-Boy does not know "${said.join(' ')}". It takes green, amber, blue, white or red; glass or case; try busy, wait or trouble; fireworks; off.` }
  if (words.includes('off') || words.length === 0) return answer($, 'claudeboy', e.args)
  await update($, boyPrefs, () => next)
  await $.store.set(BOY_PREFS, JSON.stringify(next))
  const done = await answer($, 'claudeboy', '')
  // a pane that is up takes the new light at once
  if ((await $.ui.panes()).some((pane: any) => pane.id === SLOT_PANE && pane.isShown)) await openPane($)
  await update($, bakeRev, n => n + 1)

  return { text: `${done.text} ${PHOSPHOR_WORDS[next.color]}, ${next.style === 'case' ? 'in the metal case' : 'plain glass'}.` }
}

const run_cutline = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first === 'toy' && (second === 'on' || second === 'off')) {
    await $.store.set('cutline-toy', second === 'off' ? 'off' : null)
    await loadLake($)
    return { text: second === 'off' ? 'Tapping the arena does nothing now.' : 'Tap the arena to drop a block for the riders to steer round.' }
  }
  if (first === 'fireworks') {
    if (!(await isShadedOn($))) return { text: 'Type /cutline first.' }
    await fireworksShow($)
    return { text: 'A victory lap round the arena, then every wall bursts.' }
  }
  return answer($, 'cutline', e.args)
}

const run_googie = async ($: any, e: { args: string }): Promise<any> => {
  const [first, second] = e.args.trim().toLowerCase().split(/\s+/)
  if (first === 'toy' && (second === 'on' || second === 'off')) {
    await $.store.set('googie-toy', second === 'off' ? 'off' : null)
    await loadLake($)
    return { text: second === 'off' ? 'Tapping the signs does nothing now.' : 'Tap the signs to make them spark.' }
  }
  if (first === 'fireworks') {
    if (!(await isShadedOn($))) return { text: 'Type /googie first.' }
    await fireworksShow($)
    return { text: 'Fireworks over the desert.' }
  }
  return answer($, 'googie', e.args)
}

const run_vegas = async ($: any, e: { args: string }): Promise<any> => {
  const words = e.args.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const [first, second] = words
  if (first === 'day' || first === 'dusk' || first === 'night' || first === 'auto') {
    await $.store.set('vegas-hour', first === 'auto' ? null : first)
    await loadVegas($)
    return { text: first === 'auto' ? 'Vegas follows the clock again.' : `Vegas is held at ${first}.` }
  }
  if (first === 'weather') return { text: await tryWeather($, second ?? '') }
  if (first === 'sphere' && (second === 'show' || second === 'emoji' || second === 'off')) {
    await $.store.set('vegas-sphere', second === 'show' ? null : second)
    await loadVegas($)
    return { text: second === 'show' ? 'The Sphere plays its show.' : second === 'emoji' ? 'The Sphere shows the emoji.' : 'The Sphere show is off.' }
  }
  if (first === 'fireworks') {
    if (!(await isVegasOn($))) return { text: 'The fireworks are for the Vegas theme. Type /vegas first.' }
    await fireworksShow($)
    return { text: 'Fireworks over the Strip.' }
  }
  return answer($, 'vegas', e.args)
}
const runOwn = async ($: any, command: string, args: string): Promise<{ text?: string } | undefined> => {
  if (command === 'claudeboy') return run_claudeboy($, { args })
  if (command === 'deckamp') return run_deckamp($, { args })
  if (command === 'code-rain') return run_code_rain($, { args })
  if (command === 'frozen') return run_frozen($, { args })
  if (command === 'antfarm') return run_antfarm($, { args })
  if (command === 'patisserie') return run_patisserie($, { args })
  if (command === 'paper') return run_paper($, { args })
  if (command === 'reef') return run_reef($, { args })
  if (command === 'cutline') return run_cutline($, { args })
  if (command === 'googie') return run_googie($, { args })
  if (command === 'vegas') return run_vegas($, { args })
  if (command === 'borealis' || command === 'aurora') return run_remix($, 'borealis', { args })
  if (command === 'hearth' || command === 'ember') return run_remix($, 'hearth', { args })
  if (command === 'semi' || command === 'semicolony') return run_remix($, 'semi', { args })
  if (command === 'sparkle') return run_remix($, 'sparkle', { args })
  return undefined
}

// One command at a time: a name another plugin already holds (a second copy of the Deck, say) is refused alone, and the
// rest still register and the session still starts.
const reg = async ($: any, spec: { name: string; description: string; argumentHint?: string }): Promise<void> => {
  try {
    await $.command.register(spec)
  } catch (error) {
    $.ui.log(`/${spec.name} was not registered: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export const register: Register = on => {
  // Pâtisserie: when the main turn began, tokens that turn a waiting timer stale, and until when the clear that closes a
  // fireworks show caught over the shop is ours to answer (see theme.set).
  let turnAt = 0
  let waitToken = 0
  let failToken = 0
  let keepUntil = 0
  on('session.start', async ($, e, next) => {
    await settleShow($)
    const started = await next(e)
    await reg($, {
      name: 'deck',
      description: 'Opens the Deck. Also: /deck home <city>, refresh, shuffle, next, strip, off; diag checks why a theme shows nothing.',
    })
    for (const look of Object.values(LOOKS).filter(one => !['claudeboy', 'vegas', 'frozen', 'googie', 'code-rain', 'deckamp', 'antfarm', 'cutline', 'reef', 'patisserie', 'paper', 'aurora', 'ember', 'semicolony', 'sparkle'].includes(one.command))) await reg($, { name: look.command, description: `${look.title} behind the chat. Add "off" to turn it off.` })
    await reg($, { name: 'claudeboy', description: 'Claude-Boy behind the chat: the glowing screen of an old wrist instrument, its pulse quick while Claude works, with the Deck, the strip and the little Claude to match. Also: a light (green, amber, blue, white, red); glass or case; try busy, wait or trouble; fireworks; off.', argumentHint: '[green|amber|blue|white|red|glass|case|fireworks|off]' })
    await reg($, { name: 'deckamp', description: 'DECKAMP: slow ribbons of light behind the chat that drift with the song playing, and the Deck as the player. Also: a skin (classic, sunset, glacier, ember); off.', argumentHint: '[classic|sunset|glacier|ember|off]' })
    await reg($, { name: 'aurora', description: 'Aurora Borealis behind the chat: northern lights, brighter while Claude works, a falling star when it is your turn. Also: original or remix; a colour (classic, pink, violet, cyan, amber, green); fireworks; off.', argumentHint: '[original|remix|classic|pink|violet|cyan|amber|green|fireworks|off]' })
    await reg($, { name: 'ember', description: 'Ember Hearth behind the chat: Original, a warm glow with embers rising, or Remix, a fireplace with a sleeping cat. Also: original or remix; a colour (classic, pink, violet, cyan, amber, green); fireworks; off.', argumentHint: '[original|remix|classic|pink|violet|cyan|amber|green|fireworks|off]' })
    await reg($, { name: 'semicolony', description: 'Semicolony behind the chat: a specimen sheet where code punctuation lives as small creatures, in focus under a loupe at your pointer. Also: a colour (classic, pink, violet, cyan, amber, green); fireworks; off.', argumentHint: '[classic|pink|violet|cyan|amber|green|fireworks|off]' })
    await reg($, { name: 'sparkle', description: 'Sea Sparkle behind the chat: Original, a linocut night sea whose plankton glows where your pointer stirs it, or Remix, a moonlit cove. Also: original or remix; a colour (classic, pink, violet, cyan, amber, green); fireworks; off.', argumentHint: '[original|remix|classic|pink|violet|cyan|amber|green|fireworks|off]' })
    await reg($, { name: 'fireworks', description: 'The win show for the theme that is on: fireworks, sprinkles on the Pâtisserie, petals on Pressed Paper, food on the Reef Tank, the jackpot on DECKAMP.' })
    await reg($, { name: 'jackpot', description: 'The jackpot show of DECKAMP and the Claude-Boy. Add what was won.' })
    await reg($, { name: 'code-rain', description: 'Code Rain behind the chat. Also: a colour (green, red, cyan, amber, violet, pink); a pace (calm, steady, urgent); columns (thin, narrow, medium, wide); toy on or off; fireworks; off.', argumentHint: '[green|red|cyan|amber|violet|calm|steady|urgent|toy off|fireworks|off]' })
    await reg($, { name: 'frozen', description: 'The Frozen Lake behind the chat. Also: dawn, day, dusk, night or auto; toy on or off; fireworks; off.', argumentHint: '[dawn|day|dusk|night|auto|toy off|fireworks|off]' })
    await reg($, { name: 'antfarm', description: 'The Ant Farm behind the chat: the colony digs new tunnels in real time, faster while Claude works, and a queen lays eggs as the day goes on. A new colony each day. Also: new; dawn, day, dusk, night or auto; weather clear, cloudy, rain, storm or live; toy on or off; fireworks; off.', argumentHint: '[new|dawn|day|dusk|night|auto|weather storm|toy off|fireworks|off]' })
    await reg($, { name: 'reef', description: 'Reef Tank behind the chat: a living saltwater aquarium. Bubbles rise while Claude works, the fish come to the glass when it is your turn, and food drops when a long job is done. Also: feed; clock, day, dusk or night; tap on or off; try busy, wait, trouble or helpers; off.', argumentHint: '[feed|clock|day|dusk|night|tap off|try wait|off]' })
    await reg($, { name: 'cutline', description: 'Cutline behind the chat: riders duel on an arena seen from overhead, each pulling a wall of light; faster, and more of them, while Claude works. Also: toy on or off; fireworks (a victory lap); off.', argumentHint: '[toy off|fireworks|off]' })
    await reg($, { name: 'paper', description: 'Pressed Paper: a quiet one-colour theme, a sheet of handmade paper with leaf shadows and drifting sunlight. Also: an ink (red, orange, gold, green, teal, blue, violet, pink, sage, slate, sand) and a shade 1 (soft) to 10 (rich), e.g. /paper blue 6; still or gentle; strip on or off; try busy|wait|trouble|party; off.', argumentHint: '[ink] [1-10]|still|gentle|strip on|off|try …|off' })
    await reg($, { name: 'patisserie', description: 'Pâtisserie: a pink pastry shop behind the chat. A cake is piped while Claude works, the cloche lifts when it is your turn, the top macaron wobbles while a tool fails, and sprinkles fall when a long job is done; a belt of pink treats runs above the message box. Also: clock, day or night; sprinkles off, gentle or lively; belt on or off; try busy, wait, trouble or party; off.', argumentHint: '[clock|day|night|sprinkles gentle|belt off|try party|off]' })
    await reg($, { name: 'googie', description: 'Googie Signs behind the chat. Also: toy on or off; fireworks; off.', argumentHint: '[toy off|fireworks|off]' })
    await reg($, { name: 'vegas', description: 'Vegas behind the chat, its sky and weather live from Las Vegas. Also: day, dusk, night or auto; weather clear, cloudy, overcast, rain, storm or live; sphere show, emoji or off; fireworks; off.', argumentHint: '[day|dusk|night|auto|weather storm|sphere emoji|fireworks|off]' })
    await loadHome($)
    await loadVegas($)
    await loadLake($)
    await loadFarm($)
    await loadPastry($)
    await loadPaper($)
    await loadReef($)
    await loadBoy($)
    await loadRemix($)
    await loadRain($)
    await loadAmp($)
    ampGround = PAINTS[await read($, amp)].ground
    await tickClock($)
    $.clock.every(5 * 60_000, () => void tickClock($))
    // The Claude-Boy tells the hour to the minute, and the temperature where you are; its Deck has a clock of its own.
    $.clock.every(20_000, async () => {
      if (await isBoyOn($)) await tickClock($)
    })
    $.clock.every(60_000, async () => {
      if (!(await isBoyOn($))) return
      await loadWeather($)
      if (await read($, isDeckOpen)) await update($, bakeRev, n => n + 1)
    })
    void readSky($)
    $.clock.every(15 * 60_000, () => void readSky($))
    $.clock.every(5 * 60_000, () => void setPhase($))
    // A theme picked for this project comes before ours, which is for every session.
    const kept = await chosen($)
    if (kept !== undefined && !(await read($, hasOther))) await putOn($, kept)
    try {
      const now = pack(await $.session.usage())
      await update($, usage, () => now)
      cacheUsage($, now)
    } catch {
      // no reading yet: the first session.measure fills it
    }
    const plugins = new Set((await $.command.list()).map(c => c.name))
    hasInbox = plugins.has('inbox')
    hasStadium = plugins.has('stadium')
    await paint($)
    // A pane already up from before a reload is opened again, so that its frame takes the theme's colour.
    if ((await $.ui.panes()).some(pane => pane.id === SLOT_PANE && pane.isShown)) await openPane($)
    await refreshSlots($)
    // The slot moves to the next category every few minutes, and rebuilds when the day changes.
    $.clock.every(ROTATE_MS, () => {
      void refreshSlots($).then(() => update($, slotIndex, i => i + 1))
    })
    // Connectors can come up a little after the session does, and the calendar changes through the day.
    $.clock.after(20000, () => refreshSlots($, true))
    $.clock.every(30 * 60000, () => void refreshSlots($, true))
    // The Sky page keeps its weather fresh while it is the page that shows.
    $.clock.every(5 * 60000, async () => {
      if ((await read($, isDeckOpen)) && (await read($, paneKind)) === 'sky') await loadWeather($)
    })
    // Which system this is, read once and without holding the start up.
    void onMac($)
    // The player follows the Music app while it can be seen, or while it has songs lined up. Only a Mac has one to
    // follow: anywhere else the look does nothing and starts nothing.
    // One look at a time, and one for all open threads together; the thread that plays a line of songs keeps its own time.
    let isLooking = false
    $.clock.every(4000, () => {
      if (isMac === false || isLooking) return
      isLooking = true
      void (async () => {
        // DECKAMP behind the chat follows the song even with the Deck closed.
        const isAmpOn = (await read($, themeNow)) === 'deckamp'
        // The Claude-Boy has a radio: it listens while that page is up, and with the knobs of the metal case on any page.
        const isRadioUp = (await read($, paneKind)) === 'radio'
        const isRadioOn = skinOf.id === 'claudeboy' && (isRadioUp || skinOf.key.endsWith('-case'))
        if (line === undefined && skinOf.id !== 'deckamp' && !isAmpOn && !isRadioOn) return
        const isPaneUp = (await $.ui.panes()).some(pane => pane.id === SLOT_PANE && pane.isShown)
        if (line === undefined && !isAmpOn && !isPaneUp) return
        // The ribbons behind the chat take the skin's colours, once the pane has read which one is on.
        if (skinsRead !== undefined) await skinsRead.then(() => tellPaint($)).catch(() => {})
        await loadSource($)
        await hearMusic($, readNow(), line === undefined)
        if (isPaneUp && (!isRadioOn || isRadioUp)) void hearNext($).catch(() => {})
        // the song's place moves on
        if (isRadioOn && isRadioUp && isPaneUp && song?.isPlaying === true) await update($, bakeRev, n => n + 1)
        // The next song starts as this one ends, not at the next look.
        const left = song === undefined || !song.isPlaying || song.length === 0 ? 99 : song.length - secondsIn(song, Date.now())
        if (line !== undefined && left < 5 && !isEnding) {
          isEnding = true
          $.clock.after(Math.max(0, left - 0.9) * 1000, async () => {
            isEnding = false
            const last = song?.id
            await hearMusic($, readNow())
            // It may have been paused, skipped or wound back since.
            if (song !== undefined && song.isPlaying && song.id === last && song.length - secondsIn(song, Date.now()) < 2) await stepLine($, 1)
          })
        }
      })().finally(() => {
        isLooking = false
      })
    })

    return started
  })

  // The page, with the theme's scene under it. The scene takes no height and comes first, so the page
  // starts at the top and is painted over it. An absolute Box is painted over the whole page instead: the desktop ignores `relative`.
  on('ui.render', { component: 'Pane', requestId: SLOT_PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const skin = 'Svg' in ui ? await loadSkin($, await read($, themeNow)) : undefined
    const page = await drawPage($, e, skin !== undefined)
    if (skin === undefined || !('Svg' in ui)) return page
    if (skinOf.id === 'claudeboy' && 'Client' in ui) {
      const { tabs, now, foot } = await boyFrame($)

      return boyPane(ui, await readBoy($), e.props.bodyColumns ?? 46, tabs, now, page, foot)
    }
    const { Box, Svg } = ui
    const head = skinOf.id === 'reef' ? await tankTopNow($) : skin.head

    return (
      <Box flexDirection="column" minHeight="100%" overflow="hidden" backgroundColor={skin.tint}>
        <Box flexDirection="column" height={0} flexShrink={0}>
          <Box flexShrink={0}>
            <Svg source={skin.art} alt="" />
          </Box>
        </Box>
        {head === undefined ? null : (
          <Box flexShrink={0}>
            <Svg source={head} alt={skinOf.id === 'patisserie' ? 'The Deck on a pastry shop’s plaque under a striped awning' : skinOf.id === 'paper' ? 'The Deck on a label of handmade paper, a pressed sprig in its corner' : skinOf.id === 'reef' ? 'A little aquarium on top of the Deck: tiny Claude in a diving helmet swims with the fish, and a friend on the hood feeds them' : skinOf.id === 'stadium' ? 'The Deck on a scoreboard between two banks of stadium lights' : isRemix(skinOf.id) ? `The Deck's header over ${LOOKS[skinOf.id].title}` : 'A terminal typing to itself over the code rain'} />
          </Box>
        )}
        <Box flexDirection="column" flexShrink={0}>
          {page}
        </Box>
      </Box>
    )
  })

  on('ui.message', async ($, e, next) => {
    if (e.requestId !== SLOT_PANE) return next(e)
    // a theme's picture on the Themes page
    if (e.element.startsWith('theme-pick-')) {
      void pickTheme($, e.element.slice('theme-pick-'.length))

      return {}
    }
    const at = e.data as { x?: number; y?: number } | null
    await pressPlayer($, e.element, at?.x ?? 0, at?.y ?? 0)

    return {}
  })

  on('theme.set', async ($, e, next) => {
    const scene = e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : ''
    // Theme Examples' fireworks would swap our scene for their own: over Vegas, Googie and the lake, ours play instead.
    if ((scene === 'fireworks-night' || scene.includes('--fireworks-')) && (await isShadedOn($))) {
      await fireworksShow($)

      return { value: { isDrawn: true, requestId: 'backdrop' } }
    }
    // Over the Pâtisserie they are a shower of sprinkles instead, and the clear that ends the show leaves the shop standing.
    if ((scene === 'fireworks-night' || scene.includes('--fireworks-')) && ((await isPastryOn($)) || (await isPaperOn($)) || (await isReefOn($)))) {
      keepUntil = Date.now() + 15_000
      if (await isPaperOn($)) await petals($)
      else if (await isReefOn($)) await feedReef($)
      else await sprinkle($)

      return { value: { isDrawn: true, requestId: 'backdrop' } }
    }
    await hear($, scene)

    return next(e)
  })
  // A fireworks show ends by clearing the theme, whichever mod set it: the chosen theme comes back after it.
  // A clear answered 'kept' (the end of a show caught over a theme, here or by another mod) cleared nothing: the look stands.
  on('theme.clear', async ($, e, next) => {
    if (Date.now() < keepUntil && ((await isPastryOn($)) || (await isPaperOn($)) || (await isReefOn($)))) {
      keepUntil = 0

      return { value: { isDrawn: true, requestId: 'kept' } }
    }
    const cleared = await next(e)
    if (cleared.value?.requestId === 'kept') return cleared
    await update($, themeNow, () => '')
    await update($, hasOther, () => false)
    const kept = await chosen($)
    if (kept !== undefined) await putOn($, kept)
    else if ((await $.ui.panes()).some(pane => pane.id === SLOT_PANE && pane.isShown)) await openPane($)

    return cleared
  })
  on('ui.close', async ($, e, next) => {
    if (e.id === SLOT_PANE) await update($, isDeckOpen, () => false)

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== PLUGIN || (e.surface !== 'desktop' && e.surface !== 'mobile')) return next(e)
    const { Shader, Svg } = $.ui.resolve(e)
    const layout = (await read($, isDeckOpen)) ? 'gaps' : 'edges'
    const fw = (await read($, party)) === 0 ? 0 : 1
    const deck = layout === 'gaps' ? 1 : 0
    // The Frozen Lake: its own hour or the clock's, its still painted by day or by night, the shader over it.
    if (e.props.scene === 'frozen') {
      const held = await read($, lakeAt)
      const at = held >= 0 ? held : await read($, clockAt)
      const isDay = at >= 7.5 && at < 16.5
      const still = isDay ? (deck === 1 ? FROZEN_DAYOPEN : FROZEN_DAYCLOSED) : LOOKS.frozen.sources[layout]
      const picture = <Svg isInteractive alt={LOOKS.frozen.alt} source={still} />
      if (Shader === undefined) return picture
      return (
        <Shader module="./frozen/scene.ts" values={{ deck, fw, day: Math.min(1, Math.max(0, at / 24)), toy: (await read($, toys)).lake ? 1 : 0 }}>
          {picture}
        </Shader>
      )
    }
    // Googie's signs come alive: bloom, flicker, the wet road, cars, rain, sparks where you tap, its own fireworks.
    if (e.props.scene === 'googie' && Shader !== undefined) {
      return (
        <Shader module="./googie/scene.ts" values={{ deck, fw, day: Math.min(1, Math.max(0, sunHour(await read($, clockAt), await read($, sky), ...GOOGIE_SUN) / 24)), toy: (await read($, toys)).googie ? 1 : 0, vac: 0.5, wet: (await read($, sky))?.wet ?? 0 }}>
          <Svg isInteractive alt={LOOKS.googie.alt} source={LOOKS.googie.sources[layout]} />
        </Shader>
      )
    }
    // Code Rain: drops of changing code, the glow, a ripple where you tap, fireworks made of code; in its colour.
    if (e.props.scene === 'code-rain') {
      const r = await read($, rain)
      const picture = <Svg isInteractive alt={LOOKS['code-rain'].alt} source={rainStill(r.ink)} />
      if (Shader === undefined) return picture
      return (
        <Shader module="./code-rain/scene.ts" values={{ deck, fw, toy: r.toy ? 1 : 0, hue: INKS.indexOf(r.ink), pace: PACE[r.pace], cw: WIDTHS[r.width][0], ch: WIDTHS[r.width][1] }}>
          {picture}
        </Shader>
      )
    }
    // The remixes: Aurora and Ember Hearth are drawn whole each time the session changes its mood; Semicolony and the
    // Original Sea Sparkle play the Theme Examples shader over their still, the Remix Sea Sparkle is drawn whole.
    if (isRemix(e.props.scene)) {
      const name = e.props.scene
      const showing = await read($, party)
      const mood = { busy: (await read($, busy)) > 0, waiting: (await read($, pastryWait)) > 0, trouble: (await read($, pastryTrouble)) > 0, party: showing, now: Date.now() }
      if (name === 'semi' || (name === 'sparkle' && (await read($, sparkleStyle)) === 'soft')) {
        const c = name === 'semi' ? await read($, semiColor) : await read($, sparkleColor)
        const still = <Svg isInteractive alt={LOOKS[name].alt} source={name === 'semi' ? colonyStill(c) : sparkleStill(c)} />
        if (Shader === undefined) return still
        return name === 'semi'
          ? <Shader module="./colony/scene.ts" values={colonyKnobs(c, mood.busy, showing)}>{still}</Shader>
          : <Shader module="./sparkle/scene.ts" values={sparkleKnobs(c, mood.busy, showing)}>{still}</Shader>
      }
      const drawn = name === 'sparkle'
        ? sparkleScene({ color: await read($, sparkleColor), ...mood })
        : name === 'hearth'
          ? ((await read($, emberStyle)) === 'soft' ? emberSoft : emberScene)({ color: await read($, emberColor), ...mood })
          : ((await read($, auroraStyle)) === 'soft' ? auroraSoft : auroraScene)({ color: await read($, auroraColor), ...mood })
      return <Svg isInteractive alt={drawn.alt} source={drawn.svg} />
    }
    // Pâtisserie: the shop window, answering the session; its sprinkles show only while they last.
    // Pressed Paper: the sheet in its ink, answering the session.
    if (e.props.scene === 'paper') {
      const p = await read($, paperPrefs)
      const now = Date.now()
      const at = await read($, paperParty)
      const sheet = paperSheet({ ink: p.ink, shade: p.shade, busy: (await read($, busy)) > 0, waiting: (await read($, pastryWait)) > 0, trouble: (await read($, pastryTrouble)) > 0, party: at > 0 && now - at < PETALS_MS, still: p.motion === 'still', now, partyAt: at })
      return <Svg isInteractive alt={sheet.alt} source={sheet.svg} />
    }
    if (e.props.scene === 'patisserie') {
      const p = await read($, pastryPrefs)
      const now = Date.now()
      const shop = shopWindow({
        hour: pastryHour(p, now),
        fall: p.fall,
        busy: (await read($, busy)) > 0,
        waitingSince: await read($, pastryWait),
        trouble: (await read($, pastryTrouble)) > 0,
        party: isSprinkling(await read($, pastryParty), now),
        now,
      })
      return <Svg isInteractive alt={shop.alt} source={shop.svg} />
    }
    // Reef Tank: the fish steer themselves on the GPU over the painted reef; where no shader plays, the reef at rest.
    if (e.props.scene === 'reef' && Shader !== undefined) {
      await read($, clockAt) // read so the light moves on with the clock
      const p = await read($, reefPrefs)
      const knobs = {
        busy: (await read($, busy)) > 0 ? 1 : 0,
        wait: (await read($, pastryWait)) > 0 ? 1 : 0,
        trouble: (await read($, pastryTrouble)) > 0 ? 1 : 0,
        feed: isFeedingAt(await read($, reefFed), Date.now()) ? 1 : 0,
        helpers: await read($, reefHelpers),
        day: Math.min(1, Math.max(0, reefHour(p) / 24)),
        tap: p.tap ? 1 : 0,
      }
      return (
        <Shader module="./reef/scene.ts" values={knobs}>
          <Svg isInteractive alt={LOOKS.reef.alt} source={LOOKS.reef.sources.edges} />
        </Shader>
      )
    }
    // Claude-Boy: the glass, the valley, the pulse and the two dials; where no shader plays, the glass at rest.
    if (e.props.scene === 'claudeboy') {
      const p = await read($, boyPrefs)
      const still = <Svg isInteractive alt={LOOKS.claudeboy.alt} source={boyStill(p)} />
      if (Shader === undefined) return still
      const outside = await read($, boyOutside)
      const knobs = phosphorKnobs({
        style: p.style, isDeckOpen: deck === 1, busy: (await read($, busy)) > 0, waiting: (await read($, pastryWait)) > 0, trouble: (await read($, pastryTrouble)) > 0,
        isWin: fw === 1 || isWonNow(await read($, won)), at: await read($, clockAt), temp: outside?.temp ?? null, isMetric: outside?.isMetric === true,
      })
      return (
        <Shader module="./claudeboy/scene.ts" values={knobs}>
          {still}
        </Shader>
      )
    }
    // Cutline: the riders duel on the GPU over the empty arena; where no shader plays, the arena's own two-rider loop.
    if (e.props.scene === 'cutline' && Shader !== undefined) {
      return (
        <Shader module="./cutline/scene.ts" values={{ deck, fw, toy: (await read($, toys)).line ? 1 : 0, busy: await read($, busy) }}>
          <Svg isInteractive alt={LOOKS.cutline.alt} source={CUTLINE_STILL} />
        </Shader>
      )
    }
    // The Ant Farm: the colony digs on the GPU over its still, faster while Claude works; the sky follows the clock and the
    // weather in Las Vegas.
    if (e.props.scene === 'antfarm' && Shader !== undefined) {
      const colony = await colonyOf($)
      const held = await read($, farmHour)
      const liveSky = await read($, sky)
      const at = held >= 0 ? held : sunHour(await read($, clockAt), liveSky, ...ANTFARM_SUN)
      return (
        <Shader module="./antfarm/scene.ts" values={{ deck, fw, toy: (await read($, toys)).farm ? 1 : 0, busy: await read($, busy), age: colony.age, colony: colony.seed, day: Math.min(1, Math.max(0, at / 24)), wx: weatherLadder(liveSky) }}>
          <Svg isInteractive alt={LOOKS.antfarm.alt} source={LOOKS.antfarm.sources[layout]} />
        </Shader>
      )
    }
    // Vegas lives on the GPU where the app plays shaders: the sky for the hour, the lights, the Sphere and the fireworks.
    if (e.props.scene === 'vegas' && Shader !== undefined) {
      const held = HOLD_AT[await read($, vegasHour)]
      const liveSky = await read($, sky)
      const at = held ?? sunHour(await read($, clockAt), liveSky, ...VEGAS_SUN)
      const shows = await read($, sphere)
      return (
        <Shader module="./vegas/scene.ts" values={{ deck, fw, day: Math.min(1, Math.max(0, at / 24)), toy: shows === 'off' ? 0 : shows === 'emoji' ? 1 : 0.5, cloud: liveSky?.cloud ?? 0, wet: liveSky?.wet ?? 0, wind: liveSky?.wind ?? 0.2, storm: liveSky?.storm ?? 0 }}>
          <Svg isInteractive alt={LOOKS.vegas.alt} source={LOOKS.vegas.sources[layout]} />
        </Shader>
      )
    }
    // DECKAMP: ribbons of light that drift with the song. A win and /fireworks are one show, played by the ribbons themselves;
    // where no shader plays, the still stands and the player and the band tell of the win.
    if (e.props.scene === 'deckamp') {
      const still = <Svg isInteractive alt={LOOKS.deckamp.alt} source={ribbonScene(await ribbonPaint($))} />
      const prize = await read($, won)
      if (Shader === undefined) return still
      return (
        <Shader module="./ribbons/scene.ts" values={ribbonKnobs(songOf(await read($, playing)), isWonNow(prize))}>
          {still}
        </Shader>
      )
    }
    const look = isName(e.props.scene) ? LOOKS[e.props.scene] : undefined

    return look === undefined ? next(e) : <Svg isInteractive alt={look.alt} source={look.sources[layout]} />
  })

  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)

    return { sections: [...composed.sections, RULE] }
  })

  on('command.run', { command: 'claudeboy' }, ($, e) => quick($, run_claudeboy($, e), 'claudeboy', e.args))
  on('command.run', { command: 'deckamp' }, ($, e) => quick($, run_deckamp($, e), 'deckamp', e.args))
  on('command.run', { command: 'code-rain' }, ($, e) => quick($, run_code_rain($, e), 'code-rain', e.args))
  on('command.run', { command: 'frozen' }, ($, e) => quick($, run_frozen($, e), 'frozen', e.args))
  on('command.run', { command: 'antfarm' }, ($, e) => quick($, run_antfarm($, e), 'antfarm', e.args))
  // The colony works while Claude does.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await update($, busy, () => 1)
      // the shop: the cloche goes down and any wobble stops
      turnAt = Date.now()
      waitToken += 1
      failToken += 1
      await update($, pastryWait, () => 0)
      await update($, pastryTrouble, () => 0)
    } else if (!reefAtWork.has(e.agentId)) {
      reefAtWork.add(e.agentId)
      await update($, reefHelpers, () => Math.min(reefAtWork.size, 4))
    }
    return next(e)
  })
  // A tool that fails and stays failed for TROUBLE_MS sets the shop's top macaron wobbling; one that works stops it.
  on('tool.call', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && done.deny === undefined) {
      if (done.isError === true) {
        const token = (failToken += 1)
        $.clock.after(TROUBLE_MS, async () => {
          if (token === failToken) await update($, pastryTrouble, () => 1)
        })
      } else {
        failToken += 1
        if ((await read($, pastryTrouble)) > 0) await update($, pastryTrouble, () => 0)
      }
    }
    return done
  })
  on('command.run', { command: 'patisserie' }, ($, e) => quick($, run_patisserie($, e), 'patisserie', e.args))
  on('command.run', { command: 'paper' }, ($, e) => quick($, run_paper($, e), 'paper', e.args))
  on('command.run', { command: 'reef' }, ($, e) => quick($, run_reef($, e), 'reef', e.args))
  on('command.run', { command: 'cutline' }, ($, e) => quick($, run_cutline($, e), 'cutline', e.args))
  on('command.run', { command: 'googie' }, ($, e) => quick($, run_googie($, e), 'googie', e.args))
  on('command.run', { command: 'vegas' }, ($, e) => quick($, run_vegas($, e), 'vegas', e.args))
  on('command.run', { command: 'aurora' }, ($, e) => quick($, run_remix($, 'borealis', e), 'aurora', e.args))
  on('command.run', { command: 'ember' }, ($, e) => quick($, run_remix($, 'hearth', e), 'ember', e.args))
  on('command.run', { command: 'semicolony' }, ($, e) => quick($, run_remix($, 'semi', e), 'semicolony', e.args))
  on('command.run', { command: 'sparkle' }, ($, e) => quick($, run_remix($, 'sparkle', e), 'sparkle', e.args))
  // /fireworks: the theme's own win show. Theme Examples has a /fireworks too; where it holds the name, ours plays on our
  // themes and passes the rest on to it.
  on('command.run', { command: 'fireworks' }, async ($, e, next) => {
    if ((await chosen($)) !== undefined && !(await read($, hasOther))) {
      const ours = await quick($, run_fireworks($, e), 'fireworks', e.args)
      if (ours !== undefined) return ours
    }
    try {
      return await next(e)
    } catch {
      return { text: 'Fireworks play on the Deck\'s themes. Put one on from the Themes page.' }
    }
  })
  on('command.run', { command: 'jackpot' }, async ($, e) => ({
    text: (await celebrate($, e.args)) ? 'Jackpot!' : 'The jackpot show is for DECKAMP and the Claude-Boy. Type /deckamp or /claudeboy first.',
  }))
  // A newer pick for the project stands.
  on('command.run', { command: 'custom-theme' }, ($, e, next) => {
    isClearDue = false

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      await update($, busy, () => 0)
      // the shop: the cloche lifts for WAIT_MS, and a long turn ends in sprinkles
      failToken += 1
      await update($, pastryTrouble, () => 0)
      if (!e.isAborted) {
        const token = (waitToken += 1)
        await update($, pastryWait, () => Date.now())
        $.clock.after(WAIT_MS, async () => {
          if (token === waitToken) await update($, pastryWait, () => 0)
        })
        if (turnAt > 0 && Date.now() - turnAt >= LONG_TURN_MS && (await isPastryOn($))) await sprinkle($)
        if (turnAt > 0 && Date.now() - turnAt >= LONG_TURN_MS && (await isPaperOn($))) await petals($)
        if (turnAt > 0 && Date.now() - turnAt >= LONG_TURN_MS && (await isReefOn($))) await feedReef($)
      }
    } else if (reefAtWork.delete(e.agentId)) {
      await update($, reefHelpers, () => Math.min(reefAtWork.size, 4))
    }
    const won = e.agentId === undefined && !e.isAborted ? WON.exec(e.answer) : null
    if (!isClearDue && won === null) return done
    const known = new Set((await $.command.list()).map((command: { name: string }) => command.name))
    if (isClearDue) {
      isClearDue = false
      if (known.has('custom-theme')) await $.command.run({ command: 'custom-theme', args: 'off' })
    }
    if (won !== null && !(await celebrate($, won[1] ?? ''))) {
      if (await isShadedOn($)) await fireworksShow($)
      else if (await isPastryOn($)) await sprinkle($)
      else if (await isPaperOn($)) await petals($)
      else if (await isReefOn($)) await feedReef($)
      else if (known.has('fireworks')) await $.command.run({ command: 'fireworks', args: '' })
    }

    return done
  })

  on('session.measure', async ($, e, next) => {
    const now = pack(e)
    await update($, usage, () => now)
    cacheUsage($, now)
    await paint($)

    return next(e)
  })

  on('command.run', { command: 'deck' }, async ($, e) => {
    const city = /^home\b\s*(.*)$/i.exec(e.args.trim())
    if (city !== null) return { text: await setHome($, city[1] ?? '') }
    if (e.args.trim().toLowerCase() === 'diag') return run_diag($)
    const want = e.args.trim().toLowerCase() || 'daily'
    // /deck daily opens the pane; /deck next moves the slot to the next category; /deck shuffle picks different
    // items for today (this session only); /deck refresh rebuilds everything (re-reads the calendar file).
    if (want === 'daily' || want === 'next' || want === 'shuffle' || want === 'refresh') {
      if (want === 'shuffle') dayShift += 1
      await refreshSlots($, want === 'shuffle' || want === 'refresh')
      if (want === 'next') await update($, slotIndex, i => i + 1)
      if (want === 'daily') await openPane($)
      const list = await read($, slots)
      const s = list.length === 0 ? undefined : list[(((await read($, slotIndex)) % list.length) + list.length) % list.length]

      return { text: s === undefined ? 'Nothing could be loaded.' : `${s.label}: ${short(s.short, 120)}\n(${list.map(x => x.label).join(', ')})` }
    }
    const picked = VIEWS.find(v => v === want)
    if (picked === undefined) return { text: 'Use /deck, or /deck home, refresh, shuffle, next, strip, line, both, off or diag.' }
    await update($, view, () => picked)
    await paint($)

    return { text: `Deck: ${picked}. ${footer(await read($, usage)) ?? 'No limit reading yet; it fills in after the next reply.'}` }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const v = await read($, view)
    const u = await read($, usage)
    const hasContent = u !== null && (u.limits.length > 0 || u.contextPercent !== undefined)
    if (e.props.hasSurvey || (v !== 'both' && v !== 'strip') || !hasContent || u === null) return next(e)

    const { Box, Button, Markdown, Text } = $.ui.resolve(e)
    const now = await $.clock.now()
    const showing = await read($, themeNow)
    const isLight = THEMES.find(one => one.id === showing)?.window === 'light'
    const list = await read($, slots)
    const pick = list.length === 0 ? undefined : list[(((await read($, slotIndex)) % list.length) + list.length) % list.length]
    // Inbox: opens the Inbox plugin's pane; the count is what needs you (reply, to do, or not yet sorted).
    const need = hasInbox ? (await read($, inboxItems)).filter(i => i.label === 'needs-reply' || i.label === 'needs-action' || i.label === 'unsorted').length : 0
    const inboxButton = hasInbox ? (
      <Box flexShrink={0}>
        <Button key="inbox-open" label={need > 0 ? `✉ ${need}` : '✉'} onPress={() => void $.command.run({ command: 'inbox', args: '' })} />
      </Box>
    ) : null
    // Only the weekly window has a pace: "today 15% left" in green, "today 0% left" in amber, "5% over pace" in red.
    const paceText = (l: DeckLimit, at: number) => {
      const p = l.kind === 'seven_day' ? pace(l.percentUsed, l.resetsAt, at) : null
      if (p === null) return null

      return (
        <Text key={`${l.kind}-pace`} size="caption" color={ink(p.left < 0 ? RED : p.left <= 3 ? AMBER : GREEN, isLight)} bold>
          {p.left < 0 ? `${-p.left}% over pace` : `today ${p.left}% left`}
        </Text>
      )
    }
    const limit = (l: DeckLimit) => (
      <Box key={l.kind} gap={1} flexShrink={0}>
        <Text size="caption" color={ink(MUTED, isLight)}>
          {label(l.kind)}
        </Text>
        <Box gap={0} flexShrink={0}>
          {/* The water mark: a blue pipe after today's dot, the end of today's share. The dots stay circles.
              Red left of the pipe only = under the mark; red reaching the pipe = today's share used; red right of it = over. */}
          {dots(l.percentUsed, l.kind === 'seven_day' ? 7 : DOTS).flatMap((d, i) => {
            const isToday = l.kind === 'seven_day' && (pace(l.percentUsed, l.resetsAt, now)?.day ?? 0) === i + 1
            const dot = (
              <Text key={`${l.kind}-${i}`} size="caption" color={ink(d.color, isLight)}>
                {d.glyph}
              </Text>
            )

            return isToday
              ? [
                  dot,
                  <Text key={`${l.kind}-mark`} size="caption" color={ink(MARK, isLight)} bold>
                    {MARK_GLYPH}
                  </Text>,
                ]
              : [dot]
          })}
        </Box>
        <Text size="caption" color={ink(tone(l.percentUsed), isLight)} bold tabular>
          {Math.max(0, 100 - Math.round(l.percentUsed))}%
        </Text>
        <Text size="caption" {...(isLight ? { color: ink(MUTED, true) } : { dimColor: true })}>
          {resets(l.resetsAt, now).trim() === '' ? '' : `[${resets(l.resetsAt, now).trim()}]`}
        </Text>
        {paceText(l, now)}
      </Box>
    )

    return (
      <Box flexDirection="row" flexWrap="nowrap" columnGap={2} alignItems="center" justifyContent="flex-start" overflow="hidden">
        {pick === undefined ? null : (
          // page the rotation is on. The rotating title itself is no longer shown in the row.
          // The desktop draws a Button in its own style and drops the label's colour, so the title is a markdown
          // link instead: the app draws links in its link colour, and the press comes back here, not to a browser.
          <Box flexShrink={0}>
            <Button
              key="daily-open"
              label="On Deck"
              variant="primary"
              onPress={() => {
                void update($, paneKind, () => pick.kind)
                void openPane($)
              }}
            />
          </Box>
        )}
        {inboxButton}
        {[...u.limits].sort((a, b) => rank(a.kind) - rank(b.kind)).map(limit)}
        {u.contextPercent === undefined ? null : (
          <Box gap={1} flexShrink={0}>
            <Text size="caption" color={ink(MUTED, isLight)}>
              ctx
            </Text>
            <Text size="caption" color={ink(tone(u.contextPercent), isLight)} bold tabular>
              {Math.round(u.contextPercent)}%
            </Text>
          </Box>
        )}
      </Box>
    )
  })
}
