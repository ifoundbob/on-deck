// Little Claude for the menu's buttons, on a grid of 28 by 23 pixels. The idea of a small figure for each job comes from
// Claude Live Status (kromminga15-prog, MIT); the drawings are our own.

export type Dress = 'today' | 'writer' | 'painter'
export type Mood = 'busy' | 'asks' | 'done' | 'failed' | 'rests'

const r = (x: number, y: number, w: number, h: number, fill: string, cls = ''): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${cls === '' ? '' : ` class="${cls}"`}/>`
const g = (cls: string, inside: string): string => `<g class="${cls}">${inside}</g>`

const CLAY = '#d97757'
const SHADE = '#b95c3f'
const INK = '#2b1712'

const eyes = (mood: Mood): string => {
  if (mood === 'rests') return r(10.5, 12.6, 2.5, 0.8, INK) + r(15, 12.6, 2.5, 0.8, INK)
  if (mood === 'done') return `<path d="M10.4 13.2l1.3-1.5 1.3 1.5M15 13.2l1.3-1.5 1.3 1.5" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="square"/>`
  if (mood === 'failed') return `<path d="M10.6 11.4l2.1 2.1m0-2.1l-2.1 2.1M15.3 11.4l2.1 2.1m0-2.1l-2.1 2.1" stroke="${INK}" stroke-width=".8"/>`

  return g('blink', r(11, 11, 1.6, 2.6, INK) + r(15.4, 11, 1.6, 2.6, INK) + r(11, 11, 0.7, 0.8, '#fff') + r(15.4, 11, 0.7, 0.8, '#fff'))
}
const body = (mood: Mood): string => {
  const legs = [9, 11.8, 14.8, 17.6].map(x => r(x, 17, 1.4, mood === 'rests' ? 1.4 : 2.6, SHADE)).join('')
  const trunk = r(9, 8, 10, 1, CLAY) + r(8, 9, 12, 7.2, CLAY) + r(8, 16.2, 12, 0.9, SHADE)
  const cheeks = r(9.2, 13.9, 1.7, 0.9, '#f4a68f') + r(17.1, 13.9, 1.7, 0.9, '#f4a68f')
  const mouth = mood === 'asks' ? r(13.4, 14.2, 1.2, 1.2, INK) : mood === 'failed' ? r(13, 14.8, 2, 0.6, INK) : r(13.2, 14.3, 1.6, 0.6, INK)

  return legs + trunk + cheeks + eyes(mood) + mouth
}
const arm = (side: 'l' | 'r', y = 11.6): string => r(side === 'l' ? 6.2 : 20, y, 1.8, 2.8, CLAY)

// What each one wears (over the body) and works with (beside it)
const WEARS: Record<Dress, string> = {
  today: r(9.4, 5.4, 9.2, 2.6, '#5a9fe8') + r(9.4, 7.2, 9.2, 0.9, '#3a78bd') + r(17.6, 7.4, 4.4, 0.9, '#3a78bd') + r(13.4, 4.7, 1.2, 0.9, '#f4f1ea'),
  painter: r(9, 6.8, 11, 1.6, '#c23b63') + r(10, 5.6, 9, 1.4, '#db5079') + r(14, 4.6, 1, 1.1, '#8f2646'),
  writer: r(8.4, 15.2, 11.2, 1.3, '#7d74e0') + r(17, 16.4, 1.6, 2.6, '#6a5fd0'),
}
const WORKS: Record<Dress, string> = {
  today: r(20.8, 13.4, 6, 6.6, '#f4f1ea') + r(21.6, 14.3, 4.4, 1.1, '#1d2230') + r(21.6, 16.2, 1.9, 1.7, '#7fd4ee') + r(24.1, 16.2, 1.9, 0.5, '#98a2b3') + r(24.1, 17.3, 1.9, 0.5, '#98a2b3') + r(21.6, 18.6, 4.4, 0.5, '#98a2b3'),
  painter: `<path d="M21 20l1.6-7h2.4l1.6 7M21.8 17h4.4" fill="none" stroke="#a88650" stroke-width=".7"/>` + r(21, 12.4, 5.8, 4.8, '#fbf7ee') + g('tick', r(21.8, 14.6, 2, 1.8, '#5fcbb8')) + r(24.2, 13.2, 1.7, 1.8, '#f0c05a'),
  writer: r(21, 15.6, 5.4, 4.4, '#f6f0e0') + r(21.8, 16.7, 3.6, 0.5, '#a79f8c') + r(21.8, 17.9, 2.6, 0.5, '#a79f8c') + g('sweep', `<path d="M23 16.6l2.6-5.2c.8.2 1.1.8.9 1.5z" fill="#b3acff"/>`),
}

const STEAM = g('zed', `<path d="M21.6 7.6h2.2l-2.2 2.4h2.2" fill="none" stroke="#a9b6d8" stroke-width=".8"/>`) + g('zed two', `<path d="M24.4 3.8h1.7l-1.7 1.9h1.7" fill="none" stroke="#a9b6d8" stroke-width=".7"/>`)
const CAP = `<path d="M9 8.6L12.4 3.8c2.6-.9 5.4.8 6.6 4.8z" fill="#5d74b8"/>` + r(8.4, 8, 11.2, 1.3, '#e9edf8') + `<circle cx="12" cy="3.8" r="1.1" fill="#e9edf8"/>`
const SIGN = g(
  'wave',
  r(22.9, 10.4, 0.9, 8, '#a88650') + `<rect x="19.8" y="3.4" width="7.2" height="7.4" rx="1" fill="#f6c445" stroke="#8f5a00" stroke-width=".5"/>` + r(22.9, 4.7, 1.1, 3.4, '#4a2c00') + r(22.9, 8.8, 1.1, 1, '#4a2c00'),
)
const DONE = g('pop', `<path d="M23.4 10.2l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="#f6c445"/>`) + r(4, 7, 0.9, 0.9, '#6fd09c') + r(3, 11, 0.9, 0.9, '#f09ac8') + r(5.4, 4.6, 0.9, 0.9, '#7db8f5')

/** The figure as shapes to set into another drawing: 28 by 23 units, `scale` pixels each. */
export const figureAt = (dress: Dress, mood: Mood, x: number, y: number, scale: number): string => {
  const figure =
    mood === 'rests'
      ? body(mood) + arm('l', 13) + arm('r', 13) + CAP + STEAM
      : mood === 'asks'
        ? body(mood) + WEARS[dress] + arm('l') + arm('r', 10) + SIGN
        : mood === 'done'
          ? body(mood) + WEARS[dress] + arm('l', 9.6) + arm('r', 9.6) + DONE
          : body(mood) + WEARS[dress] + arm('l') + arm('r', 12.4) + (mood === 'busy' ? WORKS[dress] : '')

  return `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="4" y="19.8" width="20" height=".8" rx=".4" fill="#000" fill-opacity=".22"/>${figure}</g>`
}
