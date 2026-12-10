// The Sea Sparkle band, in the style and colour picked on the theme's card.
// - Original: a strip of the linocut sea, carved swells drifting over the deep, plankton stippled in glowing dots and a
//   small fish swimming through.
// - Remix: a strip of the cove's shore at night, breakers glowing as they roll in over the sand.
// While Claude works the sea quickens and the plankton thicken; while the next word is yours a lantern (Remix) or a
// jelly (Original) pulses at the end of the strip; on a win the water bursts into sparks.
import { WIDE, TALL } from './flakes'
import type { BandSky } from './auroraband'

// The same inks as the backdrop (the Deck's hooks/sparkle.ts): the Original's deep / carved / glow, Pink the light proof.
const PRINT: Readonly<Record<BandSky, { deep: string; slate: string; glow: string }>> = {
  original: { deep: '#090e1c', slate: '#1a2a4f', glow: '#96f5d6' },
  pink: { deep: '#f59cc9', slate: '#ec74b4', glow: '#8a0f4c' },
  violet: { deep: '#0c0918', slate: '#251a4a', glow: '#cdb2ff' },
  cyan: { deep: '#050d16', slate: '#0f2a44', glow: '#7fe6ff' },
  amber: { deep: '#110b05', slate: '#33220e', glow: '#ffd27a' },
  green: { deep: '#06100a', slate: '#143222', glow: '#9dff9a' },
}
const COVE: Readonly<Record<BandSky, { sea0: string; sea1: string; sand: string; glow: string; foam: string; lamp: string }>> = {
  original: { sea0: '#071428', sea1: '#04101e', sand: '#1a1f2a', glow: '#5ff0d0', foam: '#c8fff0', lamp: '#ffc66a' },
  pink: { sea0: '#3a1430', sea1: '#2a0e24', sand: '#4a2a3e', glow: '#ff7ac0', foam: '#ffe0f0', lamp: '#ffd08a' },
  violet: { sea0: '#120c2a', sea1: '#0a0820', sand: '#221c30', glow: '#b88cff', foam: '#ece0ff', lamp: '#ffc66a' },
  cyan: { sea0: '#05182a', sea1: '#03101e', sand: '#16222c', glow: '#4fdcff', foam: '#d0f6ff', lamp: '#ffc66a' },
  amber: { sea0: '#18110a', sea1: '#100a05', sand: '#2a2016', glow: '#ffc050', foam: '#fff0c8', lamp: '#ffe0a0' },
  green: { sea0: '#08180f', sea1: '#041009', sand: '#1a2a1e', glow: '#6cff8a', foam: '#d8ffe0', lamp: '#ffc66a' },
}
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${(((((now / 1000) + shift) % period) + period) % period).toFixed(2)}s`

export type SparkleBandMood = { busy: boolean; waiting: boolean; isWin: boolean; isSoft: boolean }

export function sparkleBand(now: number, color: BandSky, mood: SparkleBandMood): { svg: string; alt: string } {
  const pick = random(2031)
  const quick = mood.busy || mood.isWin ? 0.55 : 1
  const p = PRINT[color]
  const c = COVE[color]
  const glow = mood.isSoft ? p.glow : c.glow
  let ground = ''
  let life = ''
  if (mood.isSoft) {
    ground = `<rect width="${WIDE}" height="${TALL}" fill="${p.deep}"/>`
    // the carved swells: long tapering cuts drifting left
    let cuts = ''
    for (let k = 0; k < 26; k++) {
      const x = (k / 26) * WIDE * 2 + pick() * 40
      const y = 7 + ((k * 5) % 7) / 6 * (TALL - 14)
      const len = 70 + pick() * 110
      cuts += `<path d="M${T(x)} ${T(y)}q${T(len / 2)} ${T(-4 - pick() * 3)} ${T(len)} 0q${T(-len / 2)} 3 ${T(-len)} 0Z" fill="${p.slate}"/>`
    }
    const drift = 60 * quick
    ground += `<g class="ss-drift" style="animation-duration:${T(drift)}s;animation-delay:${into(now, drift)}">${cuts}<g transform="translate(${WIDE * 2} 0)">${cuts}</g></g>`
    // plankton: stippled dots twinkling in the glow ink
    for (let k = 0; k < (mood.busy ? 70 : 38); k++) {
      const dur = 2 + pick() * 3
      life += `<circle class="ss-twinkle" cx="${T(pick() * WIDE)}" cy="${T(4 + pick() * (TALL - 8))}" r="${T(0.8 + pick() * 1.4)}" fill="${glow}" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 4)}"/>`
    }
    // a small fish crossing, its tail a carved notch
    const swim = 26 * quick
    life += `<g class="ss-swim" style="animation-duration:${T(swim)}s;animation-delay:${into(now, swim, 6)}"><g transform="translate(0 ${T(TALL / 2)})"><path d="M0 0q8 -6 18 0q-10 6 -18 0Zm0 0l-7 -5v10Z" fill="none" stroke="${glow}" stroke-width="1.3"/><circle cx="13" cy="-1" r="1" fill="${glow}"/></g></g>`
  } else {
    ground = `<rect width="${WIDE}" height="${TALL}" fill="url(#ss-sea)"/><path d="M0 ${TALL - 9}Q${WIDE / 2} ${TALL - 13} ${WIDE} ${TALL - 8}V${TALL}H0Z" fill="${c.sand}"/>`
    // breakers: glowing crests rolling toward the sand, each a lane with its own phase
    const n = mood.busy ? 4 : 3
    for (let k = 0; k < n; k++) {
      const dur = 7 * quick
      const x0 = -40 + pick() * WIDE * 0.5
      const len = WIDE * (0.4 + pick() * 0.45)
      // a curling lip: small swells along the crest, higher in the middle where it breaks first
      let lip = `M${T(x0)} 9`
      const steps = Math.round(len / 34)
      for (let i = 1; i <= steps; i++) {
        const x = x0 + (len * i) / steps
        const lift = Math.sin((i / steps) * Math.PI) * 3
        lip += `Q${T(x - len / steps / 2)} ${T(9 - lift - 2.5 - pick() * 2)} ${T(x)} ${T(9 - lift * 0.4)}`
      }
      life += `<g class="ss-roll" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, (k / n) * dur)}">` +
        `<path d="${lip}" fill="none" stroke="${c.glow}" stroke-width="6" opacity=".4" filter="url(#ss-blur)"/>` +
        `<path d="${lip}" fill="none" stroke="${c.foam}" stroke-width="1.5" stroke-linecap="round" opacity=".95" filter="url(#ss-soft)"/></g>`
    }
    for (let k = 0; k < (mood.busy ? 26 : 12); k++) {
      const dur = 2 + pick() * 3
      life += `<circle class="ss-twinkle" cx="${T(pick() * WIDE)}" cy="${T(4 + pick() * (TALL - 16))}" r="${T(0.7 + pick() * 1)}" fill="${c.glow}" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 4)}"/>`
    }
  }
  let sparks = ''
  if (mood.isWin) for (let k = 0; k < 40; k++) {
    const dur = 1 + pick() * 0.9
    sparks += `<circle class="ss-pop" cx="${T(pick() * WIDE)}" cy="${TALL - 6}" r="${T(1 + pick() * 1.6)}" fill="${mood.isSoft ? p.glow : pick() < 0.5 ? c.foam : c.glow}" style="--dx:${T((pick() - 0.5) * 40)}px;animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 2)}"/>`
  }
  let waiting = ''
  if (mood.waiting) waiting = mood.isSoft
    ? `<g class="ss-pulse" transform="translate(${WIDE - 26} ${T(TALL / 2)})"><circle r="7" fill="none" stroke="${p.glow}" stroke-width="1.3"/><circle r="2" cx="-2" fill="${p.glow}"/><circle r="2" cx="2.5" cy="1.5" fill="${p.glow}"/></g>`
    : `<g class="ss-pulse" transform="translate(${WIDE - 26} ${T(TALL / 2)})"><circle r="9" fill="${c.lamp}" opacity=".25" filter="url(#ss-blur)"/><circle r="3" fill="${c.lamp}"/></g>`
  const style = '<style>' +
    `.ss-drift{animation:ss-drift 60s linear infinite}@keyframes ss-drift{from{transform:translateX(0)}to{transform:translateX(-${WIDE * 2}px)}}` +
    `.ss-swim{animation:ss-swim 26s linear infinite}@keyframes ss-swim{from{transform:translateX(-30px)}to{transform:translateX(${WIDE + 30}px)}}` +
    '.ss-twinkle{animation:ss-twinkle 3s ease-in-out infinite}@keyframes ss-twinkle{0%,100%{opacity:.15}50%{opacity:1}}' +
    `.ss-roll{animation:ss-roll 7s ease-in infinite;opacity:0}@keyframes ss-roll{0%{transform:translateY(0);opacity:0}20%{opacity:1}85%{opacity:.9}100%{transform:translateY(${TALL - 20}px);opacity:0}}` +
    '.ss-pop{animation:ss-pop 1.4s cubic-bezier(.2,.7,.4,1) infinite;opacity:0}@keyframes ss-pop{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),-30px);opacity:0}}' +
    '.ss-pulse{animation:ss-pulse 1.6s ease-in-out infinite}@keyframes ss-pulse{50%{opacity:.35}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = `<defs><linearGradient id="ss-sea" x2="0" y2="1"><stop offset="0" stop-color="${c.sea0}"/><stop offset="1" stop-color="${c.sea1}"/></linearGradient>` +
    `<filter id="ss-blur" filterUnits="userSpaceOnUse" x="-50" y="-20" width="${WIDE + 100}" height="${TALL + 40}"><feGaussianBlur stdDeviation="3"/></filter>` +
    `<filter id="ss-soft" filterUnits="userSpaceOnUse" x="-50" y="-20" width="${WIDE + 100}" height="${TALL + 40}"><feGaussianBlur stdDeviation="0.8"/></filter></defs>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}" preserveAspectRatio="none">${style}${defs}${ground}${life}${sparks}${waiting}</svg>`
  const doing = [mood.busy ? 'the sea quickening while Claude works' : '', mood.waiting ? `a ${mood.isSoft ? 'jelly' : 'lantern'} pulsing at its end` : '', mood.isWin ? 'sparks bursting for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `${mood.isSoft ? 'A strip of the linocut sea, plankton glowing in it' : 'A strip of the cove shore at night, breakers glowing as they roll in'}${color === 'original' ? '' : `, in ${color}`}, above the message box${doing === '' ? '' : `; ${doing}`}` }
}
