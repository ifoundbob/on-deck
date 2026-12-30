import { makeColors } from './make-colors.js'

// A green terminal. Success is a paler green than the accent, so that the two stay apart.
export const { theme: CODE_RAIN_COLORS, problems: CODE_RAIN_PROBLEMS } = makeColors({
  label: 'Code rain',
  only: 'dark',
  roles: { accent: '#1fa35a', danger: '#ff6a5a', success: '#8fd6a8', warning: '#e0b23a', pro: '#7fc4b0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#050d09',
        'surface-1': '#09130d',
        'surface-2': '#0d1812',
        'surface-3': '#111e17',
        'text-primary': '#e2f7ea',
        'text-secondary': '#b5d6c2',
        'text-muted': '#8fb39e',
      },
    },
  },
})

// The same terminal in dark red. Errors lean orange so the two reds stay apart.
export const { theme: CODE_RAIN_RED_COLORS, problems: CODE_RAIN_RED_PROBLEMS } = makeColors({
  label: 'Code rain, red',
  only: 'dark',
  roles: { accent: '#b3162a', danger: '#ff7a3d', success: '#6fb07c', warning: '#e0a63a', pro: '#c9a0a4' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e0506',
        'surface-1': '#14080a',
        'surface-2': '#190c0e',
        'surface-3': '#1f1012',
        'text-primary': '#f8e6e5',
        'text-secondary': '#dbbcbc',
        'text-muted': '#b89698',
      },
    },
  },
})

// The old player: slate metal, the playlist's blue for what is picked, green for its lettering.
export const { theme: DECKAMP_COLORS, problems: DECKAMP_PROBLEMS } = makeColors({
  label: 'DECKAMP',
  only: 'dark',
  roles: { accent: '#3350d8', danger: '#ff6a4a', success: '#3ecf54', warning: '#e0b23a', pro: '#d8b45a' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0d17',
        'surface-1': '#12121e',
        'surface-2': '#171725',
        'surface-3': '#1c1c2c',
        'text-primary': '#eeeff6',
        'text-secondary': '#c8cadb',
        'text-muted': '#a3a6bd',
      },
    },
  },
})

export const { theme: VEGAS_COLORS, problems: VEGAS_PROBLEMS } = makeColors({
  label: 'Vegas night',
  only: 'dark',
  roles: { accent: '#e3173a', danger: '#ff6a3d', success: '#5fae6e', warning: '#e0a63a', pro: '#a9b4be' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#141317',
        'surface-1': '#19181c',
        'surface-2': '#1d1c21',
        'surface-3': '#212025',
        'text-primary': '#f3f1f2',
        'text-secondary': '#cfcdd1',
        'text-muted': '#aaa8ae',
      },
    },
  },
})

// A green terminal. Success is a paler green than the accent, so that the two stay apart.

export const { theme: FROZEN_COLORS, problems: FROZEN_PROBLEMS } = makeColors({
  label: 'Frozen lake',
  only: 'dark',
  roles: { accent: '#5fb4e8', danger: '#ff6b5e', success: '#6fcf97', warning: '#f2b84b', pro: '#b9a6f0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#08121d',
        'surface-1': '#0c1824',
        'surface-2': '#101d2b',
        'surface-3': '#132233',
        'text-primary': '#eef5fb',
        'text-secondary': '#c9d6e3',
        'text-muted': '#a3b4c6',
      },
    },
  },
})

// Code Rain in more colours: a cyan terminal, an amber one and a violet one.
export const { theme: CODE_RAIN_CYAN_COLORS, problems: CODE_RAIN_CYAN_COLORS_PROBLEMS } = makeColors({
  label: 'Code Rain, cyan',
  only: 'dark',
  roles: { accent: '#1f8fb3', danger: '#ff6a5a', success: '#8fd6c4', warning: '#e0b23a', pro: '#9fb8e0' },
  dark: { gray: { anchors: { 'surface-0': '#040b0e', 'surface-1': '#081217', 'surface-2': '#0c171d', 'surface-3': '#101d24', 'text-primary': '#e2f4f8', 'text-secondary': '#b5d2dc', 'text-muted': '#8fadb8' } } },
})

