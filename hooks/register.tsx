import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { JACKPOT, LOOKS, RULE, WON, isName } from './looks'
import type { Name } from './looks'
import { KEYS, TABS, listFoot, searchBar, listRows, mixer, onScreen, playerKeys, playerTop, tabStrip } from './player'
import type { Track } from './player'
import {
  BANDS, PLAYLISTS, SEARCH, actScript, isChanged, isOver, mixOf, parsePlaylists, parseSong, parseSongs, playlistScript, rankSongs, readScript, secondsIn,
  songScript, songsScript,
} from './music'
import type { Found, Mix, Playlist, Song } from './music'
import { CONNECTORS, isSong, parseFound, spotifyAct, spotifyPlay, spotifyRead } from './spotify'
import { THEMES } from './theme-list'
import type { DeckTheme } from './theme-list'
import { JACKPOT_MS, bobampScene } from './bobamp'
import type { DeckEvent, DeckLimit, DeckSlot, DeckUsage, DeckView } from '../types'

// The Deck: a usage gauge above the prompt, and a side pane of daily pages. It also brings its own themes.
const PLUGIN = 'on-deck'
const usage = atom({ plugin: 'on-deck', key: 'usage' } as const, null)
const view = atom({ plugin: 'on-deck', key: 'mode' } as const, 'strip')
const slots = atom({ plugin: 'on-deck', key: 'slots' } as const, [])
const slotIndex = atom({ plugin: 'on-deck', key: 'slotIndex' } as const, 0)
// The page that shows: a page's kind, 'themes' or 'scene', or '' to follow the rotation.
const paneKind = atom({ plugin: 'on-deck', key: 'paneKind' } as const, '')
// Only there to redraw the pane when something outside the atoms has changed.
const bakeRev = atom({ plugin: 'on-deck', key: 'bakeRev' } as const, 0)
// The theme showing behind the chat, by its id; '' for none.
const themeNow = atom({ plugin: 'on-deck', key: 'themeNow' } as const, '')
const isDeckOpen = atom({ plugin: 'on-deck', key: 'isDeckOpen' } as const, false)
// What was just won, while the jackpot show is on.
const win = atom({ plugin: 'on-deck', key: 'win' } as const, '')
// A theme of another mod's stands.
const hasOther = atom({ plugin: 'on-deck', key: 'hasOther' } as const, false)
const SLOT_PANE = 'on-deck-daily'
const BLUE = '#6aa9d8'
const ROTATE_MS = 5 * 60000
type Home = { name: string; lat: number; lon: number }
// Where Sky works out sunrise and sunset. Set with "/deck home <city>".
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
const setHome = async ($: any, city: string): Promise<string> => {
  if (city === '') return 'Type a city after it, such as: /deck home Chicago'
  try {
    const done = await $.process.run(['curl', '-s', '-m', '8', '-G', 'https://geocoding-api.open-meteo.com/v1/search', '--data-urlencode', `name=${city}`, '--data-urlencode', 'count=1'], { timeoutMs: 10000 })
    const hit = parse(String(done.stdout ?? ''))?.results?.[0]
    if (hit === undefined) return `No city called "${city}" was found.`
    home = { name: String(hit.name), lat: Number(hit.latitude), lon: Number(hit.longitude) }
    await $.store.set('home', home)
    pageCache.clear()
    await refreshSlots($, true)

    return `Sky now shows sunrise and sunset for ${home.name}${hit.admin1 ? `, ${hit.admin1}` : ''}.`
  } catch {
    return 'The city could not be looked up. Try again in a minute.'
  }
}

