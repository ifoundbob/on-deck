// Googie Signs, alive. The still picture (hooks/googie.ts) holds the signs; this lays the life over it:
// the neon blooms into the night air, tubes buzz and a letter drops out now and then, NO of NO VACANCY comes and goes,// the bulbs chase, the wet road mirrors every sign in rippling streaks, a drizzle falls, cars sweep their headlights
// along the road, stars twinkle, and the sky follows the time of day. A quick tap on a sign kicks it: it stutters,
// throws sparks and comes back. A tap on the road splashes a ring through the reflections. Fireworks go over it all.
import {
  PI, abs, atan, buffer, pointer, pointerCount, clamp, cos, exp, floor, fract, int, length, max, min, mix, picture, pointers,
  scene, shader, shapes, sin, size, smoothstep, step, time, unsigned, values, vec2, vec3, vec4, composer,
} from 'claude-code/shader'

// vac holds NO VACANCY lit (1) or dark (0); 0.5, the default, lets it come and go. wet is the rain in Las Vegas now.
const knobs = values({ deck: [0, 1], day: [0, 1], fw: [0, 1], toy: [0, 1], vac: [0, 1], wet: [0, 1] })
const hourNow = () => knobs.day * 24
const sunUp = () => smoothstep(6.3, 8.6, hourNow()) * smoothstep(17.6, 15.4, hourNow())
const dusk = () => {
  const b = (hourNow() - 16.9) / 1.3
  const a = (hourNow() - 7) / 1.1
  return exp(-a * a) + exp(-b * b)
}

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
const noise = (q: vec2) => {
  const i = floor(q)
  const f = vec2(q - i)
  const u = vec2(f * f * (3 - f * 2))
  return mix(mix(low(i.x, i.y), low(i.x + 1, i.y), u.x), mix(low(i.x, i.y + 1), low(i.x + 1, i.y + 1), u.x), u.y)
}

// The still is a 1600 x 1000 drawing laid over the window to fill it (xMidYMid slice). Its coordinates run down from
// the top; the shader's points run up from the bottom.
const fit = () => max(size.x / 1600, size.y / 1000)
const vbOf = (pt: vec2) => vec2((pt.x - size.x * 0.5) / fit() + 800, 500 - (pt.y - size.y * 0.5) / fit())
const uvOf = (vb: vec2) => vec2(((vb.x - 800) * fit() + size.x * 0.5) / size.x, ((500 - vb.y) * fit() + size.y * 0.5) / size.y)
const ROAD = 878

// The sidebars. The window's left sidebar and the
// Deck's pane hide the edges of the drawing, where the signs stand. A theme isn't told about either, but the prompt box
// centres in what is left between them, and its width is fixed, so the open strip is read from it: centred right of the
// middle, the left sidebar is open; with the Deck open and too little room for the pane alone, both are. The signs then
// slide in from the edges to stand in the open strip at full size, and the middle of the drawing (the road and the far
// Strip, behind the chat) gives way. Nothing open, nothing moves.
const SIDEBAR = 0.336 // the left sidebar's width, in prompt box widths
const shown = () => {
  const w = (composer.z - composer.x) * size.x
  const c = (composer.x + composer.z) * 0.5 * size.x
  const known = step(1, w)
  const left = step(size.x * 0.5 + 8, c) * known
  const both = knobs.deck * known * step(size.x - 2 * c, 0.3 * w)
  const a = mix(left * (2 * c - size.x), SIDEBAR * w, both)
  const b = mix(size.x, 2 * c - a, knobs.deck * known)
  return vec2(clamp(a, 0, size.x * 0.5), clamp(b, size.x * 0.5, size.x))
}
// The drawing's x for a point of the window: the left signs (the drawing up to x 440) from the strip's left edge, the
// right ones (from x 1100) to its right edge, the middle between. Squeezed only when the two don't fit side by side.
const LEFT_END = 440
const RIGHT_START = 1100
const xAt = (sx: number) => {
  const f = fit()
  const ab = shown()
  const l0 = 800 - size.x * 0.5 / f
  const r0 = 800 + size.x * 0.5 / f
  const lw = max(LEFT_END - l0, 0) * f
  const rw = max(r0 - RIGHT_START, 0) * f
  const k = min(1, (ab.y - ab.x) / max(lw + rw, 1))
  const s1 = ab.x + lw * k
  const s2 = ab.y - rw * k
  const inLeft = (sx - ab.x) / (f * k) + l0
  const inRight = r0 - (ab.y - sx) / (f * k)
  const inMid = LEFT_END + ((sx - s1) / max(s2 - s1, 0.001)) * (RIGHT_START - LEFT_END)
  return sx < s1 ? inLeft : sx > s2 ? inRight : inMid
}
// DINER and CASINO stand back on the horizon (googie.ts, FAR), scaled toward their feet: a spot of either is found back
// where the sign's own numbers here expect it, at full size.
const fxOf = (vb: vec2) => {
  const k = 0.6
  const lift = 28
  const pivot = vb.x < 760 ? 340 : 1195
  const inFar = step(abs(vb.x - pivot), 75)
  return vec2(mix(vb, vec2(pivot + (vb.x - pivot) / k, 880 + (vb.y - (880 - lift)) / k), inFar))
}
/** Where a point of the window falls on the drawing, with the signs moved into the open strip. */
const vbAt = (pt: vec2) => vec2(xAt(pt.x), 500 - (pt.y - size.y * 0.5) / fit())

