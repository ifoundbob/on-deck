// Las Vegas, alive. The still (hooks/vegas.ts) is Codex's drawing at sundown; this finds the sky in it by its colour
// and repaints it for the hour: the sun crosses with the clock and sets behind the mountains and the clouds, the sky
// runs day to dusk to night, the moon and the stars come out. Everything else is lit for the hour too: after dark the
// hotel windows come on one by one, the pyramid's beam goes up, the boulevard twinkles, the gold trims glow, and the tower's beacon blinks. The High
// Roller's lights chase round its rim at every hour, its spokes pulse at night; the Sphere glows. The celebration: rockets
// over the Strip bursting scarlet, silver and gold. The numbers here are the still's (vegas.ts): keep them together.
import {
  PI, abs, atan, pow, clamp, cos, dot, exp, floor, fract, int, length, max, min, mix, picture, scene, shader, shapes, sin, size,
  smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'

// The weather over Las Vegas, live (Open-Meteo, every quarter hour): cloud cover, rain, wind and a thunderstorm, 0 to 1.
const knobs = values({ deck: [0, 1], day: [0, 1], fw: [0, 1], toy: [0, 1], cloud: [0, 1], wet: [0, 1], wind: [0, 1], storm: [0, 1] })
const hourNow = () => knobs.day * 24
const dayA = () => smoothstep(6.5, 9, hourNow()) * smoothstep(18, 15.5, hourNow())
const nightA = () => 1 - smoothstep(4.8, 6.8, hourNow()) * smoothstep(20, 18.2, hourNow())
const duskA = () => clamp(1 - dayA() - nightA(), 0, 1)
/** How much the lights show: all night, some at dusk. */
const lightsA = () => max(nightA(), duskA() * 0.45)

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
const fbm = (q: vec2) => noise(q) * 0.55 + noise(vec2(q * 2.1 + 7.3)) * 0.3 + noise(vec2(q * 4.3 + 1.7)) * 0.15
// Lightning in a storm: a double flicker every few seconds, now and then.
const boltA = () => {
  const k = floor(time / 6.5)
  const t = fract(time / 6.5) * 6.5 - 2 * low(k, 41)
  return knobs.storm * step(0.45, low(k, 17)) * step(0, t) * step(t, 0.32) * (0.55 + 0.45 * step(0.5, fract(t * 14)))
}

// The still is 1600 x 1000 laid over the window to fill it (xMidYMid slice); its y runs down, the shader's up.
const fit = () => max(size.x / 1600, size.y / 1000)
const vbOf = (pt: vec2) => vec2((pt.x - size.x * 0.5) / fit() + 800, 500 - (pt.y - size.y * 0.5) / fit())
/** Codex's drawing sits this far down the frame. */
const DROP = 180

// The still's sky (vegas.ts, vg-sky), and the sky for the hour.
const skyStill = (y: number) => {
  const t = clamp(y / 900, 0, 1)
  const a = vec3(mix(vec3(0.435, 0.624, 0.69), vec3(0.541, 0.694, 0.71), clamp(t / 0.2, 0, 1)))
  const b = vec3(mix(a, vec3(0.937, 0.824, 0.698), clamp((t - 0.2) / 0.44, 0, 1)))
  return vec3(mix(b, vec3(0.965, 0.718, 0.498), clamp((t - 0.64) / 0.36, 0, 1)))
}
const skyNow = (y: number) => {
  const t = clamp(y / 900, 0, 1)
  const day = vec3(mix(vec3(0.27, 0.5, 0.8), vec3(0.74, 0.86, 0.93), t * t))
  const night = vec3(mix(vec3(0.015, 0.02, 0.05), vec3(0.16, 0.07, 0.14), t * t * t))
  return vec3(skyStill(y) * duskA() + day * dayA() + night * nightA())
}
// The sun's way across: up from the left at six, high at noon, down behind the mountains on the right by half past seven.
const sunAt = () => {
  const s = (hourNow() - 5.8) / 13.7
  return vec3(120 + 1360 * s, 660 - 500 * sin(PI * clamp(s, 0, 1)), step(0, s) * step(s, 1))
}
// The moon's, through the night.
const moonAt = () => {
  const h = hourNow() < 12 ? hourNow() + 24 : hourNow()
  const s = (h - 19) / 11.5
  return vec3(140 + 1320 * s, 640 - 440 * sin(PI * clamp(s, 0, 1)), step(0, s) * step(s, 1))
}

// How much of a spot is sky: its colour is the still's sky at that height, or lies between that and the still's sun.
const skyOf = (vb: vec2, c: vec3) => {
  const s = skyStill(vb.y)
  const plain = smoothstep(0.05, 0.025, length(vec3(c - s)))
  const sun = vec3(1, 0.902, 0.686)
  const toSun = vec3(sun - s)
  const t = clamp(dot(vec3(c - s), toSun) / max(dot(toSun, toSun), 0.0001), 0, 1)
  const onLine = smoothstep(0.045, 0.02, length(vec3(c - (s + toSun * t))))
  const inDisc = smoothstep(87, 85, length(vec2(vb - vec2(1001, 242 + DROP))))
  return max(plain, onLine * inDisc) * step(vb.y, 899)
}

const inBox = (p: vec2, x0: number, x1: number, y0: number, y1: number) => step(x0, p.x) * step(p.x, x1) * step(y0, p.y) * step(p.y, y1)
// The hotels' faces in Codex's own coordinates: their windows are dashes on a 12 x 11 grid.
const facesOf = (p: vec2) =>
  inBox(p, 23, 96, 428, 531) + inBox(p, 122, 185, 398, 530) + inBox(p, 380, 451, 410, 538) + inBox(p, 578, 632, 437, 527) +
  inBox(p, 879, 959, 430, 533) + inBox(p, 1210, 1289, 373, 531) + inBox(p, 1455, 1545, 428, 529)
const windowOf = (p: vec2) => {
  const gx = fract((p.x - 1.5) / 12) * 12
  const gy = fract((p.y - 2.5) / 11) * 11
  const dash = step(gx, 6) * step(gy, 3)
  const cell = floor(vec2((p.x - 1.5) / 12, (p.y - 2.5) / 11))
  const h = low(cell.x + 11, cell.y + 29)
  const n = floor((time + h * 97) / (14 + 40 * h))
  const on = step(mix(0.25, 0.7, 1 - lightsA()), low(n + cell.x * 3, cell.y * 5 + 7))
  return vec2(min(facesOf(p), 1) * dash, on)
}
// The gold trims: the Eiffel's platforms, the curved tower's balconies, the tower's rings, the pyramid's edges.
const segDist = (p: vec2, a: vec2, b: vec2) => {
  const ab = vec2(b - a)
  const t = clamp(dot(vec2(p - a), ab) / dot(ab, ab), 0, 1)
  return length(vec2(p - (a + ab * t)))
}
const trimOf = (p: vec2, c: vec3) => {
  const warm = step(0.6, c.r) * step(0.12, c.r - c.b)
  // the tower's rings alone are gold: the salmon mountain behind its pod is warm too, and lit a pink box round it at night
  const boxes = inBox(p, 640, 740, 420, 500) + inBox(p, 776, 893, 380, 531) + inBox(p, 1330, 1392, 250, 272) * step(0.15, c.g - c.b)
  const edges = smoothstep(2.6, 1.2, min(segDist(p, vec2(89, 541), vec2(257, 373)), segDist(p, vec2(257, 373), vec2(391, 540))))
  return warm * min(boxes + edges, 1)
}

// The High Roller: 28 pods round a rim 91 across, its hub at (1034, 429) in Codex's drawing.
const WHEEL = vec2(1034, 429 + DROP)
const R = 91
const hue = (t: number) => {
  const k = fract(t) * 4
  const a = vec3(1, 0.12, 0.25)
  const b = vec3(1, 0.78, 0.3)
  const c = vec3(0.9, 0.92, 1)
  const d = vec3(0.62, 0.3, 1)
  return k < 1 ? vec3(mix(a, b, k)) : k < 2 ? vec3(mix(b, c, k - 1)) : k < 3 ? vec3(mix(c, d, k - 2)) : vec3(mix(d, a, k - 3))
}
const wheelOf = (vb: vec2) => {
  const rel = vec2(vb - WHEEL)
  const d = length(rel)
  const ang = atan(rel.y, rel.x)
  const seg = (2 * PI) / 28
  const k = floor(ang / seg + 0.5)
  const pod = vec2(WHEEL + vec2(cos(k * seg), sin(k * seg)) * R)
  const pd = length(vec2(vb - pod))
  // the pods chase in fours, faster in a celebration; the rim between them glows in a colour wave
  const lead = floor(time * (5 + 8 * knobs.fw))
  const lit = 0.3 + 0.7 * step(fract((k + lead) / 4), 0.26)
  const podLight = smoothstep(6, 1.8, pd) * lit
  const rim = smoothstep(2.4, 0.5, abs(d - R)) * 0.55
  const wave = vec3(hue(ang / (2 * PI) + time * 0.12))
  // at night every other spoke pulses out from the hub
  const spokeK = floor(ang / (seg * 2) + 0.5)
  const across = abs(sin(ang - spokeK * seg * 2)) * d
  const spoke = smoothstep(1.2, 0.2, across) * step(d, R - 4) * step(8, d) * (0.5 + 0.5 * sin(d * 0.12 - time * 4))
  const on = mix(0.45, 1, lightsA())
  return vec3(wave * (podLight * 1.5 + rim) * on + vec3(wave * spoke * 0.7 * lightsA()))
}

// The Sphere, 49 across at (1172, 497) in Codex's drawing. It plays all day, each show 11 seconds with a blink of black between:
//   day:   the emoji, the Earth turning, a basketball spinning, the eye
//   dusk:  the emoji, the moon going through its phases, the eye, a swirl planet
//   night: the emoji, fireworks on its face, the eye, the moon, a swirl planet, scarlet and silver stripes
// The emoji is the big hit, so it leads every playlist: it looks about, blinks, winks and breaks into a grin.
// `toy` is the setting: 0 no show, .5 the playlist, 1 the emoji alone. In a celebration the emoji comes on, with a party rim.
const SPHERE = vec2(1172, 497 + DROP)
const SHOW_S = 11
const INK = vec3(0.08, 0.05, 0.02)
const emojiOf = (sp: vec2) => {
  const look = 0.11 * sin(time * 1.1) * step(0.25, fract(time / 6.5))
  const lookY = 0.05 * sin(time * 0.7)
  const blink = step(0.955, fract(time / 3.7))
  const wink = step(0.86, fract(time / 9.3)) * step(fract(time / 9.3), 0.93)
  const eyeL = length(vec2((sp.x + 0.3 - look) / 0.125, (sp.y + 0.22 - lookY) / mix(0.22, 0.03, blink)))
  const eyeR = length(vec2((sp.x - 0.3 - look) / 0.125, (sp.y + 0.22 - lookY) / mix(0.22, 0.03, max(blink, wink))))
  const eyes = smoothstep(1.08, 0.92, min(eyeL, eyeR))
  // a big smile, and now and then a wide open grin
  const grin = smoothstep(0.62, 0.7, fract(time / 7.7)) * smoothstep(0.98, 0.9, fract(time / 7.7))
  const m = length(vec2(sp.x, sp.y + 0.16))
  const arc = abs(m - 0.66)
  const caps = min(length(vec2(abs(sp.x) - 0.615, sp.y - 0.08)), 1)
  const smile = max(smoothstep(0.1, 0.07, arc) * step(0.08, sp.y), smoothstep(0.1, 0.07, caps))
  const open = grin * step(m, 0.66) * step(0.16, sp.y)
  const tongue = open * smoothstep(0.5, 0.42, length(vec2(sp.x, sp.y - 0.58)))
  const yellow = vec3(mix(vec3(1, 0.86, 0.1), vec3(1, 0.62, 0.05), smoothstep(0.2, 1, length(vec2(sp.x + 0.2, sp.y + 0.25)))))
  const face = vec3(mix(yellow, INK, max(eyes, max(smile, open))))
  return vec3(mix(face, vec3(0.9, 0.25, 0.3), tongue))
}
// The Earth turning: blue sea, green and tan land, white cloud bands drifting the other way.
const earthOf = (sp: vec2, lon: number) => {
  const lat = sp.y * 1.4
  const land = 0.5 + 0.28 * sin(lon * 2.3 + 1.1) * cos(lat * 2.6) + 0.22 * sin(lon * 4.7 - lat * 2.2 + 0.4)
  const isLand = smoothstep(0.6, 0.64, land)
  const ground = vec3(mix(vec3(0.22, 0.55, 0.2), vec3(0.72, 0.62, 0.38), smoothstep(0.7, 0.85, land)))
  const sea = vec3(mix(vec3(0.05, 0.2, 0.6), vec3(0.1, 0.45, 0.85), smoothstep(-1, 1, sp.x)))
  const ice = smoothstep(0.78, 0.88, abs(sp.y))
  const cloud = smoothstep(0.62, 0.8, 0.5 + 0.5 * sin(lon * 3.4 - time * 0.5 + sin(sp.y * 7) * 1.3) * sin(sp.y * 9.1 + 0.7))
  return vec3(mix(mix(mix(sea, ground, isLand), vec3(0.92, 0.95, 1), ice), vec3(1, 1, 1), cloud * 0.8))
}
// A basketball spinning, its black seams turning with it.
const ballOf = (sp: vec2, lon: number) => {
  const spin = lon * 2.4
  const seamA = smoothstep(0.07, 0.03, abs(sin(spin)) * sqrt(max(0, 1 - sp.y * sp.y)))
  const seamB = smoothstep(0.035, 0.015, abs(sp.y))
  const seamC = smoothstep(0.05, 0.02, abs(abs(sin(spin * 0.5 + 0.8)) * 0.9 - abs(sp.y) - 0.25))
  const pebble = 0.94 + 0.06 * step(0.5, fract(sp.x * 23) + fract(sp.y * 23) * 0.5)
  return vec3(mix(vec3(0.93, 0.42, 0.08) * pebble, INK, max(seamA, max(seamB, seamC))))
}
// The eye: it looks about and blinks, its lids closing from top and bottom.
const eyeOf = (sp: vec2) => {
  const at = vec2(0.22 * sin(time * 0.9), 0.12 * sin(time * 0.53 + 1))
  const d = length(vec2(sp - at))
  const iris = vec3(mix(vec3(0.15, 0.55, 0.35), vec3(0.05, 0.25, 0.6), smoothstep(0.1, 0.4, d)))
  const rays = 0.85 + 0.15 * sin(atan(sp.y - at.y, sp.x - at.x) * 18)
  const white = vec3(0.96, 0.94, 0.9)
  let c = vec3(mix(white, iris * rays, smoothstep(0.43, 0.39, d)))
  c = vec3(mix(c, vec3(0.02, 0.02, 0.03), smoothstep(0.17, 0.14, d)))
  c = vec3(c + vec3(0.9) * smoothstep(0.06, 0.02, length(vec2(sp - at - vec2(-0.08, -0.08)))))
  const shut = smoothstep(0.92, 0.97, fract(time / 4.1)) * smoothstep(1, 0.985, fract(time / 4.1))
  const lid = step(1 - shut * 1.02, abs(sp.y))
  return vec3(mix(c, vec3(0.55, 0.32, 0.3), lid))
}
// The moon, its craters, and its phase sweeping across in the length of a show.
const moonOf = (sp: vec2) => {
  const grey = 0.72 + 0.12 * sin(sp.x * 9 + 1) * sin(sp.y * 7 - 2)
  const c1 = smoothstep(0.17, 0.13, length(vec2(sp.x + 0.3, sp.y + 0.2)))
  const c2 = smoothstep(0.11, 0.08, length(vec2(sp.x - 0.35, sp.y - 0.25)))
  const c3 = smoothstep(0.08, 0.05, length(vec2(sp.x - 0.1, sp.y + 0.5)))
  const rock = grey - 0.18 * max(c1, max(c2, c3))
  const term = cos(fract(time / SHOW_S) * 2 * PI)
  const z = sqrt(max(0, 1 - dot(sp, sp)))
  const lit = smoothstep(-0.05, 0.05, sp.x * 1 - term * z)
  return vec3(vec3(rock, rock, rock * 1.05) * mix(0.07, 1, lit))
}
// Fireworks on its face: three bursts at a time, opening and fading.
const burstsOn = (sp: vec2) => {
  let c = vec3(0.01, 0.01, 0.04)
  for (let k = 0; k < 3; k++) {
    const ph = time / 1.7 + k * 0.33
    const n = floor(ph)
    const t = fract(ph)
    const mid = vec2(low(n, k + 21) * 1.2 - 0.6, high(n, k + 21) * 1 - 0.6)
    const rel = vec2(sp - mid)
    const d = length(rel)
    const ang = atan(rel.y, rel.x)
    const ray = smoothstep(0.75, 1, cos(ang * 12))
    const ring = smoothstep(0.06, 0, abs(d - t * 0.55)) * (0.4 + 0.6 * ray) * (1 - t)
    const pick = low(n, k + 5)
    const ink = pick < 0.33 ? vec3(1, 0.15, 0.3) : pick < 0.66 ? vec3(1, 0.8, 0.3) : vec3(0.7, 0.85, 1)
    c = vec3(c + ink * ring * 1.6)
  }
  return c
}
const sphereOf = (vb: vec2) => {
  const sp = vec2((vb - SPHERE) / 49)
  const r = length(sp)
  const inside = smoothstep(1, 0.96, r)
  const z = sqrt(max(0, 1 - r * r))
  const lon = atan(sp.x, max(z, 0.001)) + time * 0.45
  const ph = time / SHOW_S
  const slot = floor(ph)
  const isEmoji = knobs.toy > 0.75 || knobs.fw > 0.5
  // which playlist: the hour's phase
  const set = dayA() > 0.5 ? 0 : nightA() > 0.5 ? 2 : 1
  const len = set < 0.5 ? 4 : set < 1.5 ? 4 : 6
  const i = isEmoji ? 0 : slot - len * floor(slot / len)
  const swirl = 0.5 + 0.5 * sin(lon * 3.1 + sin(sp.y * 4.3 + lon) * 1.7)
  const planet = vec3(mix(vec3(0.08, 0.28, 0.85), vec3(0.45, 0.85, 1), smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(sp.y * 9 + swirl * 4))))
  const stripes = vec3(mix(vec3(1, 0.1, 0.22), vec3(0.85, 0.88, 0.94), step(0.5, fract(lon * 1.27))))
  // show i of the hour's list, by name: 0 emoji, 1 earth, 2 ball, 3 eye, 4 moon, 5 planet, 6 fireworks, 7 stripes
  const which = i < 0.5 ? 0 : set < 0.5 ? (i < 1.5 ? 1 : i < 2.5 ? 2 : 3) : set < 1.5 ? (i < 1.5 ? 4 : i < 2.5 ? 3 : 5) : (i < 1.5 ? 6 : i < 2.5 ? 3 : i < 3.5 ? 4 : i < 4.5 ? 5 : 7)
  let face = which < 0.5 ? emojiOf(sp) : which < 1.5 ? earthOf(sp, lon) : which < 2.5 ? ballOf(sp, lon) : which < 3.5 ? eyeOf(sp) : which < 4.5 ? moonOf(sp) : which < 5.5 ? planet : which < 6.5 ? burstsOn(sp) : stripes
  // a blink of black between shows
  const gap = isEmoji ? 1 : smoothstep(0, 0.035, fract(ph)) * smoothstep(1, 0.975, fract(ph))
  face = vec3(face * gap)
  const party = vec3(mix(vec3(1, 0.12, 0.25), vec3(1, 0.8, 0.3), step(0.5, fract(lon * 1.6 + time * 0.8))))
  face = vec3(mix(face, party, knobs.fw * smoothstep(0.8, 0.9, r)))
  return vec4(face * (0.55 + 0.45 * z), inside)
}
/** How strongly the face shows: it plays all day (a little softer in the sun), and always in a celebration. */
const faceA = () => max(mix(0.85, 1, lightsA()) * step(0.25, knobs.toy), knobs.fw)

