// The Cutline band: a strip of the arena's deck above the message box, its grid etched in, and riders racing along its
// two lanes, each pulling a wall of light that fades behind it. Now and then one cuts across to the other lane. While a
// win show runs, every wall runs through the colours.
const WIDE = 1000
const TALL = 45
const T = (v: number): string => (Math.round(v * 10) / 10).toString()
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const into = (now: number, period: number): string => `-${((now / 1000) % period).toFixed(2)}s`

const COLOURS = [['#3fe0eb', '#caffff'], ['#ff844e', '#ffddaa'], ['#fa5cd1', '#ffd6f4'], ['#9dff5a', '#e6ffd0']] as const
const LANES = [17, 31]

// A rider seen from above, facing right, about 26 long, its rims lit; its wall of light trails 260 behind it.
const rider = (rim: string, glint: string, id: string) =>
  `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${rim}" stop-opacity="0"/><stop offset="1" stop-color="${rim}"/></linearGradient></defs>` +
  `<rect x="-272" y="-4" width="260" height="8" fill="url(#${id})" opacity=".25"/><rect x="-272" y="-1.2" width="260" height="2.4" fill="url(#${id})"/>` +
  `<path d="M-14 -1.2H-11" stroke="${glint}" stroke-width="2.4"/>` +
  `<path d="M-13 -3.2 -6 -4.4H6L13 -1.4V1.4L6 4.4H-6L-13 3.2Z" fill="#06101c" stroke="#334655" stroke-width=".8"/>` +
  `<rect x="-12" y="-3.6" width="6" height="7.2" rx="2.6" fill="#122236" stroke="${rim}" stroke-width="1.3"/>` +
  `<rect x="5" y="-3.6" width="6" height="7.2" rx="2.6" fill="#122236" stroke="${rim}" stroke-width="1.3"/>` +
  `<path d="M6 0h5" stroke="${glint}" stroke-width="1.2"/>`

export function cutBand(now: number, isWin: boolean): { svg: string; alt: string } {
  const round = Math.floor(now / 1000 / 300) // the riders change every five minutes or so
  const pick = random(20261207 + round * 7919)
  let riders = ''
  let style = '<style>.cb-ride{animation-timing-function:linear;animation-iteration-count:infinite}'
  const count = 3
  for (let k = 0; k < count; k++) {
    const [rim, glint] = COLOURS[(k + round) % COLOURS.length] ?? COLOURS[0]
    const lane = LANES[k % 2] ?? 17
    const other = LANES[(k + 1) % 2] ?? 31
    const isBack = pick() < 0.4 // riding right to left
    const cross = 9 + pick() * 7 // seconds to cross
    const cutAt = 30 + Math.floor(pick() * 40) // where along the run it cuts to the other lane, in percent
    const name = `cb-r${k}`
    const from = isBack ? WIDE + 300 : -40
    const to = isBack ? -40 : WIDE + 300
    const at = (p: number) => from + ((to - from) * p) / 100
    style += `.${name}{animation-name:${name};animation-duration:${T(cross)}s}@keyframes ${name}{0%{transform:translate(${T(at(0))}px,${lane}px)}${cutAt}%{transform:translate(${T(at(cutAt))}px,${lane}px)}${cutAt + 3}%{transform:translate(${T(at(cutAt + 3))}px,${other}px)}100%{transform:translate(${T(at(100))}px,${other}px)}}`
    riders += `<g class="cb-ride ${name}" style="animation-delay:${into(now + k * 2700, cross)}"><g transform="scale(${isBack ? -1 : 1} 1)">${rider(rim, glint, `cb-g${k}`)}</g></g>`
  }
  if (isWin) style += '.cb-all{animation:cb-hue 1.6s linear infinite}@keyframes cb-hue{to{filter:hue-rotate(360deg)}}'
  style += '</style>'
  // the deck: dark, its grid etched in, an edge of light along the top
  let grid = ''
  for (let x = 0; x <= WIDE; x += 32) grid += `M${x} 6V${TALL}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${TALL}" preserveAspectRatio="xMidYMax slice">` + style +
    `<rect y="6" width="${WIDE}" height="${TALL - 6}" fill="#0a1423"/><path d="${grid}M0 24H${WIDE}M0 38H${WIDE}" stroke="#314657" stroke-width=".7" opacity=".7"/>` +
    `<path d="M0 6.5H${WIDE}" stroke="#48596a" stroke-width="1.5"/><path d="M0 6.5H${WIDE}" stroke="#3fe0eb" stroke-width="1" opacity=".35"/>` +
    `<g class="cb-all">${riders}</g></svg>`
  return { svg, alt: `Riders racing along a strip of dark arena above the message box, each pulling a wall of light${isWin ? ', every wall running through the colours' : ''}` }
}