// Where the chat sits, a little quieter there.
const underChat = (uv: vec2) => {
  const left = mix(0.3, 0.24, knobs.deck)
  const right = mix(0.77, 0.68, knobs.deck)
  return smoothstep(left - 0.03, left + 0.02, uv.x) * smoothstep(right + 0.03, right - 0.02, uv.x)
}

// The kick a tap gives a sign: 1 while it is fresh, at the spot.
const tapOf = (age: number, down: number, gone: number) => down * step(0.0001, gone) * step(age - gone, 0.3) * step(0.5, knobs.toy)

// How lit a tube is just now at a spot of the drawing (1 lit, 0 out). Letters drop out one cell at a time, rarely; the
// NO of NO VACANCY comes and goes (or holds, by vac); a kicked sign stutters.
const lit = (vb: vec2) => {
  const cell = floor(vec2(vb.x / 44, vb.y / 52))
  const h = low(cell.x + 40, cell.y + 90)
  const slow = (time + h * 300) / 9
  const n = floor(slow)
  const dies = step(0.86, low(n, cell.x * 7 + cell.y))
  const when = fract(slow)
  const start = 0.2 + 0.6 * high(n, cell.y)
  const out = dies * step(start, when) * step(when, start + 0.06 + 0.1 * high(n + 3, cell.x))
  const stutter = out * step(0.5, fract(time * 13 + h))
  let on = 1 - out + stutter * 0.6
  // NO: off a few seconds, on a few seconds, with a buzz as it catches
  const inNo = step(1296, vb.x) * step(vb.x, 1364) * step(552, vb.y) * step(vb.y, 594)
  const cycle = fract(time / 11)
  const noOn = step(0.55, cycle) * (1 - step(0.55, cycle) * step(cycle, 0.6) * step(0.5, fract(time * 17)))
  // held lit (a buzz as it catches now and then) or dark by vac; at 0.5 it comes and goes
  const steady = 1 - step(fract(time / 23), 0.03) * step(0.5, fract(time * 17))
  const live = mix(step(0.5, knobs.vac) * steady, noOn, 1 - abs(knobs.vac * 2 - 1))
  on = mix(on, live, inNo)
  // a gentle buzz for all
  on *= 0.93 + 0.07 * sin(time * 7.3 + h * 40)
  // a celebration: every tube lit, NO VACANCY whole, and the whole Strip flashing to the beat
  on = mix(on, 0.8 + 0.35 * step(0.5, fract(time * 2.2)), knobs.fw)
  for (const f of pointers) {
    const tap = tapOf(f.age, f.down, f.gone)
    const near = smoothstep(150, 90, length(vec2((fxOf(vbAt(f.at)) - vb) * vec2(1, 0.8))))
    const kicked = tap * near * step(f.gone, 1)
    on = mix(on, step(0.45, fract(f.gone * 9 + h)) * (0.3 + 0.7 * f.gone), kicked)
  }
  return clamp(on, 0, 1.2)
}

