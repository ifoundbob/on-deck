// DECKAMP's background: two sheets of thin ribbons that drift slowly,
// as the old players' visualizers did, in the colours of the skin that is on.
// - While a song plays they drift, and a soft light runs along them once in eight beats. On pause, or with nothing
//   playing, they sink a little, dim and nearly stop. Nothing jumps: `pace` eases all of it.
// - Behind the words they are held down, by where the prompt box sits.
// - A win: the ribbons are drawn back like a bowstring, let
//   go, and send up rockets that burst into thin lines, nine in eight seconds. The scene itself plays it, so nothing is
//   swapped and the ribbons never start again.
// - The first frame is the still picture (../ribbons.ts, the same numbers), so a start or a restart does not show.
// The colours come from the still: four small swatches in its lower left corner, as a shader's own numbers are too coarse
// to carry them. Only plain numbers are added and multiplied here, never whole vectors.
import { abs, buffer, clamp, composer, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, values, vec2, vec4, PI } from 'claude-code/shader'
import type { Buffer, vec4 as Four } from 'claude-code/shader'

const knobs = values({ play: [0, 1], bpm: [40, 240], win: [0, 1] })

// ---- The win: how many seconds it has run (-1: none), and how much of it shows. Taken away early, it fades. ----
const show: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  if (first) return vec4(-1, 0, 0, 0)
  const was = show.at(vec2(0, 0))
  const gone = min(dt, 0.1)
  const on = step(0.5, knobs.win)
  const part = was.y + (on - was.y) * (1 - exp(-gone / 0.3))
  const next = mix(was.x + gone, -1, step(part, 0.02) * (1 - on))
  return vec4(mix(next, mix(-1, 0, on), step(was.x, -0.5)), part, 0, 0)
})
// The nine shots: when the string is drawn, how far from the middle of the words (1: their edge), how high (0 the bottom,
// 1 the top), and how large. The last three go up together.
const SHOTS = table([
  [0.2, -0.95, 0.7, 1], [0.95, 0.9, 0.78, 1], [1.7, -0.3, 0.82, 0.85], [2.4, 1.02, 0.6, 0.9], [3.1, -1.04, 0.8, 0.95], [3.8, 0.35, 0.7, 0.9],
  [4.7, -0.8, 0.74, 1.3], [5, 0.86, 0.72, 1.3], [5.35, 0.02, 0.8, 1.45],
])
const LET_GO = 0.45 // from drawing the string to letting go
const RISE = 0.85 // from there to the burst
const LIFE = 2.2 // how long a burst lasts

// How far the drift has come, where the running light is, how awake the ribbons are (1 with a song, easing to 0 without),
// and how strong the running light is: it rises from nothing, so the first frame is the still's.
// How fast the drift goes, in its own measure, a second.
const rate = (awake: number) => 0.11 * mix(0.12, 1, awake) * (0.6 + knobs.bpm / 250)
const pace: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  if (first) return vec4(0, 0, 1, 0)
  const was = pace.at(vec2(0, 0))
  const gone = min(dt, 0.1)
  // a win wakes them, even with no song playing
  const up = max(knobs.play, knobs.win)
  const awake = was.z + (up - was.z) * (1 - exp(-gone / 1.4))
  const lit = was.w + (up - was.w) * (1 - exp(-gone / 3))
  return vec4(mod(was.x + gone * rate(awake), 40 * PI), mod(was.y + (gone * awake * knobs.bpm) / 480, 2), awake, lit)
})

const swatch = (at: number) => scene.sample(vec2(0.0025 + at * 0.005, 0.0025))
const NIGHT = 0
const ACCENT = 1
const SECOND = 2
const BRIGHT = 3

