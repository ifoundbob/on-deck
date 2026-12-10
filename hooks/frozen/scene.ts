// Frozen Lake. Black ice seen from high above on a winter night: a snowy shore with a lit village at the top left,
// cracks running white through deep blue ice, bubbles frozen in it, drifts of snow, and two ice-fishing huts.
// The picture of the ice is worked out once, at the start and at each new size. What lives on it runs every frame:
// snow blown along by the wind, two skaters who leave their marks, frost that grows where the pointer rests, and
// ice that cracks where the person presses and holds.
import {
  PI, abs, atan, buffer, clamp, cos, dot, dt, exp, floor, fract, int, length, max, min, mix, mod, normalize, picture, pointers, pow,
  shader, shapes, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// deck is 1 while the Deck's side pane is open, which moves the chat to the left.
const knobs = values({ deck: [0, 1], day: [0, 1], fw: [0, 1], toy: [0, 1] })
// The hour of the day, from 0 to 24, from the mod, which reads the clock every few minutes.
const hourNow = () => knobs.day * 24
// How much of the day's light is up: none at night, all of it from mid morning to mid afternoon.
const sunUp = () => smoothstep(6.3, 8.6, hourNow()) * smoothstep(17.6, 15.4, hourNow())
// The pink and gold of sunrise and sunset.
const golden = () => {
  const a = (hourNow() - 7.3) / 1.2
  const b = (hourNow() - 16.6) / 1.2
  return exp(-a * a) + exp(-b * b)
}
// The village lamps and windows: lit from dusk until after dawn.
const lampsOn = () => 1 - smoothstep(0.25, 0.75, sunUp())

// A small integer mixer: two whole numbers in, 32 scrambled bits out.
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

// Smooth noise from 0 to 1, and five layers of it.
const noise = (q: vec2) => {
  const i = floor(q)
  const f = vec2(q - i)
  const u = vec2(f * f * (3 - f * 2))
  const a = low(i.x, i.y)
  const b = low(i.x + 1, i.y)
  const c = low(i.x, i.y + 1)
  const d = low(i.x + 1, i.y + 1)
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)
}
const fbm = (q: vec2) => {
  let sum = 0
  let weight = 0.5
  let at = q
  for (let k = 0; k < 5; k++) {
    sum += weight * noise(at)
    at = vec2(vec2(at.x * 1.6 - at.y * 1.2, at.x * 1.2 + at.y * 1.6) + 17.3)
    weight *= 0.5
  }
  return sum / 0.97
}

// The nearest and the second nearest of a scatter of seeds, one to a cell. Halfway between the two is a cell's wall.
const seeds = (q: vec2) => {
  const i = floor(q)
  let f1 = 9
  let f2 = 9
  for (let y = -1; y < 2; y++) {
    for (let x = -1; x < 2; x++) {
      const cx = i.x + x
      const cy = i.y + y
      const d = length(vec2(vec2(cx + 0.15 + 0.7 * low(cx, cy + 911), cy + 0.15 + 0.7 * high(cx, cy + 911)) - q))
      f2 = min(f2, max(f1, d))
      f1 = min(f1, d)
    }
  }
  return vec2(f1, f2)
}

const DEEP = vec3(0.01, 0.03, 0.068)
const STEEL = vec3(0.05, 0.16, 0.31)
const MILK = vec3(0.3, 0.44, 0.62)
const WHITE = vec3(0.86, 0.93, 1)
const SNOW = vec3(0.76, 0.82, 0.9)
const SNOW_SHADE = vec3(0.36, 0.44, 0.57)
const LAMP = vec3(1, 0.62, 0.24)

// The shore runs from the left edge halfway up to the top edge a third of the way across. Land is above and to the
// left. The answer is how far a place is from the water's edge, in points: above zero on land.
const shoreFrame = () => {
  const a = vec2(-20, size.y * 0.36)
  const dir = normalize(vec2(size.x * 0.47, size.y * 0.66))
  return { a, dir, out: vec2(-dir.y, dir.x) }
}
const shoreAt = (pt: vec2) => {
  const s = shoreFrame()
  const along = dot(vec2(pt - s.a), s.dir)
  return dot(vec2(pt - s.a), s.out) + 34 * (fbm(vec2(along * 0.01, 3.1)) - 0.5) + 10 * (noise(vec2(along * 0.07, 7.7)) - 0.5)
}
// A place on land, by how far along the shore and how far in from it.
const onLand = (along: number, inland: number) => {
  const s = shoreFrame()
  return vec2(s.a + s.dir * along + s.out * inland)
}
const LAMPS = 6
const lampAt = (k: number) => onLand(size.y * 0.12 + k * 125, 74 + 30 * mod(k, 2) + 6 * k)

// A snowy treetop seen from above: how much of it covers a place, and how lit it is there.
const crowns = (pt: vec2) => {
  const q = vec2(pt / 17)
  const i = floor(q)
  let cover = 0
  let lit = 0
  for (let y = -1; y < 2; y++) {
    for (let x = -1; x < 2; x++) {
      const cx = i.x + x
      const cy = i.y + y
      const middle = vec2(vec2(cx + 0.2 + 0.6 * low(cx, cy + 77), cy + 0.2 + 0.6 * high(cx, cy + 77)) * 17)
      const r = 5.5 + 6 * low(cx + 5, cy)
      const rel = vec2(pt - middle)
      const fluff = (noise(vec2(rel * 0.45 + cx * 3.1)) - 0.5) * 0.45
      const here = step(0.3, high(cx + 5, cy)) * smoothstep(1, 0.85, length(rel) / r + fluff)
      if (here > cover) {
        cover = here
        lit = clamp(0.55 + 0.6 * dot(vec2(rel / r), vec2(-0.55, 0.6)), 0, 1)
      }
    }
  }
  return vec2(cover, lit)
}

// Where the two ice-fishing huts stand, out on the ice at the right.
const hutAt = (k: number) => (k < 0.5 ? vec2(size.x * 0.945, size.y * 0.2) : vec2(size.x * 0.93, size.y * 0.7))

