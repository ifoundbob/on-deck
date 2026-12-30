// The live tank. The still (still.ts) is the reef itself; this lights it, sways it and fills it with life: every fish
// keeps its own place, speed and mind from frame to frame in a small buffer, as the koi and the ants do.
//
// All of it thinks in the still's drawing, 1600 by 1000, y down. Someone with both sidebars open sees the tank best in
// the two strips beside the message box, so that is where the fish live; they find the strips from the box itself.
import { PI, abs, atan, buffer, clamp, composer, cos, dt, exp, first, floor, fract, frame, length, max, min, mix, mod, picture, pointers, pow, px, scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const W = 1600
const H = 1000

// day: the hour over 24. feed: 1 while food is being dropped. rim: 1 when a tap feeds the fish.
const knobs = values({ busy: [0, 1], wait: [0, 1], trouble: [0, 1], feed: [0, 1], helpers: [0, 4], day: [0, 1], tap: [0, 1] })

const fit = () => max(size.x / W, size.y / H)
const vbOf = (pt: vec2) => vec2((pt.x - size.x * 0.5) / fit() + 800, 500 - (pt.y - size.y * 0.5) / fit())
const uvOf = (vb: vec2) => vec2(((vb.x - 800) * fit() + size.x * 0.5) / size.x, ((500 - vb.y) * fit() + size.y * 0.5) / size.y)

const rand = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)

// ---- The hour: 1 by day, 0 by night, warm for a while at either end ----
const hour = () => knobs.day * 24
const sunUp = () => smoothstep(5.9, 7.6, hour()) * smoothstep(19.4, 17, hour())
const golden = () => exp(-(hour() - 7) * (hour() - 7) / 0.8) + exp(-(hour() - 17.8) * (hour() - 17.8) / 0.9)

// ---- Where things are ----
// The message box's sides and top in the drawing, and the middle of the open strip on either side of it.
const boxKnown = () => step(0.02, composer.z - composer.x)
const boxL = () => mix(430, vbOf(vec2(composer.x * size.x, 0)).x, boxKnown())
const boxR = () => mix(1120, vbOf(vec2(composer.z * size.x, 0)).x, boxKnown())
const boxTop = () => mix(850, vbOf(vec2(0, composer.w * size.y)).y, boxKnown())
const leftEdge = () => vbOf(vec2(0, 0)).x
const rightEdge = () => vbOf(vec2(size.x, 0)).x
const stripL = () => max(boxL() - 92, leftEdge() + 60)
const stripR = () => min(boxR() + 98, rightEdge() - 60)
const sandAt = (x: number) => 884 + 10 * sin(x / 170) + 5 * sin(x / 61)

const CAVE = vec2(1282, 690)
const ANEM_L = vec2(372, 820)
const ANEM_R = vec2(1192, 774)

// ---- Who is in the tank ----
// 0-11 the chromis school, 12-23 fry that come with helpers (three each), 24-25 the clownfish pair, 26 the yellow tang,
// 27 the blue tang, 28 the royal gramma that lives in the cave, 29 the goby on the sand.
const CAST = 30
const isSchool = (i: number) => step(i, 23.5)
const isFry = (i: number) => step(11.5, i) * step(i, 23.5)
const isClown = (i: number) => step(23.5, i) * step(i, 25.5)
const isTang = (i: number) => step(25.5, i) * step(i, 27.5)
const isGramma = (i: number) => step(27.5, i) * step(i, 28.5)
const isGoby = (i: number) => step(28.5, i)
// Each one's length, easy speed and how quickly it changes its mind.
const lengthOf = (i: number) => (i < 11.5 ? 42 : i < 23.5 ? 23 : i < 24.5 ? 60 : i < 25.5 ? 48 : i < 26.5 ? 96 : i < 27.5 ? 108 : i < 28.5 ? 46 : 84)
const speedOf = (i: number) => (i < 23.5 ? 62 : i < 25.5 ? 34 : i < 27.5 ? 46 : i < 28.5 ? 40 : 44)

// What the tank remembers: seconds since feeding began, since trouble ended, and whether either was on a frame ago.
const mood: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, p => {
  const m = mood.at(vec2(0, 0))
  const isFeed = step(0.5, knobs.feed)
  const isTrouble = step(0.5, knobs.trouble)
  let fed = isFeed > 0.5 && m.y < 0.5 ? 0 : min(m.x + dt, 999)
  let calm = isTrouble > 0.5 ? 0 : min(m.z + dt, 999)
  if (first) {
    fed = 999
    calm = 999
  }
  return vec4(fed, isFeed, calm, 0)
})

// ---- Food ----
// Eighteen flakes in a ring: x, y, seconds, and 1 while it is there. The last texel counts what has been dropped.
const FLAKES = 18
const food: Buffer = buffer({ size: [19, 1], float: 32, filter: 'nearest' }, p => {
  const k = p.cell.x
  const f = food.at(vec2(k, 0))
  const told = food.at(vec2(FLAKES, 0))
  let pos = vec2(f.x, f.y)
  let age = f.z + dt
  let there = f.w
  let dropped = 0
  // a finished job: a pinch over each strip, let go over four seconds
  const fed = mood.at(vec2(0, 0)).x
  const beat = floor(fed / 0.28)
  const isBeat = step(0.5, beat - floor((fed - dt) / 0.28)) * step(fed, 4.4)
  if (isBeat > 0.5) {
    if (abs(k - mod(told.x, FLAKES)) < 0.5) {
      const side = mod(beat, 2)
      pos = vec2(mix(stripL(), stripR(), side) + (rand(beat, mod(frame, 97)) - 0.5) * 130, 44)
      age = 0
      there = 1
    }
    dropped = 1
  }
  // a tap on the water: a pinch right there
  for (const t of pointers) {
    const tapped = t.down * step(t.age, 0.001) * (1 - t.over) * step(0.5, knobs.tap)
    if (tapped > 0.5) {
      const rel = mod(k - told.x - dropped, FLAKES)
      if (rel < 4.5 && k < FLAKES - 0.5) {
        const at = vbOf(t.at)
        pos = vec2(at.x + (rand(k, mod(frame, 97)) - 0.5) * 60, at.y + (rand(k + 40, mod(frame, 97)) - 0.5) * 24)
        age = 0
        there = 1
      }
      dropped = dropped + 5
    }
  }
  if (k > FLAKES - 0.5) {
    return vec4(first ? 0 : mod(told.x + dropped, FLAKES), 0, 0, 0)
  }
  // it flutters down, lies on the sand a while, and is gone if nobody takes it
  const floorY = sandAt(pos.x) + 4
  const falling = step(pos.y, floorY)
  pos = vec2(pos.x + sin(time * 1.7 + k * 2.1) * 16 * dt * falling, min(pos.y + (30 + 8 * sin(time * 2.3 + k)) * dt, floorY + 1))
  let taken = 0
  for (let j = 0; j < CAST; j++) {
    const s = fish.at(vec2(j, 0))
    const b = fish.at(vec2(j, 1))
    const shown = fish.at(vec2(j, 2)).x
    const mouth = vec2(s.x + b.x * lengthOf(j) * 0.42, s.y)
    taken = max(taken, step(length(vec2(mouth - pos)), 13) * step(0.5, shown))
  }
  // or Claude has it, at his dome
  const claudeAt = diver.at(vec2(0, 0))
  taken = max(taken, step(length(vec2(pos.x - claudeAt.x, pos.y - claudeAt.y + 4)), 25))
  if (taken > 0.5 || age > 40 || first) {
    there = 0
  }
  return vec4(pos, age, there)
})

