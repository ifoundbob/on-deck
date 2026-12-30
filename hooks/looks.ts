import type { ThemeSetArgs } from 'claude-code'

import { PAINTS } from './deckamp'
import { ribbonScene } from './ribbons'
import { codeRainScene } from './code-rain'
import { antfarmScene } from './antfarm'
import { AURORA_PAINTS, auroraScene } from './aurora'
import { COLONY_PAPERS, colonyStill } from './colony'
import { EMBER_PAINTS, emberSoft } from './ember'
import { SPARKLE_INKS, sparkleStill } from './sparkle'
import { CUTLINE_LOOP } from './cutline'
import { PHOSPHORS, phosphorScene } from './claudeboy'
import { CLAUDEBOY_COLORS, ANTFARM_COLORS, AURORA_ORIGINAL_COLORS, CUTLINE_COLORS, EMBER_ORIGINAL_COLORS, SEMI_PAPER_ORIGINAL_COLORS, SPARKLE_ORIGINAL_COLORS, DECKAMP_COLORS, CODE_RAIN_COLORS, FROZEN_COLORS, PATISSERIE_COLORS, REEF_COLORS, VEGAS_COLORS } from './colors'
import { FROZEN_NIGHTCLOSED, FROZEN_NIGHTOPEN } from './frozen/still'
import { googieScene } from './googie'
import type { Layout } from './neon'
import { shopWindow } from './patisserie'
import { paintOf, paperSheet } from './paper'
import { tankStill } from './reef/still'
import { vegasScene } from './vegas'

// The line that sets a show off. The slot machine has to lead it, so that the word can be talked about freely.
export const WON = /^[^\p{L}\n]*🎰\s*\**jackpot\**[:!\s]*(.*)$/imu
export const RULE = {
  id: 'on-deck:jackpot',
  scope: 'session',
  text:
    "# Jackpot\n\nWhen a piece of the person's work is truly finished, put this on a line of its own in your reply: `🎰 Jackpot: <what was won, six words at most>`. It sets off a show on their screen, so it has to be earned: what they asked for is built, checked, and in use or approved. " +
    'Use it once for each piece of work. Leave it out for answers, plans, small fixes, partial steps, and anything unchecked or waiting on them.',
} as const

export type Name = 'claudeboy' | 'reef' | 'deckamp' | 'googie' | 'code-rain' | 'vegas' | 'frozen' | 'antfarm' | 'cutline' | 'patisserie' | 'paper' | 'borealis' | 'hearth' | 'semi' | 'sparkle'
type Look = { command: string; title: string; alt: string; sources: Record<Layout, string>; theme: ThemeSetArgs }

const CODE = codeRainScene()
const VEGAS_STILL = vegasScene()
const AMP_STILL = ribbonScene({ night: PAINTS.classic.ground, accent: PAINTS.classic.gold, second: PAINTS.classic.led, bright: PAINTS.classic.led })
const REEF_STILL = tankStill()
const FARM = antfarmScene()
// The shop at rest, by day, for where nothing else draws it.
// Pressed Paper at rest, in its default ink, for where nothing else draws it.
const SHEET = paperSheet({ ink: 'pink', shade: 3, busy: false, waiting: false, trouble: false, party: false, still: true, now: 0 }).svg
const SHOP = shopWindow({ hour: 'day', busy: false, waitingSince: 0, trouble: false, party: false, now: 0 }).svg
// Our versions of four Theme Examples themes (Apache-2.0), each with the Original ported and, for three, our Remix.
const AURORA_STILL = auroraScene({ color: 'original', busy: false, waiting: false, trouble: false, party: 0, now: 0 }).svg
const EMBER_STILL = emberSoft({ color: 'original', busy: false, waiting: false, trouble: false, party: 0, now: 0 }).svg
const SEMI_STILL = colonyStill('original')
const SPARKLE_STILL = sparkleStill('original')
const dark = (scene: Name, tint: string, opacity: number): ThemeSetArgs => ({ backdrop: { scene, glass: { blur: 8, tint, opacity } }, overrideColorScheme: 'dark' })

