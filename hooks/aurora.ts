// Aurora: northern lights over a mountain lake, after the Aurora of Anthropic's Theme Examples (Apache-2.0), redrawn with
// more in it (pink versions, and a colour setting like Code Rain's). Curtains of light hang across the top
// of a starry sky, each a row of rays bright at the lower edge and fading upward, swaying slowly; two ridges of mountains,
// pines along the near one, a cabin with a lit window and a curl of smoke at the left; and a still lake at the foot that
// mirrors the sky. The middle stays quiet, where the words sit.
//
// It answers the session (the Deck's session values):
// - busy (Claude at work): the curtains brighten and sway and shimmer faster;
// - waiting (the next word is yours): shooting stars cross now and then, and the cabin's porch light comes on;
// - trouble (a tool failing): the lights fade low and waver;
// - party (a win, fireworks): a corona of rays bursts overhead and the curtains pulse.
// The colour is a setting: the original green and violet, or pink, violet, cyan, amber or green alone.

export type AuroraColor = 'original' | 'pink' | 'violet' | 'cyan' | 'amber' | 'green'
export const AURORA_COLORS: readonly AuroraColor[] = ['original', 'pink', 'violet', 'cyan', 'amber', 'green']
export const isAuroraColor = (v: unknown): v is AuroraColor => typeof v === 'string' && (AURORA_COLORS as readonly string[]).includes(v)
// The lights (a, the main curtain; b, the second), the sky from the top down to the horizon, and the snow's tint.
export type AuroraPaint = { a: string; b: string; sky0: string; sky1: string; horizon: string; snow: string; ground: string }
export const AURORA_PAINTS: Readonly<Record<AuroraColor, AuroraPaint>> = {
  original: { a: '#5dffb5', b: '#9f7bff', sky0: '#0c1136', sky1: '#090b22', horizon: '#12324a', snow: '#b9d4e6', ground: '#05060f' },
  pink: { a: '#ff8cc6', b: '#ffa6dc', sky0: '#57203f', sky1: '#461934', horizon: '#7a2f55', snow: '#f6d6e8', ground: '#26101f' },
  violet: { a: '#a77bff', b: '#ff7bd5', sky0: '#150c36', sky1: '#0d0822', horizon: '#2a1a4a', snow: '#cfc4e8', ground: '#07050f' },
  cyan: { a: '#4fe3ff', b: '#7b9fff', sky0: '#081a36', sky1: '#060f22', horizon: '#0f3048', snow: '#bcdcea', ground: '#04080f' },
  amber: { a: '#ffc04d', b: '#ff6a4d', sky0: '#1e140a', sky1: '#120b06', horizon: '#3a2410', snow: '#e6d6bc', ground: '#0b0704' },
  green: { a: '#5dff7a', b: '#c7ff5d', sky0: '#0a1a14', sky1: '#06100c', horizon: '#123a24', snow: '#c4e0c8', ground: '#040a06' },
}

export type AuroraMood = { color: AuroraColor; busy: boolean; waiting: boolean; trouble: boolean; party: number; now: number }

const W = 1600
const H = 1000
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
// A negative delay, so an animation picks up where the clock says it is when the scene is redrawn.
const into = (now: number, period: number, shift = 0): string => `-${((((now / 1000) + shift) % period + period) % period).toFixed(2)}s`