// ---- The fish ----
// Row 0: x, y and speed across and down. Row 1: which way it faces (-1 to 1, through edge on), its tail beat, how near
// the glass it is, and how much it is biting. Row 2: how far it is shown (fry come and go), seconds since it bit.
const fish: Buffer = buffer({ size: [30, 3], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const s0 = fish.at(vec2(i, 0))
  const s1 = fish.at(vec2(i, 1))
  const s2 = fish.at(vec2(i, 2))
  let pos = vec2(s0.x, s0.y)
  let vel = vec2(s0.z, s0.w)
  let face = s1.x
  let beat = s1.y
  let near = s1.z
  let bite = s1.w
  let shown = s2.x
  const L = lengthOf(i)
  const L0 = stripL()
  const R0 = stripR()
  const h1 = rand(i, 3)
  const h2 = rand(i, 7)
  const night = 1 - sunUp()
  const working = step(0.5, knobs.busy)
  const inTrouble = step(0.5, knobs.trouble)
  const t = time + 11

  // where each would be if left alone
  let goal = vec2(0, 0)
  let want = speedOf(i)
  let room = 26
  let toFace = 0
  if (isSchool(i) > 0.5) {
    // the school keeps to one strip for most of a minute, then streams across to the other; the fry trail it
    const spell = t / 46
    const n = floor(spell)
    const cross = smoothstep(0.78, 1, fract(spell))
    const at = mix(mod(n, 2), mod(n + 1, 2), cross)
    const turn = t * 0.45 + h1 * 6.3
    const loose = mix(1, 0.8, isFry(i))
    goal = vec2(
      mix(L0, R0, at) + (cos(turn) * (16 + 44 * h2) + (rand(i, 5) - 0.5) * 70) * loose,
      mix(330, 290, at) + 110 * sin(t * 0.13) + 60 * working * sin(t * 0.5) + (sin(turn) * (10 + 30 * h2) + (h1 - 0.5) * 90) * loose,
    )
    want = want * (1 + 0.35 * working)
    room = mix(30, 17, isFry(i))
  } else if (isClown(i) > 0.5) {
    // the pair at their anemone: the big one stays in its arms, the small one ventures out and hurries back
    const k = i - 24
    const out = k * smoothstep(0.55, 0.65, fract(t / 19)) * smoothstep(0.98, 0.9, fract(t / 19))
    goal = vec2(ANEM_L.x + sin(t * 0.42 + k * 2.6) * (34 + 34 * out) + out * 10, ANEM_L.y - 44 - k * 14 + cos(t * 0.55 + k * 2) * 13 - out * 96)
  } else if (isTang(i) > 0.5) {
    // the tangs patrol: a long slow loop in their own strip, crossing over now and then, stopping to graze the rock
    const k = i - 26
    const spell = t / (61 + 18 * k) + 0.35 * k
    const n = floor(spell)
    const at = mix(mod(n + k + 1, 2), mod(n + k, 2), smoothstep(0.86, 1, fract(spell)))
    const graze = smoothstep(0.35, 0.8, sin(t * 0.09 + k * 2.4))
    goal = vec2(mix(L0, R0, at) + 46 * sin(t * (0.19 + 0.04 * k) + k * 2), mix(430 + 120 * sin(t * 0.11 + k * 1.9), mix(590, 560, at), graze))
    room = 70
  } else if (isGramma(i) > 0.5) {
    // the shy one: hangs in the mouth of its cave, slips out for a look, and is back at any fright
    const out = smoothstep(0.5, 0.56, fract(t / 27)) * smoothstep(0.86, 0.8, fract(t / 27))
    goal = vec2(CAVE.x + sin(t * 0.5) * 7 - out * 66, CAVE.y + 2 + cos(t * 0.7) * 4 - out * 60)
    want = want * (0.7 + 0.9 * out)
    room = 0
  } else {
    // the goby: sits on the sand, then scoots to a new spot and sifts a mouthful
    const spell = floor(t / 8.5)
    const side = step(0.5, rand(floor(spell / 5), 91))
    goal = vec2(mix(L0, R0, side) + (rand(spell, 92) - 0.5) * 140, 0)
    goal.y = sandAt(goal.x) + 22
    want = 85
    room = 0
  }
  want = want * mix(1, 0.6, night)

  // food: the nearest flake each can be bothered with; the goby takes what reaches the sand
  const mouth = vec2(pos.x + face * L * 0.42, pos.y)
  let best = 9999
  let flake = vec2(0, 0)
  const reach = i < 23.5 ? 420 : i < 25.5 ? 260 : i < 27.5 ? 620 : i < 28.5 ? 150 : 300
  for (let k = 0; k < FLAKES; k++) {
    const f = food.at(vec2(k, 0))
    const d = length(vec2(f.xy - mouth))
    const fancy = d + rand(i, k + 20) * 120 + (1 - f.w) * 9999 + step(f.y, 840) * isGoby(i) * 9999 + step(reach, d) * 9999
    if (fancy < best) {
      best = fancy
      flake = vec2(f.xy)
    }
  }
  const hungry = step(best, 5000) * (1 - inTrouble)
  if (hungry > 0.5) {
    goal = vec2(flake.x - face * L * 0.4, flake.y)
    want = mix(40, 125, smoothstep(10, 160, best))
    room = room * 0.5
  }

  // your turn: everyone but the shy one comes to the glass beside the message box and looks at you
  const called = step(0.5, knobs.wait) * (1 - hungry) * (1 - inTrouble)
  const side = i < 23.5 ? mod(i, 2) : i < 25.5 ? 0 : i < 26.5 ? 1 : i < 27.5 ? 0 : 1
  let slot = vec2(0, 0)
  if (isSchool(i) > 0.5) {
    const row = floor(mod(i, 12) / 2)
    const lane = mod(row, 2) * 2 - 1
    slot = vec2(mix(L0 + 30, R0 - 30, side) + lane * 24, boxTop() - 366 + row * 34 + isFry(i) * 18)
  } else if (isClown(i) > 0.5) {
    slot = vec2(L0 + 30 - (i - 24) * 66, boxTop() - 152 - (i - 24) * 22)
  } else if (isTang(i) > 0.5) {
    slot = vec2(mix(L0 + 14, R0 - 10, side), boxTop() - 440)
  }
  const gathers = called * (1 - isGramma(i)) * (1 - isGoby(i))
  if (gathers > 0.5) {
    goal = vec2(slot.x + sin(t * 0.8 + i * 2.1) * 5, slot.y + cos(t * 0.9 + i * 1.3) * 5)
    want = 135
    room = room * 0.6
    toFace = mix(1, -1, side) * smoothstep(46, 16, length(vec2(goal - pos)))
  }

  // trouble: they drop to the foot of the reef and keep still until it has passed
  if (inTrouble > 0.5 && isGoby(i) < 0.5) {
    if (isGramma(i) > 0.5) {
      goal = vec2(CAVE.x + 8, CAVE.y + 4)
    } else {
      const s = step(800, pos.x)
      goal = vec2(mix(L0, R0, s) + (h1 - 0.5) * 130, 660 + h2 * 130)
      want = 120
    }
  }

  // a hand moved fast across the glass: whoever is near darts away
  let fright = vec2(0, 0)
  for (const f of pointers) {
    const at = vbOf(f.at)
    const fast = length(vec2(f.at - f.was)) / max(dt, 0.004)
    const away = vec2(pos - at)
    const d = length(away)
    const k = (1 - step(0.0001, f.gone)) * (1 - f.down) * smoothstep(250, 1100, fast) * smoothstep(190, 60, d)
    fright = vec2(fright + away / max(d, 1) * k)
  }

  // room for the others
  let push = vec2(0, 0)
  if (room > 1) {
    for (let j = 0; j < 28; j++) {
      const o = fish.at(vec2(j, 0))
      const away = vec2(pos - o.xy)
      const d = length(away)
      const reachJ = room + lengthOf(j) * 0.18
      push = vec2(push + away / max(d, 1) * smoothstep(reachJ, reachJ * 0.3, d) * step(0.5, abs(j - i)))
    }
  }

  if (first) {
    pos = goal
    vel = vec2(0, 0)
    face = h1 < 0.5 ? -1 : 1
    beat = h2 * 6
    near = 0
    bite = 0
    shown = 1 - isFry(i)
  }
  const step1 = min(dt, 0.05)
  const roof = 48 + L * 0.48 * isTang(i) + L * 0.3 * (1 - isTang(i))
  goal.y = max(goal.y, roof + 8)
  const to = vec2(goal - pos)
  const dist = length(to)
  // it glides in: quick when far, easing to a hover
  const pace = want * smoothstep(0, mix(70, 130, isTang(i)), dist)
  let wish = vec2(to / max(dist, 1) * pace + push * want * 0.9 + fright * 260)
  wish.y = wish.y * mix(0.8, 0.5, isTang(i) * (1 - hungry))
  // a fish on the sand moves in scoots
  const quick = isGoby(i) > 0.5 ? 3.2 : i < 23.5 ? 2.2 : isGramma(i) > 0.5 ? 3 : 1.5
  vel = vec2(vel + (wish - vel) * (1 - exp(-step1 * (quick + 4 * min(length(fright), 1)))))
  // it slows as it nears the surface and never breaks it
  vel.y = max(vel.y, (roof - pos.y) * 3)
  pos = vec2(pos + vel * step1)
  if (isGoby(i) > 0.5) {
    pos.y = mix(pos.y, sandAt(pos.x) + 22, 1 - exp(-step1 * 8))
  }
  // which way it faces: where it is going, or at you; a turn passes through edge on
  const going = clamp(vel.x / 9, -1, 1)
  let aim = abs(going) > 0.75 ? (going > 0 ? 1 : -1) : face > 0 ? 1 : -1
  if (abs(toFace) > 0.5) {
    aim = toFace > 0 ? 1 : -1
  }
  face = clamp(face + clamp(aim - face, -1, 1) * step1 * 5.5 + (aim > face ? 1 : -1) * step1 * 0.4, -1, 1)
  const v = length(vel)
  beat = mod(beat + step1 * (2.6 + v * (i < 23.5 ? 0.16 : 0.1)), 4 * PI)
  near = near + (gathers * smoothstep(120, 20, dist) - near) * (1 - exp(-step1 * 1.6))
  bite = max(bite - step1 * 3, step(best, 5000) * step(length(vec2(flake - mouth)), 22))
  const isHere = isFry(i) > 0.5 ? step(floor((i - 12) / 3) + 0.5, knobs.helpers) : 1
  shown = shown + (isHere - shown) * (1 - exp(-step1 * 1.5))
  // a reading gone wrong starts again in the strip
  if (!(abs(pos.x) < 4000 && abs(pos.y) < 4000)) {
    pos = goal
    vel = vec2(0, 0)
  }
  return p.cell.y < 0.5 ? vec4(pos, vel) : p.cell.y < 1.5 ? vec4(face, beat, near, bite) : vec4(shown, v, hungry, 0)
})

