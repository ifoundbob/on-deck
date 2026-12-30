// The tank on top of the Deck, with somebody in it: a friend stands on the hood and tips the can, and tiny Claude, in his
// diving helmet, swims up with the fish. It goes with the living tank behind the chat: fed there, the can is tipped here too;
// night there, night here; and while it is your turn he holds up his sign.

import { C, P, R, SERIF, T, dice, fade, figure, n, scene, span, wide } from '../scenes'
import type { Art } from '../scenes'
import { BRASS, CORAL, GOLD, HELMET, L, PINK, SAND, SIGNED, UMBER, branch, brain, bubble, fish, kelp, put, scallop, star, stream, tubes } from './parts'
import type { Fish } from './parts'

export type TankNow = { isFeeding: boolean; isNight: boolean; isAsking: boolean }
/** Where a swimmer is: second, x, y, lean, and the side it faces. */
type Stop = readonly [number, number, number, number, 1 | -1]
const [W, H, UP] = [380, 168, 36] // the hood's top is UP under the pane's: that much room the friend on the hood has to stand in

/** Someone who swims a round of `long` seconds. Which way it faces changes at once, the way itself does not. */
const swimmer = (name: string, long: number, stops: readonly Stop[], inside: string): readonly [string, string] => {
  const when = (t: number): string => n((t / long) * 100)
  const way = stops.map(([t, x, y, lean]) => `${when(t)}%{transform:translate(${x}px,${y}px) rotate(${lean}deg)}`).join('')
  const side = stops.map(([t, , , , s]) => `${when(t)}%{transform:scaleX(${s})}`).join('')
  const [, x = 0, y = 0] = stops[0] ?? []

  return [`.${name}{animation:${name} ${long}s linear infinite}@keyframes ${name}{${way}}.${name}s{animation:${name}s ${long}s step-end infinite}@keyframes ${name}s{${side}}`, `<g class="${name}" transform="translate(${x} ${y})"><g class="${name}s">${inside}</g></g>`]
}

const CAN = R(21.4, 3.6, 6, 7.4, CORAL, 'rx=".5"') + R(21.4, 5.4, 6, 3.6, '#fff3d6') + P('M22.500 7.200q1.500-1.500 3 0l1-.9v1.800l-1-.9q-1.500 1.500-3 0z', '#1c6fa0') + R(21.2, 2.9, 6.4, 1.1, GOLD) + R(21.4, 10.4, 6, 0.6, '#c2502a')
// the lamp of his helmet, by night
const BEAM = '<linearGradient id="b" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff2b0" stop-opacity=".5"/><stop offset="1" stop-color="#fff2b0" stop-opacity="0"/></linearGradient>'
const FLAKES = ['#ff9a4a', '#ffd24a', '#ff6a3c', '#a6e07a']

