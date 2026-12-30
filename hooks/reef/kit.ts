// Reef Tank's kit. The two of them are the ornaments every tank has, come to life: little Claude in a white diving suit with a
// clear dome, his friend with a snorkel under the beanie. Open water with coral for the outdoors, the cabin of a sunken ship for
// the rooms, brass and glass for the signs, a treasure chest for a time machine. What grows and swims is in parts.ts, the tank
// on top of the pane in tank.ts.

import type { Mood } from '../claudes'
import type { Kit } from '../kits'
import { C, HATS, P, R, SANS, SERIF, T, fade, n, span, steps } from '../scenes'
import { jog, swing } from '../sideline'
import { play } from '../acts'
import type { Act } from '../acts'
import { BRASS, CAPTAIN, CLAWS, CORAL, CRAB, GLASS, GOLD, HELMET, L, MOVE, OCTOPUS, PINK, SAND, SIGNED, TRESSES, UMBER, brain, branch, bubble, chefIn, fish, kelp, mask, scallop, star, stream, tubes } from './parts'

// ---- the menu's buttons: the one you are on is a small tank, with its name in the sand
const W = 108
const FLIP = R(8, 19, 5.4, 0.9, CORAL) + R(14.6, 19, 5.4, 0.9, CORAL)
const keys = (name: string, list: readonly (readonly [number, string])[]): string => `@keyframes ${name}{${list.map(([when, css]) => `${when}%{${css}}`).join('')}}`
const tankAway = (m: Kit['menu']): string => R(1, 1, W - 2, 80, m.tile, `fill-opacity=".95" stroke="${GLASS}" stroke-opacity=".6" stroke-width="1.4" rx="${m.rx}"`) + L(`M${m.rx + 3} 3.500H${W - m.rx - 3}`, '#e6fbff', 1.4, 'opacity=".6"') + P(`M8 58.500q24-2.600 46-.8t46 0v2.200H8z`, SAND, 'opacity=".75"') + branch(17, 59, 0.42, '#c05a90', '#ffd3ec') + kelp(93, 59, 28, '#3f8f52')
const tankBack = (late = 0): string =>
  R(0, 0, W, 66, 'url(#w)') + [14, 46, 78].map(x => P(`M${x} 0h12l12 62h-32z`, '#eafcff', 'opacity=".1"')).join('') + L('M0 6q6-3 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0', '#e4faff', 1.2, 'opacity=".7"') +
  P('M0 66V44q12-12 24-4t18 16v10zM108 66V40q-14-10-24 0T70 60v6z', '#5a4a72') + branch(13, 46, 0.55, PINK, '#ffe0f7') + tubes(99, 45, 0.62, '#ffc83c', '#a86a10') + brain(27, 58, 0.5, '#8fe07a', '#3f7f52') + kelp(86, 58, 28, '#58b04e', late > 0) + P(`M0 55q28-4 54-1t54 0v12H0z`, SAND)