// How far a place is outside the column of words, 0 to 1. Before the app has measured the prompt box: 784 points in the middle.
const wordsMiddle = () => mix(0.5, (composer.x + composer.z) * 0.5, step(0.001, composer.z - composer.x)) * size.x
const wordsHalf = () => mix(392, (composer.z - composer.x) * 0.5 * size.x + 10, step(0.001, composer.z - composer.x))
const outside = (x: number) => {
  const half = wordsHalf()
  return smoothstep(half - 110, half + 170, abs(x - wordsMiddle()))
}
// Where a shot bursts, in points from the top left.
const shotX = (k: number) => wordsMiddle() + SHOTS.at(k).y * wordsHalf()
const shotY = (k: number) => (1 - SHOTS.at(k).z) * size.y
// How far the ribbons are pulled down (or have sprung up) at a place on the 1600 wide picture: each shot plucks them where it
// leaves, and the swing spreads as it dies. x: how far; y: how fast, a second.
const pluck = (x: number) => {
  const now = show.at(vec2(0, 0))
  let pull = 0
  let speed = 0
  if (now.x < 0) return vec2(0, 0)
  for (let k = 0; k < 9; k++) {
    const since = max(0, now.x - SHOTS.at(k).x)
    const off = (x - (shotX(k) / size.x) * 1600) / (120 + 190 * since)
    const swing = 88 * SHOTS.at(k).w * exp(-since * 1.5) * exp(-off * off)
    pull += swing * sin(since * 7)
    speed += swing * (7 * cos(since * 7) - 1.5 * sin(since * 7)) * step(0.0001, since)
  }
  return vec2(pull * now.y, speed * now.y)
}
// The light a shot sends along the ribbons, both ways from where it left.
const gleam = (x: number) => {
  const now = show.at(vec2(0, 0))
  let light = 0
  if (now.x < 0) return 0
  for (let k = 0; k < 9; k++) {
    const since = max(0, now.x - SHOTS.at(k).x - LET_GO)
    const off = (abs(x - (shotX(k) / size.x) * 1600) - 620 * since) / (80 + 110 * since)
    light += SHOTS.at(k).w * smoothstep(0, 0.12, since) * exp(-since * 1.3) * exp(-off * off)
  }
  return min(1.2, light) * now.y
}

const glow = (x: number, y: number, wide: number, tall: number) => 0.3 * max(0, 1 - sqrt((x * x) / (wide * wide) + (y * y) / (tall * tall)))
// A burst lights the dark round it, softly, and the light goes as slowly as the sparks. Worked out small, as it has no edges:
// over the whole window it would cost as much as all the ribbons.
const flares = buffer({ size: [80, 50], float: 16, filter: 'linear' }, p => {
  const win = show.at(vec2(0, 0))
  if (win.x < 0) return vec4(0, 0, 0, 0)
  let flare = 0
  for (let k = 0; k < 9; k++) {
    const age = win.x - SHOTS.at(k).x - LET_GO - RISE
    const wide = 250 * SHOTS.at(k).w
    const offX = (((p.cell.x + 0.5) / 80) * size.x - shotX(k)) / wide
    const offY = ((1 - (p.cell.y + 0.5) / 50) * size.y - shotY(k)) / wide
    flare += max(0, 1 - sqrt(offX * offX + offY * offY)) * smoothstep(0, 0.25, age) * (1 - smoothstep(0.3, 1.7, age))
  }
  return vec4(min(1, flare) * win.y, 0, 0, 0)
})
const ground = picture(p => {
  const night = swatch(NIGHT)
  const accent = swatch(ACCENT)
  const x = p.uv.x * 1600
  const y = (1 - p.uv.y) * 1000
  const light = mix(0.6, 1, pace.at(vec2(0, 0)).z)
  const calm = 0.76 * (1 - outside(p.point.x))
  const one = glow(x - 401, y - 685, 486, 287) * light
  const two = glow(x - 1521, y - 446, 401, 319) * light
  const three = 0.36 * flares.sample(p.uv).r
  const lane = (dark: number, lit: number) => mix(mix(mix(mix(mix(dark * 0.5, dark * 0.9 + lit * 0.1, y / 1000), lit, one), lit, two), dark, calm), lit, three * mix(0.55, 1, outside(p.point.x)))
  return vec4(lane(night.r, accent.r), lane(night.g, accent.g), lane(night.b, accent.b), 1)
})