// The welcome sign's marquee: 32 bulbs round the diamond, 8 to an
// edge, in sign units about its middle (vegas.ts draws the sign at (190, 800), 1.8 times its own size). Three groups
// take turns, stepping round, and the lit ones throw a little light.
const SIGN = vec2(190, 800)
const SIGN_SCALE = 1.8
const marqueeOf = (vb: vec2, c: vec3) => {
  const q = vec2((vb - SIGN) / SIGN_SCALE)
  const u = q.x / 64
  const v = q.y / 34.5
  const e = u < 0 ? (v < 0 ? 0 : 3) : (v < 0 ? 1 : 2)
  const f = e < 0.5 ? u + 1 : e < 1.5 ? u : e < 2.5 ? 1 - u : -u
  const k = floor(clamp(f, 0, 1) * 8 + 0.5)
  const idx = e * 8 + k
  const ax = e < 0.5 ? -64 : e < 1.5 ? 0 : e < 2.5 ? 64 : 0
  const ay = e < 0.5 ? 0 : e < 1.5 ? -34.5 : e < 2.5 ? 0 : 34.5
  const bx = e < 0.5 ? 0 : e < 1.5 ? 64 : e < 2.5 ? 0 : -64
  const by = e < 0.5 ? -34.5 : e < 1.5 ? 0 : e < 2.5 ? 34.5 : 0
  const bulb = vec2(SIGN + vec2(ax + (bx - ax) * k / 8, ay + (by - ay) * k / 8) * SIGN_SCALE)
  const lead = floor(time * (4 + 6 * knobs.fw))
  const g = idx - 3 * floor(idx / 3)
  const l = lead - 3 * floor(lead / 3)
  const on = step(abs(g - l), 0.5)
  const near = smoothstep(14, 0, length(vec2(vb - bulb))) * step(abs(u) + abs(v), 1.35)
  const isBulb = step(0.96, c.r) * step(0.8, c.g) * step(c.b, 0.8) * inBox(vb, 55, 325, 670, 920)
  // x: how lit the bulb at this spot is now (0.25 for one that is off), y: a soft glow round a lit bulb
  return vec2(mix(1, 0.25 + 1.05 * on, isBulb), near * on * (1 - isBulb))
}
// The pyramid's beam: a column of white light straight up from
// its apex, (257, 373) in Codex's drawing, brighter as it gets dark.
const APEX = vec2(257, 373 + DROP)
const beamOf = (vb: vec2) => {
  const bx = abs(vb.x - APEX.x)
  const up = APEX.y - vb.y
  return step(0, up) * (smoothstep(3.5, 0, bx) * 0.9 + smoothstep(22, 0, bx) * 0.25) * mix(1, 0.75, smoothstep(0, 560, up)) * (0.93 + 0.07 * sin(time * 3.1))
    + smoothstep(16, 0, length(vec2(vb - APEX))) * 0.6
}