// The Strip's office windows: how much of a spot is window, by its pale warm colour, in the towers.
const paneOf = (vb: vec2, c: vec3) => {
  const inStrip = step(425, vb.x) * step(vb.x, 1140) * step(640, vb.y) * step(vb.y, 862)
  const r = max(c.r, 0.01)
  const isTone = step(c.g, c.r) * step(c.b, c.g) * step(0.55, c.g / r) * step(0.38, c.b / r) * step(c.b / r, 0.95)
  return inStrip * isTone * clamp((c.r - 0.07) / 0.93, 0, 1)
}
// Each window (its cell of the 7 x 9 grid) goes on and off on its own clock; fewer burn by day.
const paneOn = (vb: vec2) => {
  const cell = floor(vec2(vb.x / 7, vb.y / 9))
  const h = low(cell.x + 11, cell.y + 29)
  const period = 12 + 40 * h
  const n = floor((time + h * 97) / period)
  return step(mix(0.32, 0.75, sunUp()), low(n + cell.x * 3, cell.y * 5 + 7))
}

// The bulbs chase: a warm white dot steps through three groups.
const chase = (vb: vec2, c: vec3) => {
  const warm = step(0.85, c.r) * step(0.7, c.g) * step(c.b, 0.8) * (1 - step(0.2, paneOf(vb, c)))
  const k = floor((vb.x + vb.y) / 19)
  const group = k - 3 * floor(k / 3)
  const step3 = floor(time * (3.2 + 8 * knobs.fw))
  const lead = step3 - 3 * floor(step3 / 3)
  const on = 0.45 + 0.55 * step(abs(group - lead), 0.5)
  return mix(1, on, warm)
}

// The light a spot gives off, with the flicker and the chase on it.
const glowOf = (uv: vec2) => {
  const c = scene.sample(uv)
  const vb = vbOf(vec2(uv * size))
  const bright = max(c.r, max(c.g, c.b))
  const em = vec3(vec3(c.r, c.g, c.b) * smoothstep(0.7, 0.95, bright))
  const fx = fxOf(vb)
  const pane = paneOf(fx, vec3(c.r, c.g, c.b))
  return vec4(em * mix(1, paneOn(fx) * 0.7, pane) * lit(fx) * chase(fx, vec3(c.r, c.g, c.b)) * (1 - 0.5 * sunUp()), 1)
}

// The neon's light, a quarter as sharp, with every level of blur on hand for the bloom and the wet road.
const light = buffer({ scale: 0.25, filter: 'mipmap' }, p => glowOf(p.uv))

// Headlights: cars on two lanes, each crossing every so often.
const CARS = 3
const carAt = (k: number) => {
  const period = 23 + k * 9
  const ph = fract(time / period + k * 0.37)
  const right = k == 1 ? -1 : 1
  const x = right > 0 ? -260 + ph * 2120 : 1860 - ph * 2120
  const y = k == 1 ? 902 : 950
  return vec3(x, y, right)
}