const plate = P('M0 61.500q27-2.500 54-.5t54 0V82H0z', '#f6e2b6') + L('M0 61.500q27-2.500 54-.5t54 0', '#fff6dc', 1.2) + [[9, 70, 0.8], [98, 74, 0.9], [90, 67, 0.6], [16, 77, 0.6]].map(([x = 0, y = 0, r = 0]) => C(x, y, r, '#c9a468')).join('')
const RISES = '.up{opacity:0;animation:up 3s steps(1) infinite}' + keys('up', [[0, 'opacity:0;transform:none'], [12, 'opacity:.95;transform:translateY(-4px)'], [26, 'opacity:.95;transform:translateY(-11px)'], [40, 'opacity:.95;transform:translateY(-19px)'], [54, 'opacity:.9;transform:translateY(-27px)'], [68, 'opacity:.85;transform:translateY(-35px)'], [82, 'opacity:.6;transform:translateY(-42px)'], [92, 'opacity:0']]) + '.sway{animation:sw 3.2s steps(1) infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes sw{0%{transform:rotate(-4deg)}25%{transform:none}50%{transform:rotate(4deg)}75%{transform:none}}'
const rises = (list: readonly (readonly [number, number, number, number])[]): string => list.map(([x, y, r, late]) => bubble(x, y, r, `class="up" style="animation-delay:-${late}s"`)).join('')
// the chest of every tank: its lid opens, the bubbles come out, and the diver jumps
const CHEST = `<g class="lid">${P('M70 45.500q0-8 8-8h15q8 0 8 8z', '#a5652f')}${R(76, 37.8, 3, 7.8, GOLD)}${R(92, 37.8, 3, 7.8, GOLD)}</g>` + `<g class="gold">${[75, 80, 85.5, 91, 96].map((x, i) => C(x, 44.6 - (i % 2) * 1.5, 2.5, i === 2 ? '#fff8ee' : '#ffc83d')).join('')}</g>` + R(70, 45.4, 31, 13, '#8a4e22') + R(70, 45.4, 31, 1.6, GOLD) + R(76, 45.4, 3, 13, BRASS) + R(92, 45.4, 3, 13, BRASS) + R(83.4, 46.6, 4.4, 4.6, GOLD) + R(85, 48, 1.2, 2, '#3a2408')
const OPENS = jog('.9s', 0.5) + '.lid{transform-origin:71px 45.500px;animation:ld 3s steps(1) infinite}' + keys('ld', [[0, 'transform:none'], [6, 'transform:rotate(-14deg)'], [12, 'transform:rotate(-34deg)'], [18, 'transform:rotate(-46deg)'], [62, 'transform:rotate(-28deg)'], [68, 'transform:rotate(-10deg)'], [73, 'transform:none']]) + '.gold{animation:gd 3s steps(1) infinite}' + keys('gd', [[0, 'opacity:0'], [6, 'opacity:1'], [68, 'opacity:0']]) + '.pace{animation:pc 3s steps(1) infinite}' + keys('pc', [[0, 'transform:none'], [8, 'transform:translateY(-3px)'], [14, 'transform:translateY(-5px)'], [20, 'transform:translateY(-3px)'], [26, 'transform:none'], [34, 'transform:translateY(-3px)'], [40, 'transform:none']])
// laps with the school behind him: across, a turn, and back
const lap = (when: number, x: number, y: number, lean: number, side: 1 | -1): readonly [number, string] => [when, `transform:translate(${x}px,${y}px) rotate(${lean}deg) scaleX(${side})`]
const LAPS = jog('.5s', 0.6) + '.la,.lb{animation:kk .4s steps(1) infinite}.lb{animation-delay:-.2s}@keyframes kk{50%{transform:translateY(-1.500px)}}.pace{transform-origin:54px 40px;animation:pl 5.2s steps(1) infinite}' + keys('pl', [lap(0, -20, -5, 14, 1), lap(6, -13, -8, 13, 1), lap(12, -5, -10, 12, 1), lap(18, 4, -11, 11, 1), lap(24, 12, -10, 10, 1), lap(30, 18, -8, 8, 1), lap(37, 22, -6, 4, 1), lap(44, 23, -4, 0, -1), lap(50, 20, -5, -14, -1), lap(56, 13, -8, -13, -1), lap(62, 5, -10, -12, -1), lap(68, -4, -11, -11, -1), lap(74, -12, -10, -10, -1), lap(80, -18, -8, -8, -1), lap(87, -22, -6, -4, -1), lap(94, -23, -4, 0, 1)])
const SCHOOL = fish('chromis', 21, 32, 0.5) + fish('chromis', 13, 40, 0.42) + fish('chromis', 24, 46, 0.4)
// a bubble he blows, that takes him along until it pops
const BLOWN = `<g class="ball">${C(54, 37, 25, '#e9fbff', 'fill-opacity=".18" stroke="#f2fdff" stroke-width="1.2"')}${C(38, 46, 1.6, '#fff', 'opacity=".7"')}${L('M37 26q5-8 13-9', '#fff', 1.6, 'opacity=".8"')}</g><g class="pop">${span(8).map(i => { const a = (i * Math.PI) / 4; return L(`M${n(54 + 20 * Math.cos(a))} ${n(33 + 20 * Math.sin(a))}L${n(54 + 26 * Math.cos(a))} ${n(33 + 26 * Math.sin(a))}`, '#fff', 1.6) }).join('')}</g>`
const FLOATS = jog('1.6s', 0.4) + '.ball{transform-box:fill-box;transform-origin:50% 60%;animation:bl 4.8s steps(1) infinite}' + keys('bl', [[0, 'opacity:0;transform:scale(.1)'], [5, 'opacity:1;transform:scale(.25)'], [10, 'opacity:1;transform:scale(.45)'], [15, 'opacity:1;transform:scale(.7)'], [20, 'opacity:1;transform:scale(1)'], [46, 'opacity:1;transform:scale(1.030,.98)'], [58, 'opacity:1;transform:scale(1)'], [70, 'opacity:1;transform:scale(.98,1.030)'], [80, 'opacity:0']]) + '.pop{opacity:0;animation:pp 4.8s steps(1) infinite}' + keys('pp', [[0, 'opacity:0'], [80, 'opacity:.9'], [84, 'opacity:0']]) + '.pace{animation:fl 4.8s steps(1) infinite}' + keys('fl', [[0, 'transform:none'], [26, 'transform:translate(1px,-3px)'], [33, 'transform:translate(3px,-6px)'], [41, 'transform:translate(4px,-8px)'], [50, 'transform:translate(2px,-10px)'], [59, 'transform:translate(-1px,-11px)'], [68, 'transform:translate(-3px,-10px)'], [76, 'transform:translate(-2px,-9px)'], [84, 'transform:translate(-1px,-5px)'], [88, 'transform:none']])
const reefAct = (id: string, isAsking: boolean): Act => {
  if (isAsking) return { wear: HELMET, holds: `<g class="wag">${SIGNED}</g>`, up: 'r', moves: jog('.6s', 0.8) + swing('wag', '1.2s', 23.7, 17, 9) }

  return id === 'read' ? { wear: mask('#ffd24a', CORAL) + FLIP, up: 'r', moves: LAPS, pack: SCHOOL, isLeaving: true, k: 2.1 }
    : id === 'look' ? { wear: CAPTAIN, k: 1.9, moves: FLOATS, pack: BLOWN, isLeaving: true } // the bubble goes where he goes
    : { wear: HELMET, x: 38, moves: OPENS, behind: CHEST, front: rises([[78, 40, 2, 0], [86, 40, 2.8, 0.9], [92, 40, 1.7, 1.9]]) }
}

