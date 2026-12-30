// The Claude-Boy theme: an old instrument's screen behind the chat, in five phosphors. The still picture under
// the moving scene (claudeboy/scene.ts), which reads its colours from this one's lower left corner. It shows alone where no
// shader plays: Reduce Motion, a weak GPU, a phone.
import { GRAND, HILLS } from './claudeboy/lines'

export type PhosphorColor = 'green' | 'amber' | 'blue' | 'white' | 'red'
export type PhosphorStyle = 'glass' | 'case'
/** deep: round the glass; ground, lit: the glass, dark and where it glows; line, mid, ink, bright: drawn on it, faint to brightest; words: the chat's. */
export type Phosphor = { deep: string; ground: string; lit: string; line: string; mid: string; ink: string; bright: string; words: string }
const of = (deep: string, ground: string, lit: string, line: string, mid: string, ink: string, bright: string, words: string): Phosphor => ({ deep, ground, lit, line, mid, ink, bright, words })
export const PHOSPHORS: Readonly<Record<PhosphorColor, Phosphor>> = {
  green: of('#030903', '#08190a', '#184d1e', '#2b6f30', '#4db653', '#84f07c', '#d2ffc4', '#e4f5de'),
  amber: of('#0a0502', '#1a0d04', '#42240a', '#70430f', '#b9741c', '#ffb648', '#ffe2ab', '#f6ead8'),
  blue: of('#03060b', '#07111d', '#10304a', '#23587c', '#3f93c4', '#84d0f7', '#d3f0ff', '#e2eef6'),
  white: of('#060706', '#111412', '#2a302c', '#4c564f', '#8b988f', '#d3ddd5', '#ffffff', '#eef2ee'),
  red: of('#0a0303', '#1b0807', '#481512', '#79261f', '#c44638', '#ff7f6b', '#ffd2c6', '#f8e7e2'),
}
export const PHOSPHOR_WORDS: Readonly<Record<PhosphorColor, string>> = { green: 'Green', amber: 'Amber', blue: 'Ice blue', white: 'Paper white', red: 'Red' }
export const isPhosphor = (v: unknown): v is PhosphorColor => typeof v === 'string' && Object.hasOwn(PHOSPHORS, v)
export const isPhosphorStyle = (v: unknown): v is PhosphorStyle => v === 'glass' || v === 'case'

const n = (v: number): string => String(Math.round(v * 10) / 10)
// The pulse, 236 points long and over again, in the still's own measure (1600 by 1000 to a window of 1512 by 945 points).
const BEAT = 'l66.7 0l10.6 -10l10.6 10l6.3 14.8l8.5 -94.2l9.5 105.8l9.5 -26.4l14.8 0l12.7 -14.8l16.9 14.8l83.6 0'

