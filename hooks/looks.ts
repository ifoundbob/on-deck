import type { ThemeSetArgs } from 'claude-code'

import { bobampScene } from './bobamp'
import { codeRainScene } from './code-rain'
import { BOBAMP_COLORS, CODE_RAIN_COLORS, CODE_RAIN_RED_COLORS } from './colors'
import { googieScene } from './googie'
import type { Layout } from './neon'

export const JACKPOT = 'bobamp-jackpot'
// The line that sets a show off. The slot machine has to lead it, so that the word can be talked about freely.
export const WON = /^[^\p{L}\n]*🎰\s*\**jackpot\**[:!\s]*(.*)$/imu
export const RULE = {
  id: 'on-deck:jackpot',
  scope: 'session',
  text:
    "# Jackpot\n\nWhen a piece of the person's work is truly finished, put this on a line of its own in your reply: `🎰 Jackpot: <what was won, six words at most>`. It sets off a show on their screen, so it has to be earned: what they asked for is built, checked, and in use or approved. " +
    'Use it once for each piece of work. Leave it out for answers, plans, small fixes, partial steps, and anything unchecked or waiting on them.',
} as const

export type Name = 'bobamp' | 'googie' | 'code-rain' | 'code-rain-red'
type Look = { command: string; title: string; alt: string; sources: Record<Layout, string>; theme: ThemeSetArgs }

const CODE = codeRainScene()
const RED_CODE = codeRainScene('red')
const dark = (scene: Name, tint: string, opacity: number): ThemeSetArgs => ({ backdrop: { scene, glass: { blur: 8, tint, opacity } }, overrideColorScheme: 'dark' })

export const LOOKS: Record<Name, Look> = {
  bobamp: {
    command: 'bobamp', title: 'BOBAMP', alt: 'A music player, equalizer and playlist beside a tall green and yellow spectrum',
    sources: { edges: bobampScene(), gaps: bobampScene('gaps', false) },
    theme: { ...dark('bobamp', '#0e0e1a', 0.55), colors: BOBAMP_COLORS },
  },
  googie: {
    command: 'googie', title: 'Googie Signs', alt: 'Neon motel and cocktail signs beside a desert road at dusk',
    sources: { edges: googieScene(), gaps: googieScene('gaps') },
    theme: dark('googie', '#10122a', 0.45),
  },
  'code-rain': {
    command: 'code-rain', title: 'Code Rain', alt: 'Green code falling down a black screen',
    sources: { edges: CODE, gaps: CODE },
    theme: { ...dark('code-rain', '#030c07', 0.55), colors: CODE_RAIN_COLORS },
  },
  'code-rain-red': {
    command: 'code-rain-red', title: 'Code Rain, Red', alt: 'Dark red code falling down a black screen',
    sources: { edges: RED_CODE, gaps: RED_CODE },
    theme: { ...dark('code-rain-red', '#0d0304', 0.55), colors: CODE_RAIN_RED_COLORS },
  },
}

export const isName = (value: unknown): value is Name => typeof value === 'string' && Object.hasOwn(LOOKS, value)
