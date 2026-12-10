// Ember, in two styles (the Original and our own Remix), each in
// six colours, sharing Aurora's colour names (Classic is the original's own orange).
//
// Original ('soft' in code): the Ember of Anthropic's Theme Examples (Apache-2.0), ported. Changed: the colours come from
// the paint, the moods and their animation offsets are ours. Near-black, a warm glow pooled in the two bottom corners,
// a handful of large soft embers drifting up beside the conversation; nothing bright crosses the middle. In pink it is
// Barbie pink and light, as Aurora's is.
//
// Remix ('scenic' in code): ours. A stone fireplace in the bottom-left corner, its fire crackling on a grate, candles on
// the mantel; a log pile, a rug and a sleeping cat in the right corner; the room lit by the fire, embers rising.
//
// Both answer the session (the Deck's session values):
// - busy (Claude at work): the fire roars and the embers come quicker;
// - waiting (the next word is yours): the cat wakes and looks round, the kettle on the hearth steams (Original: a glow
//   breathes along the floor);
// - trouble (a tool failing): the fire sinks to coals and smokes;
// - party (a win): sparks burst up out of the fire.
import type { AuroraColor, AuroraStyle } from './aurora'

export type EmberPaint = { fire: string; coal: string; mote: string; sky0: string; sky1: string; sky2: string; tint: string }
export const EMBER_PAINTS: Readonly<Record<AuroraColor, EmberPaint>> = {
  original: { fire: '#ff7a2a', coal: '#ff3d1a', mote: '#ffc27a', sky0: '#0d0709', sky1: '#1c0b0e', sky2: '#3a1210', tint: '#2a0d12' },
  pink: { fire: '#ff5fa8', coal: '#e0207e', mote: '#ffc8e2', sky0: '#12060d', sky1: '#220b18', sky2: '#4a1430', tint: '#2a0d1e' },
  violet: { fire: '#b06aff', coal: '#7a3dff', mote: '#e2c8ff', sky0: '#0b0712', sky1: '#160b22', sky2: '#2a1240', tint: '#1a0d2a' },
  cyan: { fire: '#2ad4ff', coal: '#1a7aff', mote: '#c8f4ff', sky0: '#05090d', sky1: '#0a1520', sky2: '#0f2a3a', tint: '#0d1a2a' },
  amber: { fire: '#ffb02a', coal: '#ff7a1a', mote: '#ffe0a0', sky0: '#0d0a05', sky1: '#1c140a', sky2: '#3a2410', tint: '#2a1a0d' },
  green: { fire: '#3aff6a', coal: '#1ac43d', mote: '#c8ffd2', sky0: '#050d07', sky1: '#0b1c0e', sky2: '#123a1a', tint: '#0d2a14' },
}
// Original + Pink: Barbie pink, light (the app goes light with it).
export const EMBER_BARBIE: EmberPaint = { fire: '#ff2f92', coal: '#d0127a', mote: '#fff2f8', sky0: '#f7a6cf', sky1: '#ef86bf', sky2: '#e0559e', tint: '#f7a8d0' }
export const emberIsLight = (color: AuroraColor, style: AuroraStyle): boolean => color === 'pink' && style === 'soft'

export type EmberMood = { color: AuroraColor; busy: boolean; waiting: boolean; trouble: boolean; party: number; now: number }