export const { theme: CODE_RAIN_AMBER_COLORS, problems: CODE_RAIN_AMBER_COLORS_PROBLEMS } = makeColors({
  label: 'Code Rain, amber',
  only: 'dark',
  roles: { accent: '#b3781f', danger: '#ff5a5a', success: '#9fd68f', warning: '#e0d23a', pro: '#c9b08a' },
  dark: { gray: { anchors: { 'surface-0': '#0d0904', 'surface-1': '#140e07', 'surface-2': '#19130a', 'surface-3': '#1f170d', 'text-primary': '#f8efe0', 'text-secondary': '#dccdb5', 'text-muted': '#b8a68f' } } },
})

export const { theme: CODE_RAIN_VIOLET_COLORS, problems: CODE_RAIN_VIOLET_COLORS_PROBLEMS } = makeColors({
  label: 'Code Rain, violet',
  only: 'dark',
  roles: { accent: '#8a4fd1', danger: '#ff6a7a', success: '#8fd6a8', warning: '#e0b23a', pro: '#b8a0e0' },
  dark: { gray: { anchors: { 'surface-0': '#0a060e', 'surface-1': '#100a16', 'surface-2': '#150e1c', 'surface-3': '#1a1223', 'text-primary': '#f0e6f8', 'text-secondary': '#d2c2dc', 'text-muted': '#ae9cbc' } } },
})

// And pink.
export const { theme: CODE_RAIN_PINK_COLORS, problems: CODE_RAIN_PINK_COLORS_PROBLEMS } = makeColors({
  label: 'Code Rain, pink',
  only: 'dark',
  roles: { accent: '#c2407f', danger: '#ff6a5a', success: '#8fd6a8', warning: '#e0b23a', pro: '#d0a0d8' },
  dark: { gray: { anchors: { 'surface-0': '#0e0509', 'surface-1': '#160a10', 'surface-2': '#1c0e15', 'surface-3': '#23121b', 'text-primary': '#f8e6ef', 'text-secondary': '#dcc2cf', 'text-muted': '#bc9cad' } } },
})

// DECKAMP in its other skins: Chrome Sunset, Glacier and Ember.
export const { theme: DECKAMP_SUNSET_COLORS, problems: DECKAMP_SUNSET_PROBLEMS } = makeColors({
  label: 'DECKAMP, Chrome Sunset',
  only: 'dark',
  roles: { accent: '#c23a8e', danger: '#ff6a5a', success: '#7fd68f', warning: '#ffb02e', pro: '#ff9a4a' },
  dark: { gray: { anchors: { 'surface-0': '#120913', 'surface-1': '#190d1a', 'surface-2': '#1f1120', 'surface-3': '#261527', 'text-primary': '#f8eaf3', 'text-secondary': '#dcc4d6', 'text-muted': '#b89cb1' } } },
})

export const { theme: DECKAMP_GLACIER_COLORS, problems: DECKAMP_GLACIER_PROBLEMS } = makeColors({
  label: 'DECKAMP, Glacier',
  only: 'dark',
  roles: { accent: '#2f7fd6', danger: '#ff6a6a', success: '#7fe0b0', warning: '#e0c23a', pro: '#86ecff' },
  dark: { gray: { anchors: { 'surface-0': '#070c15', 'surface-1': '#0b111c', 'surface-2': '#0f1622', 'surface-3': '#141b29', 'text-primary': '#eaf4fb', 'text-secondary': '#c2d4e2', 'text-muted': '#9db1c2' } } },
})

export const { theme: DECKAMP_EMBER_COLORS, problems: DECKAMP_EMBER_PROBLEMS } = makeColors({
  label: 'DECKAMP, Ember',
  only: 'dark',
  roles: { accent: '#c8551e', danger: '#ff5a4a', success: '#9fd67f', warning: '#ffb43a', pro: '#ec5a32' },
  dark: { gray: { anchors: { 'surface-0': '#100a06', 'surface-1': '#170f09', 'surface-2': '#1d140c', 'surface-3': '#241910', 'text-primary': '#f9efe4', 'text-secondary': '#dfcdb9', 'text-muted': '#bba790' } } },
})

