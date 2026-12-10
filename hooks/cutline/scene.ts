// Cutline, live. Over the empty arena (cutline.ts) riders duel on the deck's lanes, each pulling a wall of light behind
// it. They ride the grid in square turns, steering clear of the walls, the raised panels and each other, and now and then
// turn to cut a rival off. A rider boxed in crashes and breaks apart; its walls dissolve. When one rider is left, the
// round is over: the walls fade and a new round lines up. Two riders cruise while things are quiet; while Claude works
// they ride faster and more join, up to six. A tap drops a block on the deck for them to steer round. A win is a victory
// lap: the riders stop where they are, line out round the arena's edge and lap it, walling it in light, then every wall
// bursts into pieces that scatter and fade, and a new round lines up.
import {
  PI, abs, buffer, clamp, cos, dt, first, floor, fract, int, length, max, min, mix, picture, pointers, scene,
  shader, shapes, sin, size, smoothstep, step, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const knobs = values({ deck: [0, 1], fw: [0, 1], toy: [0, 1], busy: [0, 1] })

// The still's numbers (cutline.ts): 1600 x 1000; the deck's lanes every 32, the first at X0, Y0.
const W = 1600
const H = 1000
const LANE = 32
const X0 = 93
const X1 = 1501
const Y0 = 111
const Y1 = 879
const RIDERS = 6

const blend = (a: number, b: number) => {
  let h = int(int(a) * 1830299339 + int(b) * -1588511639)
  h = int(h ^ (h >>> 15))
  h = int(h * -2018788877)
  h = int(h ^ (h >>> 12))
  h = int(h * 458427541)
  return int(h ^ (h >>> 17))
}
const low = (a: number, b: number) => unsigned(int(blend(a, b) & 65535)) / 65536

// The still fills the window (xMidYMid slice); its y runs down, the shader's up.
const fit = () => max(size.x / W, size.y / H)
const vbOf = (pt: vec2) => vec2((pt.x - size.x * 0.5) / fit() + 800, 500 - (pt.y - size.y * 0.5) / fit())
const uvOf = (vb: vec2) => vec2(((vb.x - 800) * fit() + size.x * 0.5) / size.x, ((500 - vb.y) * fit() + size.y * 0.5) / size.y)

const toLine = (p: vec2, a: vec2, b: vec2) => {
  const ab = vec2(b - a)
  const t = clamp(((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / max(ab.x * ab.x + ab.y * ab.y, 0.0001), 0, 1)
  return length(vec2(p - a - ab * t))
}
// Headings: 0 right, 1 down, 2 left, 3 up (the drawing's y runs down).
const way = (d: number) => vec2(d < 0.5 ? 1 : d > 1.5 && d < 2.5 ? -1 : 0, d > 0.5 && d < 1.5 ? 1 : d > 2.5 ? -1 : 0)
const turn = (d: number, by: number) => {
  const t = d + by
  return t - 4 * floor(t / 4)
}

// The riders' colours: ion, ember, and four more for the busy rounds.
const colourOf = (i: number) =>
  i < 0.5 ? vec3(0.25, 0.88, 0.94) : i < 1.5 ? vec3(1, 0.52, 0.27) : i < 2.5 ? vec3(0.98, 0.36, 0.82)
    : i < 3.5 ? vec3(0.62, 1, 0.36) : i < 4.5 ? vec3(0.62, 0.5, 1) : vec3(1, 0.86, 0.38)

// ---- The deck: its edge (an octagon, corners cut) and its raised panels, which no rider crosses ----
const inArena = (q: vec2) =>
  step(X0 - 1, q.x) * step(q.x, X1 + 1) * step(Y0 - 1, q.y) * step(q.y, Y1 + 1) * step(q.x - q.y, 1300) * step(q.x + q.y, 2322) * step(q.y - q.x, 704)
const box = (q: vec2, cx: number, cy: number, half: number) => step(abs(q.x - cx), half + 10) * step(abs(q.y - cy), half + 10)
const panel = (q: vec2) => max(max(max(box(q, 177.5, 224.5, 48.5), box(q, 169.5, 568.5, 48.5)), max(box(q, 487.2, 479.8, 41.2), box(q, 839.6, 542.4, 60.6))),
  max(max(box(q, 965.5, 518.5, 31.5), box(q, 1354.8, 227.2, 38.8)), max(max(box(q, 1289.4, 535.6, 36.4), box(q, 815.9, 840.7, 34.9)), box(q, 1443.7, 721.1, 41.7))))

// A crossing no rider may ride into: off the deck, on a panel, or on a wall.
const freeAt = (q: vec2) => inArena(q) * (1 - panel(q)) * step(walls.sample(vec2(q.x / W, q.y / H)).a, 0.25)

// ---- The win show: when it began (-99: none) ----
const show: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  let s = first ? -99 : show.at(p.cell).r
  if (s > time + 0.1) s = -99
  if (knobs.fw > 0.5 && s < -1) s = time
  if (knobs.fw < 0.5) s = -99
  return vec4(s, 0, 0, 1)
})
// the seconds since the show began, or -1
const showT = () => {
  const s = show.at(vec2(0, 0)).r
  return s < -1 ? -1 : time - s
}
// The show's beats: the riders stop, the lap begins, the walls burst, the next round.
const LAP = 0.6
const BURST = 4.6
const AFTER = 6.4

// The victory lap's course: the arena's edge, one lane in, its corners cut like the deck's. PERIMETER long.
const vert = (k: number) =>
  k < 0.5 ? vec2(125, 111) : k < 1.5 ? vec2(1411, 111) : k < 2.5 ? vec2(1501, 201) : k < 3.5 ? vec2(1501, 821)
    : k < 4.5 ? vec2(1443, 879) : k < 5.5 ? vec2(175, 879) : k < 6.5 ? vec2(93, 797) : k < 7.5 ? vec2(93, 143) : vec2(125, 111)
const PERIMETER = 4198.9
const LAP_SPEED = PERIMETER / 3.6
const pathAt = (s0: number) => {
  const s = s0 - PERIMETER * floor(s0 / PERIMETER)
  let at = vec2(125, 111)
  let c = 0
  for (let k = 0; k < 8; k++) {
    const a = vert(k)
    const b = vert(k + 1)
    const len = length(vec2(b - a))
    if (s >= c && s < c + len) at = vec2(a + (b - a) * ((s - c) / len))
    c += len
  }
  return at
}
// how far a point is from the course, and where along it the nearest point lies
const nearestOn = (q: vec2) => {
  let best = vec2(9999, 0)
  let c = 0
  for (let k = 0; k < 8; k++) {
    const a = vert(k)
    const b = vert(k + 1)
    const ab = vec2(b - a)
    const len = length(ab)
    const t = clamp(((q.x - a.x) * ab.x + (q.y - a.y) * ab.y) / (len * len), 0, 1)
    const d = length(vec2(q - a - ab * t))
    if (d < best.x) best = vec2(d, c + t * len)
    c += len
  }
  return best
}

// ---- The round: when it started, when it ended (-99 while it runs), its number, how many ride in it ----
const game: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const count0 = clamp(floor(2 + 4 * knobs.busy + 0.5), 2, RIDERS)
  if (first) return vec4(time, -99, 0, count0)
  const g = game.at(p.cell)
  let start = g.x
  let end = g.y
  let round = g.z
  let count = g.w
  // a clock that started over (the theme switched away and back, the buffer kept) leaves these in the future: start anew
  if (start > time + 0.1 || end > time + 0.1) {
    start = time
    end = -99
  }
  if (end < -1) {
    let alive = 0
    for (let i = 0; i < RIDERS; i++) alive += step(i, count - 0.5) * step(0.5, riders.at(vec2(i, 0)).w) * step(riders.at(vec2(i, 0)).w, 1.5)
    if (((time - start > 1.5 && alive < 1.5) || time - start > 150) && showT() < 0) end = time
  }
  const st = showT()
  if (st > AFTER && st < AFTER + 0.6 && start < time - st + AFTER - 0.01) {
    start = time
    end = -99
    round += 1
    count = count0
  } else if (end > -1 && time - end > 3.2 && st < 0) {
    start = time
    end = -99
    round += 1
    count = count0
  }
  return vec4(start, end, round, count)
})
const roundOf = () => game.at(vec2(0, 0))
// 0 while the round runs; the seconds since it ended after
const overFor = () => {
  const g = roundOf()
  return g.y < -1 ? -1 : time - g.y
}