// ---- Tiny Claude ----
// He dives here too, in the clear dome and white suit he wears on the Deck, and he has a mind of his own as
// the fish have. Row 0: x, y and speed. Row 1: how far he leans, his kick, how near the glass he is, and how pleased.
// Row 2: which way he looks (-1 to 1), how high his arms are, how settled he is, and how much of a flake he is after.
// All his own measures are the Deck's: a grid of 28 to a side, his middle at (14, 11).
const ONE = 3.3
// His rounds, about a minute and a half: where, on which side, which way he looks, and whether he sits. He keeps to the
// open strip of that side however wide the window is.
const ROUNDS = table([
  [462, 790, 0, 0.2], [462, 790, 0, 0.2], [446, 610, 0, -1], [486, 470, 0, 1],
  [1330, 450, 1, 1], [1350, 648, 1, -1], [1350, 648, 1, -1], [1392, 742, 1, 1], [1346, 560, 1, -1],
])
const diver: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, p => {
  const s0 = diver.at(vec2(0, 0))
  const s1 = diver.at(vec2(1, 0))
  const s2 = diver.at(vec2(2, 0))
  let pos = vec2(s0.x, s0.y)
  let vel = vec2(s0.z, s0.w)
  let lean = s1.x
  let kick = s1.y
  let near = s1.z
  let glad = s1.w
  let look = s2.x
  let arms = s2.y
  let sits = s2.z
  const t = time + 4
  const inTrouble = step(0.5, knobs.trouble)
  const step1 = min(dt, 0.05)

  const n = mod(floor(t / 10), ROUNDS.length)
  const stop = ROUNDS.at(n)
  const L0 = stripL()
  const R0 = stripR()
  let goal = vec2(stop.z < 0.5 ? clamp(stop.x, max(L0 - 90, leftEdge() + 60), L0 + 40) : clamp(stop.x, R0 - 40, min(R0 + 120, rightEdge() - 60)), stop.y)
  let want = 62 * mix(1, 0.75, 1 - sunUp())
  let toLook = stop.w
  let toSit = step(stop.w, 0.5) * step(0, stop.w)
  let room = 34
  // he hangs in the water and is never quite still, but on the ledge he sits
  goal = vec2(goal + vec2(sin(t * 0.5) * 9, cos(t * 0.7) * 7) * (1 - toSit))
  // a long way over: he puts his back into it
  want = want + 34 * smoothstep(300, 600, abs(goal.x - pos.x))

  // food: he races them for the nearest flake, and swims across for what is left on the other side
  const dome = vec2(pos.x, pos.y - 4)
  let best = 9999
  let flake = vec2(0, 0)
  for (let k = 0; k < FLAKES; k++) {
    const f = food.at(vec2(k, 0))
    const d = length(vec2(f.xy - dome))
    const fancy = d + rand(40, k + 20) * 90 + (1 - f.w) * 9999 + step(1250, d) * 9999
    if (fancy < best) {
      best = fancy
      flake = vec2(f.xy)
    }
  }
  const hungry = step(best, 5000) * (1 - inTrouble)
  if (hungry > 0.5) {
    goal = vec2(flake.x, flake.y + 4)
    want = mix(60, 138, smoothstep(10, 150, best))
    toLook = clamp((flake.x - pos.x) / 40, -1, 1)
    toSit = 0
    room = 16
  }
  // your turn: to the glass, right beside the message box, with his sign
  const called = step(0.5, knobs.wait) * (1 - hungry) * (1 - inTrouble)
  if (called > 0.5) {
    goal = vec2(max(L0 + 14, leftEdge() + 50) + sin(t * 0.6) * 3, boxTop() - 34 + cos(t * 0.8) * 5)
    want = 150
    toLook = 0
    toSit = 0
    room = 0
  }
  // trouble: down to the foot of the reef, where he waits it out
  if (inTrouble > 0.5) {
    const s = step(800, pos.x)
    goal = vec2(mix(L0, R0, s), sandAt(mix(L0, R0, s)) - 26)
    want = 110
    toLook = 0.2
    toSit = 1
  }

  let fright = vec2(0, 0)
  for (const f of pointers) {
    const at = vbOf(f.at)
    const fast = length(vec2(f.at - f.was)) / max(dt, 0.004)
    const away = vec2(pos - at)
    const d = length(away)
    const k = (1 - step(0.0001, f.gone)) * (1 - f.down) * smoothstep(250, 1100, fast) * smoothstep(190, 60, d)
    fright = vec2(fright + away / max(d, 1) * k)
  }
  let push = vec2(0, 0)
  if (room > 1) {
    for (let j = 0; j < 28; j++) {
      const o = fish.at(vec2(j, 0))
      const away = vec2(pos - o.xy)
      const d = length(away)
      const reachJ = room + lengthOf(j) * 0.3
      push = vec2(push + away / max(d, 1) * smoothstep(reachJ, reachJ * 0.3, d) * step(0.5, fish.at(vec2(j, 2)).x))
    }
  }

  if (first) {
    pos = goal
    vel = vec2(0, 0)
    lean = 0
    kick = 0
    near = 0
    glad = 0
    look = 0
    arms = 0
    sits = toSit
  }
  goal.y = max(goal.y, 90)
  const to = vec2(goal - pos)
  const dist = length(to)
  const pace = want * smoothstep(0, mix(80, 40, hungry), dist)
  const wish = vec2(to / max(dist, 1) * pace + push * want * 0.7 + fright * 240)
  vel = vec2(vel + (wish - vel) * (1 - exp(-step1 * (1.7 + 4 * min(length(fright), 1)))))
  vel.y = max(vel.y, (82 - pos.y) * 3)
  pos = vec2(pos + vel * step1)
  const v = length(vel)
  const isThere = smoothstep(60, 16, dist)
  lean = lean + (clamp(vel.x / 100, -1, 1) * 0.42 - lean) * (1 - exp(-step1 * 3))
  kick = mod(kick + step1 * (1.6 + v * 0.075), 2 * PI)
  near = near + (called * smoothstep(120, 20, dist) - near) * (1 - exp(-step1 * 1.6))
  glad = max(glad - step1 * 0.9, step(best, 5000) * step(length(vec2(flake - dome)), 27))
  // on the way he looks where he is going
  look = look + (mix(clamp(vel.x / 30, -1, 1), toLook, isThere) - look) * (1 - exp(-step1 * 3.5))
  arms = arms + (max(hungry * smoothstep(150, 70, best), step(0.02, glad)) - arms) * (1 - exp(-step1 * 7))
  sits = sits + (toSit * isThere - sits) * (1 - exp(-step1 * 2.5))
  if (!(abs(pos.x) < 4000 && abs(pos.y) < 4000)) {
    pos = goal
    vel = vec2(0, 0)
  }
  return p.cell.x < 0.5 ? vec4(pos, vel) : p.cell.x < 1.5 ? vec4(lean, kick, near, glad) : vec4(look, arms, sits, hungry)
})

// ---- Bubbles ----
// Two airstones, one at the foot of each strip. While Claude works they pour; at rest one gets away now and then.
const BUBBLES = 84
const stoneAt = (side: number) => mix(stripL() - 44, stripR() + 40, side)
const bubbles: Buffer = buffer({ size: [84, 1], float: 32, filter: 'nearest' }, p => {
  const k = p.cell.x
  const b = bubbles.at(vec2(k, 0))
  const step1 = min(dt, 0.05)
  let x = b.x
  let y = b.y
  let r = b.z
  let alive = b.w
  const tick = mod(frame, 991)
  if (first) {
    alive = 0
  }
  if (alive < 0.5) {
    const chance = step1 * mix(0.008, 0.55, knobs.busy)
    if (rand(k, tick) < chance) {
      const side = mod(k, 2)
      x = stoneAt(side) + (rand(k, tick + 3) - 0.5) * 18
      y = sandAt(x) - 4
      r = 2.4 + 5.6 * pow(rand(k, tick + 5), 2)
      alive = 1
    }
  } else {
    // big ones hurry, and all of them wobble and swell a little on the way up
    y = y - (52 + r * 9) * step1
    x = x + sin(time * (2.4 + rand(k, 1)) + k * 1.7) * (9 + r) * step1
    r = r * (1 + 0.035 * step1)
    if (y < 36) {
      alive = 0
    }
  }
  return vec4(x, y, r, alive)
})