export const { theme: ANTFARM_COLORS, problems: ANTFARM_PROBLEMS } = makeColors({
  label: 'Ant farm',
  only: 'dark',
  roles: { accent: '#e08a3a', danger: '#ff6a5a', success: '#8cc46a', warning: '#e8c24a', pro: '#c9a46c' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140d08',
        'surface-1': '#19110b',
        'surface-2': '#1e150e',
        'surface-3': '#241a12',
        'text-primary': '#f5ede3',
        'text-secondary': '#d6cabb',
        'text-muted': '#b0a291',
      },
    },
  },
})

export const { theme: CUTLINE_COLORS, problems: CUTLINE_PROBLEMS } = makeColors({
  label: 'Cutline',
  only: 'dark',
  roles: { accent: '#3fe0eb', danger: '#ff6a5a', success: '#9dff5a', warning: '#ff9a4e', pro: '#ff844e' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07101d',
        'surface-1': '#0b1626',
        'surface-2': '#101d2f',
        'surface-3': '#152538',
        'text-primary': '#e8f6fb',
        'text-secondary': '#c3d6df',
        'text-muted': '#93a9b5',
      },
    },
  },
})

// Pâtisserie: rose-tinted paper by day, a plum shop after hours; the person's own messages in a raspberry-pink bubble by
// day and a deep rose one by night.
const { theme: PATISSERIE_THEME, problems: PATISSERIE_PROBLEMS } = makeColors({
  label: 'Pâtisserie',
  roles: { accent: '#d63f7a', danger: '#c2362f', success: '#4f8a4a', warning: '#b5741a', pro: '#8a5bb0' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f9e2eb',
        'surface-1': '#fcecf2',
        'surface-2': '#fff5f8',
        'text-primary': '#3a1626',
        'text-secondary': '#5e3045',
        'text-muted': '#7a465d',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#22121a',
        'surface-1': '#2b1722',
        'surface-2': '#331c29',
        'surface-3': '#3a202f',
        'text-primary': '#fbe9f0',
        'text-secondary': '#e8c8d6',
        'text-muted': '#c79db0',
      },
    },
  },
})
export { PATISSERIE_PROBLEMS }
export const PATISSERIE_COLORS = {
  ...PATISSERIE_THEME,
  inputs: {
    ...PATISSERIE_THEME.inputs,
    light: { ...PATISSERIE_THEME.inputs?.light, 'bg-user-message': '#f6bcd0', 'text-user-message': '#3a1626' } as const,
    dark: { ...PATISSERIE_THEME.inputs?.dark, 'bg-user-message': '#6e2847', 'text-user-message': '#fbe9f0' } as const,
  },
}

// Aurora in each of its colours: the night sky's dark blue-black, the lights for the accent.
const aurora = (label: string, accent: string, pro: string, s: readonly [string, string, string, string], t: readonly [string, string, string]) =>
  makeColors({
    label: `Aurora, ${label}`,
    only: 'dark',
    roles: { accent, danger: '#ff6a5a', success: '#7fd6a0', warning: '#e0b23a', pro },
    dark: { gray: { anchors: { 'surface-0': s[0], 'surface-1': s[1], 'surface-2': s[2], 'surface-3': s[3], 'text-primary': t[0], 'text-secondary': t[1], 'text-muted': t[2] } } },
  })