const W = 1600
const H = 1000
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${(((((now / 1000) + shift) % period) + period) % period).toFixed(2)}s`
const soft = (id: string, color: string, peak: number): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${T(Math.min(1, peak))}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
const STILL = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}'
const partyOn = (m: EmberMood): boolean => m.party > 0 && m.now - m.party < 9000

// Sparks bursting up for a win: many small motes flung out of a point, each fading as it flies.
const burst = (x: number, y: number, n: number, reach: number, fill: string, now: number, id: string): string => {
  const pick = random(4242)
  let out = ''
  for (let k = 0; k < n; k++) {
    const a = (-90 + (pick() - 0.5) * 150) * (Math.PI / 180)
    const d = reach * (0.45 + pick() * 0.6)
    const dur = 1.4 + pick() * 1.4
    out += `<circle class="${id}" cx="${x}" cy="${y}" r="${T(3 + pick() * 6)}" fill="${fill}" style="--dx:${T(Math.cos(a) * d)}px;--dy:${T(Math.sin(a) * d)}px;animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 3)}"/>`
  }
  return out
}
const BURST_CSS = (id: string) => `.${id}{animation-name:${id};animation-timing-function:cubic-bezier(.2,.7,.4,1);animation-iteration-count:infinite;opacity:0}@keyframes ${id}{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}`

// ---- Original ----
export function emberSoft(mood: EmberMood): { svg: string; alt: string } {
  const light = mood.color === 'pink'
  const p = light ? EMBER_BARBIE : EMBER_PAINTS[mood.color]
  const { now } = mood
  const isParty = partyOn(mood)
  const quick = mood.busy || isParty ? 0.55 : 1
  const lift = mood.trouble ? 0.5 : isParty ? 1.45 : mood.busy ? 1.2 : 1
  const rise = 34 * quick
  const style = '<style>' +
    `.es-pulse{animation:es-pulse ${T(9 * quick)}s ease-in-out infinite alternate;animation-delay:${into(now, 18 * quick)}}` +
    `.es-pulse.es-b{animation-duration:${T(13 * quick)}s;animation-direction:alternate-reverse;animation-delay:${into(now, 26 * quick, 5)}}` +
    `.es-mote{animation:es-lift ${T(rise)}s linear infinite}` +
    '@keyframes es-pulse{from{opacity:.6;transform:scale(.97)}to{opacity:1;transform:scale(1.04)}}' +
    '@keyframes es-lift{from{transform:translate(0,0);opacity:0}10%{opacity:.9}70%{opacity:.5}to{transform:translate(60px,-1100px);opacity:0}}' +
    '.es-floor{animation:es-floor 6s ease-in-out infinite alternate}@keyframes es-floor{from{opacity:.2}to{opacity:.6}}' +
    (mood.trouble ? '.es-dim{animation:es-dim 2.6s ease-in-out infinite alternate}@keyframes es-dim{from{opacity:.55}to{opacity:.85}}' : '') +
    BURST_CSS('es-spark') + STILL + '</style>'
  const defs = '<defs>' +
    `<linearGradient id="es-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset=".6" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient>` +
    soft('es-fire', p.fire, 0.5 * lift) + soft('es-coal', p.coal, 0.34 * lift) + soft('es-mote', p.mote, 0.75) + soft('es-dim', p.mote, 0.22) +
    soft('es-flash', p.mote, 0.5) +
    `<radialGradient id="es-calm" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="${light ? '#fff' : '#000'}" stop-opacity="${light ? '.16' : '.12'}"/><stop offset=".6" stop-color="${light ? '#fff' : '#000'}" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
    '</defs>'
  const motes: readonly (readonly [number, number, number, string, number])[] = [[470, 1040, 14, 'es-mote', 3], [560, 1060, 10, 'es-mote', 17], [1380, 1050, 18, 'es-mote', 9], [1500, 1040, 12, 'es-mote', 25], [1250, 1070, 9, 'es-mote', 30], [120, 1080, 18, 'es-dim', 22]]
  const extra: readonly (readonly [number, number, number, string, number])[] = mood.busy || isParty ? [[330, 1050, 11, 'es-mote', 12], [1120, 1060, 13, 'es-mote', 4], [1420, 1080, 8, 'es-mote', 20]] : []
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">${style}${defs}` +
    `<rect width="${W}" height="${H}" fill="url(#es-dusk)"/>` +
    `<g${mood.trouble ? ' class="es-dim"' : ''}>` +
    `<ellipse class="es-pulse es-b" cx="1380" cy="40" rx="620" ry="300" fill="url(#es-coal)" opacity=".28"/>` +
    '<g style="transform-origin:120px 1000px" class="es-pulse"><ellipse cx="120" cy="1010" rx="640" ry="520" fill="url(#es-fire)"/></g>' +
    '<g style="transform-origin:1500px 1000px" class="es-pulse es-b"><ellipse cx="1500" cy="1020" rx="680" ry="560" fill="url(#es-coal)"/></g>' +
    '<ellipse cx="800" cy="1060" rx="900" ry="160" fill="url(#es-coal)" opacity=".5"/>' +
    (mood.waiting ? '<ellipse class="es-floor" cx="800" cy="1000" rx="760" ry="90" fill="url(#es-fire)"/>' : '') +
    [...motes, ...extra].map(([x, y, r, f, d]) => `<circle class="es-mote" cx="${x}" cy="${y}" r="${r}" fill="url(#${f})" style="animation-delay:${into(now, rise, d)}"/>`).join('') +
    '</g>' +
    (isParty ? '<ellipse class="es-pulse" cx="800" cy="1000" rx="900" ry="380" fill="url(#es-flash)"/>' + burst(160, 980, 26, 620, p.mote, now, 'es-spark') + burst(1460, 980, 26, 620, p.mote, now, 'es-spark') : '') +
    `<rect width="${W}" height="${H}" fill="url(#es-calm)"/></svg>`
  const doing = [mood.busy ? 'the glow pulsing quicker' : '', mood.waiting ? 'a glow breathing along the floor' : '', mood.trouble ? 'the glow sunk low' : '', isParty ? 'sparks bursting up for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `${light ? 'Hot pink' : 'Near-black'} with a ${mood.color === 'original' ? 'warm' : mood.color} glow in the bottom corners and soft embers drifting up${doing === '' ? '' : `, ${doing}`}` }
}