// ---- Light ----
// The net of light the surface throws: bright seams between drifting cells, worked out once a frame on a small tile that
// repeats without a seam, and laid over the sand, the reef and the fish.
const CELLS = 5
const tile = buffer({ size: [192, 192], filter: 'linear', wrap: 'repeat' }, p => {
  const q = vec2(p.uv * CELLS)
  const warp = vec2(q + vec2(sin(q.y * 2 * PI / CELLS * 2 + time * 0.4), cos(q.x * 2 * PI / CELLS * 2 - time * 0.35)) * 0.16)
  const id = floor(warp)
  const f = fract(warp)
  let one = 9
  let two = 9
  for (let a = -1; a < 2; a++) {
    for (let b = -1; b < 2; b++) {
      const c = mod(vec2(id + vec2(a, b)), CELLS)
      const spin = time * (0.35 + 0.3 * rand(c.x, c.y + 3)) + rand(c.y, c.x + 8) * 6.3
      const at = vec2(a + 0.5 + cos(spin) * 0.36, b + 0.5 + sin(spin) * 0.36)
      const d = length(vec2(at - f))
      if (d < one) {
        two = one
        one = d
      } else if (d < two) {
        two = d
      }
    }
  }
  const seam = two - one
  const v = 0.75 * exp(-seam * 13) + 0.25 * exp(-seam * 4)
  return vec4(v, v, v, 1)
})
// Two sizes of it drifting across each other, the darker kept: the seams break up and dance instead of standing as cells.
const net = (q: vec2) => min(tile.sample(vec2(q / 310 + vec2(time * 0.006, 0))).r, tile.sample(vec2(vec2(q.y * 0.6 - q.x * 0.8, q.x * 0.6 + q.y * 0.8) / 390 - vec2(0, time * 0.007))).r) * 1.9
// Open water's own colour, as the still paints it.
const waterAt = (y: number) => {
  const t = y / H
  const a = vec3(0.086, 0.627, 0.839)
  const b = vec3(0.051, 0.455, 0.706)
  const c = vec3(0.031, 0.29, 0.51)
  const d = vec3(0.024, 0.208, 0.376)
  return vec3(t < 0.35 ? vec3(mix(a, b, t / 0.35)) : t < 0.75 ? vec3(mix(b, c, (t - 0.35) / 0.4)) : vec3(mix(c, d, (t - 0.75) / 0.25)))
}
// What the light of the hour does to a colour: clear by day, deep blue under the moon, when the coral glows by itself.
const lit = (col: vec3, glow: number) => {
  const up = sunUp()
  const warm = vec3(mix(vec3(1, 1, 1), vec3(1.14, 0.9, 0.8), clamp(golden(), 0, 1) * 0.6))
  const day = vec3(col * warm)
  const grey = (col.r + col.g + col.b) / 3
  const moon = vec3(vec3(mix(vec3(grey, grey, grey), col, 0.62)) * vec3(0.13, 0.23, 0.46))
  const high = max(col.r, max(col.g, col.b))
  const rich = (high - min(col.r, min(col.g, col.b))) * smoothstep(0.55, 0.95, high)
  const night = vec3(moon + vec3(col * col) * rich * glow * vec3(0.62, 0.7, 0.85))
  const hush = 1 - 0.3 * knobs.trouble
  return vec3(mix(night, day, up) * hush)
}
// The chat sits over the middle: a little quieter there.
const quietAt = (x: number) => 1 - 0.16 * smoothstep(boxL() - 20, boxL() + 50, x) * smoothstep(boxR() + 20, boxR() - 50, x)

// Where the reef stands, by its colour: the still keeps open water's red low and the reef's high.
const reefAt = (vb: vec2) => smoothstep(0.17, 0.24, scene.sample(uvOf(vb)).r) * step(330, vb.y)

const STILLS = table([[330, 250, 110, 70], [335, 388, 76, 56], [1215, 300, 80, 62], [1190, 165, 106, 60]])

const view = picture(p => {
  const vb = vbOf(p.point)
  const deep = smoothstep(60, 900, vb.y)
  // the water bends what is seen through it
  const bend = vec2(sin(vb.y / 46 + time * 0.7) + sin(vb.y / 21 - time * 0.9) * 0.4, sin(vb.x / 58 + time * 0.6) * 0.6)
  const at = vec2(vb + bend * 1.5 * smoothstep(960, 820, vb.y))
  const base = scene.sample(uvOf(at))
  let col = vec3(base.r, base.g, base.b)
  // the still's own fish give way to the live ones
  let gone = 0
  for (let k = 0; k < 4; k++) {
    const s = STILLS.at(k)
    gone = max(gone, step(abs(at.x - s.x), s.z) * step(abs(at.y - s.y), s.w) * step(at.y, 530))
  }
  col = vec3(mix(col, waterAt(at.y), gone))
  const reef = smoothstep(0.17, 0.24, col.r)
  const up = sunUp()

  // the net of light, strong on the sand and the brow of the reef, faint in the water
  const light = net(vec2(vb.x + vb.y * 0.2, vb.y + max(vb.y - 884, 0) * 1.3))
  const day = vec3(col * (1 - 0.06 * reef) + (col * 0.75 + 0.12) * light * mix(0.015, 0.58, reef) * (1 - 0.3 * deep))
  col = vec3(mix(col, day, 0.25 + 0.75 * up))
  col = lit(col, 0.85 * reef)

  // shafts of light leaning in from the surface, sun or moon
  const lean = vb.x + vb.y * 0.34
  const shaft = (0.5 + 0.5 * sin(lean / 83 + time * 0.11)) * (0.5 + 0.5 * sin(lean / 37 - time * 0.17)) * (0.6 + 0.4 * sin(lean / 190 + time * 0.07))
  const fade = smoothstep(860, 60, vb.y)
  col = vec3(col + vec3(mix(vec3(0.1, 0.17, 0.3), vec3(0.3, 0.42, 0.42), up)) * shaft * fade * (0.62 - 0.2 * reef) * (1 - 0.4 * knobs.trouble))

  // motes adrift; after dark some of them glimmer green
  const cell = vec2(vb / 64 + vec2(time * 0.05, time * 0.03))
  const id = floor(cell)
  const spot = vec2(fract(cell) - 0.5 - vec2(rand(id.x, id.y) - 0.5, rand(id.y, id.x + 9) - 0.5) * 0.7)
  const mote = smoothstep(0.034, 0.008, length(spot)) * step(0.45, rand(id.x + 5, id.y))
  const glimmer = 0.5 + 0.5 * sin(time * 0.8 + rand(id.x, id.y + 2) * 6.3)
  col = vec3(col + vec3(mix(vec3(0.16, 0.75, 0.6) * glimmer, vec3(0.28, 0.34, 0.34), up)) * mote * smoothstep(900, 820, vb.y))

  // the surface at the top, seen from beneath
  const wave = 30 + 5 * sin(vb.x / 64 + time * 0.8) + 3 * sin(vb.x / 27 - time * 1.1)
  const skin = smoothstep(7, 0, abs(vb.y - wave))
  const above = smoothstep(wave + 2, wave - 2, vb.y)
  const sky = vec3(mix(vec3(0.05, 0.09, 0.2), vec3(0.75, 0.93, 0.98), up))
  col = vec3(mix(col, sky, above * 0.75) + vec3(mix(vec3(0.18, 0.26, 0.42), vec3(0.5, 0.55, 0.5), up)) * skin * 0.6)

  // the glass: darker toward its edges
  const edge = length(vec2((vb.x - 800) / 960, (vb.y - 480) / 640))
  col = vec3(col * (1 - 0.26 * smoothstep(0.62, 1.15, edge)) * quietAt(vb.x))
  return vec4(col, 1)
})

// ---- Drawing the fish ----
const cornerOf = (v: number) => vec2(v < 0.5 ? -1 : v < 1.5 ? 1 : v < 2.5 ? -1 : v < 3.5 ? -1 : 1, v < 0.5 ? -1 : v < 1.5 ? -1 : v < 2.5 ? 1 : v < 3.5 ? 1 : v < 4.5 ? -1 : 1)

// How deep each body is for its length, how thick at the tail, and where its back is highest.
const depthOf = (i: number) => (i < 23.5 ? 0.185 : i < 25.5 ? 0.23 : i < 26.5 ? 0.36 : i < 27.5 ? 0.275 : i < 28.5 ? 0.18 : 0.095)