export const { theme: AURORA_ORIGINAL_COLORS, problems: AURORA_ORIGINAL_PROBLEMS } = aurora('green and violet', '#2fae7a', '#9f7bff', ['#090b1c', '#0d1024', '#11152b', '#161a33'], ['#e6ecf8', '#bfc8dc', '#97a2ba'])
export const { theme: AURORA_PINK_COLORS, problems: AURORA_PINK_PROBLEMS } = aurora('pink', '#d4508c', '#d08cff', ['#2a1424', '#331a2c', '#3c2034', '#45263c'], ['#fbeaf3', '#e6cadb', '#c8a8bb'])
export const { theme: AURORA_VIOLET_COLORS, problems: AURORA_VIOLET_PROBLEMS } = aurora('violet', '#8a5ce0', '#ff7bd5', ['#0c081c', '#110c24', '#16102b', '#1b1433'], ['#ece6f8', '#c9c0dc', '#a39aba'])
export const { theme: AURORA_CYAN_COLORS, problems: AURORA_CYAN_PROBLEMS } = aurora('cyan', '#1f9fbf', '#7b9fff', ['#060d1a', '#0a1322', '#0e1829', '#121e31'], ['#e2f1f8', '#bcd2dc', '#94adba'])
export const { theme: AURORA_AMBER_COLORS, problems: AURORA_AMBER_PROBLEMS } = aurora('amber', '#c98a1e', '#ff8a6a', ['#100b06', '#17100a', '#1d150e', '#241a12'], ['#f8efe2', '#dccfbc', '#baa992'])
export const { theme: AURORA_GREEN_COLORS, problems: AURORA_GREEN_PROBLEMS } = aurora('green', '#2fa84a', '#b8e05d', ['#06100b', '#0a160f', '#0e1c14', '#12231a'], ['#e4f6ea', '#bfd8c6', '#97b4a0'])

// Aurora, Original style in pink: ballerina pink, a light theme (after the Pâtisserie's, a shade cooler).
export const { theme: AURORA_BALLET_COLORS, problems: AURORA_BALLET_PROBLEMS } = makeColors({
  label: 'Aurora, ballerina pink',
  only: 'light',
  roles: { accent: '#d14a86', danger: '#c2362f', success: '#4f8a4a', warning: '#b5741a', pro: '#9a5bc0' },
  light: { gray: { anchors: { 'surface-0': '#fbe6ee', 'surface-1': '#fdeef3', 'surface-2': '#fff6f9', 'text-primary': '#3a1630', 'text-secondary': '#5e3050', 'text-muted': '#7a4666' } } },
})

// Ember Hearth in each of its colours: a warm near-black, the fire for the accent. Original + Pink
// borrows Aurora's light Barbie pink.
const ember = (label: string, accent: string, s: readonly [string, string, string, string], t: readonly [string, string, string]) =>
  makeColors({
    label: `Ember Hearth, ${label}`,
    only: 'dark',
    roles: { accent, danger: '#ff6a5a', success: '#7fd6a0', warning: '#e0b23a', pro: '#c9a0ff' },
    dark: { gray: { anchors: { 'surface-0': s[0], 'surface-1': s[1], 'surface-2': s[2], 'surface-3': s[3], 'text-primary': t[0], 'text-secondary': t[1], 'text-muted': t[2] } } },
  })
export const { theme: EMBER_ORIGINAL_COLORS, problems: EMBER_ORIGINAL_PROBLEMS } = ember('classic', '#e0602a', ['#120a0b', '#1a0f10', '#211315', '#29181a'], ['#f8ebe4', '#dcc8bf', '#b8a297'])
export const { theme: EMBER_PINK_COLORS, problems: EMBER_PINK_PROBLEMS } = ember('pink', '#d4508c', ['#14080f', '#1c0c16', '#23101c', '#2b1523'], ['#fbe8f1', '#dfc6d3', '#bba0ae'])
export const { theme: EMBER_VIOLET_COLORS, problems: EMBER_VIOLET_PROBLEMS } = ember('violet', '#8a5ce0', ['#0d0914', '#130d1c', '#191123', '#1f152b'], ['#ede6f8', '#cbc0dc', '#a59aba'])
export const { theme: EMBER_CYAN_COLORS, problems: EMBER_CYAN_PROBLEMS } = ember('cyan', '#1f9fbf', ['#070c11', '#0b1219', '#0f1720', '#131d28'], ['#e2f1f8', '#bcd2dc', '#94adba'])
export const { theme: EMBER_AMBER_COLORS, problems: EMBER_AMBER_PROBLEMS } = ember('amber', '#c98a1e', ['#110c07', '#18120b', '#1e170f', '#251c13'], ['#f8efe2', '#dccfbc', '#baa992'])
export const { theme: EMBER_GREEN_COLORS, problems: EMBER_GREEN_PROBLEMS } = ember('green', '#2fa84a', ['#070f0a', '#0b150f', '#0f1b14', '#13221a'], ['#e4f6ea', '#bfd8c6', '#97b4a0'])