// ---- A tap drops a block on the deck: where, and when ----
const taps: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  let out = vec4(first ? vec4(0, 0, -999, 0) : taps.at(p.cell))
  if (out.z > time + 0.1) out = vec4(0, 0, -999, 0)
  for (const f of pointers) {
    const at = vbOf(f.at)
    const node = vec2(X0 + floor((at.x - X0) / LANE + 0.5) * LANE, Y0 + floor((at.y - Y0) / LANE + 0.5) * LANE)
    const isFresh = f.down * step(f.age, 0.1) * step(0.5, knobs.toy) * inArena(node)
    if (isFresh > 0.5) out = vec4(node.x, node.y, time, 1)
  }
  return out
})

// Where each rider lines up for a round: six places round the deck, turned about each round.
const slotOf = (s: number) =>
  s < 0.5 ? vec3(6, 6, 0) : s < 1.5 ? vec3(38, 18, 2) : s < 2.5 ? vec3(6, 18, 3) : s < 3.5 ? vec3(38, 6, 1) : s < 4.5 ? vec3(22, 3, 1) : vec3(22, 21, 3)

// ---- The riders: three texels each. Row 0: the lane crossing it last passed (x, y), its heading, and its state (0 out
// of this round, 1 riding, 2 crashed). Row 1: how far it is to the next crossing (0 to 1), when it crashed, how many
// crossings it has passed, and the round it is riding in. Row 2: the crossing before (x, y), so the wall behind is whole.
const riders: Buffer = buffer({ size: [RIDERS, 3], float: 32, filter: 'nearest' }, (p): vec4 => {
  const i = p.cell.x
  const a = riders.at(vec2(i, 0))
  const b = riders.at(vec2(i, 1))
  const c = riders.at(vec2(i, 2))
  const g = roundOf()
  // a new round (or the first frame): line up, or sit it out
  if (first || abs(b.w - g.z) > 0.5 || b.y > time + 0.1) {
    const s = slotOf(i + 2 * (g.z - 3 * floor(g.z / 3)) - 6 * floor((i + 2 * (g.z - 3 * floor(g.z / 3))) / 6))
    const at = vec2(X0 + s.x * LANE, Y0 + s.y * LANE)
    const isIn = step(i, g.w - 0.5)
    if (p.cell.y < 0.5) return vec4(at.x, at.y, s.z, isIn)
    if (p.cell.y < 1.5) return vec4(0, -99, 0, g.z)
    return vec4(at.x, at.y, 0, 0)
  }
  let node = vec2(a.x, a.y)
  let dir = a.z
  let state = a.w
  let t = b.x
  let crashed = b.y
  let steps = b.z
  let prev = vec2(c.x, c.y)
  if (state > 0.5 && state < 1.5) {
    const speed = mix(110, 190, knobs.busy) * step(1.2, time - g.x) * step(showT(), -0.5)
    t += speed * dt / LANE
    if (t >= 1) {
      t -= 1
      prev = node
      node = vec2(node + way(dir) * LANE)
      steps += 1
      // at the crossing: straight on, left or right, whichever is open; a look two ahead, a whim now and then, and a
      // turn toward a rival to cut it off
      let best = -1
      let bestScore = -99
      const rival = riders.at(vec2(i < g.w - 1.5 ? i + 1 : 0, 0))
      for (let k = 0; k < 3; k++) {
        const d = turn(dir, k == 0 ? 0 : k == 1 ? 3 : 1)
        const v = way(d)
        const next = vec2(node + v * LANE)
        const half = vec2(node + v * LANE * 0.5)
        let open = freeAt(next) * step(walls.sample(vec2(half.x / W, half.y / H)).a, 0.25)
        // keep off the others' heads and the crossings they are heading for
        for (let j = 0; j < RIDERS; j++) {
          const o = riders.at(vec2(j, 0))
          const oNext = vec2(vec2(o.x, o.y) + way(o.z) * LANE)
          const isOther = step(0.5, abs(j - i)) * step(0.5, o.w) * step(o.w, 1.5)
          const isClash = max(step(length(vec2(next - oNext)), 4), step(length(vec2(next - vec2(o.x, o.y))), 4))
          open *= 1 - isOther * isClash
        }
        // how much room lies that way: open crossings straight on, and along the side lanes from the next one
        let roomy = 0
        let run = 1
        for (let m = 2; m < 10; m++) {
          run *= freeAt(vec2(node + v * LANE * m))
          roomy += run
        }
        let runL = 1
        let runR = 1
        for (let m = 1; m < 4; m++) {
          runL *= freeAt(vec2(next + vec2(v.y, -v.x) * LANE * m))
          runR *= freeAt(vec2(next + vec2(-v.y, v.x) * LANE * m))
          roomy += 0.5 * (runL + runR)
        }
        const toward = (v.x * (rival.x - node.x) + v.y * (rival.y - node.y)) / max(length(vec2(rival.x - node.x, rival.y - node.y)), 1)
        const whim = low(i * 131 + g.z * 17, steps * 3 + k)
        const score = open * (10 + min(roomy, 8) * 1.5 + (k == 0 ? 2.5 : 0) + whim * 2.2 + toward * step(0.9, low(i + 40, steps)) * 3) - (1 - open) * 50
        if (score > bestScore) {
          bestScore = score
          best = d
        }
      }
      if (bestScore < 0) {
        state = 2
        crashed = time
        t = 0
      } else dir = best
    }
  }
  if (p.cell.y < 0.5) return vec4(node.x, node.y, dir, state)
  if (p.cell.y < 1.5) return vec4(t, crashed, steps, b.w)
  return vec4(prev.x, prev.y, 0, 0)
})
const riderAt = (i: number) => {
  const a = riders.at(vec2(i, 0))
  const b = riders.at(vec2(i, 1))
  return vec2(vec2(a.x, a.y) + way(a.z) * LANE * (a.w > 0.5 && a.w < 1.5 ? b.x : 0))
}