const view = picture(p => {
  const uv = p.uv
  const vb = vbOf(p.point)
  const base = scene.sample(uv)
  const c = vec3(base.r, base.g, base.b)
  const cd = vec2(vb.x, vb.y - DROP)
  const sky = skyOf(vb, c)

  // the sky for the hour, the sun and its glow, the moon, the stars
  let air = vec3(skyNow(vb.y))
  const sun = sunAt()
  const sd = length(vec2(vb - vec2(sun.x, sun.y)))
  const sr = mix(64, 84, duskA())
  const sunInk = vec3(mix(vec3(1, 0.97, 0.86), vec3(1, 0.85, 0.58), duskA()))
  air = vec3(air + vec3(1, 0.8, 0.55) * exp(-sd / 170) * (0.22 * dayA() + 0.4 * duskA()) * sun.z)
  air = vec3(mix(air, sunInk, smoothstep(sr + 1.5, sr - 1.5, sd) * sun.z * (1 - nightA())))
  const moon = moonAt()
  const md = length(vec2(vb - vec2(moon.x, moon.y)))
  const bite = smoothstep(30, 32, length(vec2(vb - vec2(moon.x + 13, moon.y - 6))))
  air = vec3(air + vec3(0.6, 0.65, 0.8) * exp(-md / 90) * 0.12 * nightA() * moon.z)
  air = vec3(mix(air, vec3(0.93, 0.93, 0.88), smoothstep(33, 31, md) * bite * nightA() * moon.z))
  const sc = floor(vec2(vb.x / 9, vb.y / 9))
  const star = step(0.986, low(sc.x + 7, sc.y + 3)) * smoothstep(2.2, 0.4, length(vec2(vb - (sc + 0.5) * 9))) * (0.55 + 0.45 * sin(time * (1 + 2 * high(sc.x, sc.y)) + 9 * low(sc.y, sc.x)))
  air = vec3(air + vec3(0.85, 0.88, 1) * star * smoothstep(640, 300, vb.y) * nightA() * 0.9)

  // the weather, live: an overcast greys the sky and hides the sun and stars; clouds drift with the wind, white by day,
  // lit from below at dusk, and orange with the city's glow at night; a storm's lightning lights them from inside
  const grey = vec3(vec3(0.62, 0.65, 0.7) * dayA() + vec3(0.55, 0.45, 0.48) * duskA() + vec3(0.07, 0.065, 0.09) * nightA())
  air = vec3(mix(air, grey, knobs.cloud * knobs.cloud * 0.6 + knobs.wet * 0.25))
  const drift = time * (5 + 45 * knobs.wind)
  const n = fbm(vec2((vb.x + drift) / 300, vb.y / 120 + time * 0.01))
  const dens = smoothstep(0.72 - 0.42 * knobs.cloud, 0.9 - 0.42 * knobs.cloud, n) * smoothstep(0, 0.08, knobs.cloud) * smoothstep(820, 420, vb.y)
  const under = smoothstep(0.5, 0.95, fbm(vec2((vb.x + drift) / 300, vb.y / 120 + 0.08)))
  const cloudDay = vec3(mix(vec3(0.97, 0.97, 0.99), vec3(0.62, 0.64, 0.7), under * 0.7 + knobs.wet * 0.4))
  const cloudDusk = vec3(mix(vec3(1, 0.7, 0.55), vec3(0.45, 0.3, 0.42), under * 0.8))
  const cloudNight = vec3(vec3(0.09, 0.08, 0.12) + vec3(0.32, 0.17, 0.08) * smoothstep(250, 760, vb.y) * lightsA())
  const ink = vec3(cloudDay * dayA() + cloudDusk * duskA() + cloudNight * nightA())
  air = vec3(mix(air, ink, dens * 0.92))
  air = vec3(air + vec3(0.75, 0.8, 1) * boltA() * (0.25 + 0.75 * dens))

  // the land for the hour: brighter and cooler by day, deep blue at night
  const shade = vec3(vec3(1, 1, 1) * duskA() + vec3(1.06, 1.08, 1.12) * dayA() + vec3(0.2, 0.2, 0.33) * nightA())
  let land = vec3(c * shade)
  // the welcome sign stays lit at every hour
  const bright = max(c.r, max(c.g, c.b))
  const sign = inBox(vb, 55, 325, 660, 900) * smoothstep(0.5, 0.7, bright)
  land = vec3(mix(land, c * (1 + 0.15 * lightsA()), sign))
  const marquee = marqueeOf(vb, c)
  land = vec3(land * marquee.x + vec3(1, 0.78, 0.4) * marquee.y * mix(0.25, 0.6, lightsA()))
  // windows that are on, the boulevard's lights, the gold trims, the tower's beacon
  const win = windowOf(cd)
  land = vec3(mix(land, vec3(1, 0.82, 0.55) * (0.9 + 0.1 * sin(time * 2 + cd.x)), win.x * win.y * lightsA()))
  land = vec3(mix(land, land * 0.6, win.x * (1 - win.y) * lightsA()))
  const blvd = inBox(cd, 0, 1600, 548, 564) * smoothstep(0.32, 0.5, bright)
  const twinkle = 0.65 + 0.35 * sin(time * (1.5 + 3 * low(floor(cd.x / 6), 3)) + 6 * low(floor(cd.x / 6), 9))
  land = vec3(land + c * blvd * twinkle * 1.3 * lightsA())
  land = vec3(land + c * trimOf(cd, c) * 1.1 * lightsA())
  const beacon = smoothstep(7, 0, length(vec2(cd - vec2(1361, 184)))) * step(0.5, fract(time * 0.8))
  land = vec3(land + vec3(1, 0.15, 0.15) * beacon * mix(0.4, 1.2, lightsA()))

  // the far mountains take on the air's colour: blue haze by day, so they lose the sunset's pink
  const haze = smoothstep(780, 390, vb.y) * (1 - sign) * (0.42 * dayA() + 0.12 * nightA())
  land = vec3(mix(land, vec3(skyNow(vb.y - 120)), haze))
  let col = vec3(mix(land, air, sky))

  // the pyramid's beam into the night sky
  col = vec3(col + vec3(0.85, 0.92, 1) * beamOf(vb) * lightsA())

  // the High Roller's lights, and the Sphere's glow and face
  col = vec3(col + wheelOf(vb))
  const sph = sphereOf(vb)
  const sd2 = length(vec2(vb - SPHERE))
  const breathe = 0.8 + 0.2 * sin(time * 1.3)
  const halo = exp(-max(sd2 - 49, 0) / 42) * (1 - sph.a) * mix(0.18, 0.55, max(lightsA(), knobs.fw)) * breathe
  col = vec3(col + vec3(1, 0.62, 0.45) * halo)
  col = vec3(mix(col, vec3(sph.rgb) * 1.1, sph.a * faceA()))
  col = vec3(col + vec3(1, 0.72, 0.5) * sph.a * 0.12 * breathe * (1 - faceA()))

  // rain, live: slanting streaks over everything, leaning with the wind, and the land a little darker
  col = vec3(col * (1 - 0.12 * knobs.wet))
  const lane = floor((vb.x + vb.y * (0.12 + 0.35 * knobs.wind)) / 6)
  const drop = fract(vb.y / 120 - time * 2.8 + low(lane, 5))
  const streak = step(1 - 0.3 * knobs.wet, low(lane, 11)) * smoothstep(0, 0.04, drop) * smoothstep(0.14, 0.04, drop)
  col = vec3(col + vec3(0.7, 0.75, 0.85) * streak * (0.1 + 0.2 * lightsA()) * smoothstep(0, 0.05, knobs.wet))
  col = vec3(col + vec3(0.6, 0.65, 0.8) * boltA() * 0.12)

  // a celebration: the lights go down for the show, the sky
  // deepening toward a dusk violet, the most by day, so the bursts read at any hour
  const down = knobs.fw * sky * mix(0.25, 0.72, max(dayA(), duskA() * 0.6))
  col = vec3(mix(col, vec3(0.1, 0.07, 0.2) * (0.6 + 0.4 * (1 - vb.y / 900)), down))
  return vec4(col, 1)
})