// Semicolony in each of its colours: always the light paper of the specimen sheet, its ink the accent.
const semiPaper = (label: string, accent: string, s: readonly [string, string, string], t: readonly [string, string, string]) =>
  makeColors({
    label: `Semicolony, ${label} paper`,
    only: 'light',
    roles: { accent, danger: '#c2362f', success: '#3f7a3a', warning: '#a5640a', pro: '#7a4fb0' },
    light: { gray: { anchors: { 'surface-0': s[0], 'surface-1': s[1], 'surface-2': s[2], 'text-primary': t[0], 'text-secondary': t[1], 'text-muted': t[2] } } },
  })
export const { theme: SEMI_PAPER_ORIGINAL_COLORS, problems: SEMI_PAPER_ORIGINAL_PROBLEMS } = semiPaper('classic', '#4c5a8a', ['#ece6d8', '#f3eee2', '#faf7ef'], ['#23252c', '#454956', '#626774'])
export const { theme: SEMI_PAPER_PINK_COLORS, problems: SEMI_PAPER_PINK_PROBLEMS } = semiPaper('pink', '#b02a6e', ['#fbe2ee', '#fdecf4', '#fff5fa'], ['#3a1630', '#5e3050', '#7a4666'])
export const { theme: SEMI_PAPER_VIOLET_COLORS, problems: SEMI_PAPER_VIOLET_PROBLEMS } = semiPaper('violet', '#6a4ab8', ['#e8e1f5', '#f0ebf9', '#f8f5fd'], ['#2a2140', '#4a3f66', '#665b82'])
export const { theme: SEMI_PAPER_CYAN_COLORS, problems: SEMI_PAPER_CYAN_PROBLEMS } = semiPaper('cyan', '#1f7a92', ['#dcedf2', '#e8f4f7', '#f3fafc'], ['#13303a', '#30525e', '#4a6c78'])
export const { theme: SEMI_PAPER_AMBER_COLORS, problems: SEMI_PAPER_AMBER_PROBLEMS } = semiPaper('amber', '#9a6a10', ['#f3e7cb', '#f8efdb', '#fcf8ee'], ['#3a2a0c', '#5c4826', '#78623e'])
export const { theme: SEMI_PAPER_GREEN_COLORS, problems: SEMI_PAPER_GREEN_PROBLEMS } = semiPaper('green', '#3a7a34', ['#e0eedb', '#eaf4e6', '#f4faf2'], ['#1c3a18', '#3a5a34', '#56764e'])

// Sea Sparkle in each of its colours: a midnight sea, the glow for the accent. Original + Pink borrows
// Aurora's light Barbie pink.
const sparkle = (label: string, accent: string, s: readonly [string, string, string, string], t: readonly [string, string, string]) =>
  makeColors({
    label: `Sea Sparkle, ${label}`,
    only: 'dark',
    roles: { accent, danger: '#ff6a5a', success: '#7fe0b0', warning: '#e0b23a', pro: '#b89cff' },
    dark: { gray: { anchors: { 'surface-0': s[0], 'surface-1': s[1], 'surface-2': s[2], 'surface-3': s[3], 'text-primary': t[0], 'text-secondary': t[1], 'text-muted': t[2] } } },
  })