// One fish at u along (nose at 0.5, tail root at -0.4) and w down, in lengths of itself. Premultiplied, rgb and cover.
const bodyAt = (i: number, u: number, w0: number, beat: number, bite: number, aa: number) => {
  // a wave runs down it, felt most at the tail
  const back = clamp(0.5 - u, 0, 1.3)
  const isAhead = step(0.5, u)
  const w = w0 + 0.012 * sin(beat - back * 4) * back
  const t = clamp(back / 0.9, 0, 1)
  const deep = depthOf(i)
  const isT = isTang(i)
  const tall = deep * 2.49 * pow(t, mix(0.5, 0.62, isT)) * pow(1 - t, mix(0.9, 0.8, isT)) + 0.045 * t * mix(1, 0.8, isT)
  const belly = tall * mix(1, 0.94, isT)
  const half = w < 0 ? tall : belly
  const inBody = smoothstep(aa, -aa, abs(w) - half) * (1 - isAhead) * smoothstep(0.93, 0.9, back)
  const across = clamp(w / max(half, 0.004), -1, 1)

  // the fins: one along the back, one beneath, the tail, and the small one that sculls
  const sail = isT > 0.5 ? 0.085 : isGoby(i) > 0.5 ? 0.06 : 0.07
  const upFin = sail * smoothstep(0.14, 0.34, back) * smoothstep(0.9, 0.74, back) * (1 + 0.12 * sin(beat * 0.5 + back * 9))
  const downFin = sail * 0.9 * smoothstep(mix(0.5, 0.3, isT), mix(0.66, 0.44, isT), back) * smoothstep(0.9, 0.78, back)
  const inFin = max(smoothstep(aa, -aa, -w - tall - upFin) * step(w, 0), smoothstep(aa, -aa, w - belly - downFin) * step(0, w)) * step(0.1, back) * step(back, 0.9) * (1 - inBody)
  const sweep = 0.82 + 0.18 * cos(beat)
  const tl = (back - 0.86) / (0.27 * sweep)
  const fork = isSchool(i) > 0.5 ? 0.62 : isT > 0.5 ? 0.3 : 0.06
  const spread = 0.035 + mix(0.15, 0.2, isT) * pow(clamp(tl, 0, 1), 0.75)
  const cut = 1 - fork * pow(clamp(1 - abs(w) / spread, 0, 1), 1.2)
  const inTail = smoothstep(aa, -aa, abs(w) - spread) * step(0, tl) * smoothstep(cut, cut - 0.09, tl) * (1 - inBody)
  const flap = 0.5 + 0.3 * sin(beat * 0.9)
  const pec = vec2((back - 0.36) / 0.095, (w - deep * 0.28 - 0.03 * flap) / (0.055 * flap + 0.012))
  const inPec = smoothstep(1.1, 0.85, length(pec)) * inBody

  // colours, one dress for each
  const white = vec3(0.97, 0.97, 0.94)
  const ink = vec3(0.06, 0.06, 0.1)
  let c = vec3(0.35, 0.84, 0.82)
  let fin = vec3(0.5, 0.9, 0.9)
  if (isSchool(i) > 0.5) {
    c = vec3(mix(vec3(0.3, 0.78, 0.86), vec3(0.72, 0.96, 0.86), smoothstep(-0.4, 0.9, across)))
    c = vec3(c + vec3(0.2, 0.28, 0.2) * smoothstep(0.3, 0, abs(across + 0.25)))
  } else if (isClown(i) > 0.5) {
    c = vec3(mix(vec3(0.98, 0.36, 0.05), vec3(1, 0.6, 0.16), smoothstep(-0.3, 1, across)))
    fin = vec3(1, 0.47, 0.08)
    // three white bands edged in black; the middle one bulges forward
    const b1 = abs(back - 0.27 - 0.02 * across * across)
    const b2 = abs(back - 0.53 + 0.05 * (1 - across * across))
    const b3 = abs(back - 0.83)
    const band = min(min(b1 - 0.04, b2 - 0.05), b3 - 0.026)
    c = vec3(mix(c, ink, smoothstep(0.022, 0.012, band)))
    c = vec3(mix(c, white, smoothstep(0.004, -0.006, band)))
  } else if (i < 26.5) {
    c = vec3(mix(vec3(1, 0.8, 0.06), vec3(1, 0.92, 0.28), smoothstep(-0.2, 0.9, across)))
    fin = vec3(1, 0.86, 0.16)
    // the white spine at the root of its tail
    c = vec3(mix(c, white, smoothstep(0.012, 0.004, abs(w)) * step(0.76, back) * step(back, 0.86)))
  } else if (i < 27.5) {
    c = vec3(mix(vec3(0.1, 0.24, 0.84), vec3(0.24, 0.5, 0.98), smoothstep(-0.5, 0.9, across)))
    fin = vec3(0.12, 0.28, 0.86)
    // the black palette on its flank, with the blue thumb hole
    const ring = length(vec2((back - 0.46) / 0.3, (across + 0.15) / 0.62))
    const hole = length(vec2((back - 0.5) / 0.15, (across - 0.12) / 0.3))
    const mark = max(smoothstep(1.04, 0.94, ring) * smoothstep(0.9, 1.05, hole), smoothstep(0.16, 0.1, abs(across + 0.18)) * step(0.42, back) * step(back, 0.82))
    c = vec3(mix(c, ink, mark))
    // yellow wedge running out into the tail
    c = vec3(mix(c, vec3(1, 0.83, 0.1), smoothstep(0.02, -0.02, abs(w) - (back - 0.76) * 0.5)))
  } else if (i < 28.5) {
    // the royal gramma: violet before, gold behind
    const split = smoothstep(0.4, 0.56, back + 0.05 * sin(across * 9))
    c = vec3(mix(vec3(0.66, 0.2, 0.86), vec3(1, 0.79, 0.12), split))
    fin = vec3(mix(vec3(0.72, 0.28, 0.9), vec3(1, 0.82, 0.2), split))
    c = vec3(mix(c, ink, smoothstep(0.012, 0.006, abs(w + 0.02 + (back - 0.1) * 0.25)) * step(back, 0.2)))
  } else {
    // the goby: pearl with orange dots
    c = vec3(mix(vec3(0.82, 0.8, 0.76), vec3(0.98, 0.97, 0.93), smoothstep(-0.6, 0.5, across)))
    const dots = length(vec2(fract(vec2(back * 9, across * 1.3 + 0.25 * step(0.5, fract(back * 4.5)))) - 0.5))
    c = vec3(mix(c, vec3(0.98, 0.5, 0.14), smoothstep(0.32, 0.22, dots)))
    fin = vec3(0.95, 0.88, 0.78)
  }
  let tail = vec3(fin)
  if (isT > 0.5) {
    tail = vec3(1, 0.85, 0.16)
  }
  // rays in the fins, a dark hem on the clown's
  const rays = 0.82 + 0.18 * cos(mix(back * 130, w / max(spread, 0.01) * 16, step(0.86, back)))
  const hem = isClown(i) * max(smoothstep(0.02, 0.004, min(abs(w + tall + upFin), abs(w - belly - downFin))), smoothstep(cut - 0.24, cut - 0.1, tl) * inTail)
  fin = vec3(mix(vec3(fin * rays), ink, hem))
  tail = vec3(mix(vec3(tail * rays), ink, hem))

  // roundness: lit from above, dark beneath, a wet line along the back
  const round1 = sqrt(max(1 - across * across, 0))
  c = vec3(c * (0.8 + 0.26 * round1 - 0.18 * across) + vec3(0.2, 0.22, 0.2) * smoothstep(0.22, 0, abs(across + 0.5)) * round1)
  c = vec3(mix(c, vec3(fin * 1.1), inPec * 0.8))
  // the gill, the eye and the mouth
  c = vec3(c * (1 - 0.22 * smoothstep(0.014, 0.004, abs(back - 0.235 - 0.07 * (1 - across * across))) * step(abs(across), 0.75)))
  const er = isGoby(i) > 0.5 ? 0.028 : isT > 0.5 ? 0.027 : 0.036
  const eye = length(vec2(back - mix(0.125, 0.15, isT), w + deep * mix(0.28, 0.3, isT)))
  c = vec3(mix(c, isT * step(i, 26.5) > 0.5 ? vec3(0.98, 0.98, 0.92) : vec3(0.98, 0.9, 0.62), smoothstep(er + aa, er - aa, eye)))
  c = vec3(mix(c, ink, smoothstep(er * 0.68 + aa, er * 0.68 - aa, eye)))
  c = vec3(mix(c, white, smoothstep(er * 0.26 + aa, er * 0.26 - aa, length(vec2(back - mix(0.115, 0.14, isT), w + deep * 0.28 + er * 0.35)))))
  const lips = length(vec2((back - 0.008) / 0.03, (w - 0.012) / (0.008 + 0.022 * bite)))
  c = vec3(mix(c, vec3(0.3, 0.08, 0.1), smoothstep(1.2, 0.8, lips) * (0.35 + 0.65 * bite)))

  const thin = isT > 0.5 ? 0.95 : 0.8
  const cover = max(inBody, max(inFin, inTail) * thin)
  return vec4(vec3(c * inBody + fin * inFin * thin + tail * inTail * thin) / max(inBody + (inFin + inTail) * thin, 0.001), cover)
}