type Event = { year: number; text: string; url: string }
/** Wikipedia's "on this day" list, asked for once a day. */
const readEvents = async ($: any): Promise<Event[]> => {
  const now = new Date()
  const key = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`
  const kept = (await $.store.get('events')) as { key: string; list: Event[] } | undefined
  if (kept?.key === key) return kept.list
  try {
    const done = await $.process.run(['curl', '-s', '-m', '15', '-A', 'deck-mod/1.0 (desktop widget)', `https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/events/${key}`], { timeoutMs: 20000 })
    const found = parse(String(done.stdout ?? ''))?.events
    const list: Event[] = (Array.isArray(found) ? found : []).map((ev: any) => ({ year: Number(ev.year), text: String(ev.text), url: String(ev.pages?.[0]?.content_urls?.desktop?.page ?? '') }))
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
  const lead = past[day % Math.max(1, past.length)]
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
      events: [lead, ...rest].map(({ year, text }) => ({ year, text })),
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
    ...(events === undefined || first === undefined ? {} : { agenda: { written: clock12(now), events: events.slice(0, 11) } }),
  })

  // Worked out here, with nothing asked of the network.
  const sun = home === undefined ? null : sunTimes(home.lat, home.lon)
  const m = moon()
  out.push({
    kind: 'sky',
    label: 'Sky Tonight',
    short: `${m.name}, ${m.lit}% lit${sun === null ? '' : `, sunset ${clock12(sun.set)}`}`,
    title: `${m.name}, ${m.lit}% lit`,
    body: `${m.name}, ${m.lit}% of the disc lit. Full moon in about ${m.toFull} days; new moon in about ${m.toNew} days.`,
    links: [],
    footer: home === undefined ? 'For sunrise and sunset, type /deck home and your city.' : `Calculated for ${home.name}; times are good to a couple of minutes.`,
  })

  return out
}

let themeErr = ''

// The app paints a side pane solid, so the scene behind the chat cannot show through it. The Deck draws its own slice of
type Skin = { art: string; tint: string; isLight: boolean }
let skinOf = { id: '', skin: undefined as Skin | undefined }
const loadSkin = async ($: any, id: string): Promise<Skin | undefined> => {
  if (skinOf.id === id) return skinOf.skin
  const theme = THEMES.find(t => t.id === id)
  let skin: Skin | undefined
  if (theme !== undefined) {
    try {
      const dir = `${$.plugin.root}/data/theme-art`
      const tints = JSON.parse(await $.fs.read(`${dir}/tints.json`)) as Record<string, string>
      skin = { art: await $.fs.read(`${dir}/${id}.svg`), tint: tints[id] ?? '#141317', isLight: theme.window === 'light' }
    } catch {
      skin = undefined // no slice for this theme: the pages keep their own colours
    }
  }
  skinOf = { id, skin }

  return skin
}
// A page's own colour, or the theme's tint over the scene: light where the page is drawn as a card, heavier ('cc') where
// plain text sits straight on the scene.
const paneTint = (color: string, isThemed: boolean, veil = '40'): string => (isThemed && skinOf.id === 'bobamp' ? `${skinOf.skin?.tint ?? color}b3` : isThemed ? `${skinOf.skin?.tint ?? color}${veil}` : color)
const glass = (source: string, isThemed: boolean, isLight = skinOf.skin?.isLight === true): string =>
  isThemed && skinOf.id === 'bobamp' ? onScreen(source) : isThemed ? source.replace(/<rect width="(\d+)" height="(\d+)" rx="(16|10)" fill="([^"]+)"/g, `<rect width="$1" height="$2" rx="$3" fill="$4" fill-opacity="${isLight ? 0.94 : 0.86}"`) : source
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
  const kept = await $.store.get('look')

  return isName(kept) ? kept : undefined
}
const hear = async ($: any, scene: string): Promise<void> => {
  const isWon = scene === JACKPOT
  if (isWon !== isWin) {
    isWin = isWon
    await update($, bakeRev, n => n + 1)
  }
  // A show passes by: it is no one's choice of theme.
  if (isWon || scene.includes('fireworks')) return
  await update($, hasOther, () => scene !== '' && !isName(scene))
  await noteTheme($, scene)
}
const putOn = async ($: any, name: Name): Promise<{ isDrawn: boolean; reason?: string }> => {
  const set = await $.theme.set(LOOKS[name].theme)
  await hear($, name)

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
/** The BOBAMP show, if that is the theme that stands now. */
const celebrate = async ($: any, what: string): Promise<boolean> => {
  if ((await chosen($)) !== 'bobamp' || (await read($, hasOther))) return false
  await update($, win, () => what.replace(/[*_`]/g, '').trim().slice(0, 44) || 'Nicely done')
  await $.theme.set({ ...LOOKS.bobamp.theme, backdrop: { scene: JACKPOT, glass: { blur: 8, tint: '#0e0e1a', opacity: 0.55 } } })
  await hear($, JACKPOT)
  $.clock.after(JACKPOT_MS, async () => {
    const name = await chosen($)
    if (name !== undefined && !(await read($, hasOther))) await putOn($, name)
  })

  return true
}