/** The tank, 380 wide, as an svg of its own. */
export const tankHead = ({ isFeeding, isNight, isAsking }: TankNow): string => {
  // left alone the friend feeds them now and then, ten seconds into each round; when they are fed he does it at once, for as long as the food falls
  const [long, from] = isFeeding ? [12, 0] : [24, 10]
  const roll = dice(29)
  const pinch = isFeeding ? 20 : 12
  const home: Stop = [0, 176, 152, 0, 1]
  const later = (list: readonly Stop[]): Stop[] => list.map(([at, ...rest]) => [at + from, ...rest])
  // home by the chest, a look round the corals, then up to the food and back
  const [diving, claude] = swimmer('cl', long, [home, ...(isFeeding ? [] : [[1.6, 176, 152, 0, 1], [2.2, 172, 146, -6, -1], [4.4, 136, 138, -8, -1], [5.4, 130, 142, 8, 1], [7.6, 160, 150, 6, 1], [8.4, 176, 152, 0, 1]] as const),
    ...later([[0.7, 176, 152, 0, 1], [1, 178, 146, 0, 1], [2.4, 214, 124, 16, 1], [3.6, 252, 104, 10, 1], [4.6, 262, 97, -4, 1], [5.6, 252, 106, 4, -1], [6.8, 264, 110, -4, 1], [8, 256, 116, 0, -1], [9.6, 214, 132, -14, -1], [11, 178, 150, -4, -1], [11.4, 176, 152, 0, 1]]), [long, 176, 152, 0, 1]],
    (isNight ? P('M9-13L70-34V8z', 'url(#b)') + C(9.4, -13, 1.5, '#fff2b0') : '') + figure('claude', 0, 0, { k: 1.15, wear: HELMET, face: 'busy', up: 'lr', holds: isAsking ? `<g class="wag">${SIGNED}</g>` : '' }) + stream(4, -20, 3, 7).replace(/class="up"/g, 'class="bb"'))
  const goes = (name: string, kind: Fish, k: number, x: number, y: number, late: number, to: readonly [number, number]): readonly [string, string] =>
    swimmer(name, long, [[0, x, y, 0, 1], ...(isFeeding ? [] : [[4, x + 22, y + 4, 0, 1], [4.6, x + 22, y + 4, 0, -1], [8.6, x, y, 0, -1], [9.2, x, y, 0, 1]] as const), ...later([[1.2 + late, x + 6, y + 2, 0, 1], [3.6 + late, to[0], to[1], -6, 1], [5 + late, to[0] + 8, to[1] + 5, 6, 1], [6.4 + late, to[0] - 4, to[1] + 8, 0, -1], [10.8, x - 6, y - 1, 0, -1], [11.4, x, y, 0, 1]]), [long, x, y, 0, 1]], fish(kind, 0, 0, k))
  const school = [goes('fa', 'clown', 0.95, 136, 98, 0, [236, 92]), goes('fb', 'yellow', 0.95, 226, 84, 0.5, [282, 90]), goes('fc', 'blue', 0.9, 208, 122, 0.9, [240, 122])]
  const flakes = span(pinch).map(i => {
    const [x, y, late] = [251 + roll(0, 12), 31 + roll(-1, 2), (i * 2.6) / pinch]

    return `<g transform="translate(${n(x)} ${n(y)})"><g class="${i % 3 === 0 ? 'fk' : 'fl'}" style="animation-delay:-${n(long - late)}s">${R(-1.6, -1.2, roll(2.8, 3.8), 2.5, FLAKES[i % 4] ?? GOLD, 'rx=".8"')}</g></g>`
  }).join('')
  const at = (seconds: number): string => n(((seconds + from) / long) * 100)
  const sinks = (name: string, deep: number, gone: number): string => `.${name}{opacity:0;animation:${name} ${long}s linear infinite}@keyframes ${name}{0%{opacity:0;transform:translate(0px,0px)}${at(0.9)}%{opacity:0;transform:translate(0px,0px)}${at(1)}%{opacity:1;transform:translate(0px,2px)}${at(1.5)}%{opacity:1;transform:translate(4px,40px)}${at(1.5 + (gone - 1.5) / 3)}%{opacity:1;transform:translate(-2px,${n(40 + (deep - 40) / 3)}px)}${at(1.5 + ((gone - 1.5) * 2) / 3)}%{opacity:1;transform:translate(6px,${n(40 + ((deep - 40) * 2) / 3)}px)}${at(gone)}%{opacity:1;transform:translate(1px,${deep}px)}${at(gone + 0.2)}%{opacity:0;transform:translate(1px,${deep}px)}100%{opacity:0;transform:translate(1px,${deep}px)}}`
  const shakes = span(13).map(i => `${at(0.9 + i * 0.2)}%{transform:rotate(${i % 2 === 0 ? 142 : 122}deg)}`).join('')
  const moves =
    '.blink{animation:b 5s steps(1) infinite;transform-box:fill-box;transform-origin:center}@keyframes b{94%{transform:scaleY(.15)}98%{transform:none}}' +
    `.can{transform-origin:21.600px 10px;animation:cn ${long}s linear infinite}@keyframes cn{0%{transform:rotate(0deg)}${at(0.3)}%{transform:rotate(0deg)}${shakes}${at(3.9)}%{transform:rotate(40deg)}${at(4.2)}%{transform:rotate(0deg)}100%{transform:rotate(0deg)}}` +
    '.bb{opacity:0;animation:bb 3s linear infinite}@keyframes bb{0%{transform:translateY(0px);opacity:0}15%{opacity:.9}80%{opacity:.8}100%{transform:translateY(-34px);opacity:0}}' +
    '.up{opacity:0;animation:up 6s linear infinite}@keyframes up{0%{transform:translateY(0px);opacity:0}12%{opacity:.9}88%{opacity:.8}100%{transform:translateY(-78px);opacity:0}}' +
    '.sway{animation:sw 4.8s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes sw{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}' +
    '.wag{transform-origin:23.700px 17px;animation:wg 1.2s ease-in-out infinite}@keyframes wg{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}' +
    sinks('fk', 92, 7) + sinks('fl', 68, 5) + diving + school.map(([css]) => css).join('') + '@media(prefers-reduced-motion:reduce){*{animation:none!important}}'
  const defs =
    fade('w', isNight ? [[0, '#1b5a96'], [0.75, '#0a2c5e'], [1, '#082148']] : [[0, '#1fa7d8'], [0.75, '#0a5588'], [1, '#0a4069']]) + fade('h', [[0, '#23505f'], [1, '#0b2430']]) + fade('l', [[0, '#f4fdff', 0.7], [1, '#f4fdff', 0]]) + `<radialGradient id="o"><stop offset="0" stop-color="${GOLD}" stop-opacity="${isNight ? 0.34 : 0.2}"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>` + BEAM + '<clipPath id="g"><rect x="10" y="55" width="360" height="105"/></clipPath>'
  const wall = R(0, 0, W, H, '#0c2734') + R(0, 0, W, 70, '#0a202c') + [60, 122, 184, 246, 308].map(x => R(x, 0, 1.6, 60, '#071821') + R(x + 2, 0, 0.8, 60, '#1a4152')).join('') + R(120, 0, 236, 60, 'url(#o)')
  const water = R(10, 56, 360, 104, 'url(#w)') + [50, 130, 214, 300].map(x => P(`M${x} 58h34l30 92h-88z`, 'url(#l)', `opacity="${isNight ? 0.13 : 0.35}"`)).join('') + L(`M10 64q15-5 30 0${span(11).map(() => 't30 0').join('')}`, '#e4faff', 2, 'opacity=".8"')
  const reef = P('M10 160V136Q30 114 62 124T118 144Q190 152 262 144Q290 120 322 122T370 134V160Z', isNight ? '#4c4468' : '#6d5674') + P('M10 160V150Q100 142 190 151T370 148V160Z', isNight ? '#a99f9c' : SAND) +
    branch(46, 128, 1, '#e77ad4', '#ffe0f7') + branch(330, 126, 1, '#74c8f2', '#f0ffff') + branch(112, 148, 0.66, '#f5a93f', '#fff2c8') + kelp(94, 146, 42, '#58b04e') + kelp(286, 146, 42, '#4c9c48', true) + brain(78, 128, 0.95, '#8fe07a', '#3f7f52') + tubes(308, 133, 0.9, '#ffc83c', '#a86a10')
  // the chest the bubbles come from
  const chest = put(158, 152, 0.62, P('M-14-12q0-9 9-9h10q9 0 9 9z', '#a5652f') + R(-14, -12, 28, 12, '#8a4e22') + R(-14, -12.6, 28, 1.8, GOLD) + R(-9, -20, 3, 20, BRASS) + R(6, -20, 3, 20, BRASS) + R(-2, -12, 4, 4.4, GOLD))
  const glass = P('M24 66L70 158M34 66L60 118', 'none', 'stroke="#fff" stroke-opacity=".18" stroke-width="5"') + '<rect x="9" y="55" width="362" height="106" rx="3" fill="none" stroke="#bfeaf7" stroke-opacity=".55" stroke-width="2"/>'
  // the hood: closed over the left, its flap up over the right, where the food goes in
  const hood = `<path d="M0 60V40q0-4 4-4h240v20h-6z" fill="url(#h)"/>` + R(0, 36, 244, 20, 'url(#h)', 'rx="3"') + R(18, 51, 214, 5, isNight ? '#6f8fc0' : '#f4fdff', 'rx="2.500"') + L('M3 37h238', '#5b8a99', 1.2) + R(354, 36, 26, 20, 'url(#h)', 'rx="3"') + P('M351 38L365 3q1-2 3-1l8 3q2 1 1 3L361 42z', 'url(#h)', 'stroke="#5b8a99" stroke-width="1"') + C(357, 40, 2.4, BRASS)
  const plate = R(64, 37.8, 104, 12, '#c99a4b', 'rx="3"') + L('M67 39.400h98', '#ffe6ad', 1, 'opacity=".8"') + `<text x="117" y="47.200" text-anchor="middle" font-family="Georgia, serif" font-size="9" font-weight="700" letter-spacing="2.500" fill="#2c1c05">REEF TANK</text>`
  const rail = R(0, 158, W, 10, '#123542') + L('M0 158.500H380', '#5b8a99', 1, 'opacity=".8"')
  const friend = figure('pal', 231, 36.4, { k: 1.9, hat: 'pal', face: isFeeding ? 'done' : 'busy', up: 'r', holds: `<g class="can">${CAN}</g>` })

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><style>${moves}</style><defs>${defs}</defs>${wall}${water}<g clip-path="url(#g)">${reef}${stream(158, 142, 5, 11)}${chest}${school.map(([, art]) => art).join('')}${claude}</g>${flakes}${glass}${hood}${plate}${rail}${friend}</svg>`
}

/** The Tank page's scene: in the tank with tiny Claude, and his friend's big face at the glass. */
export const tankScene = ({ isFeeding, isNight, isAsking }: TankNow): Art => {
  const says = isAsking ? 'Your turn up there!' : isFeeding ? 'Dinner!' : isNight ? 'Can you get the light?' : 'He is bigger every day.'
  const w = wide(says)
  const roll = dice(5)
  const food = isFeeding ? span(14).map(i => `<g class="fall2" style="animation-delay:-${n((i * 5) / 14)}s">${R(150 + roll(0, 150), 0, roll(3, 4.4), 3, FLAKES[i % 4] ?? GOLD, 'rx="1"')}</g>`).join('') : ''
  const room = R(0, 0, 340, 214, isNight ? '#0b1626' : '#3a2f35') + R(0, 0, 340, 214, 'url(#o)')
  const water = R(0, 0, 340, 214, 'url(#w)', `opacity="${isNight ? 0.62 : 0.5}"`) + [24, 118, 214, 292].map(x => P(`M${x} 0h28l26 176h-76z`, 'url(#l)', `opacity="${isNight ? 0.1 : 0.26}"`)).join('') + L(`M0 9${span(12).map(() => 'q7.500-4 15 0t15 0').join('')}`, '#e4faff', 1.8, 'opacity=".8"')
  const glass = L('M30 26L86 140M46 26L74 84', '#fff', 6, 'opacity=".13"')
  const floor = P('M0 214V176Q40 158 84 172T190 180T340 166V214z', isNight ? '#a99f9c' : SAND) + star(306, 198, 6, CORAL, 16)
  const claude = `<g class="floats">${isNight ? P('M116 164L290 112V204z', 'url(#b)') + C(116.6, 164, 2.8, '#fff2b0') : ''}${figure('claude', 96, 190, { k: 2.3, wear: HELMET, face: isFeeding ? 'done' : 'busy', up: 'r', holds: isAsking ? `<g class="wag">${SIGNED}</g>` : '' })}</g>`
  const talk = R(12, 112, w, 25, '#f4fdff', 'rx="8"') + P(`M84 134L92 148L98 134z`, '#f4fdff') + T(12 + w / 2, 129, 12.5, says, '#0c3346', 'middle')
  const css = `<style>.up{opacity:0;animation:up 6s steps(45) infinite}@keyframes up{0%{transform:translateY(0);opacity:0}10%{opacity:.9}85%{opacity:.8}100%{transform:translateY(-130px);opacity:0}}.sway{animation:sw 4.8s steps(8) infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes sw{0%{transform:rotate(-2.500deg)}50%{transform:rotate(2.500deg)}100%{transform:rotate(-2.500deg)}}.fall2{animation:f2 5s linear infinite}@keyframes f2{0%{transform:translateY(-6px);opacity:1}85%{opacity:1}100%{transform:translateY(178px);opacity:0}}.drift{animation:dr 12s steps(60) infinite}@keyframes dr{0%{transform:translateX(0)}50%{transform:translateX(30px)}100%{transform:translateX(0)}}.floats{animation:bs 3s steps(12) infinite}@keyframes bs{0%{transform:translateY(0)}50%{transform:translateY(-4px)}100%{transform:translateY(0)}}.wag{transform-origin:23.700px 17px;animation:wg 1.2s steps(6) infinite}@keyframes wg{0%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}100%{transform:rotate(-9deg)}}</style>`

  return scene(214, css + room + figure('pal', 246, 226, { k: 13, face: isFeeding ? 'done' : isNight ? 'rests' : 'busy', up: 'lr' }) + water + glass +
    P('M0 200V120Q24 104 48 126T92 190z', isNight ? '#443c60' : '#54456e') + branch(26, 122, 1.05, PINK, '#ffe0f7') + brain(58, 152, 0.8, '#8fe07a', '#3f7f52') + `<g class="drift">${fish('clown', 40, 60, 0.95) + fish('chromis', 96, 74, 0.7) + fish('chromis', 112, 64, 0.6)}</g>` +
    food + floor + kelp(326, 186, 112, '#58b04e') + kelp(312, 190, 70, '#3f9048', true) + scallop(286, 196, 11, '#f0a4bc', '#a84f74') + stream(124, 176, 4, 3) + claude + talk + big(isNight ? 'The tank by night' : 'In the tank'),
  fade('w', isNight ? [[0, '#1b5a96'], [1, '#061b3f']] : [[0, '#1fa7d8'], [1, '#0a4a78']]) + fade('l', [[0, '#f4fdff', 0.7], [1, '#f4fdff', 0]]) + `<radialGradient id="o"><stop offset="0" stop-color="${GOLD}" stop-opacity=".35"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>` + BEAM, '#7fd4ee')
}
const big = (text: string): string => T(19, 34.5, 19, text, '#052230', 'start', SERIF, 700) + T(18, 33, 19, text, '#fff3d2', 'start', SERIF, 700)