const view = picture(p => {
  const vb = vbAt(p.point)
  // the still, the light and the reflections are all laid out as the window would show them with nothing open
  const uv = uvOf(vb)
  const base = scene.sample(uv)
  const c = vec3(base.r, base.g, base.b)
  const bright = max(c.r, max(c.g, c.b))
  const em = vec3(c * smoothstep(0.7, 0.95, bright))
  const dim = vec3(c - em)
  const fx = fxOf(vb)
  const on = lit(fx) * chase(fx, c)
  const isRoad = step(ROAD, vb.y)
  let col = vec3(dim + em * on * (1 - 0.45 * sunUp()))
  // a window that is out shows the tower's dark wall
  col = vec3(mix(col, vec3(0.07, 0.06, 0.165), paneOf(fx, c) * (1 - paneOn(fx))))

  // the sky by day: a pale desert blue that the drawing's dusk gives way to
  const sky = (1 - isRoad) * smoothstep(0.75, 0.2, bright)
  const dayInk = vec3(mix(vec3(0.42, 0.62, 0.86), vec3(0.93, 0.82, 0.66), clamp(vb.y / 880, 0, 1)))
  col = vec3(mix(col, vec3(col * 0.35 + dayInk * 0.75), sunUp() * sky * 0.85))
  col = vec3(col + vec3(0.5, 0.18, 0.12) * dusk() * smoothstep(500, 880, vb.y) * (1 - isRoad) * 0.35)

  // stars that twinkle, at night
  const sc = floor(vec2(vb.x / 9, vb.y / 9))
  const star = step(0.985, low(sc.x + 7, sc.y + 3)) * smoothstep(2.2, 0.4, length(vec2(vb - (sc + 0.5) * 9))) * (0.55 + 0.45 * sin(time * (1 + 2 * high(sc.x, sc.y)) + 9 * low(sc.y, sc.x)))
  col = vec3(col + vec3(0.85, 0.88, 1) * star * step(vb.y, 600) * (1 - sunUp()) * sky * 0.8)

  // the bloom: the neon's light spilling into the air
  const bloom = vec3(vec3(light.sample(uv, 1.5).rgb) * 0.55 + vec3(light.sample(uv, 3.5).rgb) * 0.6 + vec3(light.sample(uv, 5.5).rgb) * 0.5)
  col = vec3(col + bloom * (1 - isRoad * 0.6))

  // the wet road: the signs mirrored, stretched and rippled, brightest in the puddles
  const below = vb.y - ROAD
  const puddle = smoothstep(0.42, 0.62, noise(vec2(vb.x / 120, vb.y / 26)))
  const wave = sin(vb.y * 0.9 - time * 5) * 2.2 + (noise(vec2(vb.x / 30, vb.y / 6 - time * 0.7)) - 0.5) * 10
  let mx = vb.x + wave * (0.4 + puddle)
  let my = ROAD - below * 1.7 - 4
  // a tap on the road splashes a ring through the reflections
  for (const f of pointers) {
    const tap = tapOf(f.age, f.down, f.gone)
    const at = vbAt(f.at)
    const d = length(vec2((vb - at) * vec2(1, 3)))
    const ring = smoothstep(9, 0, abs(d - f.gone * 260)) * tap * step(ROAD, at.y) * (1 - min(f.gone, 1))
    mx += ring * 14
    my += ring * 10
    col = vec3(col + vec3(0.55, 0.7, 0.9) * ring * 0.25 * isRoad)
  }
  const ruv = uvOf(vec2(mx, my))
  const mirrored = scene.sample(ruv)
  const sharp = vec3(vec3(mirrored.rgb) * smoothstep(0.7, 0.95, max(mirrored.r, max(mirrored.g, mirrored.b))))
  const soft = vec3(vec3(light.sample(ruv, 2.5).rgb) * 1.1 + vec3(light.sample(ruv, 4.5).rgb) * 0.9)
  const fade = exp(-below / 90)
  const wet = vec3((sharp * 0.35 * puddle + soft * (0.35 + 0.65 * puddle)) * (0.35 + 0.65 * fade))
  col = vec3(col + wet * isRoad * (1 - 0.5 * sunUp()))

  // cars: two headlights and their beams on the wet road, red tail lights going the other way
  for (let k = 0; k < CARS; k++) {
    const car = carAt(k)
    const rel = vec2(vb - vec2(car.x, car.y))
    const head = vec3(1, 0.95, 0.82)
    const tail = vec3(1, 0.12, 0.1)
    const ink = car.z > 0 ? head : tail
    const lamps = smoothstep(5, 1, length(vec2(rel.x - 10 * car.z, (rel.y + 4) * 1.6))) + smoothstep(5, 1, length(vec2(rel.x - 24 * car.z, (rel.y + 4) * 1.6)))
    const ahead = rel.x * car.z
    const beam = smoothstep(0, 30, ahead) * exp(-ahead / 220) * smoothstep(26, 0, abs(rel.y + 2 - ahead * 0.02)) * step(0, car.z)
    const streak = exp(-abs(rel.x - 17 * car.z) / 16) * smoothstep(0, 4, rel.y) * exp(-rel.y / 50)
    col = vec3(col + ink * (lamps * 1.4 + beam * 0.22 + streak * 0.55) * isRoad)
  }

  // a celebration: two searchlights sweep the sky from the Strip
  for (let k = 0; k < 2; k++) {
    const a = 0.6 * sin(time * (0.55 + 0.2 * k) + k * 2.3)
    const dir = vec2(sin(a), -cos(a))
    const rel = vec2(vb - vec2(690 + 250 * k, 850))
    const along = rel.x * dir.x + rel.y * dir.y
    const across = abs(rel.x * dir.y - rel.y * dir.x)
    const beam = step(0, along) * exp(-across / (3 + along * 0.045)) * exp(-along / 900)
    col = vec3(col + vec3(0.8, 0.88, 1) * beam * 0.3 * knobs.fw * (1 - isRoad) * (1 - 0.7 * sunUp()))
  }

  // a drizzle, seen best against the light
  const lane = floor(vb.x / 7)
  const drop = fract((vb.y + vb.x * 0.18) / 140 - time * 2.3 + low(lane, 5))
  const rain = step(0.93 - 0.25 * knobs.wet, low(lane, 11)) * smoothstep(0.0, 0.05, drop) * smoothstep(0.16, 0.05, drop)
  col = vec3(col + vec3(0.6, 0.65, 0.8) * rain * (0.05 + vec3(light.sample(uv, 3.5).rgb).g * 0.8))

  col = vec3(col * (1 - 0.18 * underChat(p.uv)))
  return vec4(col, 1)
})

