import { calm } from './calm'
import { laid } from './skinned-menu'
import {
  DW, METAL, PHOSPHORS, backArt, dimOf, footArt, headArt, keyArt, mix, statusArt, titleArt,
} from './boy-art'
import type { FootNow, HitArea, Phosphor, BoyColor, BoyStyle, BoyTab, Slice, StatusNow } from './boy-art'
import { dayArt, daysList, dialArt, fieldArt, hoursStrip, keysArt, linesArt, listArt, listTitle, moonStrip, quoteArt, skyArt, timeArt, valleyArt, wordArt } from './boy-pages'
import type { ListRow, RadioNow, StatusLine } from './boy-pages'
import { dayName, hm, weekSays } from './stage'
import { isGrave } from './scenes'
import type { Moon } from './scenes'
import { OLD_MS, details, hourName, kindOf, nextDays, nextHours, shown, tonight, wordOf } from './weather'
import type { Weather } from './weather'
import type { DeckSlot } from '../types'

// The Deck in the Claude-Boy theme: one wrist instrument, its frame, its tabs and every page on its glass. The
// drawings are in boy-art.ts and boy-pages.ts. What a page knows and what its buttons do is the Deck's own, as in any theme.

export type Boy = { color: BoyColor; style: BoyStyle; p: Phosphor }
const PREFS = { plugin: 'on-deck', key: 'boyPrefs' } as const
/** The phosphor and the frame picked in the theme's settings; green glass where nothing is. */
export async function readBoy($: any): Promise<Boy> {
  const { color, style } = ((await $.state.get(PREFS)).value ?? {}) as { color?: unknown; style?: unknown }
  const picked: BoyColor = typeof color === 'string' && color in PHOSPHORS ? (color as BoyColor) : 'green'

  return { color: picked, style: style === 'case' ? 'case' : 'glass', p: PHOSPHORS[picked] }
}
export const boyKey = ({ color, style }: Boy): string => `claudeboy-${color}-${style}`
export const boyTint = ({ p, style }: Boy): string => (style === 'case' ? METAL.low : p.deep)

