// Semicolony, in six colours sharing Aurora's colour names (Classic is the original's own cream and grey).
// The Semicolony of Anthropic's Theme Examples (Apache-2.0), ported in ./colony: a one-bit specimen sheet where code
// punctuation lives as small creatures, magnified under a loupe at the pointer. It plays on the GPU over its still; here
// the still's paper and the shader's ink take the colour picked, always a light sheet (Pink is Barbie pink). While Claude
// works the hidden life of the sheet shows faintly everywhere; for a win the whole sheet comes into focus.
import type { AuroraColor } from './aurora'
import { semicolonySvg } from './colony/still'

// The Original's paper, in the still's four inks (paper, two faint printings, the label ink), and the shader's ink tone.
export type ColonyPaper = { paper: string; dot: string; rule: string; label: string; ink: readonly [number, number, number]; tone: number }
export const COLONY_PAPERS: Readonly<Record<AuroraColor, ColonyPaper>> = {
  original: { paper: '#f1ece0', dot: '#dcd8d0', rule: '#cdcac5', label: '#4c5266', ink: [0.3, 0.32, 0.4], tone: 0 },
  pink: { paper: '#f7a6cf', dot: '#ec8cbd', rule: '#e07fb2', label: '#6a1d48', ink: [0.4, 0.08, 0.28], tone: 1 },
  violet: { paper: '#ebe4f8', dot: '#d8cfef', rule: '#cbc1e7', label: '#4a3a78', ink: [0.3, 0.22, 0.52], tone: 1 },
  cyan: { paper: '#def1f5', dot: '#c6e2e9', rule: '#b6d6df', label: '#1f5566', ink: [0.1, 0.33, 0.42], tone: 1 },
  amber: { paper: '#f7ebcf', dot: '#e9d8b0', rule: '#dfcb9e', label: '#6a4a12', ink: [0.42, 0.3, 0.08], tone: 1 },
  green: { paper: '#e3f1df', dot: '#cbe3c4', rule: '#bcd8b4', label: '#2f5a2a', ink: [0.18, 0.36, 0.16], tone: 1 },
}
/** The Original's still, its paper in the colour picked. */
export function colonyStill(color: AuroraColor): string {
  const p = COLONY_PAPERS[color]
  return semicolonySvg()
    .replace('light-dark(#f1ece0, #13161c)', p.paper)
    .replace('light-dark(#dcd8d0, #272a32)', p.dot)
    .replace('light-dark(#cdcac5, #343841)', p.rule)
    .replace('light-dark(#4c5266, #a8b0c2)', p.label)
}
/** The Original shader's knobs for the colour picked and the session's mood. */
export const colonyKnobs = (color: AuroraColor, busy: boolean, party: number): Record<string, number> => {
  const p = COLONY_PAPERS[color]
  return { busy: busy ? 1 : 0, fw: party === 0 ? 0 : 1, tone: p.tone, ir: p.ink[0], ig: p.ink[1], ib: p.ink[2] }
}
