// The Ember Hearth band, in the style and colour picked on the theme's card.
// - Original: a dark strip, warm glow pooled at its two ends and pulsing, soft embers drifting up out of it.
// - Remix: a bed of coals the length of the strip, low flames licking along it, sparks rising.
// While Claude works the glow quickens and the flames rise; while the next word is yours a glow breathes along the
// floor; on a win sparks burst all along it. Original + Pink is Barbie pink, as on the backdrop.
import { WIDE, TALL } from './flakes'
import type { BandSky } from './auroraband'

// The same fires as the backdrop (the Deck's hooks/ember.ts).
const PAINTS: Readonly<Record<BandSky, { fire: string; coal: string; mote: string; sky0: string; sky1: string; sky2: string }>> = {
  original: { fire: '#ff7a2a', coal: '#ff3d1a', mote: '#ffc27a', sky0: '#0d0709', sky1: '#1c0b0e', sky2: '#3a1210' },
  pink: { fire: '#ff5fa8', coal: '#e0207e', mote: '#ffc8e2', sky0: '#12060d', sky1: '#220b18', sky2: '#4a1430' },
  violet: { fire: '#b06aff', coal: '#7a3dff', mote: '#e2c8ff', sky0: '#0b0712', sky1: '#160b22', sky2: '#2a1240' },
  cyan: { fire: '#2ad4ff', coal: '#1a7aff', mote: '#c8f4ff', sky0: '#05090d', sky1: '#0a1520', sky2: '#0f2a3a' },
  amber: { fire: '#ffb02a', coal: '#ff7a1a', mote: '#ffe0a0', sky0: '#0d0a05', sky1: '#1c140a', sky2: '#3a2410' },
  green: { fire: '#3aff6a', coal: '#1ac43d', mote: '#c8ffd2', sky0: '#050d07', sky1: '#0b1c0e', sky2: '#123a1a' },
}
const BARBIE = { fire: '#ff2f92', coal: '#d0127a', mote: '#fff2f8', sky0: '#f7a6cf', sky1: '#ef86bf', sky2: '#e0559e' }
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${(((((now / 1000) + shift) % period) + period) % period).toFixed(2)}s`

export type EmberBandMood = { busy: boolean; waiting: boolean; isWin: boolean; isSoft: boolean }

export function emberBand(now: number, color: BandSky, mood: EmberBandMood): { svg: string; alt: string } {
  const isBarbie = mood.isSoft && color === 'pink'
  const p = isBarbie ? BARBIE : PAINTS[color]
  const roar = mood.busy || mood.isWin
  const quick = roar ? 0.55 : 1
  const pick = random(1207)
  const g = (id: string, c: string, peak: number) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${T(Math.min(1, peak))}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
  let motes = ''
  const n = roar ? 22 : 12
  for (let k = 0; k < n; k++) {
    const dur = (3 + pick() * 3) * quick
    motes += `<circle class="eb-rise" cx="${T(pick() * WIDE)}" cy="${T(mood.isSoft ? 46 : 36)}" r="${T(0.8 + pick() * 1.6)}" fill="${p.mote}" style="--dx:${T((pick() - 0.4) * 30)}px;animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 6)}"/>`
  }
  let sparks = ''
  if (mood.isWin) for (let k = 0; k < 30; k++) {
    const dur = 0.9 + pick() * 0.8
    sparks += `<circle class="eb-spark" cx="${T(pick() * WIDE)}" cy="34" r="${T(1.2 + pick() * 1.8)}" fill="${p.mote}" style="--dx:${T((pick() - 0.5) * 60)}px;animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 2)}"/>`
  }
  let body = ''
  if (mood.isSoft) {
    body = `<g class="eb-pulse"><ellipse cx="60" cy="${TALL + 4}" rx="300" ry="40" fill="url(#eb-fire)"/></g><g class="eb-pulse eb-b"><ellipse cx="${WIDE - 60}" cy="${TALL + 6}" rx="320" ry="42" fill="url(#eb-coal)"/></g>` +
      `<ellipse cx="${WIDE / 2}" cy="${TALL + 10}" rx="${WIDE * 0.55}" ry="18" fill="url(#eb-coal)" opacity=".55"/>`
  } else {
    // the coal bed and the flames along it
    let coals = ''
    for (let x = 0; x < WIDE; x += 9 + pick() * 8) coals += `<ellipse class="eb-coalglow" cx="${T(x)}" cy="${T(40 + pick() * 3)}" rx="${T(6 + pick() * 6)}" ry="${T(3 + pick() * 2)}" fill="${pick() < 0.5 ? p.coal : p.fire}" style="animation-delay:${into(now, 2.6, pick() * 3)}"/>`
    let flames = ''
    for (let x = 6; x < WIDE; x += 14 + pick() * 22) {
      const h = (8 + pick() * 14) * (roar ? 1.4 : 1)
      const w = 8 + pick() * 8
      const dur = (0.5 + pick() * 0.5) * quick
      flames += `<path class="eb-flick" d="M${T(x - w / 2)} 40C${T(x - w / 2)} ${T(40 - h * 0.5)} ${T(x)} ${T(40 - h * 0.7)} ${T(x + w * 0.1)} ${T(40 - h)}C${T(x + w * 0.2)} ${T(40 - h * 0.6)} ${T(x + w / 2)} ${T(40 - h * 0.4)} ${T(x + w / 2)} 40Z" fill="url(#eb-flame)" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 2)}"/>`
    }
    body = `<rect y="34" width="${WIDE}" height="${TALL - 34}" fill="#120806"/><ellipse cx="${WIDE / 2}" cy="40" rx="${WIDE * 0.6}" ry="14" fill="url(#eb-fire)" opacity=".7"/>` + coals + `<g filter="url(#eb-soft)">${flames}</g>`
  }
  const style = '<style>' +
    `.eb-pulse{animation:eb-pulse ${T(9 * quick)}s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}.eb-pulse.eb-b{animation-duration:${T(13 * quick)}s;animation-direction:alternate-reverse}@keyframes eb-pulse{from{opacity:.6;transform:scale(.95)}to{opacity:1;transform:scale(1.06)}}` +
    '.eb-rise{animation-name:eb-rise;animation-timing-function:ease-out;animation-iteration-count:infinite;opacity:0}@keyframes eb-rise{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),-40px);opacity:0}}' +
    '.eb-spark{animation-name:eb-spark;animation-timing-function:cubic-bezier(.2,.7,.4,1);animation-iteration-count:infinite;opacity:0}@keyframes eb-spark{0%{transform:translate(0,0);opacity:0}8%{opacity:1}100%{transform:translate(var(--dx),-34px);opacity:0}}' +
    '.eb-flick{animation-name:eb-flick;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes eb-flick{from{transform:scale(1,1)}to{transform:scale(.88,1.18) skewX(-5deg)}}' +
    '.eb-coalglow{animation:eb-coal 2.6s ease-in-out infinite alternate}@keyframes eb-coal{from{opacity:.55}to{opacity:1}}' +
    '.eb-floor{animation:eb-floor 5s ease-in-out infinite alternate}@keyframes eb-floor{from{opacity:.15}to{opacity:.5}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = '<defs>' +
    `<linearGradient id="eb-sky" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset=".6" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient>` +
    g('eb-fire', p.fire, (roar ? 0.75 : 0.55)) + g('eb-coal', p.coal, roar ? 0.55 : 0.4) +
    `<linearGradient id="eb-flame" x2="0" y2="1"><stop offset="0" stop-color="${p.mote}"/><stop offset=".55" stop-color="${p.fire}"/><stop offset="1" stop-color="${p.coal}"/></linearGradient>` +
    '<filter id="eb-soft"><feGaussianBlur stdDeviation="1.2"/></filter></defs>'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}" preserveAspectRatio="none">${style}${defs}` +
    `<rect width="${WIDE}" height="${TALL}" fill="url(#eb-sky)"/>` + body +
    (mood.waiting ? `<ellipse class="eb-floor" cx="${WIDE / 2}" cy="${TALL}" rx="${WIDE * 0.5}" ry="16" fill="url(#eb-fire)"/>` : '') +
    motes + sparks + '</svg>'
  const doing = [roar ? 'burning brighter while Claude works' : '', mood.waiting ? 'a glow breathing along it' : '', mood.isWin ? 'sparks bursting for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `${mood.isSoft ? 'A warm glow pooled at the ends of a dark strip, embers drifting up' : 'A bed of coals with low flames licking along it'}${color === 'original' ? '' : `, in ${color}`}, above the message box${doing === '' ? '' : `; ${doing}`}` }
}
