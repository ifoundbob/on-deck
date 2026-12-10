// Sea Sparkle, in two styles (the Original and our own Remix), each
// in six colours, sharing Aurora's colour names (Classic is the original's own mint on midnight).
//
// Original ('soft' in code): the Sea Sparkle of Anthropic's Theme Examples (Apache-2.0), ported in ./sparkle: a
// three-ink linocut of a night sea seen from above, plankton stippled in the luminous ink, moon jellies, fry, a ray and
// a school of fish that shy from the pointer. It plays on the GPU over its still; here its three inks take the colour
// picked. Original + Pink is Barbie pink, the morning proof on pink paper, light.
//
// Remix ('scenic' in code): ours, the cove. A moonlit bay seen from the shore at night: a headland with a lighthouse
// sweeping its beam on the left, a rowboat with a lantern on the right, stars over a still sea, and along the bottom the
// breakers glowing as they fold onto the sand, the bioluminescence running along each wave.
//
// Both answer the session (the Deck's session values):
// - busy (Claude at work): Remix: the breakers come quicker and brighter, the beam turns faster; Original: more plankton wake;
// - waiting (the next word is yours, Remix): the lantern on the boat swings and flares;
// - trouble (a tool failing, Remix): cloud over the moon, the sea goes dark and the glow sinks;
// - party (a win): Remix: the whole shoreline bursts into glowing spray; Original: the whole sea sparkles.
import type { AuroraColor, AuroraStyle } from './aurora'
import { seaSparkleSvg } from './sparkle/still'

// The Original's three inks: deep (the ground), slate (the swell cuts), glow (the luminous ink), and the shader's knobs.
type Rgb = readonly [number, number, number]
export type SparkleInks = { deep: string; slate: string; glow: string; d: Rgb; s: Rgb; g: Rgb; tone: number; tint: string }
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]
const inks = (deep: string, slate: string, glow: string, tone: number, tint: string): SparkleInks => ({ deep, slate, glow, d: hex(deep), s: hex(slate), g: hex(glow), tone, tint })
export const SPARKLE_INKS: Readonly<Record<AuroraColor, SparkleInks>> = {
  original: inks('#090e1c', '#1a2a4f', '#96f5d6', 0, '#090e1c'),
  pink: inks('#f59cc9', '#ec74b4', '#8a0f4c', 1, '#f7a8d0'),
  violet: inks('#0c0918', '#251a4a', '#cdb2ff', 1, '#0c0918'),
  cyan: inks('#050d16', '#0f2a44', '#7fe6ff', 1, '#050d16'),
  amber: inks('#110b05', '#33220e', '#ffd27a', 1, '#110b05'),
  green: inks('#06100a', '#143222', '#9dff9a', 1, '#06100a'),
}
export const sparkleIsLight = (color: AuroraColor, style: AuroraStyle): boolean => color === 'pink' && style === 'soft'

/** The Original's still, its three inks in the colour picked. */
export function sparkleStill(color: AuroraColor): string {
  // Classic is the midnight proof, whatever the app's own light or dark.
  const k = SPARKLE_INKS[color]
  return seaSparkleSvg()
    .replaceAll('light-dark(#1d6a80,#96f5d6)', k.glow)
    .replaceAll('light-dark(#c7d9df,#1a2a4f)', k.slate)
    .replaceAll('light-dark(#ecf0ee,#090e1c)', k.deep)
}
const HUES: readonly AuroraColor[] = ['original', 'pink', 'violet', 'cyan', 'amber', 'green']
/** The Original shader's knobs for the colour picked and the session's mood. */
export const sparkleKnobs = (color: AuroraColor, busy: boolean, party: number): Record<string, number> => {
  const k = SPARKLE_INKS[color]
  return { busy: busy ? 1 : 0, fw: party === 0 ? 0 : 1, tone: k.tone, hue: HUES.indexOf(color) }
}