// ---- The walls of light, at half the drawing's size: the colour, premultiplied, and how solid ----
const walls: Buffer = buffer({ size: [800, 500], float: 16, filter: 'linear' }, (p): vec4 => {
  const q = vec2((p.cell + 0.5) * 2)
  const g = roundOf()
  let out = vec4(first || time - g.x < 0.15 ? vec4(0, 0, 0, 0) : walls.at(p.cell))
  // the round is over: the walls fade before the next one lines up
  const over = overFor()
  if (over > 1.6) out = vec4(out * (1 - min(dt * 2.6, 1)))
  for (let i = 0; i < RIDERS; i++) {
    const a = riders.at(vec2(i, 0))
    const b = riders.at(vec2(i, 1))
    const c = riders.at(vec2(i, 2))
    const col = colourOf(i)
    if (a.w > 0.5 && a.w < 1.5) {
      const head = riderAt(i)
      const d = min(toLine(q, vec2(c.x, c.y), vec2(a.x, a.y)), toLine(q, vec2(a.x, a.y), head))
      const cut = smoothstep(3.4, 1.9, d) * step(0.5, b.z + b.x)
      if (cut > out.a) out = vec4(col * cut, cut)
    }
    // a crashed rider's walls dissolve
    if (a.w > 1.5 && time - b.y > 0.3) {
      const mine = step(length(vec3(out.rgb / max(out.a, 0.001) - col)), 0.2)
      out = vec4(out * (1 - mine * min(dt * 1.6, 1)))
    }
  }
  // a tapped block: a square of white light the riders steer round
  const tap = taps.at(vec2(0, 0))
  if (tap.w > 0.5 && time - tap.z < 0.1) {
    const sq = step(abs(q.x - tap.x), 14) * step(abs(q.y - tap.y), 14)
    if (sq > out.a) out = vec4(vec3(0.92, 0.96, 1) * sq, sq)
  }
  return out
})


