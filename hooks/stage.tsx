import { calm } from './calm'
import { daysArt, hoursArt, isGrave } from './scenes'
import { setsOf } from './sets'
import type { Kit } from './kits'
import type { Art, Moon } from './scenes'
import type { DeckSlot } from '../types'
import { OLD_MS, details, hourName, kindOf, nextDays, nextHours, shown, tonight, weatherSays, wordOf } from './weather'
import type { Weather } from './weather'

// The pages under the menu, staged: a scene with little Claude and a friend on top, and what the page has to say in cards of
// its own colour below it. The scenes are in scenes.ts. DECKAMP's are played in a club, in the colours of the skin that is on (club.ts).

export type StageKind = DeckSlot['kind'] | 'themes'
type Tone = { ground: string; card: string; edge: string; head: string }
export const TONES: Record<StageKind, Tone> = {
  onthisday: { ground: '#231821', card: '#33232f', edge: '#6b4a5a', head: '#ffcf87' },
  word: { ground: '#171935', card: '#23264a', edge: '#444a86', head: '#b9bdff' },
  inspiration: { ground: '#25121a', card: '#3a1a22', edge: '#7a3846', head: '#ffcf87' },
  calendar: { ground: '#122728', card: '#1d3b3d', edge: '#3f7472', head: '#9fd6bf' },
  sky: { ground: '#121634', card: '#1b2146', edge: '#3a4274', head: '#ffe9b0' },
  themes: { ground: '#241728', card: '#38243d', edge: '#6d4a74', head: '#ffb3dc' },
}
/** `kit` is what the theme is made of (kits.ts): with one, the pages are staged in the theme's own style. */
export type Look = { isThemed: boolean; isLight: boolean; kit?: Kit | undefined }