// The lead: a winding channel of open water from the top of the window to the bottom, in the open ice to the right
// of the chat. How far a place is inside it, in points: above zero in the water.
// It opens wide, from just right of the chat almost to the right edge, so the kayaks have room.
const leftBank = (y: number) => size.x * 0.672 + 30 * sin(y * 0.0052 + 1) + 14 * sin(y * 0.017 + 4)
const rightBank = (y: number) => size.x * 0.875 + 26 * sin(y * 0.0061 + 3) + 10 * sin(y * 0.023)
const leadX = (y: number) => (leftBank(y) + rightBank(y)) * 0.5
const leadHalf = (y: number) => (rightBank(y) - leftBank(y)) * 0.5
const inLead = (pt: vec2) => leadHalf(pt.y) - abs(pt.x - leadX(pt.y)) + 5 * (noise(vec2(pt * 0.05)) - 0.5)

// The still ice, worked out once: lane a holds the frost pattern that grows in where the pointer rests.
const ice = buffer({ scale: 1, once: true }, p => {
  const pt = p.point
  const q = vec2(pt / 520)
  const warp = vec2(fbm(vec2(q * 1.3 + 4.1)), fbm(vec2(q * 1.3 + 9.7)))
  const tone = fbm(vec2(q * 2.1 + warp * 1.6))
  let col = vec3(mix(DEEP, STEEL, smoothstep(0.28, 0.78, tone)))
  // milky ice where snow froze into the surface
  col = vec3(mix(col, MILK, smoothstep(0.58, 0.86, fbm(vec2(q * 1.1 + warp * 0.8 + 31))) * 0.5))
  // a fine grain of crystals everywhere
  const grain = low(floor(pt.x * 1.4), floor(pt.y * 1.4) + 3)
  col = vec3(col * (0.94 + 0.12 * grain))

  // Cracks: long white ones, a fainter finer net in patches, and shattered ice beside the long ones.
  const big = seeds(vec2(vec2(pt + warp * 150) / 290))
  const bigEdge = (big.y - big.x) * 145
  const mid = seeds(vec2(vec2(pt + warp * 60) / 90))
  const midEdge = (mid.y - mid.x) * 45
  const fine = seeds(vec2(vec2(pt + warp * 20) / 19))
  const fineEdge = (fine.y - fine.x) * 9.5
  const bigLine = smoothstep(1.7, 0.45, bigEdge)
  const midLine = smoothstep(1.05, 0.25, midEdge) * smoothstep(0.42, 0.62, fbm(vec2(q * 3 + 5)))
  const craze = smoothstep(0.7, 0.15, fineEdge) * exp(-bigEdge / 20)
  col = vec3(mix(col, vec3(0.4, 0.66, 0.92), exp(-bigEdge / 8) * 0.22))
  col = vec3(mix(col, WHITE, craze * 0.45))
  col = vec3(mix(col, WHITE, midLine * 0.5))
  col = vec3(mix(col, WHITE, bigLine * 0.92))

  // Bubbles frozen in clusters: pale discs with a brighter rim, each with a smaller one stacked beside it.
  const bq = vec2(pt / 30)
  const bc = floor(bq)
  const cluster = smoothstep(0.5, 0.72, fbm(vec2(q * 2.4 + 70)))
  const bOn = step(0.62, low(bc.x, bc.y + 41)) * cluster
  const bRel = vec2(vec2(bq - bc - vec2(0.3 + 0.4 * high(bc.x, bc.y + 41), 0.3 + 0.4 * low(bc.x + 9, bc.y))) * 30)
  const bR = 2.2 + 5.5 * high(bc.x + 9, bc.y)
  const bubble = max(
    smoothstep(bR, bR - 1.1, length(bRel)) * (0.5 + 0.5 * smoothstep(bR * 0.3, bR, length(bRel))),
    smoothstep(bR * 0.55, bR * 0.55 - 1, length(vec2(bRel - vec2(bR * 1.1, bR * 0.7)))) * 0.8,
  )
  col = vec3(mix(col, vec3(0.78, 0.9, 1), bubble * bOn * 0.75))

  // Drifts of snow on the ice, grainy at the edge, kept mostly off the middle where the words sit.
  const centre = smoothstep(0.2, 0.3, p.uv.x) * smoothstep(0.82, 0.72, p.uv.x)
  const drift = fbm(vec2(q * 1.7 + warp * 0.9 + 53)) + (grain - 0.5) * 0.09
  const snowy = smoothstep(0.63 + 0.14 * centre, 0.645 + 0.14 * centre, drift)
  const snowCol = vec3(mix(SNOW_SHADE, SNOW, 0.55 + 0.45 * fbm(vec2(q * 11))) * (0.9 + 0.1 * grain))
  col = vec3(mix(col, snowCol, snowy))

  // The lead: dark water, a bright rim of new ice, and broken ice along its banks.
  const wet = inLead(pt)
  const bank = smoothstep(-26, -2, wet) * smoothstep(0.4, 0.7, noise(vec2(pt / 5)) + grain * 0.2)
  col = vec3(mix(col, vec3(0.7, 0.8, 0.9), bank * 0.6))
  col = vec3(mix(col, vec3(0.9, 0.95, 1), smoothstep(-3.5, -1, wet) * smoothstep(1.5, -0.5, wet)))
  col = vec3(mix(col, vec3(0.008, 0.04, 0.065), smoothstep(-0.5, 1.5, wet)))

  // The shore: broken ice and rubble at the edge, then snow, a road, the forest and the houses.
  const shore = shoreAt(pt)
  const rubble = smoothstep(-55, -5, shore) * smoothstep(0.45, 0.62, noise(vec2(pt / 7)) + grain * 0.15)
  col = vec3(mix(col, vec3(0.62, 0.72, 0.84), rubble * 0.7))
  const land = smoothstep(-2, 2, shore)
  const road = smoothstep(5, 2.5, abs(shore - 62 - 8 * sin(pt.x * 0.004)))
  let ground = vec3(mix(SNOW_SHADE, SNOW, 0.75 + 0.25 * fbm(vec2(q * 14))) * (0.92 + 0.08 * grain))
  ground = vec3(mix(ground, vec3(0.44, 0.5, 0.6), road * 0.8))
  const tree = crowns(pt)
  const shade = crowns(vec2(pt + vec2(-6, 5))).x
  const forest = smoothstep(80, 100, shore) * (1 - road)
  ground = vec3(mix(ground, vec3(0.16, 0.21, 0.3), shade * forest * 0.75))
  ground = vec3(mix(ground, vec3(mix(vec3(0.42, 0.5, 0.62), vec3(0.95, 0.97, 1), tree.y)), tree.x * forest))

  // Houses near the lamps: a white roof with a dark ridge and a shadow to the lower right.
  const s = shoreFrame()
  const hq = vec2(pt / 24)
  const hc = floor(hq)
  const hMiddle = vec2(vec2(hc + 0.5) * 24)
  let nearLamp = 999
  for (let k = 0; k < LAMPS; k++) {
    nearLamp = min(nearLamp, length(vec2(hMiddle - lampAt(k))))
  }
  const hOn = step(0.35, low(hc.x + 3, hc.y + 8)) * step(nearLamp, 135) * step(78, shoreAt(hMiddle))
  const hRel = vec2(pt - hMiddle)
  const hx = dot(hRel, s.dir)
  const hy = dot(hRel, s.out)
  const roof = step(abs(hx), 6.5) * step(abs(hy), 4.5)
  const hShadow = step(abs(dot(vec2(hRel - vec2(4, -4)), s.dir)), 6.5) * step(abs(dot(vec2(hRel - vec2(4, -4)), s.out)), 4.5)
  ground = vec3(mix(ground, vec3(0.12, 0.15, 0.22), hShadow * hOn * 0.8))
  ground = vec3(mix(ground, vec3(mix(vec3(0.62, 0.68, 0.78), vec3(0.96, 0.97, 1), step(0, hy))), roof * hOn))
  ground = vec3(mix(ground, vec3(0.25, 0.22, 0.24), roof * hOn * step(abs(hy), 0.6)))
  // the patch of snow in front of the house, toward the water, where its window light falls
  const spill = hOn * step(abs(hx), 5.5) * step(hy, -5) * step(-12, hy) * land
  col = vec3(mix(col, ground, land))


  // The huts: red, with snow on a ridged roof, a shadow, and a hole drilled beside each.
  for (let k = 0; k < 2; k++) {
    const rel = vec2(pt - hutAt(k))
    const hole = length(vec2(rel - vec2(-15, -4)))
    col = vec3(mix(col, vec3(0.8, 0.88, 0.96), smoothstep(7.5, 6, hole) * 0.8))
    col = vec3(mix(col, vec3(0.01, 0.03, 0.06), smoothstep(5, 4, hole)))
    const back = step(abs(rel.x - 5), 9) * step(abs(rel.y + 5), 6.5)
    col = vec3(mix(col, vec3(0.02, 0.05, 0.1), back * 0.7))
    const box = step(abs(rel.x), 9) * step(abs(rel.y), 6.5)
    const ridge = step(abs(rel.y), 0.8)
    const roofSnow = step(0.5, noise(vec2(rel * 0.7 + k * 9)) + step(rel.y, 0) * 0.3)
    const red = mix(vec3(0.55, 0.08, 0.07), vec3(0.78, 0.16, 0.12), step(0, rel.y))
    col = vec3(mix(col, vec3(mix(red, vec3(0.9, 0.93, 0.98), roofSnow * 0.85)), box))
    col = vec3(mix(col, vec3(0.2, 0.05, 0.05), box * ridge))
  }

  // Frost crystals: needles at a slant of their own in each cell, and a second set across them.
  const fern = (cellSize: number, salt: number) => {
    const fq = vec2(pt / cellSize)
    const fc = floor(fq)
    const angle = low(fc.x + salt, fc.y) * PI
    const ca = sin(angle + PI / 2)
    const sa = sin(angle)
    const along = (pt.x * ca + pt.y * sa) * 0.06
    const across = (pt.y * ca - pt.x * sa) * 0.9
    return noise(vec2(along + salt, across))
  }
  // Lane a holds the frost pattern on the ice, from 0 to 0.6, or above 0.62 for a lit window's patch, with the
  // window's own pace for switching its light on and off.
  const pattern = max(fern(46, 0), fern(31, 50) * 0.92)
  const frosty = smoothstep(0.35, 0.95, pattern) * 0.6 * step(wet, 0) * (1 - land)
  return vec4(col, spill > 0.5 ? 0.63 + 0.37 * high(hc.x + 3, hc.y + 8) : frosty)
})

