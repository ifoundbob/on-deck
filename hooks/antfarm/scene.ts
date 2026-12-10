// The Ant Farm, alive. Over the still (antfarm.ts) a
// colony digs: each ant walks the tunnels it knows and, at their ends, digs on into the soil toward a spot of its own,
// a crumb at a time. The tunnels are kept in a buffer that lasts from frame to frame, so every one stays dug. Ants that
// have dug a mouthful carry it up and drop it by the entrance, where the spoil heaps up. Now and then one widens a
// chamber. Live: busy (1 while Claude is working) brings the colony out and speeds the digging; age (the colony's day,
// 0 to 1) and colony (its seed) let a fresh start redraw the network grown so far. A tap drops a crumb of food and the
// ants nearby dig toward it. A celebration rains sugar on the surface and the whole colony runs up for it.
import {
  PI, abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, int, length, max, min, mix, picture, pointers, pow, scene,
  shader, shapes, sin, size, smoothstep, step, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// day: the hour over 24, on the farm's own sun (up at 6.5, down at 18.5, mapped from today's real sunrise and sunset).
// wx: the weather on one ladder: 0 to 2 cloud, 2 to 3 rain, 3 to 4 a thunderstorm.
const knobs = values({ deck: [0, 1], fw: [0, 1], toy: [0, 1], busy: [0, 1], age: [0, 1], colony: [0, 1000], day: [0, 1], wx: [0, 4] })

// The still's numbers (antfarm.ts): the drawing is 1600 x 1000, the soil starts at SURFACE, the frame is FRAME wide.
const SURFACE = 236
const FRAME = 26
const W = 1600
const H = 1000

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

// The still fills the window (xMidYMid slice); its y runs down, the shader's up.
const fit = () => max(size.x / W, size.y / H)
const vbOf = (pt: vec2) => vec2((pt.x - size.x * 0.5) / fit() + 800, 500 - (pt.y - size.y * 0.5) / fit())
const uvOf = (vb: vec2) => vec2(((vb.x - 800) * fit() + size.x * 0.5) / size.x, ((500 - vb.y) * fit() + size.y * 0.5) / size.y)

// ---- The sky over the farm: the time of day and the weather ----
const hourNow = () => knobs.day * 24
const sunUp = () => smoothstep(5.8, 7.4, hourNow()) * smoothstep(19.2, 17.6, hourNow())
const golden = () => exp(-((hourNow() - 6.8) * (hourNow() - 6.8)) / 0.7) + exp(-((hourNow() - 18.2) * (hourNow() - 18.2)) / 0.7)
const cloudy = () => min(knobs.wx * 0.5, 1)
const wet = () => clamp(knobs.wx - 2, 0, 1)
const storm = () => clamp(knobs.wx - 3, 0, 1)
const noise = (q: vec2) => {
  const i = floor(q)
  const f = vec2(q - i)
  const u = vec2(f * f * (3 - f * 2))
  return mix(mix(low(i.x, i.y), low(i.x + 1, i.y), u.x), mix(low(i.x, i.y + 1), low(i.x + 1, i.y + 1), u.x), u.y)
}
const fbm = (q: vec2) => noise(q) * 0.55 + noise(vec2(q * 2.1 + 7.3)) * 0.3 + noise(vec2(q * 4.3 + 1.7)) * 0.15
// The still's own sky, so the shader knows which of its pixels are air: the gradient, and its clouds and sun.
const STILL_TOP = vec3(0.561, 0.765, 0.902)
const STILL_MID = vec3(0.812, 0.902, 0.937)
const STILL_LOW = vec3(0.933, 0.953, 0.886)
const stillSky = (y: number) => {
  const t = y / SURFACE
  return t < 0.7 ? vec3(mix(STILL_TOP, STILL_MID, t / 0.7)) : vec3(mix(STILL_MID, STILL_LOW, (t - 0.7) / 0.3))
}
const puff = (q: vec2, x: number, y: number, w: number) => {
  const h = w * 0.32
  let d = length(vec2((q.x - x) / (w * 0.5), (q.y - y) / (h * 0.5)))
  d = min(d, length(vec2(q.x - (x - w * 0.18), q.y - (y - h * 0.35))) / (h * 0.55))
  d = min(d, length(vec2(q.x - (x + w * 0.1), q.y - (y - h * 0.55))) / (h * 0.7))
  d = min(d, length(vec2(q.x - (x + w * 0.3), q.y - (y - h * 0.2))) / (h * 0.45))
  return step(d, 1.12)
}
const stillCloud = (q: vec2) => max(max(max(puff(q, 250, 78, 150), puff(q, 820, 60, 190)), max(puff(q, 1150, 104, 120), puff(q, 1530, 66, 110))), step(length(vec2(q - vec2(1390, 86))), 61))
// The sky at a point: night to day by the sun, gold at either end, greyed by cloud; stars, the sun or the moon on an arc,
// drifting clouds as thick as the weather, a lightning flash in a storm.
const boltA = () => {
  const k = floor(time / 6.5)
  const t = fract(time / 6.5) * 6.5 - 2 * low(k, 41)
  return storm() * step(0.45, low(k, 17)) * step(0, t) * step(t, 0.32) * (0.55 + 0.45 * step(0.5, fract(t * 14)))
}
const skyAt = (q: vec2) => {
  const t = clamp(q.y / SURFACE, 0, 1)
  const up = sunUp()
  const gold = golden()
  const c = cloudy()
  const day = vec3(mix(vec3(0.33, 0.6, 0.86), vec3(0.8, 0.89, 0.93), t))
  const night = vec3(mix(vec3(0.015, 0.025, 0.08), vec3(0.06, 0.08, 0.18), t))
  const dusk = vec3(mix(vec3(0.28, 0.24, 0.5), vec3(1, 0.62, 0.36), t * t))
  let col = vec3(mix(night, day, up))
  col = vec3(mix(col, dusk, clamp(gold, 0, 1) * 0.85))
  const grey = vec3(mix(vec3(0.1, 0.11, 0.15), vec3(0.62, 0.66, 0.7), up))
  col = vec3(mix(col, grey, c * 0.78))
  // stars
  const cell = floor(vec2(q / 9))
  const star = step(0.985, low(cell.x, cell.y + 77)) * smoothstep(1.4, 0.3, length(vec2(q - (cell + vec2(low(cell.x, cell.y + 5), high(cell.x, cell.y + 5))) * 9)))
  col = vec3(col + vec3(0.9, 0.92, 1) * star * (1 - up) * (1 - c) * (0.6 + 0.4 * sin(time * 2 + cell.x)))
  // the sun, rising on the left and setting on the right
  const sa = clamp((hourNow() - 6.5) / 12, -0.1, 1.1)
  const sun = vec2(mix(140, 1460, sa), 210 - 165 * sin(PI * clamp(sa, 0, 1)))
  const sd = length(vec2(q - sun))
  const sunCol = vec3(mix(vec3(1, 0.97, 0.82), vec3(1, 0.62, 0.3), clamp(gold, 0, 1)))
  const veil = 1 - c * 0.85
  col = vec3(col + sunCol * (smoothstep(30, 26, sd) + 0.35 * exp(-sd / 70)) * smoothstep(0, 0.15, up) * veil)
  // the moon, across the night
  const ma = fract((hourNow() - 18.5 + 24) / 24) * 2
  const moon = vec2(mix(140, 1460, ma), 210 - 150 * sin(PI * clamp(ma, 0, 1)))
  const md = length(vec2(q - moon))
  const lit = smoothstep(19, 17, md) * smoothstep(15, 18, length(vec2(q - moon - vec2(8, -5))))
  col = vec3(col + vec3(0.92, 0.93, 0.85) * (lit + 0.15 * exp(-md / 40)) * (1 - up) * step(ma, 1) * veil)
  // clouds, drifting, more and heavier with the weather
  const n = fbm(vec2(q.x / 240 - time * 0.006, q.y / 70 + 3))
  const amount = smoothstep(0.72 - c * 0.42, 0.88 - c * 0.3, n) * smoothstep(SURFACE - 40, 60, q.y + 40 * c)
  const lightC = vec3(mix(vec3(0.16, 0.17, 0.24), vec3(mix(vec3(1, 1, 1), vec3(1, 0.78, 0.66), clamp(gold, 0, 1) * 0.7)), up))
  const cloudCol = vec3(mix(lightC, lightC * 0.55, c * 0.8) * (0.86 + 0.14 * fbm(vec2(q / 30 + 9))))
  col = vec3(mix(col, cloudCol, amount))
  col = vec3(col + vec3(0.85, 0.88, 1) * boltA() * 0.8)
  return col
}

// The colony's entrance on the surface, by its seed.
const seedOf = () => floor(knobs.colony + 0.5)
const entrance = () => vec2(420 + 760 * low(seedOf(), 3), SURFACE)

// Distance from a point to a segment.
const toLine = (p: vec2, a: vec2, b: vec2) => {
  const ab = vec2(b - a)
  const t = clamp(((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / max(ab.x * ab.x + ab.y * ab.y, 0.0001), 0, 1)
  return length(vec2(p - (a + ab * t)))
}

// The queen's chamber, deep down below the entrance, by the colony's seed.
const queenAt = () => vec2(clamp(entrance().x + (low(seedOf(), 5) - 0.5) * 520, 220, W - 220), H - FRAME - 74)
// The shaft the founding queen dug down to it: four wandering legs.
const shaftPoint = (k: number) => {
  const t = k / 4
  const wob = k == 0 || k == 4 ? 0 : (low(seedOf(), k + 60) - 0.5) * 160
  return vec2(mix(entrance(), queenAt(), t) + vec2(wob, 0))
}

// The farm's own state, one texel: the colony seen last (a new one shakes the glass, etch-a-sketch style, and the soil
// settles fresh), when that shake began, and when the nuptial flight began (-99: none).
const farm: Buffer = buffer({ size: [6, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  // texels 1-5: the founding shaft's points, worked out once a frame here instead of in every pixel
  if (p.cell.x > 0.5) return vec4(shaftPoint(floor(p.cell.x) - 1), 0, 0)
  const was = farm.at(p.cell)
  if (first) return vec4(seedOf(), -99, -99, 0)
  let seen = was.r
  let shook = was.g
  let flew = was.b
  // a clock that started over (the theme switched away and back, the buffer kept) would leave these in the future and
  // the ants hidden for good: forget them
  if (shook > time + 0.1) shook = -99
  if (flew > time + 0.1) flew = -99
  if (abs(seedOf() - seen) > 0.5) {
    seen = seedOf()
    shook = time
  }
  const isFlying = flew > -1 && time - flew < 12
  if (!isFlying) flew = knobs.fw > 0.5 && (flew < -1 || time - flew >= 12) ? time : knobs.fw > 0.5 ? flew : -99
  return vec4(seen, shook, flew, 0)
})
const shakeT = () => time - farm.at(vec2(0, 0)).g
const isShaking = () => step(shakeT(), 1.8)
const flightT = () => {
  const f = farm.at(vec2(0, 0)).b
  return f < -1 ? -1 : time - f
}
// What a colony starts with: the founding queen's shaft and her chamber, and the way home from them.
const founded = (q: vec2): vec3 => {
  let open = 0
  let back = vec2(0, -1)
  for (let k = 0; k < 4; k++) {
    const a = vec2(farm.at(vec2(k + 1, 0)).xy)
    const b = vec2(farm.at(vec2(k + 2, 0)).xy)
    const leg = smoothstep(6.5, 4, toLine(q, a, b))
    if (leg > open + 0.01) back = vec2((a - b) / max(length(vec2(a - b)), 0.01))
    open = max(open, leg)
  }
  const royal = smoothstep(1.05, 0.9, length(vec2((q - farm.at(vec2(5, 0)).xy) / vec2(62, 24))))
  if (royal > open + 0.01) back = vec2(0, -1)
  return vec3(max(open, royal), back.x, back.y)
}

// The network a colony has dug by its age: five galleries from the entrance, each seven legs long, wandering down,
// ending in a chamber. Drawn once, when the farm starts (or starts again), so a restart keeps a colony's progress.
const GALLERIES = 5
const LEGS = 7
const grown = (q: vec2) => {
  const seed = seedOf()
  // at least the first gallery's first two legs and its chamber, so a new farm is never bare
  const reach = max(knobs.age * GALLERIES * LEGS, 2.2)
  let open = 0
  let back = vec2(0, -1)
  for (let g = 0; g < GALLERIES; g++) {
    let at = vec2(entrance())
    let heading = mix(0.32, PI - 0.32, (g + 0.5) / GALLERIES) + (low(seed + g, 7) - 0.5) * 0.4
    for (let j = 0; j < LEGS; j++) {
      const n = g * LEGS + j
      heading = clamp(heading + (low(seed + g * 13, j + 1) - 0.5) * 0.9, 0.12, PI - 0.12)
      const len = 70 + 70 * high(seed + g, j + 5)
      const to = vec2(clamp(at.x + cos(heading) * len, FRAME + 30, W - FRAME - 30), min(at.y + sin(heading) * len, H - FRAME - 30))
      const shown = clamp(reach - n, 0, 1)
      const end = vec2(at + (to - at) * shown)
      const leg = smoothstep(6.5, 4, toLine(q, at, end)) * step(0.001, shown)
      if (leg > open + 0.01) back = vec2(-cos(heading), -sin(heading))
      open = max(open, leg)
      // a chamber at the end of every third leg, once that leg is dug
      if (j == 2 || j == 6) {
        const c = vec2((q - to) * vec2(1, 1.8))
        const room = smoothstep(27, 23, length(c)) * step(1, reach - n)
        if (room > open + 0.01) back = vec2(-cos(heading), -sin(heading))
        open = max(open, room)
      }
      at = to
    }
  }
  const f = founded(q)
  if (f.x > open + 0.01) back = vec2(f.y, f.z)
  return vec3(max(open, f.x), back.x, back.y)
}

// The last crumb dropped by a tap (toy on): where (x, y in the drawing) and when. Ants within reach dig to it for 40 s.
const food: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  let out = vec4(first ? vec4(0, 0, -999, 0) : food.at(p.cell))
  for (const f of pointers) {
    const at = vbOf(f.at)
    const isFresh = f.down * step(f.age, 0.1) * step(0.5, knobs.toy) * step(SURFACE + 4, at.y) * step(at.y, H - FRAME) * step(FRAME, at.x) * step(at.x, W - FRAME)
    if (isFresh > 0.5) out = vec4(at.x, at.y, time, 1)
  }
  return out
})
const hasFood = (c: vec4) => step(0.5, c.w) * step(time - c.z, 40) * step(c.z - 0.5, time)

// The colony: ANTS ants, two texels each. Row 0: where (x, y, in the drawing), heading, and what it is doing: 0 heading
// out to dig toward a spot of its own, 1 carrying spoil up, 2 widening a chamber; plus 4 while its jaws are in the soil
// (only then does it carve, so walking the old tunnels never widens them). Row 1: how much it has dug since it last
// emptied, when it last picked a new spot, its spot (x, y).
const ANTS = 28
const R = 4.8
const modeOf = (w: number) => w - 4 * step(3.5, w)
const isDigging = (w: number) => step(3.5, w)
const isCarry = (w: number) => step(0.5, modeOf(w)) * step(modeOf(w), 1.5)
// A spot somewhere in the soil nobody has dug yet: three tries, the first that is still soil.
const freshSpot = (i: number, n: number) => {
  let spot = vec2(0, 0)
  let found = 0
  for (let k = 0; k < 3; k++) {
    const c = vec2(FRAME + 70 + (W - 2 * FRAME - 140) * low(i * 7 + k, n), SURFACE + 70 + (H - SURFACE - FRAME - 110) * high(i * 7 + k, n))
    const isSoil = step(tunnels.sample(vec2(c.x / W, c.y / H)).r, 0.2)
    if (found < 0.5 && isSoil > 0.5) {
      spot = vec2(c)
      found = 1
    }
    if (k == 2 && found < 0.5) spot = vec2(c)
  }
  return spot
}
// Somewhere for a forager to go: most often to a digger at its work (a little behind it, in the tunnel it has dug), now
// and then out on the grass. Never just the entrance, or the whole colony would mill about there.
// Somewhere for a forager to go, spread through the whole network rather than round the diggers: a point part way along
// the line from the entrance to one of the diggers (the galleries run roughly that way), kept only if it is open tunnel.
// Eight tries; else a spot out on the grass.
const busySpot = (i: number, n: number) => {
  let spot = vec2(FRAME + 60 + (W - 2 * FRAME - 120) * high(i, n + 7), SURFACE - 3)
  const toQueen = step(0.85, low(i, n + 304))
  if (toQueen > 0.5) spot = vec2(queenAt() + vec2(44, 6))
  let found = max(step(0.8, high(i, n + 301)), toQueen)
  for (let k = 0; k < 8; k++) {
    const d = ants.at(vec2(floor(low(i * 8 + k, n + 300) * 5), 0))
    const along = 0.15 + 0.8 * high(i * 8 + k, n + 302)
    const c = vec2(mix(entrance(), d.xy, along) + vec2(low(i * 8 + k, n + 303) - 0.5, high(i * 8 + k, n + 303) - 0.5) * 16)
    if (found < 0.5 && d.x > 0 && tunnels.sample(vec2(c.x / W, c.y / H)).r > 0.6) {
      spot = vec2(c)
      found = 1
    }
  }
  return spot
}
// How many ants are out: a dozen while Claude rests, the whole colony while it works. The rest wait in the nest.
// How many ants the queen has raised so far: a few at dawn of a colony, the whole colony by its day's end.
const raised = () => 8 + (ANTS - 8) * knobs.age
const outNow = () => mix(min(raised(), 12), raised(), knobs.busy)
const ants: Buffer = buffer({ size: [ANTS, 2], float: 32, filter: 'nearest' }, (p): vec4 => {
  const i = p.cell.x
  const a = ants.at(vec2(i, 0))
  const b = ants.at(vec2(i, 1))
  const home = entrance()
  // each ant comes out a while after the one before, sooner when busy
  const due = max(farm.at(vec2(0, 0)).g, 0) + 1.8 + i * mix(4, 1.5, knobs.busy)
  const isNew = first || a.x < 1 || time < due || isShaking() > 0.5
  if (isNew) {
    if (isShaking() > 0.5) return p.cell.y < 0.5 ? vec4(-50, -50, PI * 0.5, 0) : vec4(0, time, home.x, SURFACE + 20)
    if (i >= outNow()) return p.cell.y < 0.5 ? vec4(-50, -50, PI * 0.5, 0) : vec4(0, time, home.x, SURFACE + 20)
    if (p.cell.y < 0.5) return vec4(time < due ? -50 : home.x, time < due ? -50 : home.y + 3, PI * 0.5, 0)
    const spot = i < 5 + 4 * knobs.busy ? freshSpot(i, 1) : busySpot(i, 1)
    return vec4(0, time, spot.x, spot.y)
  }
  let pos = vec2(a.x, a.y)
  let heading = a.z
  let mode = modeOf(a.w)
  let dug = b.x
  let since = b.y
  let goal = vec2(b.z, b.w)

  // A few of the colony dig, more while Claude is working; the rest forage along the tunnels already dug.
  const isDigger = i < 5 + 4 * knobs.busy

  // the tunnels round it (1 open, 0 soil); the air, and the thin crust at the top, count as open
  const openAt = (q: vec2) => max(tunnels.sample(vec2(q.x / W, q.y / H)).r, step(q.y, SURFACE + 3))
  const dir = vec2(cos(heading), sin(heading))
  const ahead = openAt(vec2(pos + dir * 7))
  const left = openAt(vec2(pos + vec2(cos(heading - 0.8), sin(heading - 0.8)) * 7))
  const right = openAt(vec2(pos + vec2(cos(heading + 0.8), sin(heading + 0.8)) * 7))

  // where it is going: its own spot, home with a load, or food
  let target = vec2(goal)
  if (mode > 0.5 && mode < 1.5) target = vec2(home.x, SURFACE - 4)
  const crumb = food.at(vec2(0, 0))
  if (hasFood(crumb) * step(length(vec2(crumb.xy - pos)), 420) > 0.5 && mode < 1.5) {
    target = vec2(crumb.xy)
    mode = 0
  }
  if (knobs.fw > 0.5) {
    target = vec2(home.x, SURFACE - 4)
    mode = 1
  }
  // not needed now: back to the nest
  const isOff = i >= outNow()
  if (isOff) {
    target = vec2(home.x, SURFACE + 4)
    mode = mode > 1.5 ? 0 : mode
  }
  const isCarrying = mode > 0.5 && mode < 1.5
  // on the grass with somewhere to go below: down through the entrance, not a new hole
  const isTopside = pos.y < SURFACE + 4
  if (!isCarrying && isTopside && target.y > SURFACE + 10 && abs(pos.x - home.x) > 10) target = vec2(home.x, SURFACE + 8)
  // underground with somewhere to go on the grass: up through the entrance
  if (!isCarrying && !isTopside && target.y < SURFACE) target = vec2(home.x, SURFACE - 4)
  const isStuck = isCarrying && time - since > 120
  const toward = atan(target.y - pos.y, target.x - pos.x)
  const wobble = (noise(vec2(time * 0.25, i * 7.1)) - 0.5) * 2

  // Which way to go. Carrying, it follows the way home every dug spot remembers (straight for the door once near it).
  // Heading out, it takes the open way that bends least from its spot, up to a right angle; with none, a digger digs on
  // toward the spot, a little wavering, and a forager turns back to the open side.
  let want = toward
  if (isCarrying && !isStuck) {
    const way = tunnels.sample(vec2(pos.x / W, pos.y / H))
    if (way.g * way.g + way.b * way.b > 0.01 && length(vec2(pos - home)) > 45) want = atan(way.b, way.g)
  } else {
    let found = 0
    for (let k = 0; k < 5; k++) {
      const bend = k == 0 ? 0 : (k == 1 ? 0.5 : k == 2 ? -0.5 : k == 3 ? 1 : -1)
      const look = toward + bend
      if (found < 0.5 && openAt(vec2(pos + vec2(cos(look), sin(look)) * 9)) > 0.6) {
        want = look
        found = 1
      }
    }
    if (found < 0.5) want = isDigger ? toward + wobble * 1.1 : heading + (right >= left ? 2.5 : -2.5)
  }
  heading += atan(sin(want - heading), cos(want - heading)) * 4 * dt

  // speed: quick in the open, a crawl while digging; faster while Claude is working
  const walk = mix(7, 13, knobs.busy) * (knobs.fw > 0.5 ? 2 : 1)
  const digRate = mix(0.3, 1.0, knobs.busy) * (mode > 1.5 ? 1.6 : 1)
  const inSoil = 1 - smoothstep(0.3, 0.75, ahead)
  const canDig = isDigger && (!isCarrying || isStuck)
  // in a queue: an ant close ahead going the same way slows it to a shuffle (one coming the other way is passed), so they file along instead of piling up
  let blocked = 0
  for (let j = 0; j < ANTS; j++) {
    const o = ants.at(vec2(j, 0))
    const gap = vec2(o.xy - pos)
    const dist = length(gap)
    const isAhead = step(0.75, (gap.x * cos(heading) + gap.y * sin(heading)) / max(dist, 0.01)) * step(0.3, cos(o.z - heading))
    if (abs(j - i) > 0.6 && o.x > 0 && dist < 15) blocked = max(blocked, isAhead * smoothstep(15, 9, dist))
  }
  const speed = mix(walk, canDig ? digRate : 0, inSoil) * (1 - 0.85 * blocked)
  pos = vec2(pos + vec2(cos(heading), sin(heading)) * speed * dt)
  // ants keep a body's length apart, so they file past one another rather than heap up
  let push = vec2(0, 0)
  for (let j = 0; j < ANTS; j++) {
    const o = ants.at(vec2(j, 0))
    const gap = vec2(pos - o.xy)
    const dist = length(gap)
    if (abs(j - i) > 0.6 && o.x > 0 && dist < 13 && dist > 0.01) push = vec2(push + gap / dist * (13 - dist))
  }
  const nudged = vec2(pos + push * dt * 3)
  if (openAt(nudged) > 0.6) pos = vec2(nudged)
  const digging = canDig && inSoil > 0.5 && pos.y > SURFACE + 1 ? 1 : 0
  dug += digging * speed * dt

  // stay in the farm: the frame's walls and floor turn it back, the air above holds it on the surface
  if (pos.x < FRAME + 10 || pos.x > W - FRAME - 10) heading = PI - heading
  if (pos.y > H - FRAME - 10) heading = -abs(heading)
  pos = vec2(clamp(pos.x, FRAME + 10, W - FRAME - 10), clamp(pos.y, SURFACE - 3, H - FRAME - 10))

  // a digger with a mouthful carries it up; at the top it drops it and goes back down for the same spot
  if (mode < 0.5 && isDigger && dug > 32) {
    mode = 1
    dug = 0
    since = time
  }
  // a forager that can't find the way home puts its load down and wanders on
  if (isCarrying && !isDigger && time - since > 150) {
    mode = 0
    goal = busySpot(i + 90, floor(time))
    since = time
  }
  if (isCarrying && pos.y < SURFACE + 6) {
    mode = 0
    heading = PI * 0.5
    since = time
  }
  // reached its spot: a digger now and then widens a chamber there, a forager now and then heads home with a find;
  // then each picks a new spot
  const n = floor(time / 7) + 2
  if (mode < 0.5 && length(vec2(goal - pos)) < 12) {
    if (isDigger && low(i, n + 40) < 0.3) mode = 2
    if (!isDigger && low(i, n + 40) < 0.4) mode = 1
    goal = isDigger ? freshSpot(i, n) : busySpot(i, n)
    since = time
  }
  if (mode > 1.5 && time - since > 20) {
    mode = 1
    dug = 0
    since = time
  }
  // a spot it never reaches is given up
  if (mode < 0.5 && time - since > (isDigger ? 240 : 60)) {
    goal = isDigger ? freshSpot(i + 50, n) : busySpot(i + 50, n)
    since = time
  }
  if (isOff && length(vec2(pos - home)) < 12) return p.cell.y < 0.5 ? vec4(-50, -50, PI * 0.5, 0) : vec4(0, time, home.x, SURFACE + 20)
  if (p.cell.y < 0.5) return vec4(pos.x, pos.y, heading, mode + 4 * (mode > 1.5 ? 1 : digging))
  return vec4(dug, since, goal.x, goal.y)
})

// Every tunnel dug so far, two drawing units a texel. An ant carves round itself as it goes; a chamber-widener carves
// wide. It never fills back in. At the start it is the network the colony had grown by its age.
// The founding shaft and chamber at a quarter of the tunnels' size, so a new colony's soil settles cheaply.
const royal: Buffer = buffer({ size: [200, 125], float: 16, filter: 'linear' }, (p): vec4 => {
  const q = vec2((p.cell + 0.5) * 8)
  return vec4(founded(q), 1)
})

const tunnels: Buffer = buffer({ size: [800, 500], float: 16, filter: 'linear' }, (p): vec4 => {
  const q = vec2((p.cell + 0.5) * 2)
  const st = shakeT()
  const isFresh = first || (st >= 1.3 && st < 1.8)
  let was = tunnels.at(p.cell)
  if (first) was = vec4(grown(q), 1)
  if (isFresh && !first) {
    const f = royal.sample(vec2(q.x / W, q.y / H))
    was = vec4(smoothstep(0.3, 0.7, f.r), f.g, f.b, 1)
  }
  let open = was.r * (st < 1.3 && st > 0.15 ? 1 - dt * 3 : 1)
  let back = vec2(was.g, was.b)
  const below = step(SURFACE + 1, q.y)
  for (let i = 0; i < ANTS; i++) {
    const a = ants.at(vec2(i, 0))
    const isRoom = step(1.5, modeOf(a.w))
    const r = mix(R, R * 2.2, isRoom)
    const d = length(vec2((q - vec2(a.x, a.y)) * vec2(1, mix(1, 1.6, isRoom))))
    const cut = smoothstep(r + 1.2, r - 1.2, d) * below * step(0, a.x) * isDigging(a.w)
    if (cut > open + 0.05 && isRoom < 0.5) back = vec2(-cos(a.z), -sin(a.z))
    open = max(open, cut)
  }
  return vec4(open, back.x, back.y, 1)
})

// The spoil by the entrance, a height for each of 200 spots along the surface.
const spoil: Buffer = buffer({ size: [200, 1], float: 16, filter: 'linear' }, (p): vec4 => {
  const x = (p.cell.x + 0.5) * 8
  let h = first || isShaking() > 0.5 ? 6 * exp(-abs(x - entrance().x) / 26) * min(knobs.age * 6 + 0.4, 4) : spoil.at(p.cell).r
  for (let i = 0; i < ANTS; i++) {
    const a = ants.at(vec2(i, 0))
    const isDropping = isCarry(a.w) * step(a.y, SURFACE + 3)
    h += isDropping * exp(-abs(x - a.x) / 10) * dt * 1.4
  }
  return vec4(min(h, 34), 0, 0, 1)
})

// One ant, in its own frame (u along its heading, w across), about 16 drawing units long. 1 inside, 0 out.
const antAt = (d: vec2, heading: number, gait: number, isCarrying: number) => {
  const c = cos(heading)
  const s = sin(heading)
  const u = d.x * c + d.y * s
  const w = -d.x * s + d.y * c
  const abdomen = length(vec2((u + 5) / 4.2, w / 3))
  const thorax = length(vec2(u / 2.4, w / 1.6))
  const head = length(vec2((u - 3.8) / 2.2, w / 2))
  let body = max(max(smoothstep(1.1, 0.9, abdomen), smoothstep(1.1, 0.9, thorax)), smoothstep(1.1, 0.9, head))
  // six legs, swinging in a tripod gait; two antennae
  for (let k = 0; k < 3; k++) {
    const swing = sin(gait + k * 2.1) * 1.6
    const base = vec2(k - 1, 0)
    const legL = toLine(vec2(u, w), base, vec2(k * 2.4 - 2.4 + swing, 5.2))
    const legR = toLine(vec2(u, w), base, vec2(k * 2.4 - 2.4 - swing, -5.2))
    body = max(body, smoothstep(0.75, 0.35, min(legL, legR)))
  }
  const feelers = min(toLine(vec2(u, w), vec2(5.2, 0.8), vec2(8.4, 2.8)), toLine(vec2(u, w), vec2(5.2, -0.8), vec2(8.4, -2.8)))
  body = max(body, smoothstep(0.6, 0.25, feelers))
  const crumb = smoothstep(3.1, 2.4, length(vec2((u - 8.2) / 1.1, w))) * isCarrying
  return vec2(body, crumb)
}

const shakeOff = () => {
  const st = shakeT()
  const amount = smoothstep(0, 0.15, st) * smoothstep(1.4, 0.8, st)
  return vec2(sin(time * 47), sin(time * 39 + 1)) * 10 * amount
}
const view = picture(p => {
  const vb = vec2(vbOf(p.point) + shakeOff())
  const base = scene.sample(uvOf(vb))
  let col = vec3(base.r, base.g, base.b)
  // the air: where the still shows its own sky, the live one goes instead
  const inGlass = step(FRAME, vb.x) * step(vb.x, W - FRAME) * step(FRAME, vb.y)
  const isAbove = step(vb.y, SURFACE) * inGlass
  let air = 0
  if (isAbove > 0.5) {
    air = max(1 - smoothstep(0.025, 0.07, length(vec3(col - stillSky(vb.y)))), stillCloud(vb) * step(vb.y, 150))
    col = vec3(mix(col, skyAt(vb), air))
  }
  const inSoil = step(SURFACE + 1, vb.y) * step(FRAME, vb.x) * step(vb.x, W - FRAME) * step(vb.y, H - FRAME)

  // the tunnels: dark inside, the floor packed a little lighter, the roof in shadow
  const t = tunnels.sample(vec2(vb.x / W, vb.y / H)).r * inSoil
  const above = tunnels.sample(vec2(vb.x / W, (vb.y - 4) / H)).r
  const under = tunnels.sample(vec2(vb.x / W, (vb.y + 4) / H)).r
  const hollow = vec3(col * 0.3 + vec3(0.035, 0.02, 0.01))
  col = vec3(mix(col, hollow, smoothstep(0.35, 0.65, t)))
  col = vec3(col + vec3(0.16, 0.11, 0.06) * t * (1 - under) * 0.9)
  col = vec3(col * (1 - 0.35 * t * (1 - above)))

  // the spoil heaped by the entrance, sandy and speckled
  const heap = spoil.sample(vec2(vb.x / W, 0.5)).r
  const inHeap = step(SURFACE - heap, vb.y) * step(vb.y, SURFACE + 1) * step(0.5, heap)
  const speck = step(0.8, low(floor(vb.x / 3), floor(vb.y / 3)))
  col = vec3(mix(col, vec3(0.8, 0.66, 0.44) * (0.92 + 0.12 * speck), inHeap))

  // the crumb, while it lasts
  const crumb = food.at(vec2(0, 0))
  const bit = length(vec2((vb - crumb.xy) * vec2(1, 1.3)))
  col = vec3(mix(col, vec3(0.93, 0.84, 0.62) * (1 - 0.25 * step(0.6, low(floor(vb.x), floor(vb.y)))), hasFood(crumb) * smoothstep(5, 4, bit)))

  // the queen in her chamber, three times a worker's size, her long abdomen swelling slowly; her eggs piled beside her,
  // more of them as the colony's day goes on
  const qd = vec2(vb - queenAt())
  if (abs(qd.x) < 64 && abs(qd.y) < 24) {
    const queen = antAt(vec2(qd / 2.1), PI, time * 0.4, 0).x
    const breathe = 1 + 0.04 * sin(time * 0.8)
    const belly = smoothstep(1.05, 0.95, length(vec2((qd - vec2(22, 0)) / vec2(17 * breathe, 10.5 * breathe))))
    const sheen = smoothstep(9, 0, length(vec2(qd - vec2(18, -5))))
    col = vec3(mix(col, vec3(0.3, 0.1, 0.05) + vec3(0.3, 0.16, 0.1) * sheen, max(queen, belly)))
    const stripe = belly * step(0.75, fract((qd.x - 8) / 7))
    col = vec3(mix(col, vec3(0.18, 0.06, 0.03), stripe * 0.6))
    let eggs = 0
    const count = 3 + floor(knobs.age * 15)
    for (let k = 0; k < 18; k++) {
      const at = vec2(-34 - (k % 6) * 6.5 + (floor(k / 6) % 2) * 3, 12 - floor(k / 6) * 5.5)
      eggs = max(eggs, smoothstep(1.1, 0.85, length(vec2((qd - at) / vec2(3, 2)))) * step(k, count - 0.5))
    }
    col = vec3(mix(col, vec3(0.96, 0.93, 0.84), eggs))
  }

  // the glass shaken: a haze of sand in the air of the soil while it settles
  const st = shakeT()
  if (st < 1.8) {
    const settle = smoothstep(0, 0.15, st) * smoothstep(1.8, 1.1, st)
    col = vec3(mix(col, vec3(0.78, 0.62, 0.42), settle * 0.45 * inSoil))
  }

  // the light on the farm: blue at night, warm at either end of the day, flat under cloud; the glass a little less so
  const up = sunUp()
  const light = vec3(vec3(mix(vec3(0.24, 0.27, 0.45), vec3(1, 1, 1), up)) * vec3(mix(vec3(1, 1, 1), vec3(1.06, 0.84, 0.7), clamp(golden(), 0, 1) * 0.55)) * (1 - cloudy() * 0.16) + vec3(0.6, 0.6, 0.7) * boltA() * 0.5)
  const land = isAbove * (1 - air)
  col = vec3(mix(col, col * light, land))
  col = vec3(mix(col, col * vec3(mix(vec3(0.7, 0.72, 0.85), vec3(1, 1, 1), up)), inSoil))
  // the farmhouse and the barn light their windows after dark
  const win = max(max(step(abs(vb.x - 195), 11) * step(abs(vb.y - 204), 10), step(abs(vb.x - 265), 11) * step(abs(vb.y - 204), 10)),
    max(step(abs(vb.x - 230), 12) * step(abs(vb.y - 150), 10), step(abs(vb.x - 1022), 8) * step(abs(vb.y - 173), 7)))
  col = vec3(mix(col, vec3(1, 0.78, 0.4), win * (1 - up) * 0.9))
  // rain over the air strip, leaning a little; the top of the soil darkens with it
  const streak = fract(vb.y / 46 - vb.x / 340 - time * 3.1 + low(floor(vb.x / 6), 3) * 7)
  const rain = wet() * step(0.6, low(floor(vb.x / 6), 9)) * smoothstep(0.08, 0, streak) * isAbove
  col = vec3(col + vec3(0.55, 0.6, 0.7) * rain * 0.5)
  col = vec3(col * (1 - 0.18 * wet() * inSoil * smoothstep(SURFACE + 40, SURFACE, vb.y)))

  // where the chat sits, a little quieter
  const left = mix(0.3, 0.24, knobs.deck)
  const right = mix(0.77, 0.68, knobs.deck)
  const quiet = smoothstep(left - 0.03, left + 0.02, p.uv.x) * smoothstep(right + 0.03, right - 0.02, p.uv.x)
  col = vec3(col * (1 - 0.12 * quiet))
  return vec4(col, 1)
})

// The ants, one square each over the picture, drawn only round each ant: dark red-brown with a glint, a crumb in the
// jaws when carrying.
const cornerOf = (v: number) => vec2(v == 1 || v == 2 || v == 4 ? 1 : -1, v == 2 || v == 4 || v == 5 ? 1 : -1)
const crawlers = shapes(
  { count: 6, instances: ANTS, cover: 0.02, draw: 'triangles' },
  (v, i) => {
    const a = ants.at(vec2(i, 0))
    const corner = cornerOf(v)
    const middle = vec2(uvOf(vec2(a.x, a.y)) * size)
    const half = 13 * fit()
    return { at: vec2((middle + corner * half) / size * 2 - 1), a: vec4(a.x, a.y, a.z, a.w), b: vec4(i, 0, 0, 0), hide: a.x < 0 }
  },
  spot => {
    const a = spot.a
    const d = vec2(vbOf(spot.point) - vec2(a.x, a.y))
    const gait = time * (5 + 4 * knobs.busy) + spot.b.x * 1.3
    const shape = antAt(d, a.z, gait, isCarry(a.w))
    const glint = smoothstep(2.2, 0, length(vec2(d + vec2(0, 1.2))))
    const body = vec3(vec3(0.16, 0.06, 0.035) + vec3(0.25, 0.14, 0.1) * glint)
    // the grain of sand it carries, pale and lit from above
    const grainLit = smoothstep(2.2, 0, length(vec2(d - vec2(cos(a.z), sin(a.z)) * 8.2 + vec2(0.8, 0.9))))
    const col = vec3(mix(body, vec3(0.86, 0.74, 0.52) + vec3(0.1, 0.09, 0.07) * grainLit, shape.y))
    const cover = max(shape.x, shape.y)
    return vec4(col * cover, cover)
  },
)

// The nuptial flight, for a win: the colony's winged young queens and males pour out of the entrance,
// climb a little, and spiral up into the sky and away, their wings catching the light, glittering after dark.
const FLYERS = 36
const flyerAt = (k: number) => {
  const tk = flightT() - (k % FLYERS) * 0.24
  const e = entrance()
  const rise = tk < 0.6 ? tk / 0.6 * 14 : 14 + pow(tk - 0.6, 1.25) * 46
  const swirl = sin(tk * 2.3 + k * 1.7) * (8 + tk * 13)
  return vec3(e.x + swirl + (low(k, 3) - 0.5) * tk * 90, SURFACE - 2 - rise, tk)
}
const flyers = shapes(
  { count: 6, instances: FLYERS, cover: 0.03, draw: 'triangles' },
  (v, i) => {
    const f = flyerAt(i)
    const corner = cornerOf(v)
    const middle = vec2(uvOf(vec2(f.x, f.y)) * size)
    const half = 14 * fit()
    return { at: vec2((middle + corner * half) / size * 2 - 1), a: vec4(f.x, f.y, f.z, i), b: vec4(0, 0, 0, 0), hide: f.z < 0 || f.y < FRAME + 6 || flightT() < 0 }
  },
  spot => {
    const k = spot.a.w
    const tk = spot.a.z
    const d = vec2(vbOf(spot.point) - spot.a.xy)
    const heading = -PI * 0.5 + 0.5 * sin(tk * 2.3 + k * 1.7)
    const body = antAt(vec2(d / 0.85), heading, time * 10, 0).x
    const c = cos(heading)
    const s = sin(heading)
    const u = d.x * c + d.y * s
    const w = -d.x * s + d.y * c
    const flap = 0.55 + 0.45 * abs(sin(time * 38 + k))
    const wings = max(smoothstep(1.1, 0.9, length(vec2((u + 2) / 7, (w - 5 * flap) / (3.2 * flap)))), smoothstep(1.1, 0.9, length(vec2((u + 2) / 7, (w + 5 * flap) / (3.2 * flap)))))
    const night = 1 - sunUp()
    const glint = 0.45 + 0.35 * flap + 0.4 * night
    const fade = smoothstep(FRAME + 6, FRAME + 40, spot.a.y)
    const wingA = wings * (1 - body) * glint * 0.7 * fade
    const halo = night * 0.25 * smoothstep(12, 0, length(d)) * fade
    const bodyA = body * fade
    const rgb = vec3(vec3(0.2, 0.08, 0.04) * bodyA + vec3(0.95, 0.97, 1) * wingA + vec3(1, 0.9, 0.6) * halo)
    const a = clamp(bodyA + wingA + halo, 0, 1)
    return vec4(rgb, a)
  },
)

export default shader({ fps: 30, passes: [farm, food, royal, ants, tunnels, spoil, view, crawlers, flyers] })