// A curtain: rays standing side by side, their lower edge riding a slow wave, each fading upward from a bright foot.
type Curtain = { seed: number; y: number; wave: number; reach: number; from: number; to: number; fill: string; sway: number; flip: boolean }
const CURTAINS: readonly Curtain[] = [
  { seed: 11, y: 300, wave: 70, reach: 250, from: -120, to: 1720, fill: 'a', sway: 46, flip: false },
  { seed: 23, y: 210, wave: 55, reach: 190, from: -80, to: 1680, fill: 'b', sway: 64, flip: true },
  { seed: 37, y: 380, wave: 40, reach: 150, from: 120, to: 620, fill: 'a', sway: 38, flip: true },
  { seed: 41, y: 360, wave: 45, reach: 170, from: 1020, to: 1540, fill: 'b', sway: 52, flip: false },
]
const footOf = (c: Curtain, x: number): number => {
  const t = (x - c.from) / (c.to - c.from)
  return c.y + Math.sin(t * Math.PI * 2.6 + c.seed) * c.wave + Math.sin(t * Math.PI * 7.1) * c.wave * 0.25
}
const curtain = (c: Curtain, now: number, quick: number): string => {
  const pick = random(c.seed)
  let rays = ''
  // each ray a strip whose foot follows the wave, so the lower edge runs smooth rather than in steps
  for (let x = c.from; x < c.to; x += 9 + Math.round(pick() * 8)) {
    const w = 10 + pick() * 14
    const f0 = footOf(c, x) + 14
    const f1 = footOf(c, x + w) + 14
    const tall = c.reach * (0.55 + pick() * 0.8)
    const dur = (3 + pick() * 4) * quick
    rays += `<path class="au-shim" d="M${T(x)} ${T(f0)}L${T(x + w)} ${T(f1)}V${T(f1 - tall)}H${T(x)}Z" fill="url(#au-ray-${c.fill})" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 9)}"/>`
  }
  // the bright lower hem
  let hem = ''
  for (let x = c.from; x <= c.to; x += 40) hem += `${x === c.from ? 'M' : 'L'}${T(x)} ${T(footOf(c, x))}`
  const period = c.sway * quick
  return `<g class="au-sway${c.flip ? ' au-flip' : ''}" style="animation-duration:${T(period)}s;animation-delay:${into(now, period * 2, c.seed)}">` +
    `<path d="${hem}" stroke="url(#au-hem-${c.fill})" stroke-width="16" fill="none" opacity=".5" filter="url(#au-soft)"/>${rays}</g>`
}

// The stars, a faint Milky Way, and a few that twinkle.
const stars = (now: number): string => {
  const pick = random(5)
  let out = '<ellipse cx="980" cy="260" rx="900" ry="120" fill="url(#au-milky)" transform="rotate(-18 980 260)"/>'
  for (let k = 0; k < 150; k++) {
    const x = pick() * W
    const y = pick() * 760
    const r = 0.6 + pick() * pick() * 1.8
    const twinkles = pick() < 0.22
    out += `<circle${twinkles ? ` class="au-tw" style="animation-delay:${into(now, 5, k * 0.7)}"` : ''} cx="${T(x)}" cy="${T(y)}" r="${T(r)}" fill="#fff" opacity="${T(0.35 + pick() * 0.55)}"/>`
  }
  return out
}

// Shooting stars, while the next word is yours: each crosses in a second, now and then.
const meteors = (now: number, many: boolean): string => {
  const pick = random(77)
  let out = ''
  for (let k = 0; k < (many ? 6 : 3); k++) {
    const x = 120 + pick() * 1300
    const y = 60 + pick() * 260
    const period = many ? 2.4 + pick() * 2 : 7 + pick() * 6
    out += `<g transform="translate(${T(x)} ${T(y)}) rotate(${T(18 + pick() * 22)})"><g class="au-meteor" style="animation-duration:${T(period)}s;animation-delay:${into(now, period, k * 3.3)}">` +
      '<path d="M0 0L-150 0" stroke="url(#au-trail)" stroke-width="2.2" stroke-linecap="round"/><circle r="2.4" fill="#fff"/></g></g>'
  }
  return out
}

// A corona for a win: rays bursting from overhead, pulsing.
const corona = (p: AuroraPaint): string => {
  let rays = ''
  for (let k = 0; k < 28; k++) {
    const a = -170 + (k / 27) * 160
    rays += `<path d="M0 0L${T(Math.cos((a * Math.PI) / 180) * 640)} ${T(-Math.sin((a * Math.PI) / 180) * 420)}" stroke="${k % 2 === 0 ? p.a : p.b}" stroke-width="${k % 3 === 0 ? 26 : 14}" stroke-linecap="round" opacity=".22"/>`
  }
  return `<g class="au-corona" transform="translate(800 -40)">${rays}<circle r="160" fill="url(#au-core)"/></g>`
}