// The celebration: real shells over the Strip. A rocket
// climbs on a sparking tail, the shell flashes and throws a sphere of sparks that slow in the air, droop under gravity
// and leave trails as they fade. Five kinds: chrysanthemum (coloured trails), peony (bright dots), gold willow (long
// drooping trails), a tilted ring, and glitter that crackles as it dies. Each spark is found from the pixel by taking
// the fall back out (every spark of a shell falls alike), then the nearest of its 40 rays.
const cornerOf = (v: number) => vec2(v == 1 || v == 2 || v == 4 ? 1 : -1, v == 2 || v == 4 || v == 5 ? 1 : -1)
const squareAt = (middle: vec2, corner: vec2, half: number) => vec2((middle + corner * half) / size * 2 - 1)
const CYCLE = 3.4
const LAUNCH = 0.2
const burstAt = (b: number) => {
  const ph = (time + b * 0.68) / CYCLE
  const n = floor(ph)
  const t = fract(ph)
  // over the Strip's towers (Codex x 380 to 1460), high over the rooftops
  const x = (380 + 1080 * low(n, b + 11) - 800) * fit() + size.x * 0.5
  return vec4(x, size.y * (0.62 + 0.3 * high(n, b + 11)), n, t)
}
const RAYS = 40
/** A shell's size against the window: by its smaller side, so five squares never cover more than 45% of any window. */
const shellScale = () => min(size.x / 1600, size.y / 1000)
const bursts = shapes(
  { count: 6, instances: 5, cover: 0.5, draw: 'triangles', blend: 'add' },
  (v, i) => {
    const c = burstAt(i)
    return { at: squareAt(vec2(c.x, c.y - 70 * shellScale()), cornerOf(v), 190 * shellScale()), a: vec4(i, c.z, c.w, 0), b: vec4(c.x, c.y, 0, 0), hide: knobs.fw < 0.001 }
  },
  spot => {
    const b = spot.a.x
    const n = spot.a.y
    const t = spot.a.z
    // in the still's units, so a shell is the same size against the Strip in any window, and its square (sized the
    // same way) always covers the same share of the window: five of them, under half
    const rel = vec2((spot.point - spot.b.xy) / shellScale())
    const kind = floor(low(n, b + 9) * 5)
    const pick = low(n, b + 5) * 6
    const ink = pick < 1.5 ? vec3(1, 0.18, 0.22) : pick < 2.5 ? vec3(1, 0.72, 0.25) : pick < 3.5 ? vec3(0.35, 1, 0.45) : pick < 4.5 ? vec3(0.4, 0.6, 1) : pick < 5.3 ? vec3(0.85, 0.4, 1) : vec3(0.95, 0.95, 1)
    const isWillow = kind > 1.5 && kind < 2.5
    const gold = vec3(1, 0.68, 0.3)
    const col = isWillow ? gold : ink
    // the rocket: a bright head climbing, a tail of sparks wavering below it
    const rise = clamp(t / LAUNCH, 0, 1)
    const headY = -110 * (1 - rise * (2 - rise))
    const dy = headY - rel.y
    const wob = sin(rel.y * 0.25 + time * 30) * 0.8
    const tail = step(0, dy) * smoothstep(60, 0, dy) * smoothstep(1.6, 0.2, abs(rel.x - wob)) * (0.4 + 0.6 * step(0.45, fract(rel.y * 0.21 + time * 9)))
    const rocket = step(t, LAUNCH) * (tail * 0.8 + smoothstep(3.2, 0.4, length(vec2(rel.x, rel.y - headY))) * 1.4)
    // the shell, in seconds since it burst
    const T = max(t - LAUNCH, 0) * CYCLE
    const isOpen = step(LAUNCH, t)
    const speed = (isWillow ? 190 : 250) * (0.85 + 0.3 * high(n, b + 3))
    const drag = isWillow ? 1.5 : 2.3
    const grav = isWillow ? 34 : 28
    const life = isWillow ? 3 : 2.2
    const segN = kind < 0.5 ? 4 : kind < 1.5 ? 1 : kind < 2.5 ? 4 : kind < 3.5 ? 3 : 2
    const dt = kind < 0.5 ? 0.07 : kind < 1.5 ? 0.03 : kind < 2.5 ? 0.16 : kind < 3.5 ? 0.06 : 0.04
    const tilt = 0.35 + 0.3 * low(n, b + 13)
    const isRing = kind > 2.5 && kind < 3.5
    const isGlitter = kind > 3.5
    const seg = (2 * PI) / RAYS
    let light = 0
    // two shells of 40 rays each, the second turned half a ray and given depths of its own
    for (let sh = 0; sh < 2; sh++) {
      for (let j = 0; j < 4; j++) {
        const t0 = T - j * dt
        const t1 = max(t0 - dt, 0)
        const on = step(j, segN - 0.5) * step(0.001, t0)
        const R0 = speed * (1 - exp(-drag * t0)) / drag
        const R1 = speed * (1 - exp(-drag * t1)) / drag
        const d0 = grav * t0 * t0 * 0.5
        const d1 = grav * t1 * t1 * 0.5
        const q = vec2(rel.x, (rel.y + d0) / (isRing ? tilt : 1))
        const ang = atan(q.y, q.x) - sh * seg * 0.5
        const k = floor(ang / seg + 0.5)
        const jit = low(k + sh * 97, n + b * 7)
        const depth = isRing ? 1 : sqrt(max(0.05, 1 - jit * jit))
        const a2 = k * seg + sh * seg * 0.5 + (high(k + sh * 31, n) - 0.5) * seg * 0.5
        const dir = vec2(cos(a2), sin(a2) * (isRing ? tilt : 1)) * depth
        const p0 = vec2(dir * R0 - vec2(0, d0))
        const p1 = vec2(dir * R1 - vec2(0, d1))
        const e = vec2(p1 - p0)
        const h = clamp(dot(vec2(rel - p0), e) / max(dot(e, e), 0.0001), 0, 1)
        const dd = length(vec2(rel - p0 - e * h))
        // glitter: each spark flickers on its own as it dies
        const flick = isGlitter ? mix(1, step(0.5, low(k + sh * 53, floor(time * 22) + n)) * 1.8, smoothstep(0.3, 0.55, T / life)) : 1
        const w = j < 0.5 ? 1 : 0.7 * (1 - j / (segN + 1))
        light = light + on * flick * (w * smoothstep(j < 0.5 ? 2.2 : 1.6, 0, dd) + step(j, 0.5) * (smoothstep(3.6, 0, length(vec2(rel - p0))) * 1.1 + smoothstep(11, 0, length(vec2(rel - p0))) * 0.16))
      }
    }
    const fade = pow(clamp(1 - T / life, 0, 1), 1.4)
    const sparks = light * fade
    // the flash as the shell bursts, and its light on the smoke
    const flash = smoothstep(0.18, 0, T) * smoothstep(40, 0, length(rel)) * isOpen
    const haze = smoothstep(speed * 0.9, 0, length(vec2(rel.x, rel.y + grav * T * T * 0.3))) * 0.07 * fade * isOpen
    const tint = vec3(mix(col, vec3(1, 1, 1), 0.25))
    return vec4(vec3((tint * sparks * 2.4 + col * haze + vec3(1, 0.95, 0.85) * (flash * 1.6 + rocket)) * knobs.fw), 0)
  },
)

export default shader({ fps: 30, passes: [view, bursts] })