// One pass for those that swim behind the reef and over it, each drawn only round itself.
const swimmers = shapes(
  { count: 6, instances: CAST, cover: 0.32, draw: 'triangles' },
  (v, k) => {
    // far ones first: fry and school, then the gramma, the goby, the tangs, and the clownfish over all
    const i = k < 23.5 ? 23 - k : k < 24.5 ? 28 : k < 25.5 ? 29 : k < 27.5 ? k : k - 4
    const s0 = fish.at(vec2(i, 0))
    const s1 = fish.at(vec2(i, 1))
    const s2 = fish.at(vec2(i, 2))
    const corner = cornerOf(v)
    const grow = (1 + 0.3 * s1.z) * s2.x * (1 - 0.14 * mod(i, 3) * isSchool(i) * 0.5)
    const L = lengthOf(i) * grow
    const turn = max(abs(s1.x), 0.2)
    const local = vec2(corner.x * 0.72 - 0.04, corner.y * (depthOf(i) + 0.16))
    // nose up or down with the way it is going
    const tilt = clamp(atan(s0.w, abs(s0.z) + 34) * 0.7, -0.6, 0.6) + (isGoby(i) > 0.5 ? 0.22 * step(s2.y, 7) * (0.5 + 0.5 * sin(time * 1.1)) : 0)
    const sx = local.x * turn * (s1.x < 0 ? -1 : 1) * L
    const sy = local.y * L
    const tip = tilt * (s1.x < 0 ? -1 : 1)
    const at = vec2(s0.x + sx * cos(tip) - sy * sin(tip), s0.y + sx * sin(tip) + sy * cos(tip))
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(local.x, local.y, i, s1.y), b: vec4(s1.z, s1.w, 1 / L, s0.x), hide: s2.x < 0.03 }
  },
  spot => {
    const i = floor(spot.a.z + 0.5)
    const vb = vbOf(spot.point)
    const aa = 0.75 * spot.b.z / fit() + 0.004
    const ink = bodyAt(i, spot.a.x, spot.a.y, spot.a.w, spot.b.y, aa)
    if (ink.a < 0.01) {
      return vec4(0, 0, 0, 0)
    }
    // half the school and the blue tang keep behind the reef, until they come to the glass; the gramma's cave is dark
    const isBack = max(isSchool(i) * step(0.5, mod(i, 2)), i > 26.5 && i < 27.5 ? 1 : 0) * (1 - smoothstep(0.02, 0.3, spot.b.x))
    let cover = ink.a
    if (isBack > 0.01) {
      cover = cover * (1 - reefAt(vb) * isBack)
    }
    let c = vec3(ink.rgb)
    const inCave = isGramma(i) * smoothstep(60, 24, length(vec2(vb - CAVE)))
    c = vec3(c * (1 - 0.45 * inCave))
    // the light net passes over them too, and deep water takes a little of their colour
    c = vec3(c * (0.94 + 0.4 * net(vb) * sunUp()))
    c = vec3(mix(c, waterAt(vb.y), (0.05 + 0.14 * isBack) * (1 - spot.b.x)))
    c = lit(c, 0.9)
    return vec4(c * cover * quietAt(vb.x), cover)
  },
)

// ---- The anemones ----
// Arms that lean and curl with the slow water, each a tapering ribbon with a round bright tip. The far arms go up before
// the clownfish and the near ones after, so the pair is in among them.
const armAt = (k: number, s: number, side: number) => {
  const base = side < 0.5 ? ANEM_L : ANEM_R
  const big = side < 0.5 ? 62 : 54
  const t = (k - 13.5) / 13.5
  const h = rand(k, 31 + side)
  const tall = big * (1.02 - 0.42 * t * t + 0.25 * h)
  const sway = sin(time * 0.75 + k * 0.5 + side * 2) * 0.2 + sin(time * 0.41 + k * 1.3) * 0.12
  const curl = (t * 0.75 + sway) * s + 0.12 * sin(s * 4 + time * 0.9 + k * 2) * s
  return vec2(base.x + t * big * 0.52 + curl * tall, base.y + 4 + t * t * -6 - tall * s * (1 - 0.22 * abs(t) * s))
}
const armColor = (side: number, s: number, c: number) => {
  const root = side < 0.5 ? vec3(0.32, 0.6, 0.5) : vec3(0.72, 0.42, 0.24)
  const arm = side < 0.5 ? vec3(0.55, 0.9, 0.74) : vec3(0.98, 0.74, 0.46)
  const tip = side < 0.5 ? vec3(0.98, 0.66, 1) : vec3(1, 0.95, 0.6)
  const col = vec3(mix(vec3(mix(root, arm, smoothstep(0, 0.6, s))), tip, smoothstep(0.84, 0.93, s)))
  return vec3(col * (0.78 + 0.3 * sqrt(max(1 - c * c, 0)) - 0.14 * c))
}
// How wide an arm is at s: tapering, then a bulb that closes round.
const armWide = (s: number) => (5 - 1.9 * s) * step(s, 0.86) + step(0.86, s) * 5.4 * sqrt(max(1 - pow(abs(s - 0.915) / 0.087, 2), 0.02))
const backArms = shapes(
  { count: 40, instances: 28, cover: 0.04, draw: 'strip' },
  (v, n) => {
    const side = step(13.5, n)
    const k = mod(n, 14) * 2
    const q = floor(v / 2) / 19
    const s = q < 0.55 ? q * 1.5 : 0.825 + (q - 0.55) * 0.389
    const here = armAt(k, s, side)
    const ahead = armAt(k, s + 0.04, side)
    const dir = vec2(ahead - here)
    const c = mod(v, 2) * 2 - 1
    const wide = armWide(s)
    const at = vec2(here + vec2(-dir.y, dir.x) / max(length(dir), 0.01) * c * wide)
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(side, s, c, 0), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const c = armColor(spot.a.x, spot.a.y, spot.a.z)
    const edge = smoothstep(1, 0.7, abs(spot.a.z))
    const vb = vbOf(spot.point)
    return vec4(lit(vec3(c * 0.78), 0.8) * edge * quietAt(vb.x), edge)
  },
)
const frontArms = shapes(
  { count: 40, instances: 28, cover: 0.04, draw: 'strip' },
  (v, n) => {
    const side = step(13.5, n)
    const k = mod(n, 14) * 2 + 1
    const q = floor(v / 2) / 19
    const s = q < 0.55 ? q * 1.5 : 0.825 + (q - 0.55) * 0.389
    const short = 0.74
    const here = armAt(k, s * short, side)
    const ahead = armAt(k, s * short + 0.04, side)
    const dir = vec2(ahead - here)
    const c = mod(v, 2) * 2 - 1
    const wide = armWide(s) * 1.08
    const at = vec2(here + vec2(0, 7) + vec2(-dir.y, dir.x) / max(length(dir), 0.01) * c * wide)
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(side, s, c, 0), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const c = armColor(spot.a.x, spot.a.y, spot.a.z)
    const edge = smoothstep(1, 0.7, abs(spot.a.z))
    const vb = vbOf(spot.point)
    return vec4(lit(c, 0.8) * edge * quietAt(vb.x), edge)
  },
)

// ---- Sea grass at the foot of each strip, bending together ----
const grass = shapes(
  { count: 14, instances: 26, cover: 0.05, draw: 'strip' },
  (v, n) => {
    const side = step(12.5, n)
    const k = mod(n, 13)
    const s = floor(v / 2) / 6
    const x0 = mix(stripL() + 34, stripR() - 62, side) + k * 4.6
    const tall = 46 + 44 * rand(n, 51)
    const sway = (sin(time * 0.6 + n * 0.3) * 0.16 + sin(time * 1.05 + n * 0.9) * 0.05 + (rand(n, 52) - 0.5) * 0.4) * s * s
    const c = mod(v, 2) * 2 - 1
    const at = vec2(x0 + sway * tall + c * 4.6 * (1 - 0.8 * s), sandAt(x0) + 46 + 9 * rand(n, 54) - tall * s)
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(s, c, rand(n, 53), 0), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const c = vec3(mix(vec3(0.1, 0.34, 0.26), vec3(mix(vec3(0.45, 0.8, 0.34), vec3(0.7, 0.86, 0.3), spot.a.z)), spot.a.x))
    const edge = smoothstep(1, 0.6, abs(spot.a.y))
    const vb = vbOf(spot.point)
    return vec4(lit(vec3(c * (0.9 + 0.1 * spot.a.y)), 0.2) * edge * quietAt(vb.x), edge)
  },
)