const STEPS = 72
const HALF = 0.8 // half a ribbon's width, in points
const sheet = (count: number, base: number, amp: number, long: number, phase: number, spread: number, from: number, to: number, cover: number, give: number) =>
  shapes(
    { count: 2 * (STEPS + 1), instances: count, cover, draw: 'strip' },
    (vertex, instance) => {
      const now = pace.at(vec2(0, 0))
      const t = instance / count
      const bend = give * (0.35 + 0.65 * sin(PI * t))
      const tall = amp * mix(0.6, 1, now.z) * (1 + 0.06 * now.w * sin(PI * now.y))
      const lies = (x: number, t: number, come: number) =>
        base + tall * (sin(x / long + phase + come + 1.5 * t) + 0.45 * sin(x / (0.47 * long) - 2 * phase - 0.7 * come + 3.1 * t)) +
        (t - 0.5) * spread * (1 + 0.75 * sin(x / (1.3 * long) + phase + 0.55 * come))
      const line = (x: number) => lies(x, t, now.x) + bend * pluck(x).x
      const spot = floor(vertex / 2)
      const side = 2 * (vertex - 2 * spot) - 1
      const x = (spot / STEPS) * 1640 - 20
      const y = line(x)
      const runX = (6 / 1600) * size.x
      const runY = (-(line(x + 6) - y) / 1000) * size.y
      const run = max(sqrt(runX * runX + runY * runY), 0.001)
      // Thin bright lines that pass a spot over three times a second are a flicker to the app, which stops a scene that flickers
      // (deckamp-skins/scripts/flash_meter.mjs counts it). So where they go that fast each smears, as a wheel's spokes do: wide
      // and faint, till it meets the next one and the light there is even.
      const apart = abs(lies(x, t + 1 / count, now.x) - lies(x, t, now.x))
      const speed = abs((lies(x, t, now.x + 0.01) - lies(x, t, now.x)) * 100 * rate(now.z) + bend * pluck(x).y)
      const smear = smoothstep(2, 4, speed / max(apart, 0.5))
      const meets = clamp((apart / 1000) * size.y * (runX / run), 1.3, 16)
      const soft = mix(1, meets, smear)
      const edge = mix(HALF + 0.5, meets, smear)
      const far = side * (edge + 0.5)
      const atX = (x / 1600) * size.x - (runY / run) * far
      const atY = (1 - y / 1000) * size.y + (runX / run) * far
      const wave = 0.5 + 0.5 * sin(2 * PI * (x / 1900 - now.y) + 1.6 * t)
      const hump = sin(PI * t)
      const strength = (0.1 + 0.5 * hump * hump) * mix(0.62, 1, now.z) * (1 + 0.55 * now.w * wave * wave * wave) * (mix(0.24, 1, outside(atX)) * (1 + 0.35 * show.at(vec2(0, 0)).y) + 1.1 * gleam(x) * mix(0.45, 1, outside(atX)))
      const one: Four = swatch(from)
      const two: Four = swatch(to)
      return {
        at: vec2((atX / size.x) * 2 - 1, (atY / size.y) * 2 - 1),
        a: vec4(far, (min(strength, 0.9) * 2 * HALF) / (2 * edge - soft), edge, soft),
        b: vec4(mix(one.r, two.r, t), mix(one.g, two.g, t), mix(one.b, two.b, t), 1),
      }
    },
    spot => {
      const alpha = clamp((spot.a.z - abs(spot.a.x)) / spot.a.w, 0, 1) * spot.a.y
      return vec4(spot.b.r * alpha, spot.b.g * alpha, spot.b.b * alpha, alpha)
    },
  )