// ---- The picture: the arena, the walls glowing on it, a bloom of light at each new round, the win show ----
// Which lap rider walls the course at a point along it, and how far behind its head: the riders lap evenly spaced, each
// trail growing until the course is walled all round.
const pow2 = (x: number) => x * (2 - x)
const lapOwner = (u: number, n: number, run: number) => {
  const seg = PERIMETER / n
  const x = u - run - PERIMETER * floor((u - run) / PERIMETER)
  const k = floor(x / seg) + 1
  return vec2(k >= n - 0.5 ? 0 : k, k * seg - x)
}
const view = picture(p => {
  const vb = vbOf(p.point)
  const base = scene.sample(uvOf(vb))
  let col = vec3(base.r, base.g, base.b)
  const st = showT()
  // the burst: the deck's light breaks into pieces that fly out from the middle and fade
  const bt = clamp((st - BURST) / (AFTER - BURST), 0, 1)
  let src = vb
  if (bt > 0) {
    const cell = vec2(floor(vb.x / 14), floor(vb.y / 14))
    const from = vec2(cell * 14 + 7 - vec2(800, 500))
    const out = vec2(from / max(length(from), 1))
    src = vec2(vb - out * pow2(bt) * 300 - vec2(low(cell.x, cell.y) - 0.5, low(cell.y, cell.x) - 0.5) * bt * 90)
  }
  const gone = 1 - bt
  const uv = vec2(src.x / W, src.y / H)
  const w = vec4(walls.sample(uv) * gone)
  // where the chat sits the walls glow a little less
  const left = mix(0.3, 0.24, knobs.deck)
  const right = mix(0.77, 0.68, knobs.deck)
  const quiet = smoothstep(left - 0.03, left + 0.02, p.uv.x) * smoothstep(right + 0.03, right - 0.02, p.uv.x)
  const calm = 1 - 0.4 * quiet
  // the glow round the walls: a near ring and a far one
  const o1 = 5 / W
  const o2 = 13 / W
  const near = vec4((walls.sample(vec2(uv.x + o1, uv.y)) + walls.sample(vec2(uv.x - o1, uv.y)) + walls.sample(vec2(uv.x, uv.y + o1 * 1.6)) + walls.sample(vec2(uv.x, uv.y - o1 * 1.6))) * gone)
  const far = vec4((walls.sample(vec2(uv.x + o2, uv.y)) + walls.sample(vec2(uv.x - o2, uv.y)) + walls.sample(vec2(uv.x, uv.y + o2 * 1.6)) + walls.sample(vec2(uv.x, uv.y - o2 * 1.6))) * gone)
  // through the show the walls run through the colours
  const party = step(0, st) * step(st, AFTER)
  const shift = vec3(0.5 + 0.5 * sin(time * 3 + vb.x * 0.01), 0.5 + 0.5 * sin(time * 3 + vb.x * 0.01 + 2.1), 0.5 + 0.5 * sin(time * 3 + vb.x * 0.01 + 4.2))
  const glow = vec3(vec3(near.rgb * 0.16 + far.rgb * 0.07) * calm * (1 + party * 0.6))
  col = vec3(col + vec3(mix(glow, vec3(shift * (near.a * 0.16 + far.a * 0.07)), party * 0.7)))
  const hue = vec3(w.rgb / max(w.a, 0.001))
  const core = vec3(mix(mix(hue, vec3(1, 1, 1), 0.55), shift, party * 0.6))
  col = vec3(mix(col, core, smoothstep(0.25, 0.85, w.a) * (0.75 + 0.25 * calm)))
  // the deck under a wall catches a little of its light
  col = vec3(col + hue * w.a * 0.08)

  // the victory lap: the riders wall the arena's edge, each in its colour
  if (st > LAP && st < AFTER) {
    const n = roundOf().w
    const run = min(st, BURST) - LAP
    const on = nearestOn(src)
    const owner = lapOwner(on.y, n, run * LAP_SPEED)
    const lit = step(owner.y, min(run * LAP_SPEED, PERIMETER / n)) * gone
    const lapCol = colourOf(owner.x)
    col = vec3(col + lapCol * smoothstep(20, 0, on.x) * 0.3 * lit)
    col = vec3(mix(col, mix(lapCol, vec3(1, 1, 1), 0.55), smoothstep(3.6, 2, on.x) * lit))
  }
  // the burst's flash
  col = vec3(col + vec3(0.6, 0.8, 0.9) * smoothstep(0.5, 0, abs(st - BURST - 0.05)) * 0.22 * inArena(vb))

  // a new round: a ring of light sweeps out from the middle of the deck
  const since = time - roundOf().x
  if (since < 1.6) {
    const ring = abs(length(vec2((vb.x - 800) / 1.6, vb.y - 500)) - since * 520)
    col = vec3(col + vec3(0.35, 0.7, 0.8) * smoothstep(18, 0, ring) * smoothstep(1.6, 0.6, since) * inArena(vb) * 0.5)
  }
  return vec4(col, 1)
})