// The land: a hazy far range, a ridge with snow on its peaks, a near one with pines, the cabin; the lake at the foot.
const BACK = 'M0 760L140 690L250 720L380 610L470 660L560 600L700 690L820 640L940 700L1060 620L1180 670L1290 590L1400 660L1500 630L1600 680V900H0Z'
const FAR = 'M0 820L90 760L170 790L260 700L330 735L420 650L500 720L590 690L680 760L760 720L860 780L960 700L1040 740L1130 660L1210 720L1300 680L1390 740L1470 700L1560 750L1600 730V900H0Z'
const NEAR_PTS: readonly (readonly [number, number])[] = [[0, 880], [120, 830], [230, 860], [340, 815], [470, 870], [600, 850], [760, 890], [900, 872], [1040, 890], [1180, 850], [1300, 868], [1420, 820], [1530, 850], [1600, 830]]
const NEAR = `M${NEAR_PTS.map(([x, y]) => `${x} ${y}`).join('L')}V915H0Z`
const nearY = (x: number): number => {
  for (let k = 1; k < NEAR_PTS.length; k++) {
    const [x0, y0] = NEAR_PTS[k - 1] ?? [0, 830]
    const [x1, y1] = NEAR_PTS[k] ?? [1600, 830]
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
  }
  return 830
}
const CABIN_X = 560
const pines = (fill: string): string => {
  const pick = random(19)
  let out = ''
  const place = (from: number, to: number, big: number) => {
    for (let x = from; x < to; x += 12 + pick() * 20) {
      if (Math.abs(x - CABIN_X) < 70) continue
      const h = (30 + pick() * 46) * big
      const base = nearY(x) + 8 + pick() * 10
      out += `<path d="M${T(x)} ${T(base - h)}L${T(x + h * 0.22)} ${T(base - h * 0.55)}H${T(x + h * 0.12)}L${T(x + h * 0.3)} ${T(base - h * 0.2)}H${T(x + h * 0.06)}V${T(base)}H${T(x - h * 0.06)}V${T(base - h * 0.2)}H${T(x - h * 0.3)}L${T(x - h * 0.12)} ${T(base - h * 0.55)}H${T(x - h * 0.22)}Z" fill="${fill}"/>`
    }
  }
  place(0, 760, 1)
  place(1080, 1600, 1.1)
  return out
}
const cabin = (waiting: boolean, now: number): string => {
  // drawn about its own door-step, then set on the ridge a little larger
  let smoke = ''
  for (let k = 0; k < 3; k++) smoke += `<circle class="au-smoke" cx="46" cy="-70" r="${7 + k * 2}" fill="#c9cdd8" style="animation-delay:${into(now, 9, k * 3)}"/>`
  return `<g transform="translate(${CABIN_X} ${T(nearY(CABIN_X) + 6)}) scale(1.35)">${smoke}<rect x="40" y="-72" width="10" height="22" fill="#0a0a10"/>` +
    '<path d="M-44 -30L0 -66L54 -30Z" fill="#0a0a12"/><path d="M-44 -30L0 -66L54 -30" stroke="#d8e2ee" stroke-width="3" fill="none" opacity=".55"/>' +
    '<rect x="-36" y="-31" width="82" height="34" fill="#0b0b14"/>' +
    '<rect x="-22" y="-22" width="16" height="13" fill="#ffc77a"/><rect x="-15" y="-22" width="2" height="13" fill="#5a3a1c"/>' +
    '<rect x="18" y="-24" width="13" height="27" fill="#141420"/>' +
    '<circle cx="-14" cy="-15" r="30" fill="url(#au-window)"/>' +
    (waiting ? '<circle cx="38" cy="-27" r="2.6" fill="#fff1c8"/><circle cx="38" cy="-27" r="26" fill="url(#au-window)"/>' : '') +
    '</g>'
}
const lake = (p: AuroraPaint): string =>
  // still water: dark, the lights laid on it upside down and squeezed, a glint of the cabin window, long ripples of sheen
  `<rect y="905" width="${W}" height="95" fill="${p.ground}"/>` +
  `<g clip-path="url(#au-lake)" opacity=".38"><use href="#au-lightset" transform="translate(0 1030) scale(1 -.26)" filter="url(#au-soft)"/></g>` +
  `<rect y="905" width="${W}" height="95" fill="url(#au-mirror)"/>` +
  `<rect x="${CABIN_X - 30}" y="912" width="22" height="40" fill="url(#au-glint)"/>` +
  `<path d="M60 940H420M700 955H1080M1220 932H1540M180 972H560M880 985H1300" stroke="${p.snow}" stroke-width="1.4" opacity=".16"/>` +
  `<rect y="903" width="${W}" height="3" fill="${p.snow}" opacity=".25"/>`

