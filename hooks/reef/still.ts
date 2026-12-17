// The tank standing still: what shows under Reduce Motion or on an app that plays no shaders, and the picture the live
// tank (scene.ts) lights, sways and swims its fish over. The reef is Gemini's painting (art.ts); the water, the sand
// and the far shapes are drawn here by a seeded hand, the same every time.
//
// Two rules the live tank leans on: open water keeps its red under 0.1 and the reef keeps its red over 0.25, which is how
// a fish swimming behind the reef knows where the reef is; and the still's own fish stand in open water at STILL_FISH.
import { REEF } from './art'

const W = 1600
const H = 1000

let seed = 7
const rnd = (): number => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}
const between = (a: number, b: number): number => a + (b - a) * rnd()
const n = (v: number): string => String(Math.round(v * 10) / 10)
const i = (v: number): string => String(Math.round(v))

export const sandAt = (x: number): number => 884 + 10 * Math.sin(x / 170) + 5 * Math.sin(x / 61)

// A lumpy closed outline round a middle.
const blob = (cx: number, cy: number, rx: number, ry: number, lumps: number, rough: number): string => {
  const pts: [number, number][] = []
  for (let k = 0; k < lumps; k++) {
    const a = (k / lumps) * Math.PI * 2
    const r = 1 + between(-rough, rough)
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r])
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const first = mid(pts[lumps - 1]!, pts[0]!)
  let d = `M${n(first[0])} ${n(first[1])}`
  for (let k = 0; k < lumps; k++) {
    const m = mid(pts[k]!, pts[(k + 1) % lumps]!)
    d += `Q${n(pts[k]![0])} ${n(pts[k]![1])} ${n(m[0])} ${n(m[1])}`
  }
  return d + 'Z'
}

// A sea fan: a flat lace of fine limbs spread across the current.
const fan = (x: number, y: number, size: number, color: string, lean: number): string => {
  const limbs: string[][] = [[], [], [], [], []]
  const grow = (px: number, py: number, a: number, len: number, depth: number): void => {
    const qx = px + Math.cos(a) * len
    const qy = py + Math.sin(a) * len
    limbs[depth]!.push(`M${i(px)} ${i(py)}L${i(qx)} ${i(qy)}`)
    if (depth === 4) return
    const kids = depth < 2 ? 3 : 2
    for (let k = 0; k < kids; k++) grow(qx, qy, a + (k - (kids - 1) / 2) * 0.46 + between(-0.1, 0.1), len * between(0.74, 0.86), depth + 1)
  }
  grow(x, y, -Math.PI / 2 + lean, size * 0.26, 0)
  return `<g fill="none" stroke="${color}" stroke-linecap="round">${limbs.map((l, k) => `<path d="${l.join('')}" stroke-width="${[7, 5, 3.4, 2.4, 1.7][k]}"/>`).join('')}</g>`
}

// The anemones' feet: the live tank grows their arms itself, so the still draws a low crown that those arms cover.
const anemone = (x: number, y: number, size: number, arm: string, tip: string): string => {
  let arms = ''
  let tips = ''
  for (let k = 0; k < 15; k++) {
    const t = (k - 7) / 7
    const qx = x + t * size * 0.95
    const qy = y - size * (0.72 - 0.42 * t * t) + (k % 2) * 5
    arms += `M${n(x + t * size * 0.5)} ${n(y)}Q${n(x + t * size * 0.62)} ${n(y - size * 0.4)} ${n(qx)} ${n(qy)}`
    tips += `<circle cx="${n(qx)}" cy="${n(qy)}" r="4.2"/>`
  }
  return `<path d="M${n(x - size * 0.56)} ${n(y - 4)}Q${n(x)} ${n(y + size * 0.42)} ${n(x + size * 0.56)} ${n(y - 4)}Z" fill="#8d4a6c"/><path d="${arms}" fill="none" stroke="${arm}" stroke-width="7" stroke-linecap="round"/><g fill="${tip}">${tips}</g>`
}

// The still's fish, each in open water: x, y, half width of the patch the live tank paints over, half height, kind.
export const STILL_FISH = [
  [330, 250, 110, 70, 'school'],
  [335, 388, 76, 56, 'blue'],
  [1215, 300, 80, 62, 'yellow'],
  [1190, 165, 106, 60, 'school'],
] as const