// ---- The hermit crab, plodding along the sand with its house on its back ----
const crabX = () => {
  const spell = time / 70
  const side = mod(floor(spell), 2)
  const f = fract(spell)
  // it walks in bursts
  const walk = f + 0.012 * sin(f * 2 * PI * 9)
  return vec3(mix(stripL(), stripR(), side) + (walk - 0.5) * 120 * (1 - 2 * side), 1 - 2 * side, step(0, cos(f * 2 * PI * 9)))
}
const crab = shapes(
  { count: 6, instances: 1, cover: 0.01, draw: 'triangles' },
  (v, n) => {
    const c = crabX()
    const corner = cornerOf(v)
    const at = vec2(c.x + corner.x * 34, sandAt(c.x) + 62 + corner.y * 28)
    const shown = smoothstep(0, 0.04, fract(time / 70)) * smoothstep(1, 0.96, fract(time / 70))
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(corner.x * 34 * c.y, corner.y * 28, c.z, shown), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const q = vec2(spot.a.xy)
    // the shell: a whorl that tightens to its point
    const d = vec2(q - vec2(-5, -3))
    const r = length(vec2(d.x / 15, d.y / 13))
    const ang = atan(d.y, d.x)
    const whorl = 0.5 + 0.5 * sin(ang + r * 9)
    const shell = smoothstep(1.05, 0.95, r)
    let col = vec3(mix(vec3(0.86, 0.55, 0.36), vec3(1, 0.9, 0.74), whorl) * (0.72 + 0.36 * smoothstep(8, -12, d.y)))
    // legs and claws
    let leg = 0
    for (let k = 0; k < 4; k++) {
      const lift = sin(time * 7 + k * 1.7) * 1.6 * spot.a.z
      const x = 4 + k * 5.5
      leg = max(leg, smoothstep(2, 1, abs(q.x - x - (q.y - 6) * 0.35 - lift)) * step(5, q.y) * step(q.y, 15 + lift * 0.5))
    }
    const claw = smoothstep(1.1, 0.9, length(vec2((q.x - 17) / 7, (q.y - 7) / 4.5)))
    const stalk = max(smoothstep(1.6, 0.8, abs(q.x - 11 - (2 - q.y) * 0.25)), smoothstep(1.6, 0.8, abs(q.x - 15 - (2 - q.y) * 0.3))) * step(-7, q.y) * step(q.y, 5)
    const eyes = max(smoothstep(2.8, 2, length(vec2(q - vec2(13.2, -7.5)))), smoothstep(2.8, 2, length(vec2(q - vec2(18, -7.5)))))
    const limbs = max(max(leg, claw), stalk)
    col = vec3(mix(vec3(0.92, 0.3, 0.16), col, shell))
    const cover0 = max(shell, limbs)
    col = vec3(mix(col, vec3(0.05, 0.05, 0.08), eyes))
    const cover = max(cover0, eyes) * spot.a.w
    const shade = smoothstep(1, 0.3, length(vec2(q.x / 24, (q.y - 15) / 5))) * 0.35 * (1 - cover) * spot.a.w
    const vb = vbOf(spot.point)
    return vec4(lit(col, 0.3) * cover * quietAt(vb.x), cover + shade)
  },
)

// ---- Bubbles and flakes, a point each ----
const airDots = shapes(
  { count: 1, instances: BUBBLES, cover: 0.08, draw: 'points' },
  (v, k) => {
    const b = bubbles.at(vec2(k, 0))
    return { at: vec2(uvOf(vec2(b.x, b.y)) * 2 - 1), size: clamp(b.z * 2.5 * fit() / px, 2, 64), a: vec4(b.z, b.y, b.x, 0), b: vec4(0, 0, 0, 0), hide: b.w < 0.5 }
  },
  spot => {
    const q = vec2((spot.coord.x - 0.5) * 2, (spot.coord.y - 0.5) * 2)
    const r = length(q)
    const ring = smoothstep(1, 0.86, r) * smoothstep(0.5, 0.9, r)
    const glint = smoothstep(0.3, 0.1, length(vec2(q + vec2(0.36, 0.38))))
    const body = smoothstep(1, 0.9, r) * 0.14
    const pop = smoothstep(36, 60, spot.a.y)
    const a = (ring * 0.72 + glint * 0.9 + body) * pop
    const bright = vec3(mix(vec3(0.42, 0.62, 0.95), vec3(0.92, 1, 1), sunUp()))
    return vec4(bright * a * quietAt(spot.a.z), a * 0.75)
  },
)
const flakes = shapes(
  { count: 1, instances: FLAKES, cover: 0.02, draw: 'points' },
  (v, k) => {
    const f = food.at(vec2(k, 0))
    return { at: vec2(uvOf(vec2(f.x, f.y)) * 2 - 1), size: clamp(13 * fit() / px, 3, 40), a: vec4(k, f.z, 0, 0), b: vec4(0, 0, 0, 0), hide: f.w < 0.5 }
  },
  spot => {
    const turn = spot.a.y * 1.6 + spot.a.x
    const q = vec2((spot.coord.x - 0.5) * 2, (spot.coord.y - 0.5) * 2)
    const p1 = vec2(q.x * cos(turn) + q.y * sin(turn), (q.y * cos(turn) - q.x * sin(turn)) / (0.35 + 0.5 * abs(sin(turn * 0.7))))
    const a = smoothstep(0.95, 0.75, length(p1))
    const m = mod(spot.a.x, 3)
    const c = m < 0.5 ? vec3(1, 0.5, 0.2) : m < 1.5 ? vec3(0.98, 0.78, 0.28) : vec3(0.85, 0.28, 0.2)
    return vec4(vec3(mix(vec3(c * 0.5), c, sunUp())) * a, a)
  },
)

// ---- A puff of sand where the goby sifts ----
const puff = shapes(
  { count: 6, instances: 1, cover: 0.02, draw: 'triangles' },
  (v, n) => {
    const s0 = fish.at(vec2(29, 0))
    const s1 = fish.at(vec2(29, 1))
    const s2 = fish.at(vec2(29, 2))
    const corner = cornerOf(v)
    const still = smoothstep(14, 5, s2.y) * smoothstep(0.1, 0.5, fract(time / 8.5)) * smoothstep(1, 0.8, fract(time / 8.5))
    const at = vec2(s0.x + s1.x * 44 + corner.x * 34, s0.y + 4 + corner.y * 24)
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(corner, still, 0), b: vec4(0, 0, 0, 0), hide: still < 0.02 }
  },
  spot => {
    const r = length(vec2(spot.a.x, spot.a.y))
    const swirl = 0.6 + 0.4 * sin(spot.a.x * 6 + time * 1.4) * sin(spot.a.y * 5 - time * 1.1)
    const a = smoothstep(1, 0.1, r) * swirl * 0.5 * spot.a.z
    return vec4(lit(vec3(0.9, 0.8, 0.6), 0) * a, a)
  },
)

// ---- Drawing Claude ----
// A point of his grid, leaned as he leans, in the still's drawing.
const onHim = (q: vec2) => {
  const s0 = diver.at(vec2(0, 0))
  const s1 = diver.at(vec2(1, 0))
  const k = ONE * (1 + 0.4 * s1.z)
  const tip = s1.x + 0.04 * sin(time * 1.1)
  const d = vec2((q.x - 14) * k, (q.y - 11) * k)
  return vec2(s0.x + d.x * cos(tip) - d.y * sin(tip), s0.y + d.x * sin(tip) + d.y * cos(tip))
}
// His lamp rides along the rim of the dome to the side he looks toward, over the top.
const lampAt = () => {
  const a = clamp(diver.at(vec2(2, 0)).x * 1.6, -1, 1) * 1.15
  return vec2(14 + 8.1 * sin(a), 9.8 - 8.1 * cos(a))
}
// One layer over what is there, premultiplied; and how much of a pixel a box covers.
const over = (under: vec4, col: vec3, cover: number) => vec4(vec3(under.rgb * (1 - cover) + col * cover), under.a * (1 - cover) + cover)
const inBox = (q: vec2, x: number, y: number, w: number, h: number, e: number) => smoothstep(e, -e, max(abs(q.x - x - w / 2) - w / 2, abs(q.y - y - h / 2) - h / 2))