// The Remix's night: sky, sea, sand, the glow of the water and the lantern's warm light.
export type CovePaint = { sky0: string; sky1: string; sea0: string; sea1: string; sand: string; land: string; glow: string; foam: string; lamp: string; tint: string }
export const COVE_PAINTS: Readonly<Record<AuroraColor, CovePaint>> = {
  original: { sky0: '#050a18', sky1: '#0e1d3a', sea0: '#071428', sea1: '#04101e', sand: '#1a1f2a', land: '#03060d', glow: '#5ff0d0', foam: '#c8fff0', lamp: '#ffc66a', tint: '#071428' },
  pink: { sky0: '#2a1024', sky1: '#5a2048', sea0: '#3a1430', sea1: '#2a0e24', sand: '#4a2a3e', land: '#1a0814', glow: '#ff7ac0', foam: '#ffe0f0', lamp: '#ffd08a', tint: '#3a1430' },
  violet: { sky0: '#0a0618', sky1: '#1e1240', sea0: '#120c2a', sea1: '#0a0820', sand: '#221c30', land: '#05030d', glow: '#b88cff', foam: '#ece0ff', lamp: '#ffc66a', tint: '#120c2a' },
  cyan: { sky0: '#030b16', sky1: '#0a2238', sea0: '#05182a', sea1: '#03101e', sand: '#16222c', land: '#02060b', glow: '#4fdcff', foam: '#d0f6ff', lamp: '#ffc66a', tint: '#05182a' },
  amber: { sky0: '#0e0904', sky1: '#2a1c0c', sea0: '#18110a', sea1: '#100b06', sand: '#2a2218', land: '#070402', glow: '#ffc050', foam: '#fff0c8', lamp: '#ffe2a0', tint: '#18110a' },
  green: { sky0: '#040c08', sky1: '#0c2416', sea0: '#08180f', sea1: '#05100a', sand: '#1a241c', land: '#020604', glow: '#6cff8a', foam: '#d8ffe0', lamp: '#ffc66a', tint: '#08180f' },
}

export type SparkleMood = { color: AuroraColor; busy: boolean; waiting: boolean; trouble: boolean; party: number; now: number }