const stillFish = (): string => STILL_FISH.map(([x, y, , , kind]) => {
  if (kind === 'school') {
    return [[-60, -20], [-18, -38], [34, -22], [-34, 12], [16, 8], [64, 14], [-4, 40]].map(([dx, dy]) =>
      `<g transform="translate(${x + dx!} ${y + dy!})"><path d="M20 0Q8-10-10-3L-21-10L-17 0L-21 10L-10 3Q8 10 20 0Z" fill="#62d8d0"/><circle cx="13" cy="-1.5" r="1.7" fill="#123"/></g>`).join('')
  }
  const body = kind === 'yellow' ? '#ffd726' : '#2c5be8'
  const tail = kind === 'yellow' ? '#ffe566' : '#ffd21f'
  return `<g transform="translate(${x} ${y})"><path d="M48 4Q26-34-14-30Q-34-18-44-3L-64-16L-60 0L-64 18L-44 4Q-32 22-12 32Q28 32 48 4Z" fill="${body}"/><path d="M-44-3L-64-16L-60 0L-64 18L-44 4Z" fill="${tail}"/>${kind === 'blue' ? '<path d="M30-10Q0-24-34-4Q-8-8 4 6Q18 6 14-6Z" fill="#14204a"/>' : ''}<circle cx="32" cy="-5" r="4" fill="#fff"/><circle cx="33" cy="-5" r="2.5" fill="#101820"/></g>`
}).join('')

export const tankStill = (): string => {
  seed = 7
  // sand: a lit top edge, ripples and grains
  let edge = `M0 ${n(sandAt(0))}`
  for (let x = 40; x <= W; x += 40) edge += `L${x} ${n(sandAt(x))}`
  let ripples = ''
  for (let k = 0; k < 9; k++) {
    const y = 902 + k * 11
    ripples += `M0 ${y}`
    for (let x = 0; x < W; x += 100) ripples += `q25 ${k % 2 === 0 ? -6 : 6} 50 0t50 0`
  }
  const grains = ['#fff3d6', '#b98f63', '#e7b8a0', '#9a7a68'].map((color, c) => {
    let d = ''
    for (let k = 0; k < 42; k++) {
      const x = between(0, W)
      d += `M${i(x)} ${i(between(sandAt(x) + 8, H))}h0`
    }
    return `<path d="${d}" stroke="${color}" stroke-width="${[2.6, 4, 3.2, 4.6][c]}" stroke-linecap="round"/>`
  }).join('')
  // far reef, blue with distance: kept as blue as the water so fish pass before it
  const far = `<g fill="#0b4a7c" opacity=".55"><path d="${blob(90, 700, 190, 230, 12, 0.14)}"/><path d="${blob(560, 830, 210, 130, 12, 0.18)}"/><path d="${blob(1000, 840, 200, 120, 12, 0.18)}"/><path d="${blob(1530, 680, 190, 260, 12, 0.14)}"/></g>`

  const behind = fan(120, 575, 190, '#b65bd6', -0.1) + fan(1425, 545, 200, '#ff7d5a', 0.08)
  const homes = anemone(372, 824, 62, '#7fd6b0', '#f7a8ff') + anemone(1192, 778, 54, '#f2b06a', '#fff09a')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16a0d6"/><stop offset=".35" stop-color="#0d74b4"/><stop offset=".75" stop-color="#084a82"/><stop offset="1" stop-color="#063560"/></linearGradient>
<linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dcae"/><stop offset=".3" stop-color="#d9b988"/><stop offset="1" stop-color="#94765a"/></linearGradient>
</defs><rect width="${W}" height="${H}" fill="url(#water)"/>${far}${stillFish()}
<path d="${edge}V${H}H0Z" fill="url(#sand)"/><path d="${ripples}" fill="none" stroke="#a98556" stroke-width="2" opacity=".35"/>${grains}<path d="${edge}" fill="none" stroke="#fff2cf" stroke-width="3" opacity=".7"/>
${behind}${REEF}${homes}</svg>`
}