export const LOOKS: Record<Name, Look> = {
  deckamp: {
    command: 'deckamp', title: 'DECKAMP', alt: 'Thin ribbons of light drifting slowly in the dark, in the colours of the player',
    sources: { edges: AMP_STILL, gaps: AMP_STILL },
    theme: { ...dark('deckamp', '#0e0e1a', 0.55), colors: DECKAMP_COLORS },
  },
  googie: {
    command: 'googie', title: 'Googie Signs', alt: 'Neon motel and cocktail signs beside a desert road at dusk',
    sources: { edges: googieScene(), gaps: googieScene('gaps') },
    theme: dark('googie', '#10122a', 0.45),
  },
  frozen: {
    command: 'frozen', title: 'Frozen Lake', alt: 'A frozen lake seen from above: cracks in the ice, open water with kayaks, skaters, snow drifts and a lit village on the shore',
    sources: { edges: FROZEN_NIGHTCLOSED, gaps: FROZEN_NIGHTOPEN },
    theme: { ...dark('frozen', '#08121d', 0.5), colors: FROZEN_COLORS },
  },
  vegas: {
    command: 'vegas', title: 'Vegas', alt: 'The Las Vegas skyline from the desert: the pyramid and its beam, the High Roller, the Sphere and the Welcome to Las Vegas sign, lit for the hour',
    sources: { edges: VEGAS_STILL, gaps: VEGAS_STILL },
    theme: { ...dark('vegas', '#141317', 0.48), colors: VEGAS_COLORS },
  },
  'code-rain': {
    command: 'code-rain', title: 'Code Rain', alt: 'Code falling down a black screen',
    sources: { edges: CODE, gaps: CODE },
    theme: { ...dark('code-rain', '#030c07', 0.55), colors: CODE_RAIN_COLORS },
  },
  antfarm: {
    command: 'antfarm', title: 'Ant Farm', alt: 'A glass ant farm in a wooden frame: a farmyard on the grass above, bands of sand and soil below, with tunnels the colony digs as it works',
    sources: { edges: FARM, gaps: FARM },
    theme: { ...dark('antfarm', '#140d08', 0.5), colors: ANTFARM_COLORS },
  },
  claudeboy: {
    command: 'claudeboy', title: 'Claude-Boy', alt: 'The screen of an old wrist instrument: a valley in thin glowing contour lines, a pulse running across it, the hour on the left and the temperature outside on the right',
    sources: { edges: phosphorScene('green', 'glass'), gaps: phosphorScene('green', 'glass') },
    theme: { ...dark('claudeboy', PHOSPHORS.green.ground, 0.6), colors: CLAUDEBOY_COLORS.green },
  },
  reef: {
    command: 'reef', title: 'Reef Tank', alt: 'A saltwater reef tank: coral and sponges on two rock reefs, with a school of chromis, a pair of clownfish, a yellow tang and a blue one',
    sources: { edges: REEF_STILL, gaps: REEF_STILL },
    theme: { ...dark('reef', '#071a28', 0.6), colors: REEF_COLORS },
  },
  cutline: {
    command: 'cutline', title: 'Cutline', alt: 'An arena seen from overhead, a dark etched deck with raised panels, where riders duel in square turns, each pulling a wall of light behind it',
    sources: { edges: CUTLINE_LOOP, gaps: CUTLINE_LOOP },
    theme: { ...dark('cutline', '#07101d', 0.5), colors: CUTLINE_COLORS },
  },
  // Always the light pink look: the Deck and the gauge ink dark on pale pink, so the app's own words are dark too,
  // whatever mode the person keeps. After hours is the shop's to show, not the app's.
  patisserie: {
    command: 'patisserie', title: 'Pâtisserie', alt: 'A pink pastry shop window seen from the street, under a striped awning: a three-tier cake on a gold stand, a teacup, a cupcake under a glass cloche and a tower of macarons on a marble counter',
    sources: { edges: SHOP, gaps: SHOP },
    theme: { colors: PATISSERIE_COLORS, backdrop: { scene: 'patisserie', glass: { blur: 8, tint: '#fbe3ec', opacity: 0.45 } }, overrideColorScheme: 'light' },
  },
  // Pressed Paper: one ink, any of eleven in ten shades; the colours here are its default, pink 3, and the Deck puts
  // the chosen ink's own on (themeOf).
  paper: {
    command: 'paper', title: 'Pressed Paper', alt: 'A sheet of handmade paper in one colour, soft leaf shadows lying across it and a patch of sunlight drifting over it',
    sources: { edges: SHEET, gaps: SHEET },
    theme: { colors: PATISSERIE_COLORS, backdrop: { scene: 'paper', glass: { blur: 8, tint: paintOf('pink', 3).paper, opacity: 0.45 } }, overrideColorScheme: 'light' },
  },
  borealis: {
    command: 'aurora', title: 'Aurora Borealis', alt: 'Northern lights over a starry sky, mountains with pines, a cabin with a lit window, and a still lake',
    sources: { edges: AURORA_STILL, gaps: AURORA_STILL },
    theme: { backdrop: { scene: 'borealis', glass: { blur: 8, tint: AURORA_PAINTS.original.sky1, opacity: 0.5 } }, overrideColorScheme: 'dark', colors: AURORA_ORIGINAL_COLORS },
  },
  hearth: {
    command: 'ember', title: 'Ember Hearth', alt: 'A warm glow in the bottom corners and soft embers rising',
    sources: { edges: EMBER_STILL, gaps: EMBER_STILL },
    theme: { backdrop: { scene: 'hearth', glass: { blur: 12, tint: EMBER_PAINTS.original.tint, opacity: 0.3 } }, overrideColorScheme: 'dark', colors: EMBER_ORIGINAL_COLORS },
  },
  semi: {
    command: 'semicolony', title: 'Semicolony', alt: 'A specimen sheet where code punctuation lives as small creatures',
    sources: { edges: SEMI_STILL, gaps: SEMI_STILL },
    theme: { backdrop: { scene: 'semi', glass: { blur: 16, tint: COLONY_PAPERS.original.paper, opacity: 0.6 } }, overrideColorScheme: 'light', colors: SEMI_PAPER_ORIGINAL_COLORS },
  },
  sparkle: {
    command: 'sparkle', title: 'Sea Sparkle', alt: 'A three-ink linocut of a night sea, plankton glowing where it is stirred',
    sources: { edges: SPARKLE_STILL, gaps: SPARKLE_STILL },
    theme: { backdrop: { scene: 'sparkle', glass: { blur: 16, tint: SPARKLE_INKS.original.tint, opacity: 0.6 } }, overrideColorScheme: 'dark', colors: SPARKLE_ORIGINAL_COLORS },
  },
}

export const isName = (value: unknown): value is Name => typeof value === 'string' && Object.hasOwn(LOOKS, value)
