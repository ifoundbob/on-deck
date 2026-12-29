import { expect, test } from 'claude-code/testing'
import { calm } from './calm'

const svg = (css: string, body = '<rect class="a"/>'): string => `<svg xmlns="http://www.w3.org/2000/svg"><style>${css}</style>${body}</svg>`
/** Every change a movement makes in one turn, in beats: whole numbers when it is on the beat. */
const changes = (out: string, name: string, seconds: number): number[] => {
  const body = new RegExp(`@keyframes ${name}\\{((?:[^{}]*\\{[^{}]*\\})*)\\}`).exec(out)?.[1] ?? ''
  const stops = [...body.matchAll(/([\d.]+)%\{([^}]*)\}/g)].map(m => ({ at: (Number(m[1]) / 100) * seconds * 15, steps: Number(/steps\((\d+)\)/.exec(m[2] ?? '')?.[1] ?? 1) }))
  return stops.flatMap((stop, i) => { const next = stops[i + 1]; return next === undefined ? [] : Array.from({ length: stop.steps }, (_, k) => stop.at + ((next.at - stop.at) / stop.steps) * (k + 1)) })
}
const isWhole = (n: number, of = 1): boolean => Math.abs(n / of - Math.round(n / of)) < 0.01

test('a fade changes on every second beat, and still slows down at its ends', async () => {
  const out = calm(svg('.a{animation:x 3.6s ease-in-out infinite}.b{animation-delay:-1.27s}@keyframes x{0%,100%{opacity:1}50%{opacity:.4}}'))
  const all = changes(out, 'x', 3.6)
  expect(all.length > 20 && all.length <= 27).toBe(true)
  expect(all.every(one => isWhole(one, 2))).toBe(true)
  expect(/ease-in-out/.test(out)).toBe(false)
  expect(out.includes('animation-delay:-1.3333s')).toBe(true) // moved to the beat
  const first = Number(/7\.4074%\{opacity:([\d.]+)/.exec(out)?.[1]) // an even fade would be at 0.91 here
  expect(first > 0.96).toBe(true)
})

test('what travels moves on every beat, and falls all the way though a stop leaves its place out', async () => {
  const out = calm(svg('.a{animation:drip 7s ease-in infinite}@keyframes drip{0%,70%{transform:translateY(0);opacity:0}72%{opacity:.9}100%{transform:translateY(140px);opacity:0}}'))
  const places = [...out.matchAll(/%\{transform:translateY\(([\d.]+)(?:px)?\)/g)].map(m => Number(m[1]))
  expect(places.length > 5 && places.every((y, i) => i === 0 || y >= (places[i - 1] ?? 0))).toBe(true)
  expect(places.at(-1)).toBe(140)
  expect(places.some(y => y > 20 && y < 120)).toBe(true)
})

test('a shape with a length of its own gets the beat for that length', async () => {
  const straight = calm(svg('.a{animation:fall linear infinite}@keyframes fall{from{transform:translateY(0)}to{transform:translateY(900px)}}', '<rect class="a" style="animation-duration:14.8s;animation-delay:-10.9s"/>'))
  expect(straight.includes('style="animation-duration:14.8s;animation-timing-function:steps(222);animation-delay:-10.9333s"')).toBe(true)
  const bent = calm(svg('.a{animation:up 4s ease-in-out infinite}@keyframes up{0%{transform:translateY(0)}40%{transform:translateY(-90px)}100%{transform:translateY(0)}}', '<rect class="a" style="animation-duration:5.3s"/>'))
  const own = /animation-duration:([\d.]+)s;animation-name:(up-\d+)/.exec(bent)
  expect(own !== null && bent.includes(`@keyframes ${own[2]}{`)).toBe(true)
  expect(changes(bent, own?.[2] ?? '', Number(own?.[1])).every(one => isWhole(one))).toBe(true)
})

test('steps keep their number of frames, jumps stay jumps, and a still picture is left alone', async () => {
  const out = calm(svg('.a{animation:hop 2.4s steps(1) infinite}.b{animation:fall 2.4s steps(16) infinite}@keyframes hop{50%{transform:translateY(-.5px)}}@keyframes fall{from{transform:translateY(-24px)}to{transform:translateY(24px)}}'))
  expect(/animation:hop 2\.4s steps\(1\)/.test(out)).toBe(true)
  expect(/animation:fall 2\.4s steps\(18\)/.test(out)).toBe(true)
  const still = svg('.a{fill:red}')
  expect(calm(still)).toBe(still)
  const odd = '<svg><style>@keyframes {</style></svg>'
  expect(calm(odd)).toBe(odd)
  expect(calm(svg('@media (prefers-reduced-motion: reduce){*{animation:none!important}}@keyframes x{to{opacity:0}}')).includes('animation:none!important')).toBe(true)
})
