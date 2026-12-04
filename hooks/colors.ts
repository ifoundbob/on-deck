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
export const { theme: BOBAMP_COLORS, problems: BOBAMP_PROBLEMS } = makeColors({
  label: 'BOBAMP',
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