const STYLE = (quick: number) => '<style>' +
  `.au-sway{animation-name:au-sway;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;transform-origin:50% 0}` +
  '.au-flip{animation-direction:alternate-reverse}' +
  '@keyframes au-sway{from{transform:translateX(-60px) skewX(-6deg) scaleY(.95)}to{transform:translateX(60px) skewX(6deg) scaleY(1.06)}}' +
  '.au-shim{animation-name:au-shim;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}' +
  '@keyframes au-shim{from{opacity:.45}to{opacity:1}}' +
  '.au-tw{animation:au-tw 5s ease-in-out infinite alternate}@keyframes au-tw{from{opacity:.2}to{opacity:1}}' +
  '.au-meteor{animation-name:au-meteor;animation-timing-function:linear;animation-iteration-count:infinite;opacity:0}' +
  '@keyframes au-meteor{0%{transform:translateX(0);opacity:0}2%{opacity:1}12%{transform:translateX(420px);opacity:0}100%{transform:translateX(420px);opacity:0}}' +
  '.au-smoke{animation:au-smoke 9s ease-out infinite;opacity:0;transform-box:fill-box;transform-origin:center}@keyframes au-smoke{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.35}100%{transform:translate(30px,-90px) scale(2.4);opacity:0}}' +
  '.au-corona{animation:au-corona 1.6s ease-in-out infinite alternate}@keyframes au-corona{from{opacity:.55}to{opacity:1}}' +
  '.au-waver{animation:au-waver 2.2s ease-in-out infinite alternate}@keyframes au-waver{from{opacity:.25}to{opacity:.5}}' +
  `.au-lights{transition:opacity 2s}` +
  '@media (prefers-reduced-motion: reduce){*{animation:none!important}}' +
  `/* ${quick} */</style>`