// ---- Remix: the hearth ----
const stones = (x0: number, y0: number, x1: number, y1: number, seed: number, fill: string, edge: string): string => {
  const pick = random(seed)
  let out = ''
  for (let y = y0, row = 0; y < y1; row += 1) {
    const h = 34 + pick() * 14
    for (let x = x0 - (row % 2) * 30; x < x1; ) {
      const w = 54 + pick() * 40
      const l = Math.max(x, x0)
      const r = Math.min(x + w, x1)
      if (r - l > 12 && Math.min(h, y1 - y) > 10) out += `<rect x="${T(l + 2)}" y="${T(y + 2)}" width="${T(r - l - 4)}" height="${T(Math.min(h, y1 - y) - 4)}" rx="7" fill="${fill}" stroke="${edge}" stroke-width="1.5" opacity="${T(0.82 + pick() * 0.18)}"/>`
      x += w
    }
    y += h
  }
  return out
}
// The window on the right wall: a snowy night, a moon, pines on a far hill, snow falling past the glass.
const glazing = (now: number): string => {
  const x = 1060
  const y = 170
  const w = 320
  const h = 360
  const pick = random(53)
  let snow = ''
  for (let k = 0; k < 26; k++) {
    const dur = 7 + pick() * 6
    snow += `<circle class="eh-snow" cx="${T(x + pick() * w)}" cy="${y - 10}" r="${T(1.2 + pick() * 1.8)}" fill="#fff" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 10)}"/>`
  }
  let pines = ''
  for (let px = x; px < x + w; px += 18 + pick() * 14) {
    const ph = 30 + pick() * 40
    pines += `<path d="M${T(px)} ${T(y + h - 40 - ph)}L${T(px + ph * 0.28)} ${y + h - 40}H${T(px - ph * 0.28)}Z" fill="#0a1022"/>`
  }
  return `<clipPath id="eh-pane"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>` +
    `<g clip-path="url(#eh-pane)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#eh-night)"/>` +
    `<circle cx="${x + 230}" cy="${y + 80}" r="26" fill="#f2f0e6"/><circle cx="${x + 230}" cy="${y + 80}" r="60" fill="#f2f0e6" opacity=".08"/>` +
    `<path d="M${x} ${y + h - 50}Q${x + 120} ${y + h - 90} ${x + w} ${y + h - 60}V${y + h}H${x}Z" fill="#d8e2f0"/>${pines}${snow}` +
    `<g filter="url(#eh-frost)" fill="#e8f0fa" opacity=".45"><path d="M${x} ${y + h}V${y + h - 60}Q${x + 30} ${y + h - 20} ${x + 80} ${y + h}Z"/><path d="M${x + w} ${y + h}V${y + h - 50}Q${x + w - 30} ${y + h - 14} ${x + w - 90} ${y + h}Z"/><path d="M${x} ${y}V${y + 40}Q${x + 24} ${y + 10} ${x + 60} ${y}Z"/></g></g>` +
    `<path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" stroke="#3a2418" stroke-width="10"/>` +
    `<rect x="${x - 8}" y="${y - 8}" width="${w + 16}" height="${h + 16}" fill="none" stroke="#4a2e1c" stroke-width="16"/>` +
    `<rect x="${x - 26}" y="${y + h + 6}" width="${w + 52}" height="18" rx="3" fill="#5a3a24"/>`
}
// A flame: a teardrop from its foot, leaning a little, flickering by its own clock.
const flame = (x: number, foot: number, w: number, h: number, fill: string, cls: string, dur: number, now: number, shift: number): string =>
  `<path class="${cls}" d="M${T(x - w / 2)} ${T(foot)}C${T(x - w / 2)} ${T(foot - h * 0.45)} ${T(x - w * 0.15)} ${T(foot - h * 0.6)} ${T(x + w * 0.05)} ${T(foot - h)}C${T(x + w * 0.15)} ${T(foot - h * 0.62)} ${T(x + w / 2)} ${T(foot - h * 0.42)} ${T(x + w / 2)} ${T(foot)}Z" fill="${fill}" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, shift)}"/>`