// ---- the places
const surface = (o: string): string => L(`M0 7${span(12).map(() => 'q7.500-4 15 0t15 0').join('')}`, '#e4faff', 1.6, o)
const shafts = (h: number, o: number): string => [18, 104, 196, 282].map(x => P(`M${x} 0h26l${n(h * 0.2)} ${h}h-${n(26 + h * 0.36)}z`, 'url(#ls)', `opacity="${o}"`)).join('')
const sandAt = (h: number, floor: number, light = SAND, dark = '#d3b57e'): string => R(0, floor, 340, h - floor, light) + P(`M0 ${floor}q42-7 86-2t92 0 84-1 78 1v5H0z`, light) + [[24, 0.4, 34], [108, 0.66, 44], [208, 0.42, 38], [272, 0.72, 40]].map(([x = 0, at = 0, w = 0]) => L(`M${x} ${n(floor + (h - floor) * at)}q${w / 4}-3 ${w / 2} 0t${w / 2} 0`, dark, 1.5)).join('')
const rocks = (floor: number, color: string): string => P(`M0 ${floor + 4}V${floor - 46}Q22 ${floor - 60} 44 ${floor - 40}T88 ${floor + 4}z`, color) + P(`M340 ${floor + 4}V${floor - 56}Q314 ${floor - 66} 298 ${floor - 40}T248 ${floor + 4}z`, color)