export function auroraScene(mood: AuroraMood): { svg: string; alt: string } {
  const p = AURORA_PAINTS[mood.color]
  const { now } = mood
  const isParty = mood.party > 0 && now - mood.party < 9000
  const quick = mood.busy || isParty ? 0.5 : 1
  const glow = mood.trouble ? 0.4 : mood.busy || isParty ? 1 : 0.78
  const ray = (id: string, c: string) =>
    `<linearGradient id="au-ray-${id}" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".55" stop-color="${c}" stop-opacity=".14"/><stop offset=".84" stop-color="${c}" stop-opacity=".46"/><stop offset=".93" stop-color="${c}" stop-opacity=".7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="au-hem-${id}"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".15" stop-color="#fff" stop-opacity=".8"/><stop offset=".5" stop-color="${c}"/><stop offset=".85" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`
  const defs = '<defs>' +
    `<linearGradient id="au-sky" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset=".62" stop-color="${p.sky1}"/><stop offset=".9" stop-color="${p.horizon}"/></linearGradient>` +
    ray('a', p.a) + ray('b', p.b) +
    `<radialGradient id="au-milky"><stop offset="0" stop-color="#dfe6ff" stop-opacity=".09"/><stop offset="1" stop-color="#dfe6ff" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="au-haze"><stop offset="0" stop-color="${p.a}" stop-opacity=".16"/><stop offset="1" stop-color="${p.a}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="au-haze-b"><stop offset="0" stop-color="${p.b}" stop-opacity=".14"/><stop offset="1" stop-color="${p.b}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="au-mirror" x2="0" y2="1"><stop offset="0" stop-color="${p.a}" stop-opacity="${T(0.22 * glow)}"/><stop offset=".5" stop-color="${p.b}" stop-opacity="${T(0.1 * glow)}"/><stop offset="1" stop-color="${p.b}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="au-far" x2="0" y2="1"><stop offset="0" stop-color="${p.horizon}"/><stop offset="1" stop-color="${p.ground}"/></linearGradient>` +
    '<linearGradient id="au-trail" x1="1" x2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="au-window"><stop offset="0" stop-color="#ffc77a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc77a" stop-opacity="0"/></radialGradient>' +
    `<radialGradient id="au-core"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="${p.a}" stop-opacity=".25"/><stop offset="1" stop-color="${p.a}" stop-opacity="0"/></radialGradient>` +
    '<radialGradient id="au-calm" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".6" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '<filter id="au-soft" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>' +
    `<clipPath id="au-lake"><rect y="906" width="${W}" height="94"/></clipPath>` +
    `<linearGradient id="au-snow" gradientUnits="userSpaceOnUse" x1="0" y1="590" x2="0" y2="740"><stop offset="0" stop-color="${p.snow}" stop-opacity=".75"/><stop offset=".45" stop-color="${p.snow}" stop-opacity=".25"/><stop offset=".7" stop-color="${p.snow}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="au-snow-far" gradientUnits="userSpaceOnUse" x1="0" y1="650" x2="0" y2="800"><stop offset="0" stop-color="${p.snow}" stop-opacity=".75"/><stop offset=".45" stop-color="${p.snow}" stop-opacity=".25"/><stop offset=".7" stop-color="${p.snow}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="au-back" x2="0" y2="1"><stop offset="0" stop-color="${p.horizon}" stop-opacity=".7"/><stop offset="1" stop-color="${p.sky1}" stop-opacity=".9"/></linearGradient>` +
    '<linearGradient id="au-glint" x2="0" y2="1"><stop offset="0" stop-color="#ffc77a" stop-opacity=".5"/><stop offset="1" stop-color="#ffc77a" stop-opacity="0"/></linearGradient>' +
    '</defs>'
  const lights = CURTAINS.map(c => curtain(c, now, quick)).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">` +
    STYLE(quick) + defs +
    `<rect width="${W}" height="${H}" fill="url(#au-sky)"/>` + stars(now) +
    `<ellipse cx="260" cy="120" rx="560" ry="280" fill="url(#au-haze)"/><ellipse cx="1380" cy="90" rx="520" ry="260" fill="url(#au-haze-b)"/>` +
    `<g class="au-lights${mood.trouble ? ' au-waver' : ''}" opacity="${glow}"><g id="au-lightset">${lights}</g></g>` +
    (isParty ? corona(p) : '') +
    (mood.waiting || isParty ? meteors(now, isParty) : '') +
    `<path d="${BACK}" fill="url(#au-back)"/><path d="${BACK}" fill="url(#au-snow)" opacity=".5"/>` +
    `<path d="${FAR}" fill="url(#au-far)"/><path d="${FAR}" fill="url(#au-snow-far)" opacity=".7"/><path d="${FAR}" fill="none" stroke="${p.snow}" stroke-width="1.5" opacity=".2"/>` +
    `<path d="${NEAR}" fill="${p.ground}"/>` + pines(p.ground) + cabin(mood.waiting, now) +
    lake(p) +
    `<rect width="${W}" height="${H}" fill="url(#au-calm)"/>` +
    '</svg>'
  const doing = [
    mood.busy ? 'the lights brighter and swaying faster' : '',
    mood.waiting ? 'shooting stars crossing and the porch light on' : '',
    mood.trouble ? 'the lights fading low' : '',
    isParty ? 'a corona bursting overhead' : '',
  ].filter(Boolean).join(', ')
  return {
    svg,
    alt: `Northern lights in ${mood.color === 'original' ? 'green and violet' : mood.color} over a starry sky, mountains with pines, a cabin with a lit window, and a still lake${doing === '' ? '' : `; ${doing}`}`,
  }
}

