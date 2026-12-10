// The Semicolony band, in the style and colour picked on the theme's card.
// - Original: a strip of the specimen sheet, its tinted paper printed with faint dots, small punctuation creatures in the
//   sheet's ink drifting along it.
// - Remix: a strip of the colony's tank, dark water over a sandbed of dots, tadpoles, darters and eels swimming by.
// While Claude works the creatures swim quicker and take their syntax colours; while the next word is yours a cursor
// blinks at the end of the strip; on a win punctuation confetti pops all along it.
import { WIDE, TALL } from './flakes'
import type { BandSky } from './auroraband'

// The same paper and water as the backdrop (the Deck's hooks/colony.ts).
const PAPER: Readonly<Record<BandSky, { paper: string; dot: string; ink: string }>> = {
  original: { paper: '#f1ece0', dot: '#cdcac5', ink: '#4c5266' },
  pink: { paper: '#f7a6cf', dot: '#e07fb2', ink: '#6a1d48' },
  violet: { paper: '#ebe4f8', dot: '#cbc1e7', ink: '#4a3a78' },
  cyan: { paper: '#def1f5', dot: '#b6d6df', ink: '#1f5566' },
  amber: { paper: '#f7ebcf', dot: '#dfcb9e', ink: '#6a4a12' },
  green: { paper: '#e3f1df', dot: '#bcd8b4', ink: '#2f5a2a' },
}
const WATER: Readonly<Record<BandSky, { deep: string; shallow: string; sand: string; ink: string; queen: string }>> = {
  original: { deep: '#0a0f17', shallow: '#16253a', sand: '#2a2f3a', ink: '#7a8499', queen: '#e8c46a' },
  pink: { deep: '#2a1022', shallow: '#4d1f40', sand: '#5a3550', ink: '#c690b4', queen: '#ff8cc6' },
  violet: { deep: '#0d0a19', shallow: '#211838', sand: '#2e2840', ink: '#8f84b0', queen: '#c9a0ff' },
  cyan: { deep: '#05111a', shallow: '#0e2a3c', sand: '#1f3340', ink: '#74a0b4', queen: '#6fe0ff' },
  amber: { deep: '#120d06', shallow: '#2a1f10', sand: '#3a3020', ink: '#a8946c', queen: '#ffc05a' },
  green: { deep: '#06110a', shallow: '#11291a', sand: '#24352a', ink: '#7fa48a', queen: '#8cf09a' },
}
// The creatures' syntax colours: the original's in focus, a day set for the paper and a night set for the water.
const DAY = { semi: '#b83a6b', arrow: '#0d7394', tilde: '#38802a', brace: '#996b0a', at: '#b85c1a', plus: '#734cbf' }
const NIGHT = { semi: '#ee8fb3', arrow: '#73cce0', tilde: '#99d685', brace: '#e6c26b', at: '#f29e66', plus: '#bda3f5' }
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number, shift = 0): string => `-${(((((now / 1000) + shift) % period) + period) % period).toFixed(2)}s`
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export type SemiBandMood = { busy: boolean; waiting: boolean; isWin: boolean; isSoft: boolean }

