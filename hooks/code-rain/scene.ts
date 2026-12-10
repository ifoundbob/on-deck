// Code rain, alive. Every column carries two drops of code falling at their own pace, a white-hot character at the
// front and a green tail fading behind it. The characters are half-width katakana, digits and signs, drawn mirrored
// from 7 x 9 bitmaps, and they keep changing: slowly in the tail, fast at the front. The rain glows into the dark.
// A quick tap sends a ripple through the code, flipping every character it passes. A celebration sets off fireworks
// made of code: rockets climb a column and burst into rings and spokes of glyphs.
import {
  PI, abs, atan, buffer, clamp, exp, floor, fract, int, length, max, min, mix, picture, pointers, pow,
  shader, size, smoothstep, step, table, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'

const knobs = values({ deck: [0, 1], fw: [0, 1], toy: [0, 1], hue: [0, 5], pace: [0, 1], cw: [8, 32], ch: [8, 32] })
// How fast the code falls: calm (0) a third of the urgent pace (1), steady between.
const paceOf = () => 0.33 + 0.67 * pow(knobs.pace, 1.4)

const blend = (a: number, b: number) => {
  let h = int(int(a) * 1830299339 + int(b) * -1588511639)
  h = int(h ^ (h >>> 15))
  h = int(h * -2018788877)
  h = int(h ^ (h >>> 12))
  h = int(h * 458427541)
  return int(h ^ (h >>> 17))
}
const low = (a: number, b: number) => unsigned(int(blend(a, b) & 65535)) / 65536
const high = (a: number, b: number) => unsigned(int(blend(a, b) >>> 16)) / 65536

// The characters, 7 wide and 9 tall, one bit a dot, row by row from the top left: dots 0-31 in the first int, 32-62 in the second.
const GLYPHS = table([
  [-1014032322, 34345057], [-486139872, 405823697], [1724876296, 204488835], [-2130567362, 1065099328], [-2096133104, 270817505], [-946895864, 309121506],
  [-2130211828, 405807347], [1720651272, 68706433], [-1563491836, 68706497], [101457470, 813482371], [1116703252, 137388193], [1187513860, 102523011],
  [-2096755170, 575459553], [1204748804, 1008210083], [109943586, 68706497], [-422633976, 68706497], [-406712560, 68689987], [131045166, 68706435],
  [-2017460196, 68694080], [-507411706, 101456049], [-2016443384, 68694080], [7998, 2138963968], [-2087905218, 103608513], [-1022947832, 135309809],
  [-2113136592, 67907777], [1116016156, 574937523], [1674543878, 1009522736], [101457726, 68706497], [868714252, 12681627], [-1014004728, 139770353],
  [-1026810050, 137371873], [-1048572404, 272119809], [1132660232, 578605473], [-2088429520, 34402497], [-406649282, 947400803], [-942695932, 135803105],
  [33824542, 1065115841], [-947120066, 813482371], [130482204, 202924163], [1116015124, 137379969], [-1014559204, 440203763], [1623294726, 102529459],
  [642555710, 914151827], [114138942, 205021315], [101257986, 35418307], [1014553406, 1047367454], [-2096755172, 405823681], [-1910965442, 2147358819],
  [-971490498, 1055886083], [1720654896, 811728891], [2011206462, 1047495431], [-136250564, 1022201631], [-2046017537, 202911937], [-421987394, 1055887131],
  [2088295326, 510624759], [-1022607489, 2147358816], [3612, 473432064], [268419072, 131064], [-806711808, 3189753], [-209583104, 1056839],
  [1942894656, 1088545008], [126075777, 17710567]
], 'int')
const COUNT = 62

// The rain's grid on a 1600 x 1000 drawing laid to fill the window: a cell's width and height in points come from the
// Columns setting (the still picture keeps its 24-point grid; the shader covers it).
const fit = () => max(size.x / 1600, size.y / 1000)
const cellOf = () => knobs.ch * fit()
const cellW = () => knobs.cw * fit()
const cellSize = () => vec2(cellW(), cellOf())

// Where the chat sits, a little quieter there.
const underChat = (uv: vec2) => {
  const left = mix(0.3, 0.24, knobs.deck)
  const right = mix(0.77, 0.68, knobs.deck)
  return smoothstep(left - 0.03, left + 0.02, uv.x) * smoothstep(right + 0.03, right - 0.02, uv.x)
}

// The colours: most of the code, the hot front character, and the dark behind.
// In order: green, red, cyan, amber, violet, pink.
const INKS = table([[0.2, 1, 0.55], [1, 0.1, 0.2], [0.2, 0.85, 1], [1, 0.68, 0.15], [0.7, 0.4, 1], [1, 0.37, 0.66]])
const HOTS = table([[0.85, 1, 0.92], [1, 0.86, 0.82], [0.85, 0.97, 1], [1, 0.95, 0.8], [0.94, 0.88, 1], [1, 0.88, 0.94]])
const GROUNDS = table([[0.008, 0.04, 0.024], [0.043, 0.008, 0.012], [0.006, 0.026, 0.04], [0.04, 0.025, 0.006], [0.026, 0.012, 0.045], [0.045, 0.012, 0.03]])
const inkOf = () => INKS.at(knobs.hue)
const hotOf = () => HOTS.at(knobs.hue)

// How lit a cell is (x) and how much it is the front of a drop (y), from the two drops falling down its column.
const rainAt = (col: number, row: number) => {
  const rows = size.y / cellOf()
  let lit = 0
  let hot = 0
  for (let s = 0; s < 2; s++) {
    const speed = (6 + 12 * low(col, s * 13 + 1)) * paceOf()
    const lap = rows + 10 + 46 * low(col, s * 13 + 2)
    const head = floor(fract(time * speed / lap + high(col, s * 13 + 3)) * lap) - 3
    const d = head - row
    const tail = 6 + 24 * high(col, s * 13 + 4)
    lit = max(lit, step(0, d) * pow(clamp(1 - d / tail, 0, 1), 1.5))
    hot = max(hot, step(0, d) * step(d, 0.5))
  }
  return vec2(lit, hot)
}

// A quick tap, fresh: 1 while it lasts.
const tapOf = (age: number, down: number, gone: number) => down * step(0.0001, gone) * step(age - gone, 0.3) * step(0.5, knobs.toy)

// The ripple of the taps at a cell (its middle, in points): how much the passing ring lights it.
const rippleAt = (mid: vec2) => {
  let r = 0
  for (const f of pointers) {
    const tap = tapOf(f.age, f.down, f.gone)
    const d = length(vec2((mid - f.at) / cellSize()))
    const ring = smoothstep(1.6, 0, abs(d - f.gone * 24)) * (1 - min(f.gone / 1.5, 1))
    r = max(r, ring * tap)
  }
  return r
}

// Fireworks of code: four rockets at a time, each climbing a column and bursting into a ring and spokes of glyphs.
const LAUNCH = 0.24
const burstAt = (b: number) => {
  const ph = (time + b * 0.65) / 2.6
  const n = floor(ph)
  const t = fract(ph)
  return vec4(size.x * (0.12 + 0.76 * low(n, b + 11)), size.y * (0.5 + 0.35 * high(n, b + 11)), n, t)
}
// What the show lights in a cell: the light (rgb) and how fast its glyph should flip (a).
const showAt = (mid: vec2) => {
  let light = vec3(0, 0, 0)
  let flip = 0
  for (let b = 0; b < 4; b++) {
    const c = burstAt(b)
    const t = c.w
    const n = c.z
    const rel = vec2((mid - vec2(c.x, c.y)) / cellSize())
    const pick = low(n, b + 5) * 5
    const hue = pick < 1 ? vec3(1, 1, 1) : pick < 2 ? vec3(1, 0.8, 0.3) : pick < 3 ? vec3(0.35, 0.9, 1) : pick < 4 ? vec3(1, 0.4, 0.75) : inkOf()
    // the rocket: a short bright run climbing the column
    const rise = t / LAUNCH
    const headY = -(c.y / cellOf()) * (1 - rise)
    const inCol = step(abs(rel.x), 0.5)
    const run = step(t, LAUNCH) * inCol * step(headY - 0.5, rel.y) * step(rel.y, headY + 0.5) * 1.4 + step(t, LAUNCH) * inCol * step(rel.y, headY) * smoothstep(5, 0, headY - rel.y) * 0.6
    // the burst
    const tb = clamp((t - LAUNCH) / (1 - LAUNCH), 0, 1)
    const on = step(LAUNCH, t)
    const reach = (6 + 6 * high(n, b + 3)) * (1 - exp(-3.4 * tb))
    const d = length(rel)
    const life = (1 - tb) * (1 - tb) * on
    const ring = smoothstep(1.1, 0.2, abs(d - reach))
    const seg = (2 * PI) / 10
    const ang = atan(rel.y, rel.x) + low(n, b + 7) * seg
    const side = abs(ang - floor(ang / seg + 0.5) * seg) * d
    const spoke = smoothstep(0.75, 0.2, side) * step(reach * 0.35, d) * step(d, reach) * 0.65
    const kind = step(0.5, low(n, b + 9))
    const lit = (ring * (0.6 + 0.6 * kind) + spoke * (1 - kind * 0.6)) * life + run
    light = vec3(light + hue * lit)
    flip = max(flip, step(0.05, lit))
  }
  return vec4(light * knobs.fw, flip * knobs.fw)
}

// One dot of a glyph: 1 lit, 0 dark, 0 outside it.
const dotOf = (g: number, x: number, y: number) => {
  const inside = step(0, x) * step(x, 6) * step(0, y) * step(y, 8)
  const i = clamp(y, 0, 8) * 7 + clamp(x, 0, 6)
  const row = GLYPHS.at(g)
  const word = i < 32 ? row[0] : row[1]
  const shift = int(i < 32 ? i : i - 32)
  return unsigned(int((word >>> shift) & 1)) * inside
}
// How much of a spot of a cell (0 to 1 across, 0 to 1 down) is the glyph's ink, its dots smoothed into strokes.
const inkAt = (g: number, u: number, v: number, sharp: number) => {
  const q = vec2(u * 9 - 1.5, v * 11 - 1.5)
  const i = floor(q)
  const f = vec2(q - i)
  const a = mix(dotOf(g, i.x, i.y), dotOf(g, i.x + 1, i.y), f.x)
  const b = mix(dotOf(g, i.x, i.y + 1), dotOf(g, i.x + 1, i.y + 1), f.x)
  const m = mix(a, b, f.y)
  return smoothstep(0.5 - sharp, 0.5 + sharp, m)
}

// The rain's light, a quarter as sharp, every level of blur on hand for the glow.
const light = buffer({ scale: 0.25, filter: 'mipmap' }, p => {
  const cw = cellW()
  const cell = cellOf()
  const col = floor(p.point.x / cw)
  const row = floor((size.y - p.point.y) / cell)
  const mid = vec2((col + 0.5) * cw, size.y - (row + 0.5) * cell)
  const r = rainAt(col, row)
  const show = showAt(mid)
  const glow = vec3(inkOf() * (r.x * 0.35 + rippleAt(mid) * 0.5) + hotOf() * r.y * 0.9 + vec3(show.rgb) * 0.5)
  return vec4(glow, 1)
})

const view = picture(p => {
  const cw = cellW()
  const cell = cellOf()
  const col = floor(p.point.x / cw)
  const top = size.y - p.point.y
  const row = floor(top / cell)
  const mid = vec2((col + 0.5) * cw, size.y - (row + 0.5) * cell)
  const r = rainAt(col, row)
  const ripple = rippleAt(mid)
  const show = showAt(mid)
  // the glyph: slow to change in the tail, quick at the front, in a ripple and in the show
  const rate = mix(0.3, 10 * paceOf(), max(r.y, max(ripple, show.a)))
  const n = floor(time * rate + 9 * low(col, row + 40))
  const g = floor(low(col * 7 + row * 131, n) * COUNT)
  // mirrored, as the film had it
  const u = 1 - fract(p.point.x / cw)
  const v = fract(top / cell)
  const ink = inkAt(g, u, v, clamp(4.5 / cw, 0.08, 0.3))
  const lit = vec3(inkOf() * (r.x * 0.9 + 0.02) + hotOf() * r.y * 1.25 + mix(hotOf(), inkOf(), 0.4) * ripple * 1.1 + vec3(show.rgb) * 1.2)
  let c = vec3(lit * ink)
  // the glow
  c = vec3(c + vec3(light.sample(p.uv, 1.5).rgb) * 0.45 + vec3(light.sample(p.uv, 3.5).rgb) * 0.55 + vec3(light.sample(p.uv, 5.5).rgb) * 0.35)
  const ground = GROUNDS.at(knobs.hue)
  c = vec3(ground + c * (1 - 0.3 * underChat(p.uv)))
  return vec4(c, 1)
})

export default shader({ fps: 30, passes: [light, view] })