// The skaters, each on a loop of its own: where one is at a time, in points.
const SKATERS = 4
const skaterAt = (i: number, t: number) => {
  const w = (2 * PI) / (i < 0.5 ? 64 : i < 1.5 ? 96 : i < 2.5 ? 80 : 58)
  const c = i < 0.5 ? vec2(size.x * 0.2, size.y * 0.25) : i < 1.5 ? vec2(size.x * 0.26, size.y * 0.2) : i < 2.5 ? vec2(size.x * 0.36, size.y * 0.09) : vec2(size.x * 0.945, size.y * 0.45)
  const r = i < 0.5 ? vec2(size.x * 0.05, size.y * 0.2) : i < 1.5 ? vec2(size.x * 0.11, size.y * 0.12) : i < 2.5 ? vec2(size.x * 0.17, size.y * 0.05) : vec2(size.x * 0.025, size.y * 0.12)
  const a = t * w * (mod(i, 2) < 0.5 ? 1 : -1) + i * 2
  return vec2(c.x + r.x * sin(a) + (i < 2.5 ? 12 : 4) * sin(a * 3.1), c.y + r.y * (i < 0.5 ? sin(a * 2) * 0.62 : sin(a + 1.2)))
}

// How far a place is from the stroke from a to b.
const toLine = (at: vec2, a: vec2, b: vec2) => {
  const reach = max(length(vec2(b - a)), 0.0001)
  const aim = vec2((b - a) / reach)
  const from = vec2(at - a)
  const along = dot(from, aim)
  const beyond = max(max(-along, along - reach), 0)
  return sqrt(max(dot(from, from) - along * along, 0) + beyond * beyond)
}