/** The pieces every page is made of. On a theme the cards are clear, so its scene shows behind them, as on Work. */
export const props = (ui: any, look: Look, kind: StageKind) => {
  const { Box, Text, Svg, Button } = ui
  const { isThemed, isLight, kit } = look
  const tone = TONES[kind]
  const INK = kit?.tone.ink ?? (isLight ? '#2a2620' : '#f1eee8')
  const DIM = kit?.tone.dim ?? (isLight ? '#6a6258' : '#b9b2ab')
  const HEAD = kit?.tone.head ?? (isLight ? '#5a4a3a' : tone.head)
  const card = (key: string, ...kids: any[]): any => (
    <Box key={key} flexDirection="column" borderStyle="round" borderColor={kit?.tone.edge ?? (isThemed && isLight ? '#ddd3c2' : tone.edge)} backgroundColor={kit?.tone.card ?? (isThemed ? (isLight ? '#ffffffb8' : '#141414a6') : tone.card)} paddingX={1.5} paddingY={1} rowGap={1}>
      {kids}
    </Box>
  )
  const head = (title: string, note = '', color = HEAD): any => (
    <Box key={`h-${title}`} flexDirection="row" justifyContent="space-between" alignItems="center" columnGap={1}>
      <Text bold color={color} maxLines={2}>{title}</Text>
      {note === '' ? null : <Text size="caption" color={DIM}>{note}</Text>}
    </Box>
  )
  const say = (key: string, text: string, more: Record<string, unknown> = {}): any => <Text key={key} color={INK} {...more}>{text}</Text>
  const note = (key: string, text: string, color = DIM): any => <Text key={key} size="caption" color={color}>{text}</Text>
  const art = (key: string, a: Art, alt: string): any => <Svg key={key} source={calm(a.source)} alt={alt} width={340} height={a.height} />
  // the desktop draws a button in its own style, so a picture that takes a press is a plain one with the picture in it
  const press = (key: string, label: string, source: string, width: number, height: number, onPress: () => void): any => (
    <Button key={key} plain label={label} onPress={onPress}><Box><Svg source={calm(source)} alt={label} width={width} height={height} /></Box></Button>
  )

  return { INK, DIM, HEAD, card, head, say, note, art, press }
}
export const hm = (d: Date): string => `${d.getHours() % 12 === 0 ? 12 : d.getHours() % 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`
const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString()
export const dayName = (d: Date, now: Date): string => {
  const next = new Date(now)
  next.setDate(now.getDate() + 1)

  return sameDay(d, now) ? 'today' : sameDay(d, next) ? 'tomorrow' : d.getTime() - now.getTime() < 6 * 86400000 ? d.toLocaleDateString('en-US', { weekday: 'long' }) : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

// ---- This Day
export const drawDay = (ui: any, look: Look, events: NonNullable<DeckSlot['events']>, now: Date): any[] => {
  const { Box, Text, Link } = ui
  const { card, head, say, note, art } = props(ui, look, 'onthisday')
  const [lead, ...rest] = events
  if (lead === undefined) return []
  const gold = look.isLight ? '#8f5a00' : '#e0b25a'
  const read = (key: string, url: string | undefined): any => (url === undefined || url === '' ? null : <Link key={key} href={url} label="Read" />)

  return [
    art('d-scene', setsOf(look.kit).timeScene(lead.year, lead.place ?? '', now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase(), isGrave(lead.text)), `On this day in ${lead.year}: ${lead.text}`),
    card('d-lead', say('t', lead.text, { bold: true }), read('otd-0', lead.url)),
    rest.length === 0 ? null : card(
      'd-rest',
      head('Also on this day'),
      ...rest.map((ev, i) => (
        <Box key={`d-${i}`} flexDirection="row" columnGap={1}>
          <Box width={5} flexShrink={0}><Text bold color={gold}>{String(ev.year)}</Text></Box>
          <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
            {say('t', ev.text, { maxLines: 3 })}
            {read(`otd-${i + 1}`, ev.url)}
          </Box>
        </Box>
      )),
      note('from', 'From Wikipedia'),
    ),
  ]
}

// ---- Word
export const drawWord = (ui: any, look: Look, s: DeckSlot, w: NonNullable<DeckSlot['entry']>): any[] => {
  const { Link } = ui
  const { card, head, say, art } = props(ui, look, 'word')

  return [
    art('w-scene', setsOf(look.kit).wordScene(w.word, w.part), `Word of the day: ${s.short}`),
    card('w-means', say('t', w.meaning, { bold: true })),
    card('w-use', head('In use'), say('t', w.use)),
    card('w-from', head('Origin'), say('t', w.origin), ...s.links.map((l, i) => <Link key={`word-${i}`} href={l.url} label="Look it up on Wiktionary" />)),
  ]
}

// ---- Quote
export const drawQuote = (ui: any, look: Look, q: NonNullable<DeckSlot['quote']>, onNext: () => void): any[] => {
  const { Box, Button } = ui
  const { card, say, art } = props(ui, look, 'inspiration')

  return [
    art('q-scene', setsOf(look.kit).micScene(q.text, q.who, q.source), `“${q.text}” ${q.who}, ${q.source}`),
    card(
      'q-next',
      <Box key="row" flexDirection="row" justifyContent="space-between" alignItems="center" columnGap={1}>
        {say('t', 'Tonight at the open mic', { bold: true })}
        <Button key="quote-next" label="Next act" onPress={onNext} />
      </Box>,
    ),
  ]
}

// ---- Calendar
type Agenda = NonNullable<DeckSlot['agenda']>
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const many = (name: string, count: number): string => (count === 1 ? name.toLowerCase() : `${name.toLowerCase()}${/(ch|sh|s|x)$/i.test(name) ? 'es' : 's'}`)
/** The days ahead in one plain sentence. */
export const weekSays = (events: Agenda['events'], now: Date): string => {
  if (events.length === 0) return 'Nothing on the calendar.'
  const names = [...new Set(events.map(ev => ev.title))]
  const count = COUNT[events.length] ?? String(events.length)
  const last = new Date(events[events.length - 1]?.start ?? '')
  const isWeek = last.getTime() - now.getTime() < 7 * 86400000 && last.getDay() >= now.getDay()
  if (names.length === 1 && (names[0] ?? '').length <= 16) return `${count} ${many(names[0] ?? '', events.length)} and nothing else ${isWeek ? 'this week' : 'on the list'}.`

  return `${count} thing${events.length === 1 ? '' : 's'} ${isWeek ? 'this week' : 'coming up'}.`
}
export const drawCalendar = (ui: any, look: Look, agenda: Agenda, now: Date): any[] => {
  const { Box, Text, Svg } = ui
  const { card, head, say, note, art, DIM } = props(ui, look, 'calendar')
  // what has passed since the list was read is left out here
  const ahead = agenda.events.filter(ev => new Date(ev.end ?? ev.start).getTime() > now.getTime() && new Date(ev.start).getTime() > now.getTime() - 15 * 60000)
  const next = ahead[0]
  const at = next === undefined ? now : new Date(next.start)
  const isAllDay = (ev: { start: string; end?: string }): boolean => /T00:00/.test(ev.start) && (ev.end === undefined || new Date(ev.end).getTime() - new Date(ev.start).getTime() >= 20 * 3600000)
  const time = (ev: { start: string; end?: string }): string => (isAllDay(ev) ? 'all day' : hm(new Date(ev.start)))
  const days = [...new Set(ahead.map(ev => new Date(ev.start).toDateString()))]
  const leaves = days.slice(0, 3).map(day => {
    const on = ahead.filter(ev => new Date(ev.start).toDateString() === day)
    const d = new Date(day)

    return { d, first: on[0], more: on.length - 1 }
  })
  const isTold = days.length <= 3 && ahead.length === days.length && ahead.every(ev => ev.title.length <= 15 && ev.where === undefined)

  return [
    art('c-scene', setsOf(look.kit).dinerScene(next === undefined ? null : { name: next.title, when: dayName(at, now), time: time(next), hour: isAllDay(next) ? 9 : at.getHours(), minute: at.getMinutes() }), next === undefined ? 'Calendar: nothing booked' : `Calendar: next, ${dayName(at, now)} at ${time(next)}, ${next.title}`),
    leaves.length === 0 ? null : (
      <Box key="c-days" flexDirection="row" justifyContent={leaves.length === 3 ? 'space-between' : 'center'} columnGap={leaves.length === 3 ? 0 : 1.5}>
        {leaves.map(({ d, first, more }) => <Svg key={d.toDateString()} source={setsOf(look.kit).dayLeaf(d.toLocaleDateString('en-US', { weekday: 'long' }), String(d.getDate()), first === undefined ? '' : time(first), first?.title ?? '', more)} alt={`${d.toDateString()}: ${first?.title ?? ''}${more > 0 ? ` and ${more} more` : ''}`} width={106} height={104} />)}
      </Box>
    ),
    card('c-week', say('t', ahead.length === 0 ? 'The next two weeks are clear.' : weekSays(ahead, now)), note('read', `From your Google Calendar, read at ${agenda.written.replace(/(am|pm)/, ' $1')}`)),
    isTold ? null : card(
      'c-list',
      head('Coming up', String(ahead.length)),
      ...ahead.map((ev, i) => {
        const d = new Date(ev.start)
        const isNew = i === 0 || new Date(ahead[i - 1]?.start ?? '').toDateString() !== d.toDateString()
        const mins = ev.end === undefined || isAllDay(ev) ? 0 : Math.round((new Date(ev.end).getTime() - d.getTime()) / 60000)

        return (
          <Box key={`c-${i}`} flexDirection="column" rowGap={0.25}>
            {isNew ? note('day', d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })) : null}
            <Box flexDirection="row" columnGap={1}>
              <Box width={8} flexShrink={0}><Text color={DIM}>{time(ev)}</Text></Box>
              <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
                {say('t', ev.title, { maxLines: 2 })}
                {ev.where === undefined && mins === 0 ? null : note('w', [mins === 0 ? '' : mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h${mins % 60 === 0 ? '' : ` ${mins % 60} min`}`, ev.where ?? ''].filter(x => x !== '').join('  ·  '))}
              </Box>
            </Box>
          </Box>
        )
      }),
    ),
  ]
}

// ---- Sky: the weather now and to come, then the night's sky
/** The weather in words: for a screen reader, and for the page that keeps its older drawing. */
export const weatherLine = (w: Weather, now: number): string => {
  const day = nextDays(w, now)[0]

  return `${shown(w.temp, w.isMetric)}° and ${wordOf(w.code, w.isDay, w.gust).toLowerCase()}, feels like ${shown(w.feels, w.isMetric)}°${day === undefined ? '' : `. Today ${shown(day.lo, w.isMetric)}° to ${shown(day.hi, w.isMetric)}°`}`
}
const untilOf = (until: string, now: Date): string => {
  const d = new Date(until)

  return until === '' || Number.isNaN(d.getTime()) ? '' : `until ${sameDay(d, now) ? '' : `${dayName(d, now)}, `}${hm(d)}`
}
export const drawSky = (ui: any, look: Look, m: Moon, sun: { rise: Date; set: Date } | null, place: string, w: Weather | null, isAsking: boolean, now: Date, onRefresh: () => void, ask: any): any[] => {
  const { Box, Text, Link, Markdown } = ui
  const isUnset = place === ''
  const { card, head, say, note, art } = props(ui, look, 'sky')
  const mins = sun === null ? 0 : Math.round((sun.set.getTime() - sun.rise.getTime()) / 60000)
  const isFull = m.toFull <= m.toNew
  const days = isFull ? m.toFull : m.toNew
  const t = now.getTime()
  const isOld = w !== null && t - w.at > OLD_MS
  const live = w === null || isOld ? null : w
  const amber = look.isLight ? '#8f5a00' : '#ffcf6b'
  const alerts = (live?.alerts ?? []).filter((a, i, all) => (a.until === '' || !(new Date(a.until).getTime() < t)) && all.findIndex(x => x.event === a.event) === i)
  const refresh = <Markdown key="sky-refresh" text="[Refresh](https://deck.local/sky/refresh)" onLinkPress={onRefresh} />
  const readAt = w === null ? '' : hm(new Date(w.at))

  return [
    ...(live === null
      ? [isUnset ? card('s-none', say('t', 'Type your city or ZIP code for its weather, sunrise and sunset.'), ask) : card('s-none', say('t', w === null ? (isAsking ? `Asking for the weather in ${place}.` : 'The weather did not answer.') : `The weather has not answered since ${sameDay(new Date(w.at), now) ? '' : `${new Date(w.at).toLocaleDateString('en-US', { weekday: 'long' })}, `}${readAt}.`), w === null && isAsking ? null : refresh)]
      : [
          art('s-now', setsOf(look.kit).weatherScene({ isMetric: live.isMetric, temp: live.temp, feels: live.feels, word: wordOf(live.code, live.isDay, live.gust), kind: kindOf(live.code, live.gust), isDay: live.isDay, says: weatherSays(kindOf(live.code, live.gust), live.feels, live.isDay, alerts.length > 0), phase: m.phase, place: `${place} now` }), `Weather in ${place}: ${weatherLine(live, t)}`),
          ...alerts.map(a => (
            <Box key={`s-alert-${a.event}`} flexDirection="column" borderStyle="round" borderColor={amber} backgroundColor={look.isLight ? '#fff1d0' : '#4a3410'} paddingX={1.5} paddingY={1} rowGap={0.5}>
              <Text bold color={amber}>{a.event}</Text>
              {untilOf(a.until, now) === '' ? null : say('u', `In effect ${untilOf(a.until, now)}.`)}
              <Link key="sky-alert" href="https://www.weather.gov/alerts" label="National Weather Service" />
            </Box>
          )),
          card(
            's-hours',
            head('Next hours'),
            art314(ui, hoursArt([{ name: 'Now', kind: kindOf(live.code, live.gust), isDay: live.isDay, temp: live.temp, rain: 0 }, ...nextHours(live, t).map(h => ({ name: hourName(h.at), kind: kindOf(h.code), isDay: h.isDay, temp: h.temp, rain: h.rain }))], look.isLight, live.isMetric), nextHours(live, t).map(h => `${hourName(h.at)} ${shown(h.temp, live.isMetric)}° ${wordOf(h.code, h.isDay).toLowerCase()}`).join(', ')),
            note('d', details(live, t)),
          ),
          card(
            's-days',
            head('Coming days'),
            art314(ui, daysArt(nextDays(live, t).map((d, i) => ({ name: i === 0 ? 'Today' : new Date(`${d.date}T12:00`).toLocaleDateString('en-US', { weekday: 'long' }), kind: kindOf(d.code), hi: d.hi, lo: d.lo, rain: d.rain })), look.isLight, live.isMetric), nextDays(live, t).map(d => `${d.date}: ${shown(d.lo, live.isMetric)}° to ${shown(d.hi, live.isMetric)}°, ${wordOf(d.code, true).toLowerCase()}`).join('; ')),
          ),
        ]),
    art('s-scene', setsOf(look.kit).roofScene(m), `Sky tonight${isUnset ? '' : ` in ${place}`}: ${m.name}, ${m.lit}% lit`),
    card('s-moon', head(`${m.name.charAt(0).toUpperCase()}${m.name.slice(1)}`, `${m.lit}% lit`), live === null || tonight(live, t) === '' ? null : say('c', tonight(live, t)), note('n', days === 0 ? `${isFull ? 'Full' : 'New'} moon tonight` : `${isFull ? 'Full' : 'New'} moon in ${days} day${days === 1 ? '' : 's'}`)),
    sun === null ? null : art('s-sun', setsOf(look.kit).sunScene(hm(sun.rise), hm(sun.set), `${Math.floor(mins / 60)} h ${mins % 60} min of daylight`), `Sunrise ${hm(sun.rise)}, sunset ${hm(sun.set)}`),
    isUnset ? note('s-foot', 'The moon is worked out from the date.') : live === null ? note('s-foot', `Moon and sun are worked out for ${place}, good to a couple of minutes.`) : (
      <Box key="s-foot" flexDirection="column" rowGap={0.5}>
        {note('f', `Weather as of ${readAt}, from Open-Meteo${live.alerts === undefined ? '' : live.alerts === null ? '. The National Weather Service did not answer, so warnings are not checked' : ' and the National Weather Service'}. Moon and sun are worked out for ${place}.`)}
        {refresh}
      </Box>
    ),
    isUnset ? null : card('s-place', ask),
  ]
}
const art314 = (ui: any, a: Art, alt: string): any => {
  const { Svg } = ui

  return <Svg key="strip" source={a.source} alt={alt} width={314} height={a.height} />
}

// ---- Themes
export const drawGallery = (ui: any, look: Look, v: { canvas: string; name: string; wall: string; turn: number; ours: any[]; count: number; settings: any; error: string; more: any[]; deck: any[] }): any[] => {
  const { Text } = ui
  const { card, head, note, art } = props(ui, look, 'themes')

  return [
    art('t-scene', setsOf(look.kit).galleryScene(v.canvas, v.wall, v.turn), 'The gallery'),
    v.name === '' ? null : card('t-now', head('On the easel', v.name), v.settings),
    v.error === '' ? null : <Text key="t-err" color="warning">{v.error}</Text>,
    card('t-wall', head('On the wall', `${v.count} themes`), ...v.ours),
    card('t-more', ...v.more),
    card('t-deck', head('The Deck'), ...v.deck),
    note('t-foot', 'A theme goes on once Claude is done with its turn.'),
  ]
}
/** One framed theme: the picture takes a press too. `hit` is the clear press area, where the surface has one. */
export const themeFrame = (ui: any, t: { id: string; title: string; thumb: string }, isOn: boolean, hit: any, label: any, kit?: Kit): any => {
  const { Box, Svg } = ui

  return (
    <Box key={`theme-${t.id}`} flexDirection="column" alignItems="center" rowGap={0.25}>
      <Box flexDirection="column" flexShrink={0}>
        <Svg source={setsOf(kit).framed(t.thumb, isOn)} alt={t.title} width={150} height={106} />
        {hit}
      </Box>
      {label}
    </Box>
  )
}