/** The tank's kit. */
export const reefKit = (): Kit => {
  const wears: Kit['wears'] = { lead: HELMET, pilot: CAPTAIN, painter: mask('#ffd24a', CORAL) + FLIP, guide: CAPTAIN, singer: TRESSES, chef: chefIn(CORAL), gazer: CAPTAIN, sun: HATS.shades, fan: CRAB + CLAWS, curator: OCTOPUS }
  const garden = (floor: number): string => rocks(floor, '#54456e') + branch(24, floor - 44, 1.05, PINK, '#ffe0f7') + brain(56, floor - 20, 0.9, '#8fe07a', '#3f7f52') + tubes(312, floor - 48, 1, '#ffc83c', '#a86a10') + branch(286, floor - 22, 0.8, '#74c8f2', '#f0ffff') + kelp(78, floor + 2, 56, '#58b04e') + kelp(90, floor + 2, 36, '#3f9048', true) + kelp(258, floor + 2, 42, '#58b04e', true)

  return {
    key: 'reef',
    tone: { card: '#0a2938e6', edge: '#7fd4ee80', head: GOLD, ink: '#eefafd', dim: '#a9cfdc', line: GLASS },
    menu: {
      tile: '#0f3546', edge: GLASS, now: '#17587a', nowEdge: GOLD, text: '#eaf8fd', nowText: '#fff3cf', pageNow: GOLD, rx: 11, font: SANS, heroText: '#4a2f0a',
      ground: () => '',
      hero(id: string, isNow: boolean, mood: Mood) {
        const isAsking = id === 'today' && mood === 'asks'
        const act = reefAct(id, isAsking)

        return play({ away: tankAway(this), back: tankBack(id === 'read' ? 1 : 0), defs: fade('w', [[0, '#22a9da'], [1, '#0b5a8e']]), plate: plate + (isAsking || id !== 'today' ? rises([[12, 52, 1.8, 0.4], [98, 50, 2.2, 1.8]]) : ''), line: GOLD, rx: 11, moves: RISES }, act, isNow, mood, isAsking)
      },
    },
    bubble: { fill: '#f4fdff', ink: '#0c3346', edge: '' },
    wears, pal: HATS.pal + mask('#ffd24a', CORAL),
    defs: fade('n', [[0, '#1c93c6'], [0.6, '#0b578a'], [1, '#0a3f68']]) + fade('dp', [[0, '#0e4a80'], [0.55, '#0a2f5c'], [1, '#081f42']]) + fade('ls', [[0, '#f4fdff', 0.6], [1, '#f4fdff', 0]]) + fade('sh', [[0, '#041a28', 0], [1, '#041a28', 0.5]]) + MOVE,
    // the tall pictures are the ones with a night in them: the globe and the moon, seen from the bottom of the tank
    out: (h, floor, behind = '') => {
      const isNight = h >= 340

      return R(0, 0, 340, h, isNight ? 'url(#dp)' : 'url(#n)') + shafts(floor, isNight ? 0.12 : 0.34) + surface(`opacity="${isNight ? 0.45 : 0.8}"`) + behind + garden(floor) + (isNight ? '' : `<g class="drift">${fish('yellow', 196, 34, 0.7) + fish('chromis', 232, 22, 0.6) + fish('chromis', 246, 32, 0.6)}</g>`) + sandAt(h, floor, isNight ? '#8c8aa0' : SAND, isNight ? '#6d6c86' : '#d3b57e') + stream(104, floor - 4, 4, 3) + stream(248, floor - 4, 3, 8)
    },
    // the cabin of the wreck: planks with the sea's green on them, two ribs, weed in the corners, sand on the floor
    room: (h, floor) => R(0, 0, 340, floor, '#26596a') + steps(0, floor, 22).map((y, i) => R(0, y, 340, 1.8, '#17414f') + R(0, y + 2, 340, 1.2, '#3d7887', 'opacity=".6"') + [40 + (i % 3) * 38, 190 + (i % 2) * 64].map(x => R(x, y, 1.6, 22, '#17414f') + C(x + 5, y + 11, 1.1, '#17414f') + C(x - 4, y + 11, 1.1, '#17414f')).join('')).join('') + shafts(floor, 0.16) + R(0, 0, 340, floor, 'url(#sh)') + P(`M0 0h20q-8 ${n(floor / 2)} 4 ${floor}H0zM340 0h-20q8 ${n(floor / 2)}-4 ${floor}h24z`, '#17414f') + P(`M0 0h11q-6 ${n(floor / 2)} 3 ${floor}H0zM340 0h-11q6 ${n(floor / 2)}-3 ${floor}h14z`, '#33697a') + sandAt(h, floor, '#d9c08e', '#b99a64') + kelp(8, floor + 5, 56, '#4a9a55') + kelp(333, floor + 5, 42, '#4a9a55', true) + star(28, floor + (h - floor) * 0.72, 6, CORAL, 20) + stream(326, floor - 6, 3, 5),
    hush: { room: (h, floor) => R(0, 0, 340, h, 'url(#n)') + shafts(floor, 0.18) + R(0, 0, 340, floor, 'url(#sh)') + sandAt(h, floor, '#b9ab8c', '#97896a'), wear: HATS.lead, pal: HATS.pal },
    // under the day's own sky: a spit of sand with the sea round it
    ground: (h, floor) => R(0, floor - 4, 340, h - floor + 4, '#1c93c6') + L(`M0 ${floor + 1}${span(9).map(() => 'q10-4 20 0t20 0').join('')}`, '#dff8ff', 1.6, 'opacity=".8"') + P(`M14 ${floor + 14}Q40 ${floor - 3} 150 ${floor + 4}T330 ${floor + 13}Q300 ${h + 4} 170 ${h + 2}T14 ${floor + 14}z`, SAND) + star(168, floor + 16, 5.4, CORAL, 14) + L(`M0 ${h - 5}${span(9).map(() => 'q10-4 20 0t20 0').join('')}`, '#dff8ff', 1.8, 'opacity=".7"'),
    // brass and glass, as on the tank itself
    board: (x, y, w, h) => R(x, y, w, h, UMBER, 'rx="9"') + R(x + 1, y + 1, w - 2, h - 3.4, BRASS, 'rx="8"') + R(x + 6, y + 6, w - 12, h - 12, '#0b3345', 'rx="5"') + P(`M${x + 14} ${y + 6}h22l-${n(h * 0.36)} ${h - 12}h-${n(Math.max(0, 8 - h * 0.02))}V${y + 16}z`, '#dff6ff', 'opacity=".09"') + L(`M${x + 12} ${y + 2.8}H${x + w - 12}`, '#fff0c4', 1.2, 'opacity=".8"') + [[x + 4, y + h - 5], [x + w - 4, y + h - 5], [x + 4, y + 9]].map(([a = 0, b = 0]) => C(a, b, 1.4, '#6d4a18')).join('') + star(x + w - 6, y + 6, Math.min(12, h * 0.16), CORAL, -14) + (h > 90 ? [[x + 8, y + h - 2, 4], [x + 15, y + h, 3], [x + 3, y + h - 9, 3]].map(([a = 0, b = 0, r = 0]) => C(a, b, r, '#e9dcc8') + C(a, b, r * 0.45, '#7d6a5c')).join('') : ''),
    big: (x, y, size, text, anchor = 'start') => T(x + 1, y + 1.5, size, text, '#052230', anchor, SERIF, 700) + T(x, y, size, text, '#fff3d2', anchor, SERIF, 700),
    small: (x, y, size, text, anchor = 'start') => T(x, y, size, text, '#d8f3fc', anchor, SANS, 600),
    faint: (x, y, size, text, anchor = 'start') => T(x, y, size, text, GOLD, anchor, SANS, 600),
    wide: 0.54, isCaps: false,
    accent: CORAL, second: GLASS, header: '#c2502a', wood: '#a8794e', light: '#fff3d2', post: '#6d5138',
    counter: ['#fff0d0', '#c9577a', '#b0466a'],
    // the bandstand is a shell, with weed for a curtain
    stage: (h, down) => R(0, 0, 340, h, 'url(#dp)') + shafts(h - 60, 0.12) + surface('opacity=".5"') + `<g transform="translate(0 ${n(down)})">${scallop(160, 266, 90, '#f0a4bc', '#a84f74')}${sandAt(322, 262, '#d9c08e', '#b99a64')}${kelp(14, 270, 210, '#3f9048')}${kelp(34, 270, 140, '#58b04e', true)}${kelp(326, 270, 210, '#3f9048', true)}${kelp(306, 270, 126, '#58b04e')}${star(104, 304, 6, CORAL, 10)}</g>` + stream(58, 250 + down, 4, 2) + stream(284, 250 + down, 4, 6),
    frame: [BRASS, UMBER],
    says: {
      next: stop => `Dig up ${stop}!`, roof: ['Who dimmed the tank?', 'What a pearl!', 'Best seat in the tank.'],
      gallery: ['More coral.', 'Very deep.', 'Bit fishy. I like it.', 'Hang it by the cave.'],
      order: { 'Usual table?': 'Kelp noodles?', 'Pancakes?': 'Sand dollars?', 'Coffee and a call?': 'Shell phone.', 'Coffee to go?': 'Coffee to float?', 'Quiet day. Pie?': 'Calm waters. Pie?' },
    },
    own: {
      // a treasure chest: the year in its front, the day inside its lid, gold and bubbles between
      machine: (digits, label) =>
        P('M92 104Q86 44 170 44t78 60z', '#6b3a1a') + P('M99 104Q95 52 170 52t71 52z', '#3f2010') + R(124, 62, 92, 23, BRASS, 'rx="5"') + T(170, 78.5, 13, label, '#3a2408', 'middle', SERIF, 700) +
        span(17).map(i => C(98 + i * 9, 106 - (i % 3) * 4, 6.4, ['#ffc83d', '#ffdc7a', '#eaa92a'][i % 3] ?? '#ffc83d', i % 5 === 0 ? 'class="glow"' : '')).join('') + C(132, 98, 5, '#fff8ee') + C(210, 99, 4.4, '#fff8ee') + stream(120, 96, 3, 4) + stream(222, 96, 3, 9) +
        R(84, 106, 172, 72, '#8a4e22', 'rx="4"') + [122, 140, 158].map(y => R(84, y, 172, 1.6, '#6b3a1a')).join('') + R(84, 106, 172, 5, GOLD) + R(84, 172, 172, 6, BRASS) + R(84, 106, 10, 72, BRASS) + R(246, 106, 10, 72, BRASS) + [[89, 114], [89, 166], [251, 114], [251, 166]].map(([x = 0, y = 0]) => C(x, y, 1.6, '#6d4a18')).join('') +
        digits.map((d, i) => R(98 + i * 36.6, 115, 34, 50, UMBER, 'rx="5"') + R(100 + i * 36.6, 117, 30, 46, '#0b3345', 'rx="4"') + T(115 + i * 36.6, 151, 34, d, '#ffe9b0', 'middle', SERIF, 700)).join(''),
      // nobody needs a ladder under water
      lift: foot => [[278, 128, 9], [292, 132, 5], [270, 141, 4], [285, 143, 3]].map(([x = 0, y = 0, r = 0]) => bubble(x, y, r)).join('') + stream(276, foot + 6, 6, 12) + stream(290, foot + 2, 5, 17),
      meal: P('M209 124h22c0 7-4 9-6 9h-10c-2 0-6-2-6-9z', CORAL) + L('M211 123q3-5 6 0t6 0 6 0M213 120q3-4 6 0t6 0', '#6cc45c', 2),
      land: ['#0f6fa0', '#e0c48e'],
    },
  }
}