// Skate marks: each skater scores the ice as it passes, and the marks fill in again over a few minutes.
const tracks: Buffer = buffer({ scale: 0.5, float: 16, filter: 'linear' }, (p): vec4 => {
  let mark = max(tracks.at(p.cell).r - dt / 200, 0)
  for (let i = 0; i < SKATERS; i++) {
    const a = skaterPos(i, time - dt * 1.1)
    const b = skaterPos(i, time)
    const head = normalize(vec2(b - a + 0.0001))
    const side = vec2(-head.y, head.x)
    const sa = 3 * sin((time - dt) * 2.4 + i)
    const sb = 3 * sin(time * 2.4 + i)
    mark = max(mark, smoothstep(1.8, 0.4, toLine(p.point, vec2(a + side * sa), vec2(b + side * sb))) * 0.9)
  }
  return vec4(mark, 0, 0, 1)
})

// Snow blown across the ice by the wind, in long thin streaks.
const wind = buffer({ scale: 0.25, filter: 'linear' }, p => {
  const pt = p.point
  const streak = noise(vec2(pt.x * 0.006 - time * 0.1, pt.y * 0.05 + 0.5 * sin(pt.x * 0.004 + time * 0.05)))
  const gust = noise(vec2(pt.x * 0.0025 - time * 0.035, pt.y * 0.004 + 4))
  return vec4(smoothstep(0.6, 0.92, streak) * smoothstep(0.38, 0.72, gust), 0, 0, 1)
})

// Frost: the pointer's breath. Where it rests or passes, the value climbs; with no pointer it melts back slowly.
const rime: Buffer = buffer({ scale: 0.5, float: 16, filter: 'linear' }, (p): vec4 => {
  let frost = max(rime.at(p.cell).r - dt / 150, 0)
  for (const f of pointers) {
    const gap = toLine(p.point, f.was, f.at)
    const near = exp(-(gap * gap) / 1300) * (1 - f.down) * step(f.gone, 0.001)
    frost += near * dt * 0.7
  }
  return vec4(clamp(frost, 0, 1), 0, 0, 1)
})

// A crack from a press: rays out from the spot, two broken rings, and crushed ice at the middle.
const RAYS = 9
const crackStar = (rel: vec2, seed: number, reach: number) => {
  const r = length(rel)
  const angle = atan(rel.y, rel.x) + PI
  const wobble = (noise(vec2(r * 0.03, seed)) - 0.5) * 0.9 * min(r / 60, 1)
  const sector = (angle / (2 * PI)) * RAYS + wobble
  const k = floor(sector + 0.5)
  const ray = mod(k, RAYS)
  const long = reach * (0.35 + 0.65 * low(ray, seed))
  const off = (abs(sector - k) / RAYS) * 2 * PI * r
  const rays = smoothstep(2.2, 0.5, off) * step(r, long) * step(0.12, high(ray, seed)) * (1 - (0.6 * r) / long)
  // forks: shorter rays that start part way out
  const forkSector = (angle / (2 * PI)) * 17 + wobble * 1.7 + 0.5
  const fk = floor(forkSector + 0.5)
  const fork = mod(fk, 17)
  const fStart = reach * (0.15 + 0.3 * low(fork, seed + 3))
  const forks = smoothstep(1.8, 0.4, (abs(forkSector - fk) / 17) * 2 * PI * r) * step(fStart, r) * step(r, fStart + reach * 0.35) * step(0.4, high(fork, seed + 3))
  const ringA = reach * (0.2 + 0.07 * low(seed, 5))
  const ringB = reach * (0.48 + 0.1 * high(seed, 9))
  const bend = (noise(vec2(angle * 3, seed + 3)) - 0.5) * 10
  const arcs = step(0.42, low(floor(angle * 2.2), seed))
  const rings = max(smoothstep(1.9, 0.4, abs(r - ringA + bend)), smoothstep(1.9, 0.4, abs(r - ringB + bend)) * 0.8) * arcs
  const crush = smoothstep(13, 2, r) * step(0.45, low(floor(rel.x), floor(rel.y) + seed))
  return clamp(max(max(rays, forks * 0.8), max(rings * 0.85, crush)), 0, 1)
}

// Cracks the person made. Lane r is the crack, which fades over a few minutes; lane g is the gleam at its growing
// tips, gone in about a second, so a press makes one gleam and no more.
const scar: Buffer = buffer({ scale: 0.5, float: 16, filter: 'linear' }, (p): vec4 => {
  const old = scar.at(p.cell)
  let crack = max(old.r - dt / 240, 0)
  let gleam = max(old.g - dt * 1.1, 0)
  let splat = max(old.b - dt / 120, 0)
  for (const f of pointers) {
    const still = step(length(vec2(f.at - f.was)), 3)
    // a press held a moment cracks the ice; a quick tap is a snowball instead
    const live = f.down * step(0.5, knobs.toy) * step(f.gone, 0) * step(0.3, f.age) * step(f.age, 1.7) * still
    const rel = vec2(p.point - f.at)
    const grow = 230 * sqrt(clamp((f.age - 0.3) / 0.8, 0, 1))
    if (landsNow(f.age, f.down, f.over, f.gone) > 0.5 && length(rel) < 26) {
      const ang = atan(rel.y, rel.x)
      const edge = 8 + 4 * noise(vec2(cos(ang) * 1.7 + f.at.x * 0.1, sin(ang) * 1.7))
      const speck = step(0.72, noise(vec2(rel * 0.5 + f.at * 0.01))) * smoothstep(24, 9, length(rel))
      splat = max(splat, max(smoothstep(edge + 1.2, edge - 1, length(rel)), speck * 0.85))
    }
    // Only the ring of ice the crack is reaching this frame is worked out; the rest keeps what it had.
    if (live > 0.5 && length(rel) < grow && length(rel) > grow - 70) {
      const seed = floor(f.at.x * 0.37) + floor(f.at.y * 1.31)
      const c = crackStar(rel, seed, 230)
      crack = max(crack, c)
      gleam = max(gleam, c * smoothstep(grow - 40, grow, length(rel)))
    }
  }
  return vec4(crack, gleam, splat, 1)
})