// ---- The riders, one square each over the picture: a low bike seen from above, its rims lit in its colour; a crash
// throws out a ring and a scatter of shards that fade ----
const cornerOf = (v: number) => vec2(v == 1 || v == 2 || v == 4 ? 1 : -1, v == 2 || v == 4 || v == 5 ? 1 : -1)
const capsule = (u: number, w: number, len: number, wide: number) => smoothstep(1.2, 0, length(vec2(max(abs(u) - len, 0), w)) - wide)
// A bike at d from its middle, heading along v, in its colour; pulse brightens and dims its rims.
const bikeAt = (d: vec2, v: vec2, col: vec3, pulse: number) => {
  const u = d.x * v.x + d.y * v.y
  const w = -d.x * v.y + d.y * v.x
  const body = capsule(u + 1, w, 15, 4.5)
  const rimF = capsule(u - 13, w, 4, 4.5) * (1 - capsule(u - 13, w, 2.5, 2.6))
  const rimB = capsule(u + 14, w, 4, 4.5) * (1 - capsule(u + 14, w, 2.5, 2.6))
  const cockpit = capsule(u + 1, w, 5, 2)
  const halo = smoothstep(26, 0, length(d)) * 0.35
  const rims = max(rimF, rimB) * pulse
  const shell = vec3(vec3(0.05, 0.08, 0.12) * body + col * rims + vec3(0.12, 0.2, 0.26) * cockpit)
  const a = clamp(max(max(body, rims), halo), 0, 1)
  return vec4(vec3(shell + col * halo * (1 - body)), a)
}
// A crash, age seconds on: a flash, a ring of light, shards flying out.
const crashAt = (d: vec2, col: vec3, age: number, seed: number) => {
  const fade = smoothstep(1.8, 0.3, age)
  const ring = smoothstep(4, 0, abs(length(d) - age * 80)) * fade
  let shards = 0
  for (let k = 0; k < 10; k++) {
    const ang = k * 0.63 + low(seed, k) * 0.5
    const at = vec2(vec2(cos(ang), sin(ang)) * age * (40 + low(seed + 9, k) * 60))
    shards = max(shards, step(abs(d.x - at.x), 2.6) * step(abs(d.y - at.y), 2.6))
  }
  const flash = smoothstep(26, 0, length(d)) * smoothstep(0.35, 0, age)
  const a = clamp(ring * 0.8 + shards * fade + flash, 0, 1)
  return vec4(vec3(mix(col, vec3(1, 1, 1), 0.4)) * a, a)
}
const bikes = shapes(
  { count: 6, instances: RIDERS, cover: 0.03, draw: 'triangles' },
  (v, i) => {
    const a = riders.at(vec2(i, 0))
    const b = riders.at(vec2(i, 1))
    const at = riderAt(i)
    const corner = cornerOf(v)
    const middle = vec2(uvOf(at) * size)
    const isCrash = step(1.5, a.w)
    const half = (isCrash > 0.5 ? 90 : 30) * fit()
    // through the show the riders leave the deck to the lap
    const st = showT()
    const gone = a.w < 0.5 || (isCrash > 0.5 && time - b.y > 1.8) || (st > LAP && st < AFTER + 0.6)
    return { at: vec2((middle + corner * half) / size * 2 - 1), a: vec4(at.x, at.y, a.z, a.w), b: vec4(i, b.y, 0, 0), hide: gone }
  },
  spot => {
    const d = vec2(vbOf(spot.point) - spot.a.xy)
    const i = spot.b.x
    const col = colourOf(i)
    if (spot.a.w > 1.5) return crashAt(d, col, time - spot.b.y, i)
    // lining up for a round, or stopped for the show: the rims pulse
    const ready = 0.6 + 0.4 * max(step(time - roundOf().x, 1.2), step(0, showT())) * sin(time * 14)
    return bikeAt(d, way(spot.a.z), col, ready)
  },
)
// The victory lap's riders: one for each rider in the round, lapping the edge evenly spaced; when the walls burst they
// burst too.
const lappers = shapes(
  { count: 6, instances: RIDERS, cover: 0.03, draw: 'triangles' },
  (v, i) => {
    const st = showT()
    const n = roundOf().w
    const run = (min(st, BURST) - LAP) * LAP_SPEED
    const s = i * (PERIMETER / n) + run
    const at = pathAt(s)
    const ahead = pathAt(s + 3)
    const corner = cornerOf(v)
    const middle = vec2(uvOf(at) * size)
    const half = (st > BURST ? 90 : 30) * fit()
    return { at: vec2((middle + corner * half) / size * 2 - 1), a: vec4(at.x, at.y, ahead.x - at.x, ahead.y - at.y), b: vec4(i, st, 0, 0), hide: i >= n - 0.5 || st < LAP || st > BURST + 1.8 }
  },
  spot => {
    const d = vec2(vbOf(spot.point) - spot.a.xy)
    const col = colourOf(spot.b.x)
    if (spot.b.y > BURST) return crashAt(d, col, spot.b.y - BURST, spot.b.x + 20)
    const v = vec2(spot.a.z, spot.a.w)
    return bikeAt(d, vec2(v / max(length(v), 0.001)), col, 1)
  },
)

export default shader({ fps: 30, passes: [show, game, taps, riders, walls, view, bikes, lappers] })