const W = 1600
const H = 1000
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${(((((now / 1000) + shift) % period) + period) % period).toFixed(2)}s`
const HORIZON = 360

/** The Remix: the cove at night. */
export function sparkleScene(m: SparkleMood): { svg: string; alt: string } {
  const c = COVE_PAINTS[m.color]
  const pick = random(1207)
  const quick = m.busy || m.party > 0 ? 0.6 : 1
  const dim = m.trouble ? 0.35 : 1
  const glowAt = m.busy || m.party > 0 ? 1 : 0.75

  // Stars, a few twinkling, none low over the land.
  let stars = ''
  for (let k = 0; k < 120; k++) {
    const x = pick() * W
    const y = pick() * (HORIZON - 30)
    const r = 0.5 + pick() * 1.3
    const dur = 2 + pick() * 4
    stars += pick() < 0.3
      ? `<circle class="cv-tw" cx="${T(x)}" cy="${T(y)}" r="${T(r)}" fill="#fff" style="animation-duration:${T(dur)}s;animation-delay:${into(m.now, dur, pick() * 4)}"/>`
      : `<circle cx="${T(x)}" cy="${T(y)}" r="${T(r * 0.8)}" fill="#fff" opacity="${T(0.3 + pick() * 0.5)}"/>`
  }
  // The moon and its road on the water.
  const moon = `<circle cx="1180" cy="120" r="70" fill="url(#cv-halo)"/><circle cx="1180" cy="120" r="30" fill="#f4f1e4"/><circle cx="1170" cy="112" r="6" fill="#e2dcc4" opacity=".5"/><circle cx="1190" cy="130" r="4" fill="#e2dcc4" opacity=".45"/>`
  let road = ''
  for (let k = 0; k < 26; k++) {
    const y = HORIZON + 6 + k * k * 0.9
    const w = 18 + k * 5 + pick() * 14
    const dur = 2.4 + pick() * 2
    road += `<rect class="cv-glint" x="${T(1180 - w / 2 + (pick() - 0.5) * k * 4)}" y="${T(y)}" width="${T(w)}" height="${T(1.2 + k * 0.12)}" rx="1" fill="#f4f1e4" opacity="${T(0.55 - k * 0.018)}" style="animation-duration:${T(dur)}s;animation-delay:${into(m.now, dur, pick() * 3)}"/>`
  }
  const cloud = m.trouble ? `<g opacity=".92"><ellipse cx="1170" cy="128" rx="170" ry="46" fill="${c.sky1}"/><ellipse cx="1240" cy="104" rx="120" ry="38" fill="${c.sky0}"/><ellipse cx="1080" cy="140" rx="110" ry="30" fill="${c.sky0}"/></g>` : ''

  // The headland on the left, its lighthouse sweeping a beam across the bay.
  const land = `<path d="M0 ${HORIZON - 120}C60 ${HORIZON - 132} 120 ${HORIZON - 150} 190 ${HORIZON - 146}C260 ${HORIZON - 140} 300 ${HORIZON - 96} 360 ${HORIZON - 54}C420 ${HORIZON - 20} 470 ${HORIZON - 6} 540 ${HORIZON}L0 ${HORIZON + 40}Z" fill="${c.land}"/>` +
    `<path d="M1440 ${HORIZON}C1490 ${HORIZON - 18} 1540 ${HORIZON - 30} 1600 ${HORIZON - 34}V${HORIZON + 10}H1440Z" fill="${c.land}"/>`
  const beamDur = 9 * quick
  const lighthouse = `<g transform="translate(150 ${HORIZON - 146})">` +
    `<g class="cv-beam" style="animation-duration:${T(beamDur)}s;animation-delay:${into(m.now, beamDur)}"><path d="M0 -64L900 -150L900 -10Z" fill="url(#cv-beam)" opacity="${T(0.55 * dim)}"/></g>` +
    `<path d="M-9 0L-6 -56H6L9 0Z" fill="#d8d2c4"/><path d="M-7 -40H7V-34H-7ZM-8 -20H8V-14H-8Z" fill="#a33a2a"/><rect x="-7" y="-70" width="14" height="14" fill="${c.lamp}"/><path d="M-9 -70L0 -80L9 -70Z" fill="#3a3a3a"/></g>`

  // The sea, and the breakers: long glowing lines that roll in and fold onto the sand, one after another.
  let breakers = ''
  const rows = [[620, 0.55, 34], [720, 0.75, 28], [815, 0.9, 24], [895, 1.1, 20]] as const
  for (const [k, [y, scale, period0]] of rows.entries()) {
    const period = period0 * 0.32 * quick
    for (let j = 0; j < 3; j++) {
      const x0 = -260 + j * 640 + pick() * 120
      const len = 700 + pick() * 260
      const ph = into(m.now, period, (k * 0.37 + j * 0.23) * period)
      const top = (dy: number) => `${T(x0)} ${T(y + dy)}C${T(x0 + len * 0.3)} ${T(y + dy - 34 * scale)} ${T(x0 + len * 0.7)} ${T(y + dy + 22 * scale)} ${T(x0 + len)} ${T(y + dy - 8 * scale)}`
      const band = 34 * scale
      const crest = `M${top(0)}L${T(x0 + len)} ${T(y - 8 * scale + band)}C${T(x0 + len * 0.7)} ${T(y + 22 * scale + band * 0.8)} ${T(x0 + len * 0.3)} ${T(y - 34 * scale + band * 0.6)} ${T(x0)} ${T(y + band * 0.7)}Z`
      breakers += `<g class="cv-roll" style="animation-duration:${T(period)}s;animation-delay:${ph}">` +
        `<path d="${crest}" fill="url(#cv-crest)" opacity="${T(glowAt * dim)}" filter="url(#cv-soft)"/>` +
        `<path d="M${top(0)}" stroke="${c.glow}" stroke-width="${T(10 * scale)}" stroke-linecap="round" fill="none" opacity="${T(0.45 * glowAt * dim)}" filter="url(#cv-blur)"/>` +
        `<path d="M${top(0)}" stroke="${c.foam}" stroke-width="${T(3 * scale)}" stroke-linecap="round" fill="none" opacity="${T(0.9 * dim)}" stroke-dasharray="${T(60 + pick() * 90)} ${T(8 + pick() * 16)}"/>` +
        `<path d="M${top(8 * scale)}" stroke="${c.glow}" stroke-width="${T(2 * scale)}" stroke-linecap="round" fill="none" opacity="${T(0.8 * glowAt * dim)}" stroke-dasharray="${T(4 + pick() * 8)} ${T(6 + pick() * 12)}"/></g>`
    }
  }
  // Specks of glow drifting in the dark water.
  let specks = ''
  for (let k = 0; k < 70; k++) {
    const dur = 3 + pick() * 4
    specks += `<circle class="cv-tw" cx="${T(pick() * W)}" cy="${T(HORIZON + 160 + pick() * (H - HORIZON - 230))}" r="${T(0.8 + pick() * 1.6)}" fill="${c.glow}" style="animation-duration:${T(dur)}s;animation-delay:${into(m.now, dur, pick() * 5)}" opacity="${T(dim)}"/>`
  }
  // The wet sand, glowing where the last wave left it.
  const sand = `<path d="M0 ${H - 70}C300 ${H - 84} 700 ${H - 60} 1000 ${H - 74}C1250 ${H - 86} 1450 ${H - 70} 1600 ${H - 78}V${H}H0Z" fill="${c.sand}"/>` +
    `<path class="cv-wash" d="M0 ${H - 70}C300 ${H - 84} 700 ${H - 60} 1000 ${H - 74}C1250 ${H - 86} 1450 ${H - 70} 1600 ${H - 78}" stroke="${c.glow}" stroke-width="3" fill="none" opacity="${T(0.6 * dim)}" filter="url(#cv-blur)" style="animation-duration:${T(7 * quick)}s"/>`

  // The rowboat on the right, its lantern swinging and flaring while the next word is yours.
  const boat = `<g transform="translate(1330 560)"><g class="cv-bob" style="animation-duration:5.5s;animation-delay:${into(m.now, 5.5)}">` +
    `<path d="M-90 0C-80 22 -40 30 0 30C40 30 80 22 92 -2L60 2H-60Z" fill="${c.land}"/><path d="M-60 2H60" stroke="#2a2a33" stroke-width="2"/>` +
    `<path d="M10 2V-58" stroke="#2a2a33" stroke-width="3"/>` +
    `<g class="${m.waiting ? 'cv-lamp cv-swing' : 'cv-lamp'}" transform="translate(10 -58)"><path d="M0 0V10" stroke="#2a2a33" stroke-width="1.5"/>` +
    `<circle cx="0" cy="18" r="${m.waiting ? 46 : 30}" fill="url(#cv-lampglow)"/><rect x="-5" y="10" width="10" height="14" rx="2" fill="${c.lamp}"/></g>` +
    `<ellipse cx="0" cy="34" rx="120" ry="8" fill="${c.lamp}" opacity=".12"/></g></g>`

  // A win: the shoreline bursts into glowing spray.
  let spray = ''
  if (m.party > 0) for (let k = 0; k < 60; k++) {
    const dur = 1.4 + pick() * 1.2
    spray += `<circle class="cv-spray" cx="${T(pick() * W)}" cy="${T(H - 90 - pick() * 280)}" r="${T(1.5 + pick() * 3)}" fill="${pick() < 0.5 ? c.glow : c.foam}" style="--dx:${T((pick() - 0.5) * 80)}px;--dy:${T(-60 - pick() * 140)}px;animation-duration:${T(dur)}s;animation-delay:${into(m.now, dur, pick() * 2)}"/>`
  }

  const style = '<style>' +
    '.cv-tw{animation:cv-tw 4s ease-in-out infinite alternate}@keyframes cv-tw{from{opacity:.15}to{opacity:1}}' +
    '.cv-glint{animation:cv-gl 3s ease-in-out infinite alternate}@keyframes cv-gl{from{transform:scaleX(.7);opacity:.15}to{transform:scaleX(1.1)}}.cv-glint{transform-box:fill-box;transform-origin:center}' +
    `.cv-beam{animation:cv-beam 9s linear infinite;transform-origin:0 -64px}@keyframes cv-beam{0%{transform:scaleX(1) rotate(-6deg);opacity:1}45%{transform:scaleX(.08) rotate(4deg);opacity:.2}50%{transform:scaleX(.02);opacity:0}55%{transform:scaleX(.08) rotate(-4deg);opacity:.2}100%{transform:scaleX(1) rotate(-6deg);opacity:1}}` +
    `.cv-roll{animation:cv-roll 10s cubic-bezier(.4,0,.6,1) infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes cv-roll{0%{transform:translateY(-36px);opacity:0}25%{opacity:1}75%{transform:translateY(16px);opacity:1}100%{transform:translateY(30px);opacity:0}}` +
    '.cv-wash{animation:cv-wash 7s ease-in-out infinite}@keyframes cv-wash{0%,100%{opacity:.15}40%{opacity:.8}}' +
    '.cv-bob{animation:cv-bob 5.5s ease-in-out infinite alternate}@keyframes cv-bob{from{transform:translateY(-3px) rotate(-1.5deg)}to{transform:translateY(4px) rotate(1.5deg)}}' +
    '.cv-swing{animation:cv-swing 2.2s ease-in-out infinite alternate;transform-box:view-box}@keyframes cv-swing{from{transform:translate(10px,-58px) rotate(-12deg)}to{transform:translate(10px,-58px) rotate(12deg)}}' +
    '.cv-spray{animation:cv-spray 2s cubic-bezier(.2,.7,.4,1) infinite;opacity:0}@keyframes cv-spray{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),var(--dy));opacity:0}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = '<defs>' +
    `<linearGradient id="cv-sky" x2="0" y2="1"><stop offset="0" stop-color="${c.sky0}"/><stop offset="1" stop-color="${c.sky1}"/></linearGradient>` +
    `<linearGradient id="cv-sea" x2="0" y2="1"><stop offset="0" stop-color="${c.sea0}"/><stop offset="1" stop-color="${c.sea1}"/></linearGradient>` +
    '<radialGradient id="cv-halo"><stop offset=".4" stop-color="#f4f1e4" stop-opacity=".35"/><stop offset="1" stop-color="#f4f1e4" stop-opacity="0"/></radialGradient>' +
    `<radialGradient id="cv-lampglow"><stop offset="0" stop-color="${c.lamp}" stop-opacity=".7"/><stop offset="1" stop-color="${c.lamp}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="cv-beam"><stop offset="0" stop-color="${c.lamp}" stop-opacity=".9"/><stop offset="1" stop-color="${c.lamp}" stop-opacity="0"/></linearGradient>` +
    `<filter id="cv-blur" filterUnits="userSpaceOnUse" x="-300" y="0" width="2200" height="1000"><feGaussianBlur stdDeviation="6"/></filter><filter id="cv-soft" filterUnits="userSpaceOnUse" x="-300" y="0" width="2200" height="1000"><feGaussianBlur stdDeviation="2.2"/></filter><linearGradient id="cv-crest" x2="0" y2="1"><stop offset="0" stop-color="${c.glow}" stop-opacity=".75"/><stop offset=".35" stop-color="${c.glow}" stop-opacity=".3"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></linearGradient></defs>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${style}${defs}` +
    `<rect width="${W}" height="${HORIZON + 2}" fill="url(#cv-sky)"/>${stars}${moon}${cloud}` +
    `<rect y="${HORIZON}" width="${W}" height="${H - HORIZON}" fill="url(#cv-sea)"/>${m.trouble ? '' : road}${land}${lighthouse}${specks}${breakers}${sand}${boat}${spray}</svg>`
  const doing = [m.busy ? 'the breakers quicker and brighter while Claude works' : '', m.waiting ? 'the lantern swinging' : '', m.trouble ? 'cloud over the moon' : '', m.party > 0 ? 'glowing spray for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `A moonlit cove at night, waves glowing as they break, a lighthouse and a rowboat${m.color === 'original' ? '' : `, in ${m.color}`}${doing === '' ? '' : `; ${doing}`}` }
}