// The celebration. Rockets rise off the Strip
// and burst as the signs' own shapes: an atomic starburst of long and short neon spokes round a red heart, a ring of
// marquee bulbs that chase, or a classic peony. Each burst shows again, rippled and dimmer, in the wet road.
const cornerOf = (v: number) => vec2(v == 1 || v == 2 || v == 4 ? 1 : -1, v == 2 || v == 4 || v == 5 ? 1 : -1)
const squareAt = (middle: vec2, corner: vec2, half: number) => vec2((middle + corner * half) / size * 2 - 1)
const LAUNCH = 0.22
const burstAt = (b: number) => {
  const ph = (time + b * 0.6) / 2.4
  const n = floor(ph)
  const t = fract(ph)
  return vec4(size.x * (0.1 + 0.8 * low(n, b + 11)), size.y * (0.55 + 0.35 * high(n, b + 11)) - 26 * t * t, n, t)
}
// The road's line in the shader's points (they run up from the bottom).
const roadY = () => size.y * 0.5 - (ROAD - 500) * fit()
const bursts = shapes(
  { count: 6, instances: 8, cover: 0.7, draw: 'triangles', blend: 'add' },
  (v, i) => {
    const isMirror = i > 3.5 ? 1 : 0
    const b = i - 4 * isMirror
    const c = burstAt(b)
    const y = isMirror > 0.5 ? 2 * roadY() - c.y : c.y
    return { at: squareAt(vec2(c.x, y), cornerOf(v), 180), a: vec4(b, c.z, c.w, isMirror), b: vec4(c.x, y, 0, 0), hide: knobs.fw < 0.001 }
  },
  spot => {
    const b = spot.a.x
    const n = spot.a.y
    const t = spot.a.z
    const isMirror = spot.a.w
    let rel = vec2(spot.point - spot.b.xy)
    rel = vec2(rel.x + isMirror * 3.5 * sin(spot.point.y * 0.13 + time * 5), rel.y * (1 - 2 * isMirror))
    const pick = low(n, b + 5) * 6
    const hue = pick < 1 ? vec3(1, 0.3, 0.63) : pick < 2 ? vec3(1, 0.72, 0.25) : pick < 3 ? vec3(0.25, 0.88, 1) : pick < 4 ? vec3(1, 0.36, 0.7) : pick < 5 ? vec3(0.55, 1, 0.35) : vec3(0.75, 0.55, 1)

    // the rocket: a bright head climbing with a short tail
    const rise = t / LAUNCH
    const headY = -170 * (1 - rise)
    const dy = headY - rel.y
    const rocket = step(t, LAUNCH) * (smoothstep(1.8, 0.3, abs(rel.x)) * step(0, dy) * smoothstep(46, 0, dy) * 0.7 + smoothstep(4, 0.5, length(vec2(rel.x, rel.y - headY))))

    const tb = clamp((t - LAUNCH) / (1 - LAUNCH), 0, 1)
    const on = step(LAUNCH, t)
    const reach = (90 + 70 * high(n, b + 3)) * (1 - exp(-3.6 * tb))
    const d = length(rel)
    const life = (1 - tb) * (1 - tb) * smoothstep(0, 0.04, tb) * on
    const kind = floor(low(n, b + 9) * 3)

    // an atomic starburst: eight spokes, long and short by turns, each a tube with a white core and a bright tip
    const seg = (2 * PI) / 8
    const ang = atan(rel.y, rel.x) + 0.3 * high(n, b)
    const k = floor(ang / seg + 0.5)
    const side = abs(ang - k * seg) * d
    const isLong = 1 - (k - 2 * floor(k / 2))
    const arm = reach * (0.5 + 0.5 * isLong)
    const spoke = step(arm * 0.18, d) * smoothstep(arm + 2, arm - 2, d)
    const star = spoke * (smoothstep(1.3, 0.3, side) * 1.2 + smoothstep(6, 0, side) * 0.35) + smoothstep(4.5, 0, length(vec2(side, d - arm))) * 1.3
    const heart = smoothstep(9, 4, d) * smoothstep(0, 0.12, tb)
    const atomic = star * mix(1, 0.6, isLong) + heart * 0.9

    // a ring of marquee bulbs, chasing round
    const bulbs = 14
    const at = (atan(rel.y, rel.x) / (2 * PI) + 0.5) * bulbs
    const which = floor(at + 0.5)
    const lit = 0.45 + 0.55 * step(0.5, fract((which + floor(time * 9)) / 3))
    const dot = smoothstep(4, 1.5, length(vec2((at - which) * (2 * PI / bulbs) * d, d - reach * 0.85)))
    const ring = dot * lit * 1.6 + smoothstep(reach * 0.5, 0, d) * 0.12

    // a peony: sixteen trails of falling sparks
    const seg2 = (2 * PI) / 16
    const ang2 = atan(rel.y, rel.x) + low(n, b + 7) * seg2
    const side2 = abs(ang2 - floor(ang2 / seg2 + 0.5) * seg2) * d
    const peony = smoothstep(2.2, 0.5, side2) * smoothstep(reach * 0.5, reach * 0.95, d) * smoothstep(reach + 3, reach - 1, d) * 0.75 + smoothstep(3.4, 1, length(vec2(side2, d - reach)))

    const shape = kind < 0.5 ? atomic : kind < 1.5 ? ring : peony
    const warm = kind > 0.5 && kind < 1.5 ? vec3(1, 0.86, 0.55) : hue
    const halo = smoothstep(reach * 1.5 + 10, 0, d) * 0.08
    const heartInk = kind < 0.5 ? vec3(1, 0.29, 0.23) * heart * 0.6 : vec3(0, 0, 0)
    const lightOf = vec3((warm * shape + hue * halo) * life + heartInk * life + vec3(1, 0.9, 0.75) * rocket)
    const keep = mix(1, 0.32 * step(spot.point.y, roadY()), isMirror)
    return vec4(lightOf * keep * knobs.fw, 0)
  },
)

