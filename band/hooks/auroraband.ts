// The Aurora Borealis band: a strip of the northern night above the message box. A low curtain of the
// lights ripples along it, its rays shimmering; a dark line of pines and a little cabin with a lit window stand at its
// foot, with the lights laid faintly on the water beneath them. It wears the colour picked on the theme's card, and the
// session's mood as the backdrop does: brighter and quicker while Claude works, a shooting star now and then while the
// next word is yours, and on a win the curtain flares and pulses.
import { WIDE, TALL } from './flakes'

export type BandSky = 'original' | 'pink' | 'violet' | 'cyan' | 'amber' | 'green'
export const isBandSky = (v: unknown): v is BandSky => v === 'original' || v === 'pink' || v === 'violet' || v === 'cyan' || v === 'amber' || v === 'green'
// The same lights and sky as the backdrop (the Deck's hooks/aurora.ts).
const PAINTS: Readonly<Record<BandSky, { a: string; b: string; sky0: string; sky1: string; ground: string; snow: string }>> = {
  original: { a: '#5dffb5', b: '#9f7bff', sky0: '#0c1136', sky1: '#090b22', ground: '#05060f', snow: '#b9d4e6' },
  pink: { a: '#ff8cc6', b: '#ffa6dc', sky0: '#57203f', sky1: '#461934', ground: '#26101f', snow: '#f6d6e8' },
  violet: { a: '#a77bff', b: '#ff7bd5', sky0: '#150c36', sky1: '#0d0822', ground: '#07050f', snow: '#cfc4e8' },
  cyan: { a: '#4fe3ff', b: '#7b9fff', sky0: '#081a36', sky1: '#060f22', ground: '#04080f', snow: '#bcdcea' },
  amber: { a: '#ffc04d', b: '#ff6a4d', sky0: '#1e140a', sky1: '#120b06', ground: '#0b0704', snow: '#e6d6bc' },
  green: { a: '#5dff7a', b: '#c7ff5d', sky0: '#0a1a14', sky1: '#06100c', ground: '#040a06', snow: '#c4e0c8' },
}
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${(((((now / 1000) + shift) % period) + period) % period).toFixed(2)}s`

export type BandMood = { busy: boolean; waiting: boolean; isWin: boolean; isSoft?: boolean }

export function auroraBand(now: number, sky: BandSky, mood: BandMood): { svg: string; alt: string } {
  const p = PAINTS[sky]
  if (mood.isSoft === true) return softBand(now, sky, mood)
  const quick = mood.busy || mood.isWin ? 0.5 : 1
  const glow = mood.isWin ? 1 : mood.busy ? 0.95 : 0.75
  const pick = random(1207)
  const foot = (x: number) => 26 + Math.sin((x / WIDE) * Math.PI * 3.4) * 4 + Math.sin((x / WIDE) * Math.PI * 9) * 1.5
  let rays = ''
  for (let x = -10; x < WIDE + 10; x += 5 + Math.round(pick() * 5)) {
    const w = 5 + pick() * 7
    const tall = 14 + pick() * 16
    const fill = pick() < 0.62 ? 'a' : 'b'
    const dur = (2.4 + pick() * 3) * quick
    rays += `<path class="ab-shim" d="M${T(x)} ${T(foot(x) + 3)}L${T(x + w)} ${T(foot(x + w) + 3)}V${T(foot(x + w) - tall)}H${T(x)}Z" fill="url(#ab-${fill})" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 7)}"/>`
  }
  let hem = ''
  for (let x = -10; x <= WIDE + 10; x += 25) hem += `${x === -10 ? 'M' : 'L'}${T(x)} ${T(foot(x))}`
  let stars = ''
  for (let k = 0; k < 26; k++) stars += `<circle cx="${T(pick() * WIDE)}" cy="${T(2 + pick() * 16)}" r="${T(0.4 + pick() * 0.6)}" fill="#fff" opacity="${T(0.3 + pick() * 0.5)}"/>`
  let pines = ''
  for (let x = 0; x < WIDE; x += 7 + pick() * 16) {
    if (x > 700 && x < 740) continue
    const h = 5 + pick() * 8
    pines += `<path d="M${T(x)} ${T(38 - h)}L${T(x + h * 0.3)} ${T(38)}H${T(x - h * 0.3)}Z" fill="${p.ground}"/>`
  }
  const cabin = `<path d="M708 33L720 26L734 33V38H708Z" fill="${p.ground}"/><path d="M708 33L720 26L734 33" stroke="${p.snow}" stroke-width=".8" fill="none" opacity=".5"/>` +
    '<rect x="713" y="33" width="4" height="3" fill="#ffc77a"/><circle cx="715" cy="34.5" r="7" fill="url(#ab-warm)"/>'
  const meteor = mood.waiting
    ? `<g transform="translate(260 6) rotate(12)"><g class="ab-meteor" style="animation-delay:${into(now, 9)}"><path d="M0 0L-60 0" stroke="url(#ab-trail)" stroke-width="1.2" stroke-linecap="round"/><circle r="1.2" fill="#fff"/></g></g>`
    : ''
  const style = '<style>' +
    '.ab-shim{animation-name:ab-shim;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}@keyframes ab-shim{from{opacity:.4}to{opacity:1}}' +
    `.ab-sway{animation:ab-sway ${T(30 * quick)}s ease-in-out infinite alternate;animation-delay:${into(now, 60 * quick)}}@keyframes ab-sway{from{transform:translateX(-30px)}to{transform:translateX(30px)}}` +
    '.ab-meteor{animation:ab-meteor 9s linear infinite;opacity:0}@keyframes ab-meteor{0%{transform:translateX(0);opacity:0}2%{opacity:1}14%{transform:translateX(260px);opacity:0}100%{opacity:0}}' +
    '.ab-win{animation:ab-win .8s ease-in-out infinite alternate}@keyframes ab-win{from{opacity:.6}to{opacity:1}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = '<defs>' +
    `<linearGradient id="ab-sky" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset="1" stop-color="${p.sky1}"/></linearGradient>` +
    (['a', 'b'] as const).map(k => `<linearGradient id="ab-${k}" x2="0" y2="1"><stop offset="0" stop-color="${p[k]}" stop-opacity="0"/><stop offset=".65" stop-color="${p[k]}" stop-opacity=".3"/><stop offset=".92" stop-color="${p[k]}" stop-opacity=".85"/><stop offset="1" stop-color="${p[k]}" stop-opacity="0"/></linearGradient>`).join('') +
    `<linearGradient id="ab-water" x2="0" y2="1"><stop offset="0" stop-color="${p.a}" stop-opacity=".22"/><stop offset="1" stop-color="${p.b}" stop-opacity="0"/></linearGradient>` +
    '<linearGradient id="ab-trail" x1="1" x2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="ab-warm"><stop offset="0" stop-color="#ffc77a" stop-opacity=".5"/><stop offset="1" stop-color="#ffc77a" stop-opacity="0"/></radialGradient>' +
    '</defs>'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}" preserveAspectRatio="none">${style}${defs}` +
    `<rect width="${WIDE}" height="${TALL}" fill="url(#ab-sky)"/>${stars}${meteor}` +
    `<g class="ab-sway${mood.isWin ? ' ab-win' : ''}" opacity="${glow}"><path d="${hem}" stroke="${p.a}" stroke-width="3" fill="none" opacity=".35"/>${rays}</g>` +
    pines + cabin +
    `<rect y="38" width="${WIDE}" height="${TALL - 38}" fill="${p.ground}"/><rect y="38" width="${WIDE}" height="${TALL - 38}" fill="url(#ab-water)" opacity="${glow}"/>` +
    `<rect y="38" width="${WIDE}" height=".8" fill="${p.snow}" opacity=".3"/>` +
    '</svg>'
  const doing = [mood.busy ? 'brighter while Claude works' : '', mood.waiting ? 'a shooting star crossing' : '', mood.isWin ? 'flaring for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `A strip of northern lights${sky === 'original' ? '' : ` in ${sky}`} over pines and a cabin by still water above the message box${doing === '' ? '' : `, ${doing}`}` }
}