const CAT_ASLEEP = '<path d="M-70 0C-74 -30 -40 -52 0 -50C40 -48 72 -30 70 -4C68 8 -66 10 -70 0Z" fill="#0a0708"/>' +
  '<path d="M52 -26C70 -30 84 -18 80 -4L62 -2Z" fill="#0a0708"/><path d="M60 -32L66 -46L72 -30ZM74 -30L82 -42L84 -26Z" fill="#0a0708"/>' +
  '<path d="M-68 -2C-96 -4 -104 -24 -88 -30" stroke="#0a0708" stroke-width="9" stroke-linecap="round" fill="none"/>'
const CAT_AWAKE = (eye: string) => '<path d="M-70 0C-74 -30 -40 -52 0 -50C40 -48 72 -30 70 -4C68 8 -66 10 -70 0Z" fill="#0a0708"/>' +
  '<circle cx="66" cy="-46" r="20" fill="#0a0708"/><path d="M50 -58L52 -80L66 -64ZM72 -64L86 -80L84 -58Z" fill="#0a0708"/>' +
  `<ellipse cx="60" cy="-48" rx="3.2" ry="4" fill="${eye}"/><ellipse cx="75" cy="-48" rx="3.2" ry="4" fill="${eye}"/>` +
  '<path d="M-68 -2C-96 -4 -110 -40 -92 -56" stroke="#0a0708" stroke-width="9" stroke-linecap="round" fill="none"/>'