// Theme Examples keeps its own choice for the project, so it is cleared before one of ours goes on; otherwise it would come back.
const pickTheme = async ($: any, id: string): Promise<void> => {
  themeErr = ''
  try {
    const known = new Set((await $.command.list()).map((c: { name: string }) => c.name))
    if (known.has('custom-theme')) await $.command.run({ command: 'custom-theme', args: 'off' })
    if (isName(id)) await pickLook($, id)
    else await takeOff($)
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

// With the BOBAMP theme the Deck is the player: its buttons run the Music app, and its list turns the Deck's pages or picks a
// playlist. The plain menu stays one click away.
let isPlainMenu = false
let isWin = false // while the jackpot show is on
let isListShown = true
let song: Song | undefined // what the Music app is doing; undefined while it is closed
let playlists: Playlist[] = []
let tab: string = 'deck' // what the list shows: the Deck's pages, the playlists, or a search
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
// The songs BOBAMP plays one after another: after a song that was picked by itself, Music stops or plays any other.
let line: { ids: string[]; at: number } | undefined
let isEnding = false
const ROWS_SHOWN = 12
// Which app BOBAMP runs. `undefined` until the kept choice has been read.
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
const askSpotify = async ($: any, words: string): Promise<Found[] | undefined> => {
  let heard: Found[] | undefined
  for (const server of await connectorNames($)) {
    let isSignIn = false
    try {
      const answer = await $.mcp.call(server, 'search', { prompt: words.slice(0, 900), language: 'en-US', limit: 20 })
      const text = (answer.content ?? []).map((block: any) => (block.type === 'text' ? block.text : '')).join('')
      if (answer.isError !== true) heard = parseFound(text)
      isSignIn = /authenticat/i.test(text) && answer.isError === true
    } catch (error) {
      isSignIn = /authenticat/i.test(String(error))
    }
    if (heard !== undefined || isSignIn) break
  }

  return heard
}

const askMusic = async ($: any, script: string, ...words: string[]): Promise<string> => {
  const trouble = `${source === 'spotify' ? 'Spotify' : 'The Music app'} did not answer. If it keeps happening, look at Privacy & Security, Automation, in System Settings.`
  try {
    const done = await $.process.run(['osascript', '-e', script, ...words], { timeoutMs: 45000 })
    musicNote = done.exitCode === 0 || done.exitCode === undefined ? '' : trouble

    return String(done.stdout ?? '')
  } catch {
    musicNote = trouble

    return ''
  }
}
const hearMusic = async ($: any, script: string): Promise<void> => {
  const next = parseSong(await askMusic($, script), Date.now())
  const was = song
  if (!isChanged(was, next)) return
  song = next
  if (next !== undefined && next.id !== was?.id) mix = { ...mix, bands: mixOf(next.id) }
  await update($, bakeRev, n => n + 1)
  if (line !== undefined && script === readNow() && isOver(was, next)) await stepLine($, 1)
}
const playLine = async ($: any, ids: string[], at: number): Promise<void> => {
  line = { ids, at }
  await hearMusic($, songNow(ids[at] ?? ''))
}
/** The next or previous song of the line. Shuffled, it is any other one. */
const stepLine = async ($: any, by: number): Promise<void> => {
  if (line === undefined) return
  const { ids, at } = line
  const to = song?.isShuffled === true && ids.length > 1 ? (at + 1 + Math.floor(Math.random() * (ids.length - 1))) % ids.length : at + by
  if (to < 0 || to >= ids.length) line = undefined
  else await playLine($, ids, to)
}
const songRows = (list: readonly Found[]): Track[] => list.map(one => ({ id: `song-${one.id}`, name: one.name, note: one.artist }))
const listOf = (folder: string): Playlist[] => playlists.filter(one => one.folder === folder)
/** What the tab holds: the songs, or the folders and playlists. */
const musicHeld = (): Track[] => {
  if (tab === 'search') return songRows(found)
  if (source === 'spotify') return spotifyLists.map(one => ({ id: `open-${one.id}`, name: one.name, note: '' }))
  if (opened !== undefined && !opened.isFolder) return songRows(songs)

  return listOf(opened?.id ?? '').map(one => ({ id: `open-${one.id}`, name: one.isFolder ? `▸ ${one.name}` : one.name, note: one.isFolder ? `${listOf(one.id).length} inside` : '' }))
}
/** The list's rows: a page of what the tab holds, and a last row that turns the page. */
const musicRows = (): Track[] => {
  const all = musicHeld()
  const pages = Math.ceil(all.length / ROWS_SHOWN)
  const head: Track[] =
    tab === 'search' ? (found.length > 1 ? [{ id: 'go-found', name: `▶ Play all ${found.length}`, note: '' }] : [])
    : source === 'spotify' ? []
    : opened === undefined ? [{ id: 'go-everything', name: '▶ Shuffle all my songs', note: '' }]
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
  if (fresh.length > 0) {
    playlists = fresh
    await $.store.set('playlists', fresh)
  }
  await update($, bakeRev, n => n + 1)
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
  if (playlists.length > 0 || isLoading) return
  const kept = await $.store.get('playlists')
  if (Array.isArray(kept)) playlists = kept as Playlist[]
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
    return id !== 'themes' && slot === undefined ? [] : [{ id, name, note: slot?.short ?? 'BOBAMP' }]
  })
// The page that shows when none is held: the one the rotation is on.
const turningTo = (list: readonly DeckSlot[], index: number): string => list[((index % list.length) + list.length) % list.length]?.kind ?? ''

const playerMenu = (ui: any, list: readonly DeckSlot[], now: string, isHeld: boolean, onSearch: (words: string) => void): any => {
  const { Box, Client, Svg } = ui
  const tracks = tracksOf(list)
  const isDeck = tab === 'deck'
  const rows = isDeck ? tracks : musicRows()
  const at = tracks.findIndex(one => one.id === now)
  const track = tracks[at]
  const playing = song !== undefined && song.id !== '' ? `${song.artist === '' ? '' : `${song.artist} - `}${song.name}` : track === undefined ? 'Just the scene' : `${at + 1}. ${track.name}${track.note === '' ? '' : ` - ${short(track.note, 60)}`}`
  let edge = 0

  return (
    <Box flexDirection="column" alignItems="center" rowGap={0}>
      <Box flexDirection="column" flexShrink={0}>
        <Svg source={playerTop(playing, song === undefined || song.id === '' ? isHeld : !song.isPlaying, 0, isWin, song, Date.now(), source)} alt={`Playing: ${playing}`} />
        {/* The volume and the song's place, over the drawn sliders. */}
        <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column">
          <Box height="42%" />
          <Box height="18%" flexDirection="row" alignItems="stretch">
            <Box width="70%" />
            <Box key="area-apple" width="11%" flexDirection="column" hover={{ backgroundColor: '#ffffff20' }}>
              <Client key="press-apple" module="./hit.tsx" flexGrow={1} />
            </Box>
            <Box key="area-spotify" width="16%" flexDirection="column" hover={{ backgroundColor: '#ffffff20' }}>
              <Client key="press-spotify" module="./hit.tsx" flexGrow={1} />
            </Box>
          </Box>
          <Box height="4%" />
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
      {isListShown ? (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={tabStrip(tab)} alt={TABS.map(([, name]) => name).join(', ')} />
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
          <Svg source={listRows(rows, isDeck ? now : `song-${song?.id ?? ''}`, isDeck)} alt={rows.map((one, row) => `${row + 1}. ${one.name}`).join(', ')} />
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
      {isListShown ? <Svg source={listFoot()} alt="" /> : null}
      {musicNote === '' && findNote === '' ? null : <ui.Text color="warning">{musicNote === '' ? findNote : musicNote}</ui.Text>}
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

const pressPlayer = async ($: any, element: string, x: number, y: number): Promise<void> => {
  const [, kind = '', id = ''] = /^(press|track|tab|band)-(.+)$/.exec(element) ?? []
  const [, what = '', which = ''] = /^(go|open|song)-(.+)$/.exec(id) ?? []
  const show = async (next: string): Promise<void> => {
    if (next === 'lists' && tab === 'lists') opened = undefined
    tab = next
    listPage = 0
    findNote = ''
    isListShown = true
    if (tab === 'lists') await loadPlaylists($)
  }

  await loadSource($)
  if (id === 'apple' || id === 'spotify') {
    if (id !== source) {
      // Two songs at once is nobody's idea of music.
      if (song?.isPlaying === true) await askMusic($, actNow('pause'))
      source = id
      song = undefined
      line = undefined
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
  else if (kind === 'track' && what === '') await update($, paneKind, () => id)
  else if (source === 'spotify' && (what === 'open' || (what === 'song' && !isSong(which)))) {
    // A playlist, an album or an artist plays as a whole.
    line = undefined
    await hearMusic($, songNow(which))
  } else if (what === 'open') {
    opened = playlists.find(one => one.id === which)
    listPage = 0
    songs = opened === undefined || opened.isFolder ? [] : parseSongs(await askMusic($, songsScript(which) ?? readScript))
  } else if (what === 'song') {
    const ids = (tab === 'search' ? found : songs).map(one => one.id).filter(one => source !== 'spotify' || isSong(one))
    await playLine($, ids, Math.max(0, ids.indexOf(which)))
  } else if (which === 'back') opened = playlists.find(one => one.id === opened?.folder)
  else if (which === 'found') await playLine($, found.map(one => one.id).filter(one => source !== 'spotify' || isSong(one)), 0)
  else if (which === 'everything') {
    line = undefined
    await hearMusic($, actNow('everything'))
  }
  else if (which === 'more') listPage = (listPage + 1) * ROWS_SHOWN >= musicHeld().length ? 0 : listPage + 1
  else if (which === 'all') {
    line = undefined
    await hearMusic($, playlistScript(opened?.id ?? '') ?? readScript)
  } else if (id === 'list') isListShown = !isListShown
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
}

const drawPage = async ($: any, e: any, isThemed: boolean): Promise<any> => {
  const ui = $.ui.resolve(e)
  const { Box, Text, Link, Markdown } = ui
  const Svg = 'Svg' in ui ? ui.Svg : undefined // the terminal has no vector element; it gets the text version
  const list = await read($, slots)
  if (list.length === 0) {
    return (
      <Box flexDirection="column" padding={2}>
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
  const special = want === 'themes' || (want === 'scene' && isThemed) ? want : ''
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
        <Markdown key="tabs-themes" text={[['themes', '🎨 Themes'], ...(isThemed ? [['scene', '🌃 Just the scene']] : [])].map(([k, label]) => (special === k ? `**${label}**` : `[${label}](https://deck.local/tab/${k})`)).join('  ·  ')} onLinkPress={go} />
      </Box>
    </Box>
  )
  const isPlayer = isThemed && skinOf.id === 'bobamp' && 'Client' in ui
  const tabs = !isPlayer ? plainTabs : (
    <Box flexDirection="column" alignItems="center" rowGap={1}>
      {isPlainMenu ? plainTabs : playerMenu(ui, list, special === '' ? s.kind : special, want !== '', words => void searchMusic($, words))}
      <Markdown
        key="tabs-kind"
        text={`[${isPlainMenu ? '📻 Player menu' : 'Plain menu'}](https://deck.local/menu)`}
        onLinkPress={() => {
          isPlainMenu = !isPlainMenu
          void update($, bakeRev, n => n + 1)
        }}
      />
    </Box>
  )
  if (special === 'scene') {
    return (
      <Box flexDirection="column" padding={2}>
        {tabs}
      </Box>
    )
  }
  if (special === 'themes' && Svg !== undefined) {
    const now = await read($, themeNow)
    const press = (link: { href: string }): void => {
      const id = link.href.split('/theme/')[1] ?? ''
      if (id !== '') void pickTheme($, id)
    }
    const L = (label: string, id: string): string => `[${label}](https://deck.local/theme/${id})`
    const tile = (t: DeckTheme) => (
      <Box key={`theme-${t.id}`} flexDirection="column" alignItems="center" rowGap={0}>
        <Svg source={themeSvg(t, t.id === now)} alt={t.title} width={164} height={104} />
        <Markdown key={`theme-link-${t.id}`} text={t.id === now ? `**✓ ${t.title}**` : L(t.title, t.id)} onLinkPress={press} />
      </Box>
    )
    const grid = (list: DeckTheme[]) =>
      list.flatMap((t, i) => {
        const pair = list[i + 1]

        return i % 2 === 1
          ? []
          : [
              <Box key={`theme-row-${t.id}`} flexDirection="row" columnGap={1} justifyContent={pair === undefined ? 'flex-start' : 'center'}>
                {tile(t)}
                {pair === undefined ? null : tile(pair)}
              </Box>,
            ]
      })

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint('#1a1722', isThemed, '66')} minHeight="100%">
        {tabs}
        {themeErr === '' ? null : <Text color="warning">{themeErr}</Text>}
        {grid([...THEMES])}
        <Box flexDirection="row" justifyContent="center">
          <Markdown key="theme-off" text={L('Turn the theme off', 'off')} onLinkPress={press} />
        </Box>
        <Link href="https://github.com/anthropics/claude-plugins-official/tree/main/plugins/theme-examples" label="More themes, from Anthropic" />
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

    return (
      <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed)} minHeight="100%">
        {tabs}
        <Svg source={glass(daily('sky', () => ({ source: skySvg(m, sun, home?.name ?? ''), height: 620 })).source, isThemed)} alt={`Sky tonight: ${s.short}`} width={340} height={620} />
        <Text size="caption" dimColor>
          {s.footer}
        </Text>
      </Box>
    )
  }

  // Calendar: the planner page.
  if (s.kind === 'calendar' && Svg !== undefined && s.agenda !== undefined) {
    const agenda = s.agenda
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
    <Box flexDirection="column" padding={2} rowGap={2} backgroundColor={paneTint(KIND[s.kind].bg, isThemed, 'cc')} minHeight="100%">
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

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({
      name: 'deck',
      description: 'Opens the Deck. Also: /deck home <city>, refresh, shuffle, next, strip, off.',
    })
    for (const look of Object.values(LOOKS)) await $.command.register({ name: look.command, description: `${look.title} behind the chat. Add "off" to turn it off.` })
    await $.command.register({ name: 'jackpot', description: 'The BOBAMP jackpot show. Add what was won.' })
    await loadHome($)
    // A theme picked for this project comes before ours, which is for every session.
    const kept = await chosen($)
    if (kept !== undefined && !(await read($, hasOther))) await putOn($, kept)
    try {
      const now = pack(await $.session.usage())
      await update($, usage, () => now)
    } catch {
      // no reading yet: the first session.measure fills it
    }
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
    // The player follows the Music app while it can be seen, or while it has songs lined up.
    $.clock.every(4000, () => {
      void (async () => {
        if (line === undefined && (skinOf.id !== 'bobamp' || isPlainMenu)) return
        if (line === undefined && !(await $.ui.panes()).some(pane => pane.id === SLOT_PANE && pane.isShown)) return
        await loadSource($)
        await hearMusic($, readNow())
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
      })()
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
    const { Box, Svg } = ui

    return (
      <Box flexDirection="column" minHeight="100%" overflow="hidden" backgroundColor={skin.tint}>
        <Box flexDirection="column" height={0} flexShrink={0}>
          <Box flexShrink={0}>
            <Svg source={skin.art} alt="" />
          </Box>
        </Box>
        <Box flexDirection="column" flexShrink={0}>
          {page}
        </Box>
      </Box>
    )
  })

  on('ui.message', async ($, e, next) => {
    if (e.requestId !== SLOT_PANE) return next(e)
    const at = e.data as { x?: number; y?: number } | null
    await pressPlayer($, e.element, at?.x ?? 0, at?.y ?? 0)

    return {}
  })

  on('theme.set', async ($, e, next) => {
    await hear($, e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : '')

    return next(e)
  })
  // A fireworks show ends by clearing the theme, whichever mod set it: the chosen theme comes back after it.
  on('theme.clear', async ($, e, next) => {
    await update($, themeNow, () => '')
    const cleared = await next(e)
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
    const { Svg } = $.ui.resolve(e)
    const layout = (await read($, isDeckOpen)) ? 'gaps' : 'edges'
    if (e.props.scene === JACKPOT) {
      return <Svg isInteractive alt="Jackpot: the spectrum climbs, the word lights up, and a llama trots by" source={bobampScene(layout, layout === 'edges', await read($, win))} />
    }
    const look = isName(e.props.scene) ? LOOKS[e.props.scene] : undefined

    return look === undefined ? next(e) : <Svg isInteractive alt={look.alt} source={look.sources[layout]} />
  })

  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)

    return { sections: [...composed.sections, RULE] }
  })

  on('command.run', { command: 'bobamp' }, ($, e) => answer($, 'bobamp', e.args))
  on('command.run', { command: 'googie' }, ($, e) => answer($, 'googie', e.args))
  on('command.run', { command: 'code-rain' }, ($, e) => answer($, 'code-rain', e.args))
  on('command.run', { command: 'code-rain-red' }, ($, e) => answer($, 'code-rain-red', e.args))
  on('command.run', { command: 'jackpot' }, async ($, e) => ({
    text: (await celebrate($, e.args)) ? 'Jackpot!' : 'The jackpot show is for the BOBAMP theme. Type /bobamp first.',
  }))
  // A newer pick for the project stands.
  on('command.run', { command: 'custom-theme' }, ($, e, next) => {
    isClearDue = false

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    const won = e.agentId === undefined && !e.isAborted ? WON.exec(e.answer) : null
    if (!isClearDue && won === null) return done
    const known = new Set((await $.command.list()).map((command: { name: string }) => command.name))
    if (isClearDue) {
      isClearDue = false
      if (known.has('custom-theme')) await $.command.run({ command: 'custom-theme', args: 'off' })
    }
    if (won !== null && !(await celebrate($, won[1] ?? '')) && known.has('fireworks')) await $.command.run({ command: 'fireworks', args: '' })

    return done
  })

  on('session.measure', async ($, e, next) => {
    const now = pack(e)
    await update($, usage, () => now)
    await paint($)

    return next(e)
  })

  on('command.run', { command: 'deck' }, async ($, e) => {
    const city = /^home\b\s*(.*)$/i.exec(e.args.trim())
    if (city !== null) return { text: await setHome($, city[1] ?? '') }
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
    if (picked === undefined) return { text: 'Use /deck, or /deck home, refresh, shuffle, next, strip, line, both or off.' }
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