// The Soft style's band: the original Aurora's blurred ribbons drifting along a dark strip, a low ridge at the foot;
// a little quicker and brighter while Claude works, pulsing for a win, one faint star falling while the next word is yours.
const SOFT_GLOW: Readonly<Record<BandSky, number>> = { original: 1, pink: 1.4, violet: 1, cyan: 1, amber: 1, green: 1 }
// Original + Pink is Barbie pink, as on the backdrop.
const BALLET = { sky0: '#f59cc9', sky1: '#ec74b4', ground: '#c42f7c', a: '#ffd6ec', b: '#ff2f92', snow: '#ffffff' }
function softBand(now: number, sky: BandSky, mood: BandMood): { svg: string; alt: string } {
  const p = sky === 'pink' ? BALLET : PAINTS[sky]
  const quick = mood.busy || mood.isWin ? 0.5 : 1
  const k = SOFT_GLOW[sky] * (mood.isWin ? 1.4 : mood.busy ? 1.2 : 1)
  const g = (id: string, c: string, peak: number) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${T(Math.min(1, peak * k))}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
  const style = '<style>' +
    `.sb-r{animation:sb-w ${T(40 * quick)}s ease-in-out infinite alternate;animation-delay:${into(now, 80 * quick)}}.sb-r.sb-b{animation-duration:${T(57 * quick)}s;animation-direction:alternate-reverse}` +
    '@keyframes sb-w{from{transform:translateX(-60px)}to{transform:translateX(60px)}}' +
    '.sb-win{animation:sb-win .9s ease-in-out infinite alternate}@keyframes sb-win{from{opacity:.6}to{opacity:1}}' +
    '.ab-meteor{animation:ab-meteor 12s linear infinite;opacity:0}@keyframes ab-meteor{0%{transform:translateX(0);opacity:0}2%{opacity:.7}12%{transform:translateX(200px);opacity:0}100%{opacity:0}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = '<defs>' + `<linearGradient id="sb-sky" x2="0" y2="1"><stop offset="0" stop-color="${p.sky0}"/><stop offset="1" stop-color="${p.sky1}"/></linearGradient>` +
    g('sb-a', p.a, 0.42) + g('sb-b', p.b, 0.36) +
    '<linearGradient id="sb-trail" x1="1" x2="0"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>'
  let a = ''
  let b = ''
  for (let x = -60; x < WIDE + 120; x += 170) a += `<ellipse cx="${x}" cy="${T(18 + Math.sin(x / 90) * 5)}" rx="130" ry="20" fill="url(#sb-a)"/>`
  for (let x = 20; x < WIDE + 120; x += 190) b += `<ellipse cx="${x}" cy="${T(10 + Math.cos(x / 70) * 4)}" rx="120" ry="15" fill="url(#sb-b)"/>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}" preserveAspectRatio="none">${style}${defs}` +
    `<rect width="${WIDE}" height="${TALL}" fill="url(#sb-sky)"/>` +
    `<g${mood.isWin ? ' class="sb-win"' : ''}><g class="sb-r">${a}</g><g class="sb-r sb-b">${b}</g></g>` +
    (mood.waiting ? `<g transform="translate(300 5) rotate(10)"><g class="ab-meteor" style="animation-delay:${into(now, 12)}"><path d="M0 0L-50 0" stroke="url(#sb-trail)" stroke-width="1" stroke-linecap="round"/></g></g>` : '') +
    `<path d="M0 ${TALL}V38L90 34L180 39L300 33L420 38L560 34L700 39L820 33L940 37L${WIDE} 35V${TALL}Z" fill="${p.ground}"/></svg>`
  return { svg, alt: `Soft ribbons of northern light${sky === 'original' ? '' : ` in ${sky}`} drifting above the message box` }
}