/** The still: the glass over the whole window, the valley's lines, the pulse. In the case the edge is olive metal. */
export function phosphorScene(color: PhosphorColor, style: PhosphorStyle): string {
  const p = PHOSPHORS[color]
  const isCase = style === 'case'
  const [left, top, right, bottom] = isCase ? [294, 82, 1547, 862] : [250, 52, 1591, 990]
  const middle = (left + right) / 2
  // (its sides bow out a little, as an old tube's did)
  const glass = `M${left + 44} ${top + 8}Q${middle} ${top - 6} ${right - 44} ${top + 8}Q${right - 10} ${top + 10} ${right - 8} ${top + 44}Q${right + 6} ${(top + bottom) / 2} ${right - 8} ${bottom - 44}Q${right - 10} ${bottom - 10} ${right - 44} ${bottom - 8}Q${middle} ${bottom + 6} ${left + 44} ${bottom - 8}Q${left + 10} ${bottom - 10} ${left + 8} ${bottom - 44}Q${left - 6} ${(top + bottom) / 2} ${left + 8} ${top + 44}Q${left + 10} ${top + 10} ${left + 44} ${top + 8}Z`
  const beats = Array.from({ length: 6 }, () => BEAT).join('')
  // In order as claudeboy/scene.ts reads them: ground, lit, mid, ink, bright, deep; 8 by 5 units each, under the sidebar's corner.
  const swatches = [p.ground, p.lit, p.mid, p.ink, p.bright, p.deep].map((one, at) => `<path d="M${at * 8} 995h8v5h-8Z" fill="${one}"/>`).join('')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="none">' +
    `<defs><radialGradient id="ph-lit" gradientUnits="userSpaceOnUse" cx="${n(middle)}" cy="450" r="780"><stop offset="0" stop-color="${p.lit}" stop-opacity=".86"/><stop offset=".5" stop-color="${p.lit}" stop-opacity=".43"/><stop offset="1" stop-color="${p.lit}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="ph-calm" gradientUnits="userSpaceOnUse" x1="460" y1="0" x2="1380" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".1" stop-color="#6b6b6b"/><stop offset=".9" stop-color="#6b6b6b"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="ph-hush" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000"><path d="M0 0H1600V1000H0Z" fill="url(#ph-calm)"/></mask>` +
    '<linearGradient id="ph-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#65614a"/><stop offset=".25" stop-color="#4a4736"/><stop offset="1" stop-color="#201f18"/></linearGradient>' +
    `<pattern id="ph-scan" width="8" height="3.2" patternUnits="userSpaceOnUse"><path d="M0 0H8V1.2H0Z" fill="#000" opacity=".2"/></pattern><clipPath id="ph-glass"><path d="${glass}"/></clipPath></defs>` +
    `<path d="M0 0H1600V1000H0Z" fill="${isCase ? 'url(#ph-metal)' : p.deep}"/>${isCase ? `<path d="${glass}" fill="none" stroke="#0c0b08" stroke-width="14"/>` : ''}` +
    `<g clip-path="url(#ph-glass)"><path d="${glass}" fill="${p.ground}"/><path d="${glass}" fill="url(#ph-lit)"/>` +
    `<g mask="url(#ph-hush)" fill="none" stroke-linejoin="round"><path d="${HILLS}" stroke="${p.mid}" stroke-width="1" opacity=".42"/><path d="${GRAND}" stroke="${p.mid}" stroke-width="1.4" opacity=".62"/>` +
    `<path d="M${left} 688${beats}" stroke="${p.ink}" stroke-width="7" opacity=".1"/><path d="M${left} 688${beats}" stroke="${p.ink}" stroke-width="2" opacity=".5"/></g>` +
    `<path d="${glass}" fill="url(#ph-scan)"/></g><path d="${glass}" fill="none" stroke="${p.mid}" stroke-width="1.4" opacity=".45"/>${swatches}</svg>`
  )
}

/** What the scene is told for the temperature where there is none to tell. */
export const NO_TEMP = -60
/** What the scene is told. `mood`: 0 at rest, 1 working, 2 waiting for you, 3 trouble; `look`: the case, and whether the Deck is open.
 * `at`: the hour, 16.5 for half past four; `temp`: degrees where you are, in the units of the place; null while no place is set. */
export const phosphorKnobs = (given: { style: PhosphorStyle; isDeckOpen: boolean; busy: boolean; waiting: boolean; trouble: boolean; isWin: boolean; at: number; temp: number | null; isMetric: boolean }): Record<string, number> => ({
  mood: given.trouble ? 3 : given.busy ? 1 : given.waiting ? 2 : 0,
  win: given.isWin ? 1 : 0,
  look: (given.style === 'case' ? 1 : 0) + (given.isDeckOpen ? 2 : 0),
  hour: Math.floor(given.at + 0.001) % 24,
  minute: Math.floor(((given.at + 0.001) % 1) * 60),
  temp: given.temp === null ? NO_TEMP : Math.min(196, Math.max(NO_TEMP + 1, Math.round(given.temp))),
  metric: given.isMetric ? 1 : 0,
})