// Sparks from a kicked sign: eight to a tap, thrown out, falling and fading. Points, so only the sparks pay.
const SPARKS = 8
const sparks = shapes(
  { count: 1, instances: 4 * SPARKS, cover: 0.01, draw: 'points', blend: 'add' },
  (v, i) => {
    const k = floor(i / SPARKS)
    const s = i - k * SPARKS
    const f = pointer(k)
    const tap = tapOf(f.age, f.down, f.gone) * step(k + 0.5, pointerCount)
    const g = glowOf(uvOf(vbAt(f.at)))
    const isSign = step(0.15, max(g.r, max(g.g, g.b))) * step(vbAt(f.at).y, ROAD)
    const a = low(s, 3) * PI * 2
    const speed = 70 + 100 * high(s, 5)
    const t = f.gone
    const spot = vec2(f.at + vec2(cos(a) * speed * t, sin(a) * speed * t - 260 * t * t))
    const live = tap * isSign * step(t, 1)
    return { at: vec2(spot / size * 2 - 1), size: 5, a: vec4(1 - t, 0, 0, 0), hide: live < 0.5 }
  },
  spot => {
    const r = length(vec2(spot.coord - 0.5)) * 2
    return vec4(vec3(1, 0.78, 0.4) * smoothstep(1, 0.2, r) * spot.a.x * 1.6, 0)
  },
)

export default shader({ fps: 30, passes: [light, view, sparks, bursts] })