// A skater seen from above: a jacket, a dark hat, a scarf that streams behind, arms swinging, a shadow beside.
// Answers the premultiplied colour of the skater at a place.
const skaterPaint = (pt: vec2, i: number) => {
  const at = skaterPos(i, time)
  const since = sinceHit(i)
  // a hit skater spins twice round as they slide, ending as they started
  const u = clamp(since / 1.4, 0, 1)
  const spin = 4 * PI * (1 - (1 - u) * (1 - u))
  const going = normalize(vec2(skaterAt(i, time + 0.25) - skaterAt(i, time) + 0.0001))
  const head = vec2(going.x * cos(spin) - going.y * sin(spin), going.x * sin(spin) + going.y * cos(spin))
  const rel = vec2((pt - at) / 0.85)
  const x = dot(rel, head)
  const y = head.x * rel.y - head.y * rel.x
  const stride = sin(time * 2.4 + i)
  // Each skater dressed in colours of their own: red and gold, gold and red, teal and pink, purple and mint.
  const jacket = i < 0.5 ? vec3(0.82, 0.13, 0.11) : i < 1.5 ? vec3(0.97, 0.74, 0.12) : i < 2.5 ? vec3(0.05, 0.62, 0.66) : vec3(0.52, 0.24, 0.78)
  const scarf = i < 0.5 ? vec3(0.97, 0.82, 0.2) : i < 1.5 ? vec3(0.78, 0.12, 0.1) : i < 2.5 ? vec3(1, 0.42, 0.66) : vec3(0.42, 0.95, 0.72)
  const cap = i < 0.5 ? vec3(0.08, 0.09, 0.14) : i < 1.5 ? vec3(0.1, 0.3, 0.75) : i < 2.5 ? vec3(0.96, 0.96, 0.98) : vec3(0.98, 0.5, 0.12)
  const shadowRel = vec2(rel - vec2(5, -4.5))
  const sx = dot(shadowRel, head)
  const sy = head.x * shadowRel.y - head.y * shadowRel.x
  const shadow = smoothstep(1.1, 0.8, length(vec2(sx / 5, sy / 8.5))) * 0.5
  const body = smoothstep(1.06, 0.94, length(vec2(x / 4.2, y / 6.8)))
  const armA = smoothstep(1.1, 0.9, length(vec2((x - 2.5 * stride) / 2.4, (y - 6.6) / 1.7)))
  const armB = smoothstep(1.1, 0.9, length(vec2((x + 2.5 * stride) / 2.4, (y + 6.6) / 1.7)))
  const hat = smoothstep(3, 2.4, length(vec2(x - 0.8, y)))
  const scarfLine = smoothstep(1.3, 0.7, toLine(vec2(x, y), vec2(-1, 1.5), vec2(-10, 3 + 2.2 * sin(time * 5 + i))))
  const blade = smoothstep(0.7, 0.2, toLine(vec2(x, y), vec2(-3, 3 * stride), vec2(-11, 5 * stride)))
  const cover = max(max(max(body, armA), max(armB, hat)), max(scarfLine, blade))
  let col = vec3(mix(jacket, jacket * 0.6, step(0, -y) * 0.5))
  col = vec3(mix(col, vec3(0.7, 0.78, 0.86), blade))
  col = vec3(mix(col, scarf, scarfLine))
  col = vec3(mix(col, cap, hat))
  // a puff of snow bursting off them
  const pf = clamp(since / 0.8, 0, 1)
  const from = vec2(pt - at)
  const puff = smoothstep(2.4, 0.4, abs(length(from) - 3 - 13 * pf)) * step(0.45, noise(vec2(from * 0.45 + i * 7))) * (1 - pf)
  col = vec3(mix(col, vec3(0.95, 0.97, 1), puff))
  return { cover: max(cover, puff), shadow, col }
}

// Ice floes drifting down the lead with the current, each turning slowly. x, y and size in points.
const FLOES = 11
const floeAt = (k: number) => {
  const s = fract(low(k, 3) + time / (70 + 50 * high(k, 3)))
  const y = size.y * (1.08 - 1.16 * s)
  return vec3(leadX(y) + (low(k, 8) * 2 - 1) * 0.5 * leadHalf(y), y, 5 + 8 * high(k, 8))
}

// Two kayaks, one paddling up the lead and one coming down it.
const kayakAt = (k: number, t: number) => {
  const s = fract(t / (k < 0.5 ? 150 : 120) + k * 0.5)
  const y = k < 0.5 ? size.y * (-0.08 + 1.16 * s) : size.y * (1.08 - 1.16 * s)
  return vec2(leadX(y) + (k < 0.5 ? -0.18 : 0.2) * leadHalf(y), y)
}

// ---- Snowballs. A quick tap on the lake throws one from below the window; it arcs out and lands
// where the tap was half a second later. A skater it hits spins out and slides; a kayak it hits rocks and splashes.
// A press held still still cracks the ice.
const FLIGHT = 0.5
// 1 for a pointer that was a quick tap and has let go, else 0. Over the app as well as the bare backdrop: in the
// desktop app the chat column counts as app, and most of the lake shows through it.
const tapOf = (age: number, down: number, over: number, gone: number) => down * step(0.0001, gone) * step(0.5, knobs.toy) + 0 * over * step(age - gone, 0.3)
// 1 on the frame a tap's snowball lands.
const landsNow = (age: number, down: number, over: number, gone: number) => tapOf(age, down, over, gone) * step(FLIGHT, gone) * step(gone - dt, FLIGHT)
// Where a snowball is thrown from: below the window, under the chat, leaning toward where it is going.
const throwFrom = (target: vec2) => vec2(size.x * 0.5 + (target.x - size.x * 0.5) * 0.35, -30)

