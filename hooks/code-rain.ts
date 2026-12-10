// Falling code, in green or in dark red. The characters never move: each column sits under a dark cover with a lit gap in it, and the cover
// slides down, so the code lights up at the front of the gap and fades behind it.
const CELL = 24
const STEPS = 56 // cells in one lap of a cover, so one lap is longer than the screen is tall
const LAP = CELL * STEPS
const ROWS = 42
// The colors of the rain: the screen, most of the code, the rest of it, the front character and its glow.
type Inks = { ground: string; code: string; dim: string; front: string; glow: string }
export type RainInk = 'green' | 'red' | 'cyan' | 'amber' | 'violet' | 'pink'
const INKS: Record<RainInk, Inks> = {
  green: { ground: '#020a06', code: '#3dff94', dim: '#1fb865', front: '#e2ffee', glow: '#5dffa6' },
  red: { ground: '#0b0203', code: '#f2203a', dim: '#ad1426', front: '#ffd9d4', glow: '#ff3b46' },
  cyan: { ground: '#02080b', code: '#33d9ff', dim: '#1a94b3', front: '#d9f7ff', glow: '#5ce1ff' },
  amber: { ground: '#0a0602', code: '#ffad26', dim: '#b3761a', front: '#fff2cc', glow: '#ffc04d' },
  pink: { ground: '#0b0307', code: '#ff5fa8', dim: '#b33d77', front: '#ffe0ef', glow: '#ff85be' },
  violet: { ground: '#07030b', code: '#b366ff', dim: '#7a40b3', front: '#f0e0ff', glow: '#c48aff' },
}
const GLYPHS = [...'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=*+']
// How much of a lap is lit.
const TAILS = [9, 15, 22, 30]
// Columns that fall together, and the seconds each band takes for a lap. A band is one layer on the GPU: with one for each
// column the scene ran at 6 frames a second.
const BAND = 5
const PACES = [17, 26, 14, 21, 30, 15, 23]
// Columns that spell something as the light passes over them: in the gap left of the chat, and at the far right.
const WORDS: Record<number, string> = { 13: 'HELLO YOU', 47: 'GOOD WORK', 61: 'CARRY ON' }

const STYLE =
  '<style>text{font-family:Menlo,Hiragino Sans,monospace;font-size:21px;font-weight:600;text-anchor:middle}' +
  `.mx{animation:mx-fall 20s steps(${STEPS}) infinite}@keyframes mx-fall{to{transform:translateY(${LAP}px)}}` +
  '.mx-drift{animation:mx-drift 9s ease-in-out infinite}@keyframes mx-drift{50%{transform:translateX(40px)}}</style>'

const cover = (ground: string) => (tail: number, index: number): string =>
  `<linearGradient id="mx-${index}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${LAP}" spreadMethod="repeat">` +
  `<stop offset="${(1 - tail / STEPS).toFixed(3)}" stop-color="${ground}"/>` +
  `<stop offset="${(1 - tail / STEPS / 2).toFixed(3)}" stop-color="${ground}" stop-opacity=".28"/>` +
  `<stop offset="1" stop-color="${ground}" stop-opacity="0"/></linearGradient>`

export function codeRainScene(color: keyof typeof INKS = 'green'): string {
  const { ground, code: bright, dim, front, glow } = INKS[color]
  let seed = 1999
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (): string => GLYPHS[Math.floor(next() * GLYPHS.length)] ?? '0'
  const xs = Array(ROWS).fill(0).join(' ')
  const ys = Array.from({ length: ROWS }, (_, row) => row * CELL + 19).join(' ')
  let code = ''
  let bands = ''

  for (let band = 0; band * BAND * CELL < 1600; band += 1) {
    let covers = ''

    for (let at = band * BAND; at < (band + 1) * BAND; at += 1) {
      const said = WORDS[at]
      const from = 8 + Math.floor(next() * 14)
      const letters = Array.from({ length: ROWS }, (_, row) => (said?.[row - from] ?? pick()).replace(' ', '·')).join('')
      const start = Math.floor(next() * STEPS) * CELL
      const tail = Math.floor(next() * TAILS.length)

      // The code is drawn mirrored, but a word has to be read.
      code +=
        `<text transform="translate(${at * CELL + 12} 0)${said === undefined ? ' scale(-1 1)' : ''}" x="${xs}" y="${ys}"` +
        ` fill="${next() < 0.3 ? dim : bright}">${letters}</text>`
      covers +=
        `<g transform="translate(${at * CELL + 12} ${start})"><rect x="-12" y="${-LAP - start}" width="24.5" height="${LAP + 1008}" stroke="none" fill="url(#mx-${tail})"/>` +
        `<text y="19">${pick()}</text><text y="${19 - LAP}">${pick()}</text></g>`
    }

    bands += `<g class="mx" style="animation-duration:${PACES[band % PACES.length]}s">${covers}</g>`
  }

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
    STYLE + `<defs>${TAILS.map(cover(ground)).join('')}</defs><rect width="1600" height="1000" fill="${ground}"/>${code}<g fill="${front}" stroke="${glow}" stroke-width="3" stroke-opacity=".3">${bands}</g>` +
    // A speck that drifts smoothly, too dark to see. With stepped motion alone the browser draws only a few frames a second,
    // which the app can take for a scene that is too heavy, and hold it still.
    `<rect class="mx-drift" x="2" y="996" width="3" height="2" fill="${bright}" opacity=".04"/></svg>`
  )
}