// ---- the Deck's shared elements, seen through the phosphor: for the pages the other themes have too
const parse = (c: string): [number, number, number] => {
  const long = c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1, 7)

  return [0, 2, 4].map(i => parseInt(long.slice(i, i + 2), 16)) as [number, number, number]
}
const isWarm = (c: string): boolean => { const [r, g, b] = parse(c); return r >= g && r > 190 && r - b > 105 }
const lightOf = (c: string): number => { const [r, g, b] = parse(c); return (r * 0.35 + g * 0.5 + b * 0.15) / 255 }
const wordsIn = (p: Phosphor, c: unknown, isBold: boolean): string => {
  if (c === 'warning' || c === 'error') return p.lamp
  if (c === 'inverseText') return p.ground
  if (typeof c !== 'string' || !/^#[0-9a-f]{3,8}$/i.test(c)) return isBold ? p.bright : p.words
  if (isWarm(c)) return p.lamp
  const v = lightOf(c)

  return v > 0.78 ? (isBold ? p.bright : p.words) : v > 0.66 ? mix(p.mid, p.ink, 0.6) : p.ink
}
const shades = new Map<string, string>()
/** A colour picture as the phosphor shows it: each colour by how light it is. A photo in it stays as it is. */
const tinted = (p: Phosphor, source: string): string => {
  if (source.includes('data-boy')) return source
  const key = `${p.ink}${source}`
  const had = shades.get(key)
  if (had !== undefined) return had
  const steps: readonly (readonly [number, string])[] = [[0, p.deep], [0.14, p.ground], [0.3, p.lit], [0.46, p.line], [0.62, p.mid], [0.8, p.ink], [1, p.bright]]
  const shade = (c: string): string => {
    const v = lightOf(c)
    const i = Math.max(1, steps.findIndex(([at]) => v <= at))
    const [a, b] = [steps[i - 1] ?? steps[0]!, steps[i] ?? steps[steps.length - 1]!]

    return mix(a[1], b[1], (v - a[0]) / (b[0] - a[0]))
  }
  // hsl(200 60% 45%) or hsl(200, 60%, 45%): its lightness says enough
  const out = source
    .replace(/hsl\(\s*[\d.]+(?:deg)?[\s,]+[\d.]+%[\s,]+([\d.]+)%[^)]*\)/g, (_, light: string) => shade(mix('#000000', '#ffffff', Number(light) / 100)))
    .replace(/(url\(|href=")?#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (all: string, before: string | undefined, c: string) => (before === undefined ? shade(`#${c}`) : all))
    .replace(/(fill|stroke|stop-color)="(white|black)"/g, (_, what: string, c: string) => `${what}="${c === 'white' ? p.bright : p.deep}"`)
    .replace(/font-family="[^"]*"/g, 'font-family="Menlo, monospace"')
    .replace(/font-size="([\d.]+)"/g, (_, size: string) => `font-size="${Math.round(Number(size) * 8.6) / 10}"`) // Menlo's letters are wider
  if (shades.size >= 60) shades.delete(shades.keys().next().value ?? '')
  shades.set(key, out)

  return out
}
export const boyUi = (raw: any, p: Phosphor): any => {
  const { Text, Box, Svg, Button } = raw
  const faded = dimOf(p)

  return {
    ...raw,
    Text: ({ children, ...props }: any) => <Text {...props} mono dimColor={undefined} color={props.dimColor === true ? faded : wordsIn(p, props.color, props.bold === true)}>{children}</Text>,
    Svg: (props: any) => <Svg {...props} source={tinted(p, props.source)} />,
    // a page's own root brings the margin of a bare pane; here the frame has made it
    Box: ({ children, minHeight, ...props }: any) => (
      <Box
        {...props}
        {...(minHeight === undefined ? {} : minHeight === '100%' ? { paddingTop: 0.25 } : { minHeight })}
        {...(typeof props.backgroundColor !== 'string' ? {} : { backgroundColor: props.backgroundColor === CLEAR ? CLEAR : `${p.ground}8c` })}
        {...(props.borderStyle === undefined ? {} : { borderColor: typeof props.borderColor === 'string' && /^#/.test(props.borderColor) && isWarm(props.borderColor) ? p.lamp : p.line })}
        {...(props.hover?.backgroundColor === undefined ? {} : { hover: { ...props.hover, backgroundColor: `${p.ink}2b` } })}
      >
        {children}
      </Box>
    ),
    Button: ({ children, ...props }: any) => {
      if (props.plain === true || typeof props.label !== 'string') return <Button {...props}>{children}</Button>
      const key = keyArt(p, props.label.toUpperCase().slice(0, 46), false)

      return <Button {...props} plain><Box><Svg source={key.source} width={key.w} height={key.h} alt={props.label} /></Box></Button>
    },
  }
}
/**
 * A piece another mod drew for the Deck (the Inbox, a theme's settings), in the phosphor. Its words, its order and what its
 * buttons do are left as that mod made them: only colours, letters and the look of a button change.
 */
export const repaint = (p: Phosphor, node: any): any => {
  if (Array.isArray(node)) return node.map(one => repaint(p, one))
  if (node === null || typeof node !== 'object' || typeof node.type !== 'string') return node
  const props = node.props ?? {}
  const kids = node.children === undefined ? {} : { children: node.children.map((one: any) => repaint(p, one)) }
  if (node.type === 'Text') {
    const isPill = typeof props.backgroundColor === 'string'
    const isLoud = isPill && ['warning', 'error', 'permission'].includes(props.backgroundColor)
    const { dimColor, ...rest } = props
    const color = isPill ? (isLoud ? p.ground : p.words) : dimColor === true ? dimOf(p) : wordsIn(p, props.color, props.bold === true || props.weight === 'bold')

    return { ...node, props: { ...rest, mono: true, color, ...(isPill ? { backgroundColor: isLoud ? p.lamp : p.lit } : {}) }, ...kids }
  }
  if (node.type === 'Svg') return { ...node, props: { ...props, source: tinted(p, props.source) } }
  if (node.type === 'Box') {
    const isLoud = typeof props.backgroundColor === 'string' && props.backgroundColor.startsWith('rgba(255, 176')

    return { ...node, props: { ...props, ...(props.backgroundColor === undefined ? {} : { backgroundColor: `${p.ground}8c` }), ...(props.borderStyle === undefined ? {} : { borderStyle: 'single', borderColor: isLoud ? p.lamp : p.line }) }, ...kids }
  }
  if (node.type === 'Button' && props.plain !== true && (node.children ?? []).length === 0) {
    const { dimColor: _, variant, ...rest } = props
    const key = keyArt(p, String(props.label).toUpperCase().slice(0, 46), variant === 'primary')

    return { ...node, props: { ...rest, plain: true }, children: [{ type: 'Box', props: {}, children: [{ type: 'Svg', props: { source: key.source, width: key.w, height: key.h, alt: String(props.label) } }] }] }
  }

  return { ...node, ...kids }
}
/** What stands where another theme's page would lay its own colour over the scene: nothing. */
export const CLEAR = '#00000000'

// ---- the frame: the tall picture under the page, the head on top of it, the foot below
const drawn = new Map<string, Slice>()
const kept = (key: string, make: () => Slice): Slice => {
  const had = drawn.get(key)
  if (had !== undefined) return had
  const made = make()
  if (drawn.size > 12) drawn.clear()
  drawn.set(key, made)

  return made
}
export const boyBack = (boy: Boy): string => kept(boyKey(boy), () => backArt(boy.p, boy.style)).source
export const BOY_COLUMNS = 62 // wider than this, the instrument stands in the middle of the pane
export const boyPane = (raw: any, boy: Boy, columns: number, tabs: readonly BoyTab[], now: string, page: any, foot: FootNow): any => {
  const { Box, Svg } = raw
  const ui = boyUi(raw, boy.p)
  const head = headArt(boy.p, boy.style, tabs, now, hm(new Date()).toUpperCase())
  const low = footArt(boy.p, boy.style, foot)

  return (
    <Box flexDirection="column" alignItems="center" minHeight="100%" overflow="hidden" backgroundColor={boyTint(boy)}>
      <Box flexDirection="column" flexGrow={1} flexShrink={0} width={columns > BOY_COLUMNS ? BOY_COLUMNS : '100%'} overflow="hidden">
        <Box flexDirection="column" height={0} flexShrink={0}>
          <Box flexShrink={0}><Svg source={boyBack(boy)} alt="" /></Box>
        </Box>
        {laid(ui, head.source, head.alt, head.height, head.areas, DW)}
        <Box flexDirection="column" flexShrink={0}>{page}</Box>
        <Box flexGrow={1} />
        <Box flexShrink={0} flexDirection="column"><Svg source={low.source} alt={footSays(foot)} /></Box>
      </Box>
    </Box>
  )
}
const footSays = (f: FootNow): string => `${f.isWorking ? 'Claude is at work' : 'Claude is at rest'}${f.waiting > 0 ? `, ${f.waiting} waiting on you` : ''}${f.isFault ? ', something needs a look' : ''}`

// ---- the pieces of a page
const wide = (ui: any, key: string, slice: Slice, alt: string): any => <ui.Box key={key} flexDirection="column" flexShrink={0}><ui.Svg source={calm(slice.source)} alt={alt} /></ui.Box>
const pressed = (ui: any, key: string, slice: Slice & { areas: HitArea[] }, alt: string): any => <ui.Box key={key} flexDirection="column" flexShrink={0}>{laid(ui, slice.source, alt, slice.height, slice.areas, DW)}</ui.Box>
/** Words and buttons, as wide as what is drawn on the glass. */
export const inset = (ui: any, key: string, ...kids: any[]): any => (
  <ui.Box key={key} flexDirection="row" justifyContent="center" flexShrink={0}>
    <ui.Box flexDirection="column" width="84%" rowGap={0.75}>{kids}</ui.Box>
  </ui.Box>
)
export const stack = (ui: any, ...kids: any[]): any => <ui.Box flexDirection="column" rowGap={0.5}>{kids}</ui.Box>
const say = (ui: any, key: string, text: string, more: Record<string, unknown> = {}): any => <ui.Text key={key} size="footnote" {...more}>{text}</ui.Text>
const note = (ui: any, key: string, text: string): any => <ui.Text key={key} size="caption" dimColor>{text}</ui.Text>
const key = (ui: any, p: Phosphor, id: string, name: string, isFull: boolean, onPress: () => void, label = name): any => {
  const art = keyArt(p, name.toUpperCase(), isFull)

  return <ui.Button key={id} plain label={label} onPress={onPress}><ui.Box><ui.Svg source={art.source} width={art.w} height={art.h} alt={label} /></ui.Box></ui.Button>
}
const heading = (ui: any, p: Phosphor, id: string, text: string, more = ''): any => wide(ui, id, titleArt(p, text, more), more === '' ? text : `${text}, ${more}`)

// ---- STATUS
export const boyStatus = (ui: any, p: Phosphor, now: StatusNow): any =>
  wide(ui, 'p-status', statusArt(p, now), [
    now.week === null ? '' : `Week: ${Math.round(now.week.left)}% left`, now.hours === null ? '' : `5 hours: ${Math.round(now.hours.left)}% left`, now.today === null ? '' : `Today: ${Math.round(now.today.left)}% ${now.today.isOver ? 'over' : 'left'}`,
    now.full === null ? '' : `Context: ${Math.round(now.full)}% full`, now.helpers === 0 ? 'No helpers at work' : `${now.helpers} helper${now.helpers === 1 ? '' : 's'} at work`, now.line, now.warn,
  ].filter(x => x !== '').join('. '))
/** Under the gauges: what each page has to say today. */
export const boyLines = (ui: any, p: Phosphor, rows: readonly StatusLine[]): any => pressed(ui, 'p-lines', linesArt(p, rows), rows.map(one => `${one.name}: ${one.text}`).join('; '))

// ---- RADIO
export type RadioView = { now: RadioNow; tab: string; rows: readonly ListRow[]; row: string; onSearch: (words: string) => void }
export const boyRadio = (ui: any, p: Phosphor, v: RadioView): any => {
  const [first, ...rest] = v.rows
  const isListed = v.tab === 'songs' && first !== undefined && (first.id.startsWith('open-') || first.id === 'go-none')
  const rows = isListed ? rest : v.rows
  const heads: Record<string, string> = { songs: 'Now playing', lists: 'Playlists', search: 'Search' }
  const playing = v.now.id === '' ? 'Nothing is playing' : `${v.now.isPlaying ? 'Playing' : 'Paused'}: ${v.now.name}, ${v.now.artist}`

  return (
    <ui.Box flexDirection="column">
      {wide(ui, 'p-dial', dialArt(p, v.now), playing)}
      {pressed(ui, 'p-keys', keysArt(p, v.now), 'Back, play or pause, next; the place in the song; loudness, shuffle, and Music or Spotify')}
      {isListed ? pressed(ui, 'p-list', listTitle(p, first), first.name) : heading(ui, p, 'p-list', heads[v.tab] ?? 'Songs')}
      {v.tab !== 'search' || ui.Input === undefined ? null : (
        <ui.Box key="p-field" flexDirection="column" flexShrink={0}>
          <ui.Svg source={fieldArt(p).source} alt="Search" />
          <ui.Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="row" alignItems="center" justifyContent="center">
            <ui.Input key="music-search" placeholder="Song, artist or album" submitLabel="search" onSubmit={v.onSearch} />
          </ui.Box>
        </ui.Box>
      )}
      {rows.length === 0 ? null : pressed(ui, 'p-rows', listArt(p, rows, v.row), rows.map(one => `${one.id === v.row ? 'Now: ' : ''}${one.name}`).join(', '))}
    </ui.Box>
  )
}

// ---- DATA: Sky
export const boySky = (ui: any, p: Phosphor, m: Moon, sun: { rise: Date; set: Date } | null, place: string, w: Weather | null, isAsking: boolean, now: Date, onRefresh: () => void, ask: any): any => {
  const t = now.getTime()
  const live = w === null || t - w.at > OLD_MS ? null : w
  const isFull = m.toFull <= m.toNew
  const days = isFull ? m.toFull : m.toNew
  const mins = sun === null ? 0 : Math.round((sun.set.getTime() - sun.rise.getTime()) / 60000)
  const alerts = (live?.alerts ?? []).filter((a, i, all) => (a.until === '' || !(new Date(a.until).getTime() < t)) && all.findIndex(x => x.event === a.event) === i)
  const deg = (f: number): number => shown(f, w?.isMetric)
  const hours = live === null ? [] : [{ name: 'Now', kind: kindOf(live.code, live.gust), isDay: live.isDay, temp: deg(live.temp), rain: 0 }, ...nextHours(live, t).map(h => ({ name: hourName(h.at), kind: kindOf(h.code), isDay: h.isDay, temp: deg(h.temp), rain: h.rain }))]
  const ahead = live === null ? [] : nextDays(live, t)
  const refresh = key(ui, p, 'sky-refresh', 'Refresh', false, onRefresh)

  return stack(
    ui,
    live === null
      ? place === '' ? inset(ui, 's-none', say(ui, 't', 'Type your city or ZIP code for its weather, sunrise and sunset.'), ask) : inset(ui, 's-none', say(ui, 't', w === null ? (isAsking ? `Asking for the weather in ${place}.` : 'The weather did not answer.') : `The weather has not answered since ${hm(new Date(w.at))}, ${dayName(new Date(w.at), now)}.`), w === null && isAsking ? null : refresh)
      : wide(ui, 's-now', skyArt(p, {
          place, temp: deg(live.temp), word: wordOf(live.code, live.isDay, live.gust), feels: deg(live.feels), detail: details(live, t).split(/ *· */).filter(x => !x.startsWith('UV')).join(' · '), kind: kindOf(live.code, live.gust), isDay: live.isDay, phase: m.phase, rise: sun === null ? '' : hm(sun.rise).slice(0, -3), set: sun === null ? '' : hm(sun.set).slice(0, -3),
          sun: sun === null || t < sun.rise.getTime() || t > sun.set.getTime() ? null : (t - sun.rise.getTime()) / (sun.set.getTime() - sun.rise.getTime()), isWarm: live.feels >= 98,
        }), `${place}: ${deg(live.temp)}°, ${wordOf(live.code, live.isDay, live.gust)}, feels like ${deg(live.feels)}°. ${details(live, t)}`),
    ...alerts.map(a => inset(ui, `s-alert-${a.event}`, (
      <ui.Box key="a" flexDirection="column" borderStyle="round" borderColor={p.lamp} paddingX={1} paddingY={0.75} rowGap={0.35}>
        <ui.Text bold color="warning">{a.event.toUpperCase()}</ui.Text>
        {a.until === '' || Number.isNaN(new Date(a.until).getTime()) ? null : say(ui, 'u', `In effect until ${dayName(new Date(a.until), now)}, ${hm(new Date(a.until))}.`)}
        <ui.Link key="sky-alert" href="https://www.weather.gov/alerts" label="National Weather Service" />
      </ui.Box>
    ))),
    live === null ? null : heading(ui, p, 's-h1', 'Next hours', 'every 2 hours'),
    live === null ? null : wide(ui, 's-hours', hoursStrip(p, hours), hours.map(h => `${h.name} ${Math.round(h.temp)}°`).join(', ')),
    live === null ? null : heading(ui, p, 's-h2', 'Coming days', 'low / high'),
    live === null ? null : wide(ui, 's-days', daysList(p, ahead.map((d, i) => ({ name: i === 0 ? 'Now' : new Date(`${d.date}T12:00`).toLocaleDateString('en-US', { weekday: 'long' }), kind: kindOf(d.code), hi: deg(d.hi), lo: deg(d.lo), rain: d.rain }))), ahead.map(d => `${d.date}: ${deg(d.lo)}° to ${deg(d.hi)}°, ${wordOf(d.code, true).toLowerCase()}`).join('; ')),
    heading(ui, p, 's-h3', 'Tonight'),
    wide(ui, 's-moon', moonStrip(p, m.name, m.lit, m.phase, days === 0 ? `${isFull ? 'full' : 'new'} moon tonight` : `${isFull ? 'full' : 'new'} moon in ${days} day${days === 1 ? '' : 's'}`, sun === null ? '' : `${Math.floor(mins / 60)} h ${mins % 60} min of daylight`), `${m.name}, ${m.lit}% lit`),
    live === null
      ? inset(ui, 's-foot', note(ui, 'f', place === '' ? 'The moon is worked out from the date.' : `Moon and sun are worked out for ${place}, good to a couple of minutes.`))
      : inset(ui, 's-foot', tonight(live, t) === '' ? null : say(ui, 'c', tonight(live, t)), note(ui, 'f', `As of ${hm(new Date(live.at))}, from Open-Meteo${live.alerts === undefined ? '.' : live.alerts === null ? '. The National Weather Service did not answer, so warnings are not checked.' : ' and the National Weather Service.'}`), refresh),
    place === '' ? null : inset(ui, 's-place', ask),
  )
}

// ---- DATA: This Day
export const boyDay = (ui: any, p: Phosphor, events: NonNullable<DeckSlot['events']>, now: Date): any => {
  const [lead, ...rest] = events
  if (lead === undefined) return null
  const read = (id: string, url: string | undefined): any => (url === undefined || url === '' ? null : <ui.Link key={id} href={url} label="Read" />)

  return stack(
    ui,
    wide(ui, 'd-time', timeArt(p, lead.year, lead.place ?? '', now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase(), events.map(ev => ev.year), isGrave(lead.text), now.getFullYear()), `On this day in ${lead.year}`),
    inset(ui, 'd-lead', say(ui, 't', lead.text, { bold: true }), read('otd-0', lead.url)),
    rest.length === 0 ? null : heading(ui, p, 'd-h', 'Also on this day', String(rest.length)),
    rest.length === 0 ? null : inset(
      ui, 'd-rest',
      ...rest.map((ev, i) => (
        <ui.Box key={`d-${i}`} flexDirection="row" columnGap={1}>
          <ui.Box width={5} flexShrink={0}><ui.Text bold>{String(ev.year)}</ui.Text></ui.Box>
          <ui.Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>{say(ui, 't', ev.text, { maxLines: 4 })}{read(`otd-${i + 1}`, ev.url)}</ui.Box>
        </ui.Box>
      )),
      note(ui, 'from', 'From Wikipedia'),
    ),
  )
}

// ---- DATA: Word, and Quote
export const boyWord = (ui: any, p: Phosphor, s: DeckSlot, w: NonNullable<DeckSlot['entry']>): any =>
  stack(
    ui,
    wide(ui, 'w-word', wordArt(p, w.word, w.part), `Word of the day: ${w.word}, ${w.part}`),
    inset(ui, 'w-means', say(ui, 't', w.meaning, { bold: true })),
    heading(ui, p, 'w-h1', 'In use'),
    inset(ui, 'w-use', say(ui, 't', w.use)),
    heading(ui, p, 'w-h2', 'Origin'),
    inset(ui, 'w-from', say(ui, 't', w.origin), ...s.links.map((l, i) => <ui.Link key={`word-${i}`} href={l.url} label="Look it up on Wiktionary" />)),
  )
export const boyQuote = (ui: any, p: Phosphor, q: NonNullable<DeckSlot['quote']>, onNext: () => void): any =>
  stack(ui, wide(ui, 'q-air', quoteArt(p, q.text, q.who, q.source), `“${q.text}” ${q.who}, ${q.source}`), inset(ui, 'q-next', <ui.Box key="row" flexDirection="row">{key(ui, p, 'quote-next', 'Next voice', true, onNext)}</ui.Box>))

// ---- DATA: Calendar
export const boyCalendar = (ui: any, p: Phosphor, agenda: NonNullable<DeckSlot['agenda']>, now: Date): any => {
  // the list is read once a morning, so what has passed since then is left out here
  const ahead = agenda.events.filter(ev => new Date(ev.end ?? ev.start).getTime() > now.getTime() && new Date(ev.start).getTime() > now.getTime() - 15 * 60000)
  const isAllDay = (ev: { start: string; end?: string }): boolean => /T00:00/.test(ev.start) && (ev.end === undefined || new Date(ev.end).getTime() - new Date(ev.start).getTime() >= 20 * 3600000)
  const time = (ev: { start: string; end?: string }): string => (isAllDay(ev) ? 'all day' : hm(new Date(ev.start)))
  const hourOf = (d: Date): number => d.getHours() + d.getMinutes() / 60
  const next = ahead[0]
  const start = next === undefined ? now : new Date(next.start)
  const end = next?.end === undefined ? null : new Date(next.end)
  const mins = Math.round((start.getTime() - now.getTime()) / 60000)
  const wait = next === undefined || isAllDay(next) ? '' : mins <= 0 ? 'now' : mins < 60 ? `in ${mins} min` : mins < 24 * 60 ? `in ${Math.floor(mins / 60)} h ${mins % 60} min` : ''
  const days = [...new Set(ahead.map(ev => new Date(ev.start).toDateString()))]

  return stack(
    ui,
    wide(ui, 'c-day', dayArt(p, next === undefined ? null : { name: next.title, when: dayName(start, now), time: time(next), from: isAllDay(next) ? null : hourOf(start), to: isAllDay(next) || end === null || end.toDateString() !== start.toDateString() ? null : hourOf(end) }, wait, hourOf(now), now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '').toUpperCase()), next === undefined ? 'Nothing booked' : `Next: ${dayName(start, now)}, ${time(next)}, ${next.title}`),
    inset(ui, 'c-week', say(ui, 't', `${weekSays(ahead, now)}`)),
    ...days.flatMap(day => {
      const list = ahead.filter(ev => new Date(ev.start).toDateString() === day)

      return [
        heading(ui, p, `c-h-${day}`, new Date(day).toLocaleDateString('en-US', { weekday: 'long' }), new Date(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
        inset(ui, `c-l-${day}`, ...list.map((ev, i) => (
          <ui.Box key={`c-${i}`} flexDirection="row" columnGap={1}>
            <ui.Box width={9} flexShrink={0}><ui.Text size="footnote" bold color={p.ink}>{time(ev)}</ui.Text></ui.Box>
            <ui.Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>{say(ui, 't', ev.title, { maxLines: 2 })}{ev.where === undefined ? null : note(ui, 'w', ev.where)}</ui.Box>
          </ui.Box>
        ))),
      ]
    }),
    inset(ui, 'c-read', note(ui, 'r', `From your Google Calendar, read at ${agenda.written.replace(/(am|pm)/, ' $1')}`)),
  )
}

// ---- LOOK: Scene
export const boyScene = (ui: any, p: Phosphor): any => wide(ui, 'l-scene', valleyArt(p), 'The valley at night')