const claude = shapes(
  { count: 6, instances: 1, cover: 0.03, draw: 'triangles' },
  (v, n) => {
    const corner = cornerOf(v)
    const q = vec2(15 + corner.x * 14.5, 12 + corner.y * 13)
    return { at: vec2(uvOf(onHim(q)) * 2 - 1), a: vec4(q, 0, 0), b: vec4(0, 0, 0, 0) }
  },
  spot => {
    const q = vec2(spot.a.xy)
    const s1 = diver.at(vec2(1, 0))
    const s2 = diver.at(vec2(2, 0))
    const near = s1.z
    const e = 0.6 * px / (fit() * ONE * (1 + 0.4 * near))
    const swims = 1 - s2.z
    const white = vec3(0.969, 0.984, 0.992)
    let c = vec4(0, 0, 0, 0)
    // the face turns a little inside the dome, and his eyes a little more
    const f = vec2(q.x - s2.x * 0.7, q.y)
    const g = vec2(q.x - s2.x * 1.3, q.y)
    c = over(c, vec3(0.851, 0.467, 0.341), max(inBox(f, 9, 8, 10, 1.1, e), inBox(f, 8, 9, 12, 7.2, e)))
    c = over(c, vec3(0.957, 0.647, 0.561), max(inBox(g, 9.2, 13.9, 1.7, 0.9, e), inBox(g, 17.1, 13.9, 1.7, 0.9, e)))
    const wink = step(0.965, fract(time / 4.7))
    const ink = vec3(0.169, 0.09, 0.071)
    const lid = mix(2.6, 0.5, wink)
    c = over(c, ink, max(inBox(g, 11, 13.6 - lid, 1.6, lid, e), inBox(g, 15.4, 13.6 - lid, 1.6, lid, e)))
    c = over(c, white, max(inBox(g, 11.1, 11.3, 0.7, 0.8, e), inBox(g, 15.5, 11.3, 0.7, 0.8, e)) * (1 - wink))
    const oh = max(step(0.3, s2.y), step(0.02, s1.w))
    c = over(c, ink, mix(inBox(g, 13.2, 14.3, 1.6, 0.6, e), inBox(g, 13.4, 14, 1.2, 1.2, e), oh))
    // the dome: clear glass, a bright ring, a shine that keeps its place
    const r = length(vec2(q.x - 14, q.y - 9.8))
    c = over(c, vec3(0.902, 0.973, 1), 0.12 * smoothstep(8.1 + e, 8.1 - e, r))
    c = over(c, vec3(0.498, 0.596, 0.647), smoothstep(0.75 + e, 0.75 - e, abs(r - 8.1)))
    c = over(c, vec3(0.91, 0.953, 0.969), 0.95 * smoothstep(0.48 + e, 0.48 - e, abs(r - 8.1)))
    const arc = atan(q.y - 9.8, q.x - 14)
    c = over(c, vec3(1, 1, 1), 0.9 * smoothstep(0.55 + e, 0.55 - e, abs(r - 6.7)) * smoothstep(0.06, 0, abs(arc + 0.6) - 0.42))
    c = over(c, vec3(1, 1, 1), 0.8 * smoothstep(0.55 + e, 0.55 - e, length(vec2(q.x - 8.3, q.y - 6.6))))
    // legs and boots: they hang and kick in the water, and stand on the ledge
    for (let k = 0; k < 2; k++) {
      const x = 7.8 + k * 6.8
      const down = swims * (1.5 + 1.1 * sin(s1.y + k * PI))
      c = over(c, vec3(0.86, 0.91, 0.94), inBox(q, x + 1.2, 17.6, 3.6, 1.2 + down, e))
      c = over(c, white, inBox(q, x + 0.8, 17.6 + down, 4.8, 1.2, e))
      c = over(c, vec3(0.545, 0.596, 0.639), inBox(q, x, 18.5 + down, 5.6, 1.6, e))
    }
    c = over(c, white, inBox(q, 8, 15.6, 12, 2.6, e))
    c = over(c, vec3(0.788, 0.859, 0.894), inBox(q, 8, 17.6, 12, 0.6, e))
    // the sleeves: down at his sides, paddling as he swims, up for a flake, and one up to hold the sign
    const signs = smoothstep(0.35, 0.8, near)
    for (let k = 0; k < 2; k++) {
      const paddle = swims * (1 - near) * (0.3 + 0.3 * sin(s1.y + k * PI))
      const up = clamp(max(max(s2.y, paddle), signs * k), 0, 1)
      const x = mix(mix(5.2, 4.4, up), mix(20.6, 21.2, up), k)
      const y = mix(15.4, 12.2, up)
      c = over(c, white, inBox(q, x, y, 2.4, mix(3, 4.6, up), e))
      c = over(c, vec3(0.847, 0.278, 0.353), inBox(q, x, y + mix(1.6, 2, up), 2.4, 0.6, e))
    }
    c = over(c, vec3(0.965, 0.835, 0.353), inBox(q, 16.4, 16.4, 1.7, 1.2, e))
    c = over(c, vec3(1, 1, 1), inBox(q, 6.8, 14.8, 14.4, 1.7, e))
    c = over(c, vec3(0.624, 0.698, 0.741), inBox(q, 6.8, 16.1, 14.4, 0.5, e))
    // his sign, waved slowly
    let board = 0
    if (signs > 0.01) {
      const wag = 0.1 * sin(time * 1.9)
      const d = vec2(q.x - 23.7, q.y - 17)
      const w = vec2(23.7 + d.x * cos(wag) + d.y * sin(wag), 17 + d.y * cos(wag) - d.x * sin(wag))
      c = over(c, vec3(0.659, 0.525, 0.314), inBox(w, 23.3, 9.6, 0.9, 9, e) * signs)
      board = inBox(w, 20.2, 2.6, 7.2, 7.4, e) * signs
      c = over(c, vec3(0.965, 0.769, 0.271), board)
      c = over(c, vec3(0.29, 0.173, 0), max(inBox(w, 23.2, 3.9, 1.1, 3.4, e), inBox(w, 23.2, 8, 1.1, 1, e)) * signs)
    }
    if (c.a < 0.01) {
      return vec4(0, 0, 0, 0)
    }
    // the light of the hour; after dark his face is lit inside the dome, and the lamp shines at its edge
    const vb = vbOf(spot.point)
    const own = vec3(c.rgb / c.a)
    const night = 1 - sunUp()
    const wet = vec3(mix(vec3(own * (0.96 + 0.2 * net(vb) * sunUp())), waterAt(vb.y), 0.05 * (1 - near)))
    let col = vec3(lit(wet, 0.4) + own * night * max(mix(0.2, 0.62, smoothstep(9, 5, r)), 0.7 * board))
    const lamp = lampAt()
    const bulb = smoothstep(1.5, 0.7, length(vec2(q - lamp))) * night
    col = vec3(mix(col, vec3(1, 0.949, 0.69), bulb))
    const a = max(c.a, bulb)
    return vec4(col * a * quietAt(vb.x), a)
  },
)
// After dark: the beam of his lamp, which brings out the colors of the coral it falls on.
const beam = shapes(
  { count: 6, instances: 1, cover: 0.08, draw: 'triangles' },
  (v, n) => {
    const corner = cornerOf(v)
    const s1 = diver.at(vec2(1, 0))
    const look = clamp(diver.at(vec2(2, 0)).x * 1.4, -1, 1)
    const far = (corner.x + 1) * 0.5
    const from = onHim(lampAt())
    const tip = 0.16 * (look < 0 ? -1 : 1) + s1.x * 0.5
    const x = far * 300 * look
    const y = corner.y * 120
    const at = vec2(from.x + x * cos(tip) - y * sin(tip), from.y + x * sin(tip) + y * cos(tip))
    const on = (1 - sunUp()) * smoothstep(0.15, 0.6, abs(look))
    return { at: vec2(uvOf(at) * 2 - 1), a: vec4(far, y, on, 0), b: vec4(0, 0, 0, 0), hide: on < 0.02 }
  },
  spot => {
    const wide = 7 + 96 * spot.a.x
    const cone = smoothstep(1, 0.35, abs(spot.a.y) / wide) * pow(clamp(1 - spot.a.x, 0, 1), 1.1) * smoothstep(0, 0.03, spot.a.x) * spot.a.z
    const vb = vbOf(spot.point)
    const there = scene.sample(uvOf(vb))
    return vec4(vec3(there.rgb * vec3(0.95, 0.88, 0.7) * reefAt(vb) + vec3(0.2, 0.19, 0.13)) * cone * quietAt(vb.x) * (1 - 0.4 * knobs.trouble), 0)
  },
)
// His breath: a few bubbles at a time from the top of the dome, left behind where he swims.
const breath = shapes(
  { count: 1, instances: 5, cover: 0.01, draw: 'points' },
  (v, k) => {
    const s0 = diver.at(vec2(0, 0))
    const turn = time / 3.4 - k * 0.075
    const age = fract(turn) * 3.4
    const h = rand(floor(turn), k + 61)
    const top = onHim(vec2(14 + (h - 0.5) * 5, 1))
    const at = vec2(top.x - s0.z * age * 0.7 + sin(time * 3 + k * 2) * 3 * min(age, 1), top.y - s0.w * age * 0.7 - age * (44 + 16 * h))
    const r = 2 + 2.4 * h
    return { at: vec2(uvOf(at) * 2 - 1), size: clamp(r * 2.5 * fit() / px, 2, 64), a: vec4(age, at.y, at.x, 0), b: vec4(0, 0, 0, 0), hide: age > 2.6 }
  },
  spot => {
    const q = vec2((spot.coord.x - 0.5) * 2, (spot.coord.y - 0.5) * 2)
    const r = length(q)
    const ring = smoothstep(1, 0.86, r) * smoothstep(0.5, 0.9, r)
    const glint = smoothstep(0.3, 0.1, length(vec2(q + vec2(0.36, 0.38))))
    const a = (ring * 0.72 + glint * 0.9 + smoothstep(1, 0.9, r) * 0.14) * smoothstep(0, 0.15, spot.a.x) * smoothstep(2.6, 1.8, spot.a.x) * smoothstep(36, 60, spot.a.y)
    return vec4(vec3(mix(vec3(0.42, 0.62, 0.95), vec3(0.92, 1, 1), sunUp())) * a * quietAt(spot.a.z), a * 0.75)
  },
)

export default shader({ fps: 30, passes: [mood, food, fish, diver, bubbles, tile, view, airDots, backArms, swimmers, frontArms, grass, beam, breath, claude, puff, crab, flakes] })
