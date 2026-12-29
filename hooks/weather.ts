// The weather for the Sky page: the forecast is Open-Meteo's, for the place the person typed, and in the United States the
// warnings are the National Weather Service's. Both are free and need no key. Figures are kept in Fahrenheit and miles an
// hour, and shown in the units of the place.

export type Kind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm' | 'windy'
export type Hour = { at: string; temp: number; code: number; rain: number; cloud: number; isDay: boolean }
export type Day = { date: string; code: number; hi: number; lo: number; rain: number; uv: number }
export type Alert = { event: string; until: string; headline: string }
export type Weather = { at: number; offset: number; temp: number; feels: number; code: number; isDay: boolean; humid: number; wind: number; gust: number; hours: Hour[]; days: Day[]; alerts?: Alert[] | null; isMetric: boolean }

export const FRESH_MS = 15 * 60000
export const OLD_MS = 3 * 3600000 // past this a reading is no longer "now", and the page says so

export const weatherUrl = (lat: number, lon: number): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&forecast_days=5` +
  '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day' +
  '&hourly=temperature_2m,weather_code,precipitation_probability,cloud_cover,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max'
export const alertsUrl = (lat: number, lon: number): string => `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`
/** The warnings in an answer of the National Weather Service; null when it is not one, so that "none" is never a guess. */
export const readAlerts = (out: string): Alert[] | null => {
  try {
    const list = JSON.parse(out).features

    return Array.isArray(list)
      ? list.map((f: any) => f?.properties ?? {}).filter((p: any) => (p.status ?? 'Actual') === 'Actual' && typeof p.event === 'string' && p.event !== '').slice(0, 4).map((p: any) => ({ event: p.event, until: String(p.ends ?? p.expires ?? ''), headline: String(p.headline ?? '') }))
      : null
  } catch {
    return null
  }
}
/** A temperature as the page shows it. */
export const shown = (f: number, isMetric = false): number => Math.round(isMetric ? ((f - 32) * 5) / 9 : f) || 0

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : NaN)
/** A reading as the page uses it, or null when the answer is not one. */
export const readWeather = (out: string, at: number, isMetric = false, alerts?: Alert[] | null): Weather | null => {
  try {
    const w = JSON.parse(out)
    const c = w.current
    const hours: Hour[] = w.hourly.time.map((time: string, i: number) => ({ at: time, temp: num(w.hourly.temperature_2m[i]), code: num(w.hourly.weather_code[i]), rain: num(w.hourly.precipitation_probability?.[i]) || 0, cloud: num(w.hourly.cloud_cover?.[i]) || 0, isDay: w.hourly.is_day?.[i] === 1 })).filter((h: Hour) => !Number.isNaN(h.temp) && !Number.isNaN(h.code))
    const days: Day[] = w.daily.time.map((date: string, i: number) => ({ date, code: num(w.daily.weather_code[i]), hi: num(w.daily.temperature_2m_max[i]), lo: num(w.daily.temperature_2m_min[i]), rain: num(w.daily.precipitation_probability_max?.[i]) || 0, uv: num(w.daily.uv_index_max?.[i]) || 0 })).filter((d: Day) => !Number.isNaN(d.hi) && !Number.isNaN(d.lo) && !Number.isNaN(d.code))
    const one: Weather = {
      at, isMetric, offset: num(w.utc_offset_seconds) || 0, temp: num(c.temperature_2m), feels: num(c.apparent_temperature), code: num(c.weather_code), isDay: c.is_day === 1,
      humid: num(c.relative_humidity_2m), wind: num(c.wind_speed_10m), gust: num(c.wind_gusts_10m), hours, days,
      ...(alerts === undefined ? {} : { alerts }),
    }

    return [one.at, one.temp, one.feels, one.code].some(Number.isNaN) ? null : one
  } catch {
    return null
  }
}

/** The codes are the World Meteorological Organization's. */
export const kindOf = (code: number, gust = 0): Kind =>
  code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : code >= 51 ? 'rain' : code === 45 || code === 48 ? 'fog' : gust >= 35 ? 'windy' : code === 3 ? 'cloudy' : code === 2 ? 'partly' : 'clear'
const WORDS: Record<number, string> = { 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Freezing fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Icy drizzle', 57: 'Icy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Light showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Storm with hail', 99: 'Storm with hail' }
export const wordOf = (code: number, isDay: boolean, gust = 0): string => (kindOf(code, gust) === 'windy' ? 'Windy' : code === 0 ? (isDay ? 'Sunny' : 'Clear') : code === 1 ? (isDay ? 'Mostly sunny' : 'Mostly clear') : (WORDS[code] ?? 'Mixed'))

/** The hour it is in the city, as the forecast writes it, wherever this computer is. */
export const cityHour = (w: Weather, now: number): string => new Date(now + w.offset * 1000).toISOString().slice(0, 13)
export const hourName = (at: string): string => {
  const h = Number(at.slice(11, 13))

  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`
}
/** Every second hour from the next one on. */
export const nextHours = (w: Weather, now: number, count = 5): Hour[] => w.hours.filter(h => h.at.slice(0, 13) > cityHour(w, now)).filter((_, i) => i % 2 === 1).slice(0, count)
export const nextDays = (w: Weather, now: number): Day[] => w.days.filter(d => d.date >= cityHour(w, now).slice(0, 10))
/** What the clouds do to the view, from 8 in the evening to midnight, or from now on when it is later. */
export const tonight = (w: Weather, now: number): string => {
  const here = cityHour(w, now)
  const from = here.slice(11) < '05' ? here : here.slice(11) < '20' ? `${here.slice(0, 10)}T20` : here
  const list = w.hours.filter(h => h.at.slice(0, 13) >= from).slice(0, 4)
  if (list.length === 0) return ''
  const cloud = list.reduce((sum, h) => sum + h.cloud, 0) / list.length

  return list.some(h => ['rain', 'snow', 'storm'].includes(kindOf(h.code))) ? 'Wet tonight, so stay in and look tomorrow.' : cloud <= 25 ? 'Clear tonight, a good night to look up.' : cloud <= 65 ? 'Some clouds tonight.' : 'Cloudy tonight, so the moon may stay hidden.'
}
/** One line of figures under the hours. */
export const details = (w: Weather, now: number): string => {
  const uv = nextDays(w, now)[0]?.uv ?? 0
  const speed = (v: number): number => Math.round(w.isMetric ? v * 1.609 : v)

  return [Number.isNaN(w.wind) ? '' : `Wind ${speed(w.wind)} ${w.isMetric ? 'km/h' : 'mph'}${w.gust >= 15 && w.gust > w.wind + 5 ? `, gusts ${speed(w.gust)}` : ''}`, Number.isNaN(w.humid) ? '' : `Humidity ${Math.round(w.humid)}%`, w.isDay && uv >= 1 ? `UV up to ${Math.round(uv)}` : ''].filter(x => x !== '').join('  ·  ')
}
/** What the two of them say about it; nothing while a warning is out. */
export const weatherSays = (kind: Kind, feels: number, isDay: boolean, hasAlert: boolean): string => {
  if (hasAlert || feels >= 110) return ''
  const wet: Partial<Record<Kind, string>> = { storm: 'Back inside!', rain: 'Umbrella up!', snow: 'Snow! Look!', windy: 'Hold my hat!', fog: 'Where did it all go?' }

  return wet[kind] ?? (feels >= 98 ? 'Shade. Now.' : feels >= 84 ? (isDay ? 'Pool weather!' : 'Still warm out.') : feels <= 45 ? 'Brrr! Coat on.' : kind === 'cloudy' ? (isDay ? 'Big gray blanket.' : 'No stars tonight.') : isDay ? 'Nice out here.' : 'Quiet night.')
}