// Who was hit, and when: texel 0 to 3 the skaters, 4 and 5 the kayaks. r the time of the hit, g and b the way it was
// knocked, a 1 once hit at all.
const hits: Buffer = buffer({ size: [8, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const k = p.cell.x
  let out = vec4(hits.at(p.cell))
  for (const f of pointers) {
    const land = landsNow(f.age, f.down, f.over, f.gone)
    const who = k < 3.5 ? skaterPos(k, time) : kayakPos(k - 4, time)
    const gap = vec2(who - f.at)
    if (land * step(length(gap), k < 3.5 ? 17 : 26) * step(k, 5.5) > 0.5) {
      const away = normalize(vec2(gap + vec2(0.01, 0.013)))
      out = vec4(time, away.x, away.y, 1)
    }
  }
  return out
})
// Seconds since one was last hit (99 if never), and the way it was knocked.
const sinceHit = (k: number) => {
  const h = hits.at(vec2(k, 0))
  return h.a > 0.5 ? time - h.r : 99
}
const knockedTo = (k: number) => {
  const h = hits.at(vec2(k, 0))
  return vec2(h.g, h.b)
}
// A hit skater slides off and comes back over two seconds; a hit kayak drifts a little.
const skaterPos = (i: number, t: number) => vec2(skaterAt(i, t) + knockedTo(i) * 26 * sin(PI * clamp(sinceHit(i) / 2.2, 0, 1)))
const kayakPos = (k: number, t: number) => vec2(kayakAt(k, t) + knockedTo(k + 4) * 12 * sin(PI * clamp(sinceHit(k + 4) / 2, 0, 1)))

// A kayak from above: a pointed hull, a cockpit, the paddler, a paddle that dips on each side in turn, a wake behind.
const kayakPaint = (pt: vec2, k: number) => {
  const at = kayakPos(k, time)
  const since = sinceHit(k + 4)
  // rocking after a hit: the bow swings side to side and settles
  const rock = 0.55 * exp(-since * 1.5) * sin(since * 11)
  const straight = normalize(vec2(kayakAt(k, time + 0.5) - kayakAt(k, time) + 0.0001))
  const ahead = vec2(straight.x * cos(rock) - straight.y * sin(rock), straight.x * sin(rock) + straight.y * cos(rock))
  const rel = vec2((pt - at) / 0.85)
  const u = dot(rel, ahead)
  const v = ahead.x * rel.y - ahead.y * rel.x
  const ends = max(1 - (u / 21) * (u / 21), 0)
  const hull = smoothstep(0.5, -0.5, abs(v) - 4.6 * pow(ends, 0.6))
  const ridge = smoothstep(0.9, 0.2, abs(v)) * hull
  const cockpit = smoothstep(1.05, 0.95, length(vec2(u / 5.5, v / 3.3)))
  const jacket = smoothstep(1.05, 0.9, length(vec2(u / 3.8, v / 4.4)))
  const head = smoothstep(2.4, 1.9, length(vec2(u - 0.8, v)))
  const stroke = time * 2.3 + k * 1.7
  const reach = vec2(4.5 * sin(stroke), 13)
  const shaft = smoothstep(0.8, 0.3, toLine(vec2(u, v), vec2(reach * -1), reach))
  const blades = max(smoothstep(1.1, 0.8, length(vec2((u - reach.x) / 1.6, (v - reach.y) / 3))), smoothstep(1.1, 0.8, length(vec2((u + reach.x) / 1.6, (v + reach.y) / 3))))
  const back = -u - 20
  let wake = back > 0 ? smoothstep(1.2, 0.2, abs(abs(v) - back * 0.3 - 1)) * exp(-back / 45) * 0.45 : 0
  // the splash: a ring of white water spreading from the boat, and drops thrown up around it
  const sp = clamp(since / 1.1, 0, 1)
  const out = length(vec2(pt - at))
  const ring = smoothstep(2, 0.3, abs(out - 8 - 34 * sp)) * (1 - sp)
  const drops = step(0.7, noise(vec2(vec2(pt - at) * 0.35 + floor(since * 6)))) * smoothstep(30 * sp + 14, 30 * sp + 4, out) * (1 - sp)
  wake = max(wake, max(ring, drops * 0.8))
  const shell = k < 0.5 ? vec3(0.96, 0.75, 0.1) : vec3(0.8, 0.14, 0.1)
  const coat = k < 0.5 ? vec3(0.82, 0.13, 0.1) : vec3(0.98, 0.78, 0.18)
  let col = vec3(mix(shell, shell * 1.25, ridge * 0.4))
  col = vec3(mix(col, vec3(0.05, 0.06, 0.08), cockpit))
  col = vec3(mix(col, coat, jacket))
  col = vec3(mix(col, vec3(0.07, 0.08, 0.11), head))
  col = vec3(mix(col, vec3(0.16, 0.17, 0.2), max(shaft, blades)))
  const cover = max(max(hull, jacket), max(shaft, blades))
  const shadow = smoothstep(0.5, -0.5, abs(v + 3) - 4.6 * pow(max(1 - ((u - 3) / 21) * ((u - 3) / 21), 0), 0.6)) * 0.45
  return { cover, col, wake, shadow }
}

// How much of a place lies under the chat, where everything is drawn darker and quieter.
const underChat = (uv: vec2) => {
  const left = mix(0.3, 0.24, knobs.deck)
  const right = mix(0.77, 0.68, knobs.deck)
  return smoothstep(left - 0.03, left + 0.02, uv.x) * smoothstep(right + 0.03, right - 0.02, uv.x)
}

const view = picture(p => {
  const uv = p.uv
  const base = ice.sample(uv)
  let col = vec3(base.rgb)

  col = vec3(mix(col, vec3(0.72, 0.8, 0.9), wind.sample(uv).r * 0.22))
  // The marks and the cracks are kept at half sharpness; a firm edge puts the line back.
  col = vec3(mix(col, vec3(0.6, 0.73, 0.88), smoothstep(0.15, 0.6, tracks.sample(uv).r) * 0.5))

  const breath = rime.sample(uv).r
  const lit = step(0.62, base.a)
  const fernAt = min(base.a / 0.6, 1) * (1 - lit)
  const frost = smoothstep(1.02 - breath, 1.1 - breath, fernAt) * smoothstep(0, 0.12, breath) * step(0.01, fernAt)
  col = vec3(mix(col, vec3(0.8, 0.89, 0.98), frost * 0.85))

  const wet = inLead(p.point)
  const water = smoothstep(0, 2, wet)
  const cracked = vec4(scar.sample(uv) * (1 - water))
  col = vec3(mix(col, vec3(0.9, 0.96, 1), smoothstep(0.12, 0.55, cracked.r) * 0.92 * min(cracked.r * 3, 1)))
  col = vec3(col + vec3(0.3, 0.55, 0.85) * cracked.g * 0.45)
  col = vec3(mix(col, vec3(0.93, 0.96, 1), smoothstep(0.08, 0.45, cracked.b) * 0.92))

  // Snowballs in the air, each with its shadow on the ice below, and the splash where one lands in the water.
  for (const f of pointers) {
    const tap = tapOf(f.age, f.down, f.over, f.gone)
    const s = f.gone / FLIGHT
    const ground = vec2(mix(throwFrom(f.at), f.at, min(s, 1)))
    const lift = 70 * sin(PI * min(s, 1))
    const rad = 3.4 + 2.4 * sin(PI * min(s, 1))
    const flying = tap * step(s, 1)
    col = vec3(mix(col, vec3(0.01, 0.03, 0.06), smoothstep(rad + 1.2, rad - 1.5, length(vec2(p.point - ground))) * 0.35 * flying))
    const ballRel = vec2(p.point - ground - vec2(0, lift))
    col = vec3(mix(col, vec3(mix(vec3(0.72, 0.8, 0.9), vec3(1, 1, 1), smoothstep(-rad, rad, ballRel.x * -0.6 + ballRel.y * 0.8))), smoothstep(rad + 0.7, rad - 0.7, length(ballRel)) * flying))
    const after = (f.gone - FLIGHT) * 2
    const inWater = tap * step(1, s) * step(0, inLead(f.at)) * (1 - min(after, 1))
    col = vec3(mix(col, vec3(0.85, 0.93, 1), smoothstep(1.8, 0.2, abs(length(vec2(p.point - f.at)) - 3 - 26 * after)) * inWater * 0.85))
  }

  // The open water moves with the current: a slow swell and fine ripples, both carried down the lead.
  const flow = vec2(p.point.x, p.point.y + time * 9)
  const swell = noise(vec2(flow * 0.018))
  const ripple = smoothstep(0.7, 0.93, noise(vec2(flow.x * 0.09, flow.y * 0.022)))
  const waterCol = vec3(mix(vec3(0.006, 0.035, 0.06), vec3(0.02, 0.085, 0.125), swell) + vec3(0.1, 0.17, 0.22) * ripple * 0.35)
  col = vec3(mix(col, waterCol, water))

  // The village: each lamp breathes at a pace of its own, snow drifts down through its light, and the windows of
  // the houses go on and off now and then, slowly.
  for (let k = 0; k < LAMPS; k++) {
    const d = length(vec2(p.point - lampAt(k)))
    const breathe = 0.82 + 0.12 * sin(time * (0.6 + 0.13 * k) + k * 2) + 0.06 * sin(time * 1.9 + k * 5)
    const glow = exp(-d / 14) * 0.9 + exp(-d / 62) * 0.38
    col = vec3(col + LAMP * glow * breathe * lampsOn())
    col = vec3(mix(col, vec3(1, 0.95, 0.82), smoothstep(2.4, 1.2, d) * (0.35 + 0.65 * lampsOn())))
    const fall = vec2(p.point + vec2(time * 7 + k * 40, time * 16))
    const flake = step(0.965, low(floor(fall.x / 5), floor(fall.y / 5) + k * 31)) * smoothstep(0.9, 0.2, length(vec2(fall / 5 - floor(fall / 5) - 0.5)) * 2.2)
    col = vec3(mix(col, vec3(1, 0.93, 0.8), flake * min(glow * 1.6, 0.9) * lampsOn()))
  }
  // Each window draws lots at a pace of its own, every 9 to 30 seconds: on more often than off, and the change
  // fades over a second or two, so no window ever blinks.
  const pace = (base.a - 0.63) / 0.37
  const turn = time / (9 + 21 * pace) + pace * 13
  const lot = floor(turn)
  const was = step(0.38, low(lot - 1, pace * 977))
  const now = step(0.38, low(lot, pace * 977))
  const windowOn = mix(was, now, smoothstep(0, 0.12, fract(turn)))
  col = vec3(col + LAMP * 0.55 * lit * windowOn * lampsOn())

  // The light of the hour: a grey-blue winter day lifts the whole lake, and sunrise and sunset wash it pink and gold.
  const sun = sunUp()
  const dayCol = vec3(min(vec3(col * 1.75 + vec3(0.1, 0.14, 0.2)), vec3(0.94, 0.97, 1)))
  col = vec3(mix(col, dayCol, sun * 0.8))
  const glowing = golden()
  col = vec3(mix(col, vec3(col * vec3(1.3, 0.98, 0.9) + vec3(0.13, 0.05, 0.08)), glowing * 0.55))

  // Under the chat the ice goes darker and quieter, so the words stay easy to read, darker still by day.
  col = vec3(mix(col, vec3(DEEP + (col - DEEP) * mix(0.4, 0.22, sun)), underChat(uv)))
  return vec4(col, 1)
})

// What moves on the ice and the water is laid over the picture as small squares, each drawn only where it is.
const cornerOf = (v: number) => vec2(v == 1 || v == 2 || v == 4 ? 1 : -1, v == 2 || v == 4 || v == 5 ? 1 : -1)
const squareAt = (middle: vec2, corner: vec2, half: number) => vec2((middle + corner * half) / size * 2 - 1)
// One premultiplied colour laid over another.
const over = (top: vec4, under: vec4) => vec4(top + under * (1 - top.a))
// A colour with a coverage, premultiplied, quieter under the chat as the picture is.
const ink = (col: vec3, cover: number, uv: vec2) => vec4(col * cover * (1 - 0.55 * underChat(uv)), cover * (1 - 0.55 * underChat(uv)))

const floes = shapes(
  { count: 6, instances: FLOES, cover: 0.04, draw: 'triangles' },
  (v, i) => {
    const c = floeAt(i)
    const corner = cornerOf(v)
    return { at: squareAt(c.xy, corner, c.z * 1.6 + 5), a: vec4(corner * (c.z * 1.6 + 5), c.z, i), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const rel = spot.a.xy
    const k = spot.a.w
    const d = length(rel)
    const water = smoothstep(0, 2, inLead(spot.point))
    const turn = low(k, 13) * 6.3 + time * 0.05 * (high(k, 13) - 0.5)
    const angle = atan(rel.y, rel.x) - turn
    const edge = spot.a.z * (0.8 + 0.35 * noise(vec2(vec2(cos(angle), sin(angle)) * 1.6 + k * 7)))
    const shadow = ink(vec3(0, 0.01, 0.02), smoothstep(edge + 1, edge - 1, length(vec2(rel - vec2(3, -2.5)))) * 0.45 * water, spot.uv)
    const halo = ink(vec3(0.08, 0.3, 0.4), smoothstep(edge * 1.45, edge * 1.05, d) * 0.4 * water, spot.uv)
    const light = clamp(0.8 + 0.35 * dot(vec2(rel / max(d, 0.001)), vec2(-0.6, 0.6)) * smoothstep(edge * 0.4, edge, d), 0.55, 1.1)
    const top = ink(vec3(vec3(0.78, 0.86, 0.95) * light), smoothstep(edge + 0.8, edge - 0.6, d) * water, spot.uv)
    return over(top, over(halo, shadow))
  },
)

const kayaks = shapes(
  { count: 6, instances: 2, cover: 0.05, draw: 'triangles' },
  (v, i) => {
    const corner = cornerOf(v)
    return { at: squareAt(kayakPos(i, time), corner, 56), a: vec4(corner * 56, i, 0), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const boat = kayakPaint(spot.point, spot.a.z)
    const water = smoothstep(0, 2, inLead(spot.point))
    const wake = ink(vec3(0.75, 0.85, 0.95), boat.wake * water, spot.uv)
    const shadow = ink(vec3(0, 0.01, 0.02), boat.shadow * water, spot.uv)
    return over(ink(boat.col, boat.cover, spot.uv), over(shadow, wake))
  },
)

const skaters = shapes(
  { count: 6, instances: SKATERS, cover: 0.02, draw: 'triangles' },
  (v, i) => {
    const corner = cornerOf(v)
    return { at: squareAt(skaterPos(i, time), corner, 22), a: vec4(corner * 22, i, 0), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const s = skaterPaint(spot.point, spot.a.z)
    return over(ink(s.col, s.cover, spot.uv), ink(vec3(0, 0.01, 0.02), s.shadow, spot.uv))
  },
)


// Fireworks, while a show runs: four bursts two seconds long, half a second apart, each in a new place and
// colour, their sparks falling as they fade, with a soft glow around each. Drawn as squares that shrink to nothing when no
// show runs, and added as light.
const burstAt = (b: number) => {
  const ph = (time + b * 0.5) / 2
  const n = floor(ph)
  const t = fract(ph)
  return vec4(size.x * (0.08 + 0.84 * low(n, b + 11)), size.y * (0.45 + 0.47 * high(n, b + 11)) - 34 * t * t, n, t)
}
const bursts = shapes(
  // Four squares 350 points a side are about a third of a window: cover is charged above that, never under it.
  { count: 6, instances: 4, cover: 0.4, draw: 'triangles', blend: 'add' },
  (v, i) => {
    const c = burstAt(i)
    const corner = cornerOf(v)
    return { at: squareAt(c.xy, corner, 175), a: vec4(i, c.z, c.w, 0), b: vec4(c.xy, 0, 0), hide: knobs.fw < 0.001 }
  },
  spot => {
    const b = spot.a.x
    const n = spot.a.y
    const t = spot.a.z
    const rel = vec2(spot.point - spot.b.xy)
    const reach = (95 + 70 * high(n, b + 3)) * (1 - exp(-3.2 * t))
    const d = length(rel)
    const seg = (2 * PI) / 16
    const ang = atan(rel.y, rel.x) + low(n, b + 7) * seg
    const side = abs(ang - floor(ang / seg + 0.5) * seg) * d
    const trail = smoothstep(2.2, 0.5, side) * smoothstep(reach * 0.5, reach * 0.95, d) * smoothstep(reach + 3, reach - 1, d)
    const spark = smoothstep(3.4, 1, length(vec2(side, d - reach)))
    const halo = smoothstep(reach * 1.5 + 10, 0, d) * 0.09
    const life = (1 - t) * (1 - t) * smoothstep(0, 0.05, t)
    const pick = low(n, b + 5) * 6
    const hue = pick < 1 ? vec3(1, 0.3, 0.37) : pick < 2 ? vec3(1, 0.83, 0.3) : pick < 3 ? vec3(0.3, 0.89, 1) : pick < 4 ? vec3(1, 0.48, 0.85) : pick < 5 ? vec3(0.71, 1, 0.42) : vec3(1, 1, 1)
    const light = (trail * 0.75 + spark + halo) * life * knobs.fw * (1 - 0.6 * underChat(spot.uv))
    return vec4(hue * light, 0)
  },
)

export default shader({ fps: 30, passes: [ice, hits, tracks, wind, rime, scar, view, floes, kayaks, skaters, bursts] })