// ---- The Original style, 'soft' in code: subtle, blurred, soft colour that keeps the interface clear ----
// Theme Examples' own Aurora, ported (Apache-2.0; changed: the colours come from the paint, the moods and their
// animation offsets are ours): wide soft ellipses of light swaying across the top of an almost black sky, a hint of
// it down the far edges, and a low ridge along the very bottom. Nothing sharp, no filters; the middle stays calm.
// The moods are gentle: the ribbons sway quicker and glow a little brighter while Claude works, dim while a tool
// fails, and bloom for a win; a single faint star falls now and then while the next word is yours.
export type AuroraStyle = 'soft' | 'scenic'
export const isAuroraStyle = (v: unknown): v is AuroraStyle => v === 'soft' || v === 'scenic'
// Each colour's two softer companions for the haze in the corners (the original's #3affc0 and #7a5cff), and the glass.
export const AURORA_SOFT: Readonly<Record<AuroraColor, { glow: string; dusk: string; tint: string; boost?: number }>> = {
  original: { glow: '#3affc0', dusk: '#7a5cff', tint: '#14123a' },
  pink: { glow: '#ff70b8', dusk: '#ff8ccf', tint: '#4a2040', boost: 1.4 },
  violet: { glow: '#8f5cff', dusk: '#ff5cc8', tint: '#1e1240' },
  cyan: { glow: '#2ad4ff', dusk: '#5c7aff', tint: '#0c1e3a' },
  amber: { glow: '#ffb02a', dusk: '#ff4f3a', tint: '#2a1a0c' },
  green: { glow: '#3aff6a', dusk: '#a8ff3a', tint: '#0c2418' },
}
// Original + Pink is Barbie pink: a hot pink sky, pale pink and magenta ribbons, a deep pink
// ridge; the app goes light with it, as the Pâtisserie does, so the words stay dark on pale.
export const AURORA_BALLET = { sky0: '#f59cc9', sky1: '#ec74b4', ground: '#c42f7c', a: '#ffd6ec', b: '#ff2f92', glow: '#ffc2e2', dusk: '#ff4fa6', calm: '#ffffff' } as const
export const isBallet = (color: AuroraColor, style: AuroraStyle): boolean => color === 'pink' && style === 'soft'
const softGrad = (id: string, color: string, peak: number): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${T(peak)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

export function auroraSoft(mood: AuroraMood): { svg: string; alt: string } {
  const ballet = mood.color === 'pink'
  const p = ballet ? { ...AURORA_PAINTS.pink, ...AURORA_BALLET } : AURORA_PAINTS[mood.color]
  const s = ballet ? { ...AURORA_SOFT.pink, glow: AURORA_BALLET.glow, dusk: AURORA_BALLET.dusk } : AURORA_SOFT[mood.color]
  const { now } = mood
  const isParty = mood.party > 0 && now - mood.party < 9000
  const quick = mood.busy || isParty ? 0.55 : 1
  const lift = (s.boost ?? 1) * (mood.trouble ? 0.55 : isParty ? 1.5 : mood.busy ? 1.22 : 1)
  const wave = 44 * quick
  const style = '<style>' +
    `.as-ribbon{transform-origin:50% 0;animation:as-wave ${T(wave)}s ease-in-out infinite alternate;animation-delay:${into(now, wave * 2)}}` +
    `.as-ribbon.as-b{animation-duration:${T(63 * quick)}s;animation-direction:alternate-reverse;animation-delay:${into(now, 126 * quick, 7)}}` +
    `.as-ribbon.as-c{transform-origin:50% 50%;animation-duration:${T(90 * quick)}s;animation-delay:${into(now, 180 * quick, 13)}}` +
    `.as-haze{animation:as-breathe ${T(30 * quick)}s ease-in-out infinite alternate;animation-delay:${into(now, 60 * quick)}}` +
    '@keyframes as-wave{from{transform:translateX(-70px) skewX(-7deg) scaleY(.94)}to{transform:translateX(70px) skewX(7deg) scaleY(1.08)}}' +
    '@keyframes as-breathe{from{opacity:.55}to{opacity:1}}' +
    '.as-bloom{animation:as-bloom 1.8s ease-in-out infinite alternate}@keyframes as-bloom{from{opacity:.5}to{opacity:1}}' +
    (mood.trouble ? '.as-dim{animation:as-dim 2.4s ease-in-out infinite alternate}@keyframes as-dim{from{opacity:.7}to{opacity:1}}' : '') +
    '.as-fall{animation:as-fall 14s linear infinite;opacity:0}@keyframes as-fall{0%{transform:translate(0,0);opacity:0}2%{opacity:.7}10%{transform:translate(300px,110px);opacity:0}100%{opacity:0}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = '<defs>' +
    `<linearGradient id="as-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset=".55" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.ground}"/></linearGradient>` +
    softGrad('as-a', p.a, 0.3 * lift) + softGrad('as-b', p.b, 0.26 * lift) + softGrad('as-glow', s.glow, 0.2 * lift) + softGrad('as-dusk', s.dusk, 0.18 * lift) +
    softGrad('as-bloomg', p.a, 0.6) +
    '<linearGradient id="as-trail" x1="1" x2="0"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    `<radialGradient id="as-calm" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="${ballet ? '#fff' : '#000'}" stop-opacity="${ballet ? '.18' : '.12'}"/><stop offset=".6" stop-color="${ballet ? '#fff' : '#000'}" stop-opacity="${ballet ? '.07' : '.05'}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
    '</defs>'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">${style}${defs}` +
    `<rect width="${W}" height="${H}" fill="url(#as-night)"/>` +
    `<g${mood.trouble ? ' class="as-dim"' : ''}>` +
    '<ellipse class="as-haze" cx="260" cy="80" rx="520" ry="260" fill="url(#as-glow)"/>' +
    `<ellipse class="as-haze" cx="1400" cy="60" rx="480" ry="240" fill="url(#as-dusk)" style="animation-delay:${into(now, 60 * quick, 12)}"/>` +
    '<g class="as-ribbon"><ellipse cx="-40" cy="230" rx="330" ry="150" fill="url(#as-a)"/><ellipse cx="260" cy="170" rx="360" ry="170" fill="url(#as-a)"/><ellipse cx="600" cy="230" rx="340" ry="140" fill="url(#as-a)"/><ellipse cx="930" cy="160" rx="360" ry="150" fill="url(#as-a)"/><ellipse cx="1270" cy="110" rx="340" ry="140" fill="url(#as-a)"/><ellipse cx="1600" cy="170" rx="330" ry="150" fill="url(#as-a)"/></g>' +
    '<g class="as-ribbon as-b"><ellipse cx="80" cy="110" rx="340" ry="130" fill="url(#as-b)"/><ellipse cx="460" cy="80" rx="360" ry="140" fill="url(#as-b)"/><ellipse cx="860" cy="290" rx="330" ry="120" fill="url(#as-b)"/><ellipse cx="1220" cy="270" rx="350" ry="130" fill="url(#as-b)"/><ellipse cx="1560" cy="80" rx="340" ry="140" fill="url(#as-b)"/></g>' +
    '<g class="as-ribbon as-c"><ellipse cx="90" cy="430" rx="300" ry="260" fill="url(#as-a)"/><ellipse cx="150" cy="700" rx="260" ry="220" fill="url(#as-b)"/><ellipse cx="1510" cy="460" rx="300" ry="270" fill="url(#as-b)"/><ellipse cx="1470" cy="720" rx="260" ry="220" fill="url(#as-a)"/><ellipse cx="800" cy="330" rx="520" ry="150" fill="url(#as-a)" opacity=".5"/></g>' +
    '</g>' +
    (isParty ? '<ellipse class="as-bloom" cx="800" cy="60" rx="900" ry="420" fill="url(#as-bloomg)"/><ellipse class="as-bloom" cx="160" cy="900" rx="420" ry="300" fill="url(#as-bloomg)" style="animation-delay:-.9s"/><ellipse class="as-bloom" cx="1440" cy="900" rx="420" ry="300" fill="url(#as-bloomg)" style="animation-delay:-.4s"/>' : '') +
    (mood.waiting ? `<g transform="translate(240 70)"><g class="as-fall" style="animation-delay:${into(now, 14)}"><path d="M0 0L-110 -40" stroke="url(#as-trail)" stroke-width="1.6" stroke-linecap="round"/></g></g>` : '') +
    `<path d="M0 1000 L0 930 L180 880 L330 925 L520 868 L700 930 L900 892 L1080 938 L1260 876 L1430 926 L1600 884 L1600 1000Z" fill="${p.ground}"/>` +
    `<rect width="${W}" height="${H}" fill="url(#as-calm)"/></svg>`
  const doing = [mood.busy ? 'swaying a little quicker' : '', mood.waiting ? 'a faint star falling now and then' : '', mood.trouble ? 'dimmed' : '', isParty ? 'blooming for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `Soft ribbons of northern light${mood.color === 'original' ? '' : ` in ${mood.color}`} swaying over ${ballet ? 'a hot pink sky and a deep pink ridge' : 'a dark ridge'}${doing === '' ? '' : `, ${doing}`}` }
}