export function semiBand(now: number, color: BandSky, mood: SemiBandMood): { svg: string; alt: string } {
  const pick = random(2027)
  const quick = mood.busy || mood.isWin ? 0.5 : 1
  const hues = mood.isSoft ? DAY : NIGHT
  const isColoured = mood.busy || mood.isWin || !mood.isSoft
  const p = PAPER[color]
  const w = WATER[color]
  const plain = mood.isSoft ? p.ink : w.ink
  let ground = ''
  if (mood.isSoft) {
    ground = `<rect width="${WIDE}" height="${TALL}" fill="${p.paper}"/>`
    for (let x = 12; x < WIDE; x += 28) for (let y = 8; y < TALL; y += 14) ground += `<rect x="${x + ((y / 14) % 2) * 14}" y="${y}" width="2" height="2" fill="${p.dot}"/>`
    ground += `<rect y="${TALL - 1.5}" width="${WIDE}" height="1.5" fill="${p.dot}"/>`
  } else {
    ground = `<rect width="${WIDE}" height="${TALL}" fill="url(#sb-water)"/><rect y="${TALL - 10}" width="${WIDE}" height="10" fill="${w.sand}" opacity=".8"/>`
    for (let x = 4; x < WIDE; x += 10 + pick() * 12) ground += `<text x="${T(x)}" y="${T(TALL - 1 - pick() * 4)}" font-size="${T(9 + pick() * 4)}" fill="${w.ink}" opacity="${T(0.3 + pick() * 0.4)}">${['.', ',', '_', ':'][Math.floor(pick() * 4)]}</text>`
  }
  // The swimmers: each a glyph crossing the strip on its own lane and pace.
  const KINDS = [[';', 'semi', 18], ['->', 'arrow', 15], ['~~~', 'tilde', 16], ['{}', 'brace', 15], ['@', 'at', 15], ['+', 'plus', 16]] as const
  let swimmers = ''
  const n = mood.busy ? 18 : 11
  for (let k = 0; k < n; k++) {
    const [ch, kind, size] = KINDS[k % KINDS.length] ?? KINDS[0]
    // one pace for all, each a share of the way along, so no two swim on top of each other
    const dur = 36 * quick
    const y = 14 + ((k * 7) % 5) / 4 * (TALL - 26)
    const back = kind === 'arrow' && pick() < 0.4
    const fill = isColoured ? hues[kind] : plain
    swimmers += `<text class="${back ? 'sb-swim sb-back' : 'sb-swim'}" y="${T(y)}" font-size="${size}" font-weight="700" fill="${fill}" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, ((k + pick() * 0.3) / n) * dur)}">${esc(back ? '<-' : ch)}</text>`
  }
  let bubbles = ''
  if (!mood.isSoft) for (let k = 0; k < (mood.busy ? 16 : 6); k++) {
    const dur = 2.5 + pick() * 2
    bubbles += `<circle class="sb-bub" cx="${T(pick() * WIDE)}" cy="${TALL - 8}" r="${T(1.2 + pick() * 1.8)}" fill="none" stroke="${NIGHT.arrow}" stroke-width=".8" style="animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 3)}"/>`
  }
  let confetti = ''
  if (mood.isWin) {
    const marks = [';', '{', '}', '+', '*', '~', '?', '@']
    const colours = Object.values(hues)
    for (let k = 0; k < 34; k++) {
      const dur = 1 + pick() * 0.9
      confetti += `<text class="sb-pop" x="${T(pick() * WIDE)}" y="${TALL - 4}" font-size="${T(12 + pick() * 8)}" font-weight="700" fill="${colours[Math.floor(pick() * colours.length)]}" style="--dx:${T((pick() - 0.5) * 50)}px;animation-duration:${T(dur)}s;animation-delay:${into(now, dur, pick() * 2)}">${esc(marks[Math.floor(pick() * marks.length)] ?? ';')}</text>`
    }
  }
  const cursor = mood.waiting ? `<rect class="sb-cursor" x="${WIDE - 24}" y="10" width="7" height="${TALL - 22}" fill="${mood.isSoft ? p.ink : w.queen}"/>` : ''
  const style = '<style>text{font-family:ui-monospace,"SF Mono",Menlo,monospace}' +
    `.sb-swim{animation:sb-swim 30s linear infinite}@keyframes sb-swim{from{transform:translateX(-60px)}to{transform:translateX(${WIDE + 60}px)}}.sb-back{animation-direction:reverse}` +
    `.sb-bub{animation:sb-bub 3s linear infinite;opacity:0}@keyframes sb-bub{0%{transform:translateY(0);opacity:0}15%{opacity:.7}100%{transform:translateY(-${TALL}px);opacity:0}}` +
    '.sb-pop{animation:sb-pop 1.4s cubic-bezier(.2,.7,.4,1) infinite;opacity:0}@keyframes sb-pop{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),-36px);opacity:0}}' +
    '.sb-cursor{animation:sb-blink 1.05s steps(1) infinite}@keyframes sb-blink{50%{opacity:0}}' +
    '@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>'
  const defs = `<defs><linearGradient id="sb-water" x2="0" y2="1"><stop offset="0" stop-color="${w.deep}"/><stop offset="1" stop-color="${w.shallow}"/></linearGradient></defs>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" width="${WIDE}" height="${TALL}" preserveAspectRatio="none">${style}${defs}${ground}${swimmers}${bubbles}${confetti}${cursor}</svg>`
  const doing = [mood.busy ? 'swimming quicker while Claude works' : '', mood.waiting ? 'a cursor blinking at its end' : '', mood.isWin ? 'punctuation confetti for a win' : ''].filter(Boolean).join(', ')
  return { svg, alt: `${mood.isSoft ? 'A strip of the specimen sheet, punctuation creatures drifting along it' : 'A strip of the colony tank, punctuation creatures swimming over the sand'}${color === 'original' ? '' : `, in ${color}`}, above the message box${doing === '' ? '' : `; ${doing}`}` }
}