// The rockets and their sparks, drawn as the ribbons are: thin lines that taper to nothing behind. Of the 65 lines of a shot
// the first is the rocket, up from the ribbons; the others fly out of the burst, every other one half as far, and fall.
const LINES = 65
const PARTS = 9
const sparks = shapes(
  { count: 2 * (PARTS + 1), instances: 9 * LINES, cover: 0.6, draw: 'strip' },
  (vertex, instance) => {
    const now = show.at(vec2(0, 0))
    const k = floor(instance / LINES)
    const ray = instance - k * LINES
    const shot = SHOTS.at(k)
    const isRocket = step(ray, 0.5)
    const age = now.x - shot.x - LET_GO - RISE
    const big = 230 * shot.w * (size.y / 945)
    const dice = fract(sin(ray * 12.9898 + k * 78.233) * 43758.5453)
    const turn = (2 * PI * (ray + 0.7 * dice)) / (LINES - 1) + k
    const reach = big * mix(1, 0.56, step(0.5, fract(ray / 2))) * (0.86 + 0.2 * dice)
    const topX = shotX(k)
    const topY = shotY(k)
    const lean = 60 * sin(k * 2.4 + 1)
    // where a line's head is, so many seconds after the burst (the rocket: before it)
    const goneBy = (at: number) => 1 - exp(-2.5 * max(0, at))
    const up = (at: number) => clamp(1 + at / RISE, 0, 1)
    const headX = (at: number) => topX + mix(cos(turn) * reach * goneBy(at), lean * (1 - up(at)) * (1 - up(at)), isRocket)
    const headY = (at: number) => topY + mix(sin(turn) * reach * goneBy(at) + 30 * max(0, at) * max(0, at), (0.64 * size.y - topY) * (1 - up(at)) * (1 - up(at)), isRocket)
    const spot = floor(vertex / 2)
    const side = 2 * (vertex - 2 * spot) - 1
    const along = spot / PARTS // 0 at the tail, 1 at the head
    const tail = mix(0.3 + 0.4 * smoothstep(0, 0.9, age), 0.42, isRocket)
    const at = age - tail * (1 - along)
    const x = headX(at)
    const y = headY(at)
    const runX = headX(at + 0.02) - x
    const runY = headY(at + 0.02) - y
    const run = max(sqrt(runX * runX + runY * runY), 0.001)
    const half = mix(0.5, 1.5, along * along)
    const far = side * (half + 1)
    const atX = x - (runY / run) * far
    const atY = y + (runX / run) * far
    const lives = mix(step(0, age) * (1 - smoothstep(1 + 0.5 * dice, LIFE, age)), step(-RISE, age) * (1 - smoothstep(0, tail, age)), isRocket)
    const strength = lives * along * mix(0.55, 1, outside(x)) * now.y
    // new sparks are nearly white, then take the skin's colours: each shot its own two
    const one: Four = swatch(mix(ACCENT, SECOND, step(0.5, fract(k / 2))))
    const two: Four = swatch(mix(BRIGHT, ACCENT, step(0.5, fract(k / 2))))
    // (less white behind the words, which are nearly white themselves)
    const hot = max(0.75 * exp(-1.9 * max(0, age)), 0.55 * along * along * along * along * along * along) * mix(0.3, 1, outside(x))
    const lane = (from: number, to: number) => mix(mix(from, to, along), 1, hot)
    return {
      at: vec2((atX / size.x) * 2 - 1, 1 - (atY / size.y) * 2),
      a: vec4(far, strength, half, 0),
      b: vec4(lane(one.r, two.r), lane(one.g, two.g), lane(one.b, two.b), 1),
      hide: now.x < 0 || lives < 0.004,
    }
  },
  spot => {
    const alpha = clamp(spot.a.z + 0.5 - abs(spot.a.x), 0, 1) * spot.a.y
    return vec4(spot.b.r * alpha, spot.b.g * alpha, spot.b.b * alpha, alpha)
  },
)

export default shader({
  fps: 30,
  passes: [show, pace, flares, ground, sheet(54, 685, 120, 264, 0.4, 335, ACCENT, BRIGHT, 0.8, 1), sheet(38, 335, 96, 327, 2.3, 240, SECOND, ACCENT, 0.6, 0.45), sparks],
})