export const { theme: SPARKLE_ORIGINAL_COLORS, problems: SPARKLE_ORIGINAL_PROBLEMS } = sparkle('classic', '#2fb894', ['#070c18', '#0b1222', '#10182b', '#151f35'], ['#e4f4f0', '#bdd4d2', '#94aeb0'])
export const { theme: SPARKLE_PINK_COLORS, problems: SPARKLE_PINK_PROBLEMS } = sparkle('pink', '#d4508c', ['#1c0a18', '#241020', '#2c1428', '#351a30'], ['#fbe8f1', '#dfc6d3', '#bba0ae'])
export const { theme: SPARKLE_VIOLET_COLORS, problems: SPARKLE_VIOLET_PROBLEMS } = sparkle('violet', '#8a5ce0', ['#0b0816', '#110d20', '#171229', '#1d1733'], ['#ede6f8', '#cbc0dc', '#a59aba'])
export const { theme: SPARKLE_CYAN_COLORS, problems: SPARKLE_CYAN_PROBLEMS } = sparkle('cyan', '#1f9fbf', ['#050c15', '#08121e', '#0c1827', '#101e30'], ['#e2f1f8', '#bcd2dc', '#94adba'])
export const { theme: SPARKLE_AMBER_COLORS, problems: SPARKLE_AMBER_PROBLEMS } = sparkle('amber', '#c98a1e', ['#100b06', '#17110a', '#1d160e', '#241c12'], ['#f8efe2', '#dccfbc', '#baa992'])
export const { theme: SPARKLE_GREEN_COLORS, problems: SPARKLE_GREEN_PROBLEMS } = sparkle('green', '#2fa84a', ['#060f0a', '#0a150f', '#0e1b14', '#12221a'], ['#e4f6ea', '#bfd8c6', '#97b4a0'])

export const { theme: REEF_COLORS, problems: REEF_PROBLEMS } = makeColors({
  label: 'Reef Tank',
  roles: { accent: '#35b6d6', danger: '#f0685a', success: '#4fc39a', warning: '#f0b840', pro: '#b08cf0' },
  only: 'dark',
  dark: { gray: { anchors: { 'surface-0': '#071a28', 'surface-1': '#0b2434', 'surface-2': '#102e41', 'surface-3': '#163a50', 'text-primary': '#eef8fb', 'text-secondary': '#c6dee8', 'text-muted': '#9dbfcd' } } },
})

// Claude-Boy: the app in each of the five phosphors. In red the errors lean yellow, so the two reds stay apart.
const phosphor = (label: string, accent: string, danger: string, pro: string, s: readonly [string, string, string, string], t: readonly [string, string, string]) =>
  makeColors({
    label: `Claude-Boy, ${label}`,
    only: 'dark',
    roles: { accent, danger, success: '#7fe0b0', warning: '#e0b23a', pro },
    dark: { gray: { anchors: { 'surface-0': s[0], 'surface-1': s[1], 'surface-2': s[2], 'surface-3': s[3], 'text-primary': t[0], 'text-secondary': t[1], 'text-muted': t[2] } } },
  })
const [boyGreen, boyAmber, boyBlue, boyWhite, boyRed] = [
  phosphor('green', '#3e9e45', '#ff7a5a', '#9bbd8c', ['#061007', '#0b160b', '#0e1c0f', '#142314'], ['#e7f8db', '#bfd8ba', '#98b292']),
  phosphor('amber', '#c98a1e', '#ff6a5a', '#b89cff', ['#100b06', '#171109', '#1d160e', '#241c12'], ['#faf1e4', '#dccfbd', '#baa891']),
  phosphor('ice blue', '#339dc2', '#ff6a5a', '#b89cff', ['#060d15', '#0b131d', '#0e1826', '#121e2f'], ['#e6f3f9', '#baccdb', '#95aaba']),
  phosphor('paper white', '#7ea188', '#ff6a5a', '#b89cff', ['#0b0e0d', '#121513', '#171a18', '#1c201d'], ['#eff2ed', '#ccd3cc', '#a2aea5']),
  phosphor('red', '#d2483a', '#ffa23a', '#b89cff', ['#100706', '#160b09', '#1c0f0c', '#23130f'], ['#fbece7', '#e2c9c2', '#c0a098']),
]
export const CLAUDEBOY_COLORS = { green: boyGreen.theme, amber: boyAmber.theme, blue: boyBlue.theme, white: boyWhite.theme, red: boyRed.theme }
export const CLAUDEBOY_PROBLEMS = [boyGreen, boyAmber, boyBlue, boyWhite, boyRed].flatMap(one => one.problems)