export function emberScene(mood: EmberMood): { svg: string; alt: string } {
  const p = EMBER_PAINTS[mood.color]
  const { now } = mood
  const isParty = partyOn(mood)
  const roar = mood.busy || isParty
  const low = mood.trouble
  const quick = roar ? 0.55 : 1
  const fireScale = low ? 0.35 : roar ? 1.3 : 1
  const pick = random(77)
  // the flames, back row darker and taller, front row brighter
  let flames = ''
  const fx = 300
  const foot = 878
  for (let k = 0; k < 7; k++) {
    const x = fx - 120 + k * 40 + (pick() - 0.5) * 16
    const h = (110 + pick() * 90) * (k === 3 ? 1.25 : 1) * fireScale
    flames += flame(x, foot, 60 + pick() * 26, h, 'url(#eh-flame-back)', 'eh-flick', (0.7 + pick() * 0.6) * quick, now, pick() * 3)
  }
  for (let k = 0; k < 6; k++) {
    const x = fx - 100 + k * 40 + (pick() - 0.5) * 14
    const h = (70 + pick() * 60) * fireScale
    flames += flame(x, foot + 2, 44 + pick() * 18, h, 'url(#eh-flame)', 'eh-flick eh-b', (0.5 + pick() * 0.5) * quick, now, pick() * 3)
  }
  for (let k = 0; k < 4; k++) flames += flame(fx - 60 + k * 40, foot + 3, 26, (40 + pick() * 30) * fireScale, p.mote, 'eh-flick', (0.45 + pick() * 0.3) * quick, now, pick() * 3)
  // embers rising from the fire, up the chimney breast and out over the room
  let motes = ''
  const many = roar ? 16 : low ? 3 : 9
  for (let k = 0; k < many; k++) {
    const dur = (6 + pick() * 6) * quick
    motes += `<circle class="eh-rise" cx="${T(fx - 110 + pick() * 220)}" cy="${foot - 30}" r="${T(2 + pick() * 3.5)}" fill="${p.mote}" style="--dx:${T((pick() - 0.3) * 260)}px;animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 12)}"/>`
  }
  let smoke = ''
  if (low) for (let k = 0; k < 4; k++) smoke += `<circle class="eh-smoke" cx="${fx - 40 + k * 26}" cy="${foot - 20}" r="${18 + k * 4}" fill="#8c8890" opacity=".6" style="animation-delay:${into(now, 7, k * 1.7)}"/>`
  let steam = ''
  if (mood.waiting) for (let k = 0; k < 3; k++) steam += `<circle class="eh-steam" cx="642" cy="884" r="${8 + k * 2}" fill="#e8e6ea" style="animation-delay:${into(now, 4.5, k * 1.5)}"/>`
  let candles = ''
  for (const cx of [110, 160, 470]) candles += `<rect x="${cx - 7}" y="${cx === 160 ? 492 : 508}" width="14" height="${cx === 160 ? 56 : 40}" rx="2" fill="#efe4d0"/>` + flame(cx, cx === 160 ? 492 : 508, 9, 22, p.mote, 'eh-flick', 0.9, now, cx) + `<circle cx="${cx}" cy="${cx === 160 ? 478 : 494}" r="26" fill="url(#eh-candle)"/>`
  // the log pile in the right corner: ends of logs, rings and all
  let logs = ''
  const lp = random(31)
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 5 - row; k++) {
      const cx = 1300 + k * 52 + row * 26
      const cy = 948 - row * 46
      const r = 24 + lp() * 4
      logs += `<circle cx="${T(cx)}" cy="${cy}" r="${T(r)}" fill="#6b4a32" stroke="#2a1a10" stroke-width="3"/><circle cx="${T(cx)}" cy="${cy}" r="${T(r * 0.62)}" fill="none" stroke="#9a7452" stroke-width="2"/><circle cx="${T(cx)}" cy="${cy}" r="${T(r * 0.28)}" fill="#a88262"/>`
    }
  }
  const style = '<style>' +
    '.eh-flick{animation-name:eh-flick;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;transform-box:fill-box;transform-origin:50% 100%}' +
    '@keyframes eh-flick{0%{transform:scale(1,1) skewX(0)}50%{transform:scale(.9,1.12) skewX(-4deg)}100%{transform:scale(1.06,.9) skewX(5deg)}}' +
    '.eh-b{animation-direction:alternate-reverse}' +
    '.eh-rise{animation-name:eh-rise;animation-timing-function:ease-out;animation-iteration-count:infinite;opacity:0}@keyframes eh-rise{0%{transform:translate(0,0);opacity:0}8%{opacity:1}60%{opacity:.8}100%{transform:translate(var(--dx),-520px);opacity:0}}' +
    `.eh-glow{animation:eh-glow ${T(2.4 * quick)}s ease-in-out infinite alternate}@keyframes eh-glow{from{opacity:.75}to{opacity:1}}` +
    '.eh-smoke{animation:eh-smoke 7s ease-out infinite;opacity:0;transform-box:fill-box;transform-origin:center}@keyframes eh-smoke{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.3}100%{transform:translate(20px,-260px) scale(2.6);opacity:0}}' +
    '.eh-steam{animation:eh-steam 4.5s ease-out infinite;opacity:0;transform-box:fill-box;transform-origin:center}@keyframes eh-steam{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.45}100%{transform:translate(-14px,-80px) scale(2.2);opacity:0}}' +
    '.eh-snow{animation-name:eh-snow;animation-timing-function:linear;animation-iteration-count:infinite}@keyframes eh-snow{from{transform:translate(0,0)}to{transform:translate(30px,380px)}}' +
    '.eh-tail{animation:eh-tail 5s ease-in-out infinite alternate;transform-origin:-68px -2px}@keyframes eh-tail{from{transform:rotate(0)}to{transform:rotate(-8deg)}}' +
    BURST_CSS('eh-spark') + STILL + '</style>'
  const defs = '<defs>' +
    `<linearGradient id="eh-wall" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset=".7" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient>` +
    `<linearGradient id="eh-flame" x2="0" y2="1"><stop offset="0" stop-color="${p.mote}"/><stop offset=".55" stop-color="${p.fire}"/><stop offset="1" stop-color="${p.coal}"/></linearGradient>` +
    `<linearGradient id="eh-flame-back" x2="0" y2="1"><stop offset="0" stop-color="${p.fire}" stop-opacity=".2"/><stop offset=".5" stop-color="${p.coal}" stop-opacity=".85"/><stop offset="1" stop-color="${p.coal}"/></linearGradient>` +
    soft('eh-room', p.fire, (low ? 0.16 : roar ? 0.42 : 0.3)) + soft('eh-coals', p.coal, 0.9) + soft('eh-candle', p.mote, 0.32) + soft('eh-flash', p.mote, 0.45) +
    '<filter id="eh-soft" x="-20%" y="-30%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>' +
    '<filter id="eh-frost"><feGaussianBlur stdDeviation="2"/></filter>' +
    `<linearGradient id="eh-night" x2="0" y2="1"><stop offset="0" stop-color="#0c1430"/><stop offset="1" stop-color="#1c2a48"/></linearGradient>` +
    '<linearGradient id="eh-boards" x2="0" y2="1"><stop offset="0" stop-color="#2a1a12"/><stop offset="1" stop-color="#120a07"/></linearGradient>' +
    '<linearGradient id="eh-mantel" x2="0" y2="1"><stop offset="0" stop-color="#5a3c28"/><stop offset="1" stop-color="#2e1c12"/></linearGradient>' +
    '<radialGradient id="eh-calm" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".6" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '</defs>'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMax slice">${style}${defs}` +
    `<rect width="${W}" height="${H}" fill="url(#eh-wall)"/>` +
    // the floorboards and the rug
    `<rect y="930" width="${W}" height="70" fill="url(#eh-boards)"/><path d="M0 960H${W}M0 985H${W}" stroke="#0a0604" stroke-width="2"/>` +
    '<ellipse cx="1180" cy="958" rx="250" ry="30" fill="#5a1c22"/><ellipse cx="1180" cy="958" rx="226" ry="22" fill="none" stroke="#c49a5a" stroke-width="3" stroke-dasharray="10 8" opacity=".6"/>' +
    // the room lit by the fire
    `<ellipse class="eh-glow" cx="300" cy="860" rx="900" ry="520" fill="url(#eh-room)"/>` +
    // the chimney breast and the fireplace: stone surround, the dark opening with its arch, the hearth stone
    `<rect x="20" y="0" width="560" height="560" fill="#140e0c"/>` + `<g opacity=".5">${stones(40, 0, 560, 548, 9, '#2e2420', '#140e0c')}</g>` +
    // the window on the right wall: a snowy night outside, frost in the corners, a sill
    glazing(now) +
    stones(40, 566, 560, 930, 5, '#4a3c36', '#241a16') +
    '<path d="M110 930V700Q110 630 300 630Q490 630 490 700V930Z" fill="#070404"/>' +
    `<ellipse cx="300" cy="890" rx="190" ry="40" fill="url(#eh-coals)" opacity="${low ? 0.9 : 0.7}"/>` +
    // the grate and the logs on it
    '<path d="M150 896H450M170 896V870M210 896V866M250 896V864M290 896V862M330 896V864M370 896V866M410 896V870" stroke="#1a1414" stroke-width="5" stroke-linecap="round"/>' +
    '<g transform="rotate(-6 300 880)"><rect x="180" y="866" width="240" height="24" rx="12" fill="#3a2418"/></g><g transform="rotate(7 300 876)"><rect x="196" y="860" width="210" height="22" rx="11" fill="#4a2e1c"/></g>' +
    `<g opacity="${low ? 0.55 : 1}" filter="url(#eh-soft)">${flames}</g>` +
    smoke +
    `<rect x="30" y="930" width="540" height="22" rx="4" fill="#3a2e2a"/>` +
    // the mantel and its candles
    '<rect x="10" y="548" width="580" height="22" rx="4" fill="url(#eh-mantel)"/><rect x="24" y="570" width="552" height="8" fill="#1a100a"/>' + candles +
    // the kettle on the hearth
    '<path d="M610 930C604 900 616 888 640 888C664 888 676 900 670 930Z" fill="#2a2a30"/><path d="M670 904L694 892" stroke="#2a2a30" stroke-width="7" stroke-linecap="round"/><path d="M622 890Q640 862 658 890" stroke="#2a2a30" stroke-width="4" fill="none"/>' +
    steam +
    // the log pile and the cat
    logs +
    `<g transform="translate(1110 952)">${mood.waiting ? CAT_AWAKE(p.mote) : `<g>${CAT_ASLEEP.replace('<path d="M-68 -2', '<path class="eh-tail" d="M-68 -2')}</g>`}</g>` +
    motes +
    (isParty ? '<ellipse class="eh-glow" cx="300" cy="820" rx="520" ry="320" fill="url(#eh-flash)"/>' + burst(300, 840, 40, 700, p.mote, now, 'eh-spark') : '') +
    `<rect width="${W}" height="${H}" fill="url(#eh-calm)"/></svg>`
  const doing = [roar ? 'the fire roaring' : '', mood.waiting ? 'the cat awake and the kettle steaming' : '', low ? 'the fire sunk to smoking coals' : '', isParty ? 'sparks bursting from the fire' : ''].filter(Boolean).join(', ')
  return { svg, alt: `A stone fireplace with a ${mood.color === 'original' ? '' : `${mood.color} `}fire crackling in the corner, candles on the mantel, a log pile and a cat on a rug${doing === '' ? '' : `; ${doing}`}` }
}
