// The pages' scenes on a favorite theme: the same moments as in scenes.ts, with the same facts in them, staged with the theme's
// own places, signs, lettering and costumes (kits.ts). setsOf(undefined) hands back the scenes of the plain look as they are.

import * as plain from './scenes'
import { C, P, R, SANS, T, cloud, criticOf, cut, dice, dinerSays, fade, figure, lines, moonArt, n, photo, pickOf, scene, span, stars, steps, wide } from './scenes'
import type { Art, Now, Pose } from './scenes'
import { ballOf } from './kits'
import { shown } from './weather'
import type { Kit, Role } from './kits'

export type Sets = Pick<typeof plain, 'timeScene' | 'wordScene' | 'micScene' | 'dinerScene' | 'roofScene' | 'sunScene' | 'galleryScene' | 'weatherScene' | 'framed' | 'dayLeaf'>

const themed = (kit: Kit): Sets => {
  const { big, small, faint, bubble } = kit
  const isStadium = kit.key.startsWith('stadium')
  const isRain = kit.key.startsWith('code-rain')
  const tint = kit.tint ?? ((art: string) => art)
  const claude = (x: number, y: number, role: Role, pose: Pose = {}): string => figure('claude', x, y, { ...pose, wear: kit.wears[role] ?? kit.wears.lead })
  const pal = (x: number, y: number, pose: Pose = {}): string => figure('pal', x, y, { ...pose, wear: kit.pal })
  /** The page's name in the corner; outdoors it starts past a stadium's lights. */
  const title = (text: string, y = 29, isOut = false): string => (kit.key === 'googie' || kit.key === 'vegas' ? big(18, y, 19, text) : isStadium ? T(isOut ? 46 : 18, y, 17, text.toUpperCase(), '#fff', 'start', "'Avenir Next Condensed', 'Helvetica Neue', sans-serif", 800) : isRain ? R(10, y - 15, 12 + (text.length + 2) * 9.2, 21, '#010503', 'rx="2" opacity=".8"') + small(16, y, 16, `> ${text}`) : big(18, y, 19, text))
  const paper = bubble.edge === '' ? '' : `stroke="${bubble.edge}" stroke-width="1.2"`
  const above = (x: number, y: number, text: string, tip: readonly [number, number]): string =>
    R(x, y, wide(text), 25, bubble.fill, `rx="8" ${paper}`) + P(`M${n(tip[0] - 6)} ${n(y + 23.6)}L${n(tip[0])} ${n(tip[1])}L${n(tip[0] + 7)} ${n(y + 23.6)}`, bubble.fill, paper) + T(x + wide(text) / 2, y + 17, 12.5, text, bubble.ink, 'middle')
  const beside = (x: number, y: number, text: string, tip: readonly [number, number]): string => {
    const w = wide(text)
    const q = tip[0] < x ? x + 1.4 : x + w - 1.4

    return R(x, y, w, 25, bubble.fill, `rx="8" ${paper}`) + P(`M${n(q)} ${n(y + 7)}L${n(tip[0])} ${n(tip[1])}L${n(q)} ${n(y + 18)}`, bubble.fill, paper) + T(x + w / 2, y + 17, 12.5, text, bubble.ink, 'middle')
  }
  const set = (h: number, inside: string, defs = ''): Art => scene(h, inside, kit.defs + defs, kit.tone.line)
  /** The size at which big letters fill `room`, and no larger than `most`. */
  const fit = (text: string, room: number, most: number): number => Math.min(most, room / (Math.max(1, text.length) * kit.wide))
  const ladder = (foot: number): string => [262, 300].map(x => `<path d="M${x} ${foot}L${x + (x < 280 ? 8 : -8)} 118" stroke="${kit.wood}" stroke-width="4"/>`).join('') + span(5).map(i => R(264 + i * 1.1, foot - 16 - i * 17, 36 - i * 2.2, 3.5, kit.wood)).join('')
  const reel = (x: number, y: number, digit: string, face: string, ink: string): string => R(x, y, 34, 50, face, 'rx="4"') + T(x + 17, y + 37, 36, digit, ink, 'middle', isRain ? 'Menlo, monospace' : isStadium ? "'Avenir Next Condensed', Impact, sans-serif" : plain.SERIF, isStadium ? 800 : 600)

  // what the year is shown on: a replay screen, a slot machine, a jukebox, blocks of ice, a terminal
  const machine = (year: number, today: string, isSolemn: boolean): string => {
    const digits = [...String(Math.abs(year)).padStart(4, ' ').slice(-4)]
    const label = year < 0 ? 'BC' : today
    const reels = (y: number, face: string, ink: string): string => digits.map((d, i) => reel(101 + i * 35, y, d, face, ink)).join('')
    if (kit.own?.machine !== undefined && !isSolemn) return kit.own.machine(digits, label)
    if (kit.key === 'vegas' && !isSolemn)
      return (
        R(258, 104, 8, 10, '#8a5a10') + R(264, 66, 5, 46, '#d9dce3') + C(266.5, 64, 7.5, kit.accent) + P('M84 66q0-30 86-30t86 30v112H84z', '#8a1230') + P('M89 68q0-27 81-27t81 27v106H89z', '#b3182f') + R(108, 34, 124, 25, '#16060f', `rx="6" stroke="${kit.second}" stroke-width="2"`) + T(170, 51, 11.5, 'TIME MACHINE', '#ffe27a', 'middle', SANS, 800) + [117, 223].map(x => C(x, 46.500, 2.400, '#ffe27a', 'class="tw"')).join('') +
        R(94, 68, 152, 64, kit.second, 'rx="7"') + R(97, 71, 146, 58, '#2a0a12', 'rx="5"') + reels(75, '#fff8ea', '#8a1230') + R(97, 98, 146, 2, kit.accent, 'opacity=".65"') +
        [108, 126, 144].map((x, i) => C(x, 148, 6, [kit.second, '#ff5fa8', '#7fe0ff'][i] ?? '#fff', 'class="glow"')).join('') + R(164, 139, 76, 18, '#2a0a12', 'rx="4"') + T(202, 152, 11.5, label, '#ffe27a', 'middle') + R(104, 163, 132, 10, '#5c0c1e', 'rx="4"') + [118, 132, 141, 196, 210].map((x, i) => C(x, 164 - (i % 2) * 3, 4, kit.second)).join('')
      )
    if (kit.key === 'googie' && !isSolemn)
      return (
        P('M84 178V104a86 74 0 0 1 172 0v74z', '#ff7a4a') + P('M91 178V106a79 66 0 0 1 158 0v72z', '#17808c') + `<path d="M98 178V108a72 58 0 0 1 144 0v70" fill="none" stroke="${kit.accent}" stroke-width="3"/><path d="M98 178V108a72 58 0 0 1 144 0v70" fill="none" stroke="${kit.accent}" stroke-width="8" opacity=".25"/>` +
        big(170, 72, 15, 'Time-o-rama', 'middle') + R(97, 80, 146, 56, '#0f0b26', 'rx="6"') + reels(83, '#0f0b26', '#ffe6a8') + [170, 135, 205].map(x => R(x - 0.7, 84, 1.4, 48, '#2f2560')).join('') +
        R(128, 143, 84, 18, '#0f0b26', 'rx="9"') + T(170, 156, 11.5, label, kit.second, 'middle') + [108, 118, 222, 232].map(x => R(x - 2, 142, 4, 30, '#fff1d6', 'rx="2"')).join('')
      )
    if (kit.key === 'frozen')
      return (
        R(88, 158, 164, 7, '#a5323c', 'rx="3"') + `<path d="M96 165v10M150 165v10M196 165v10M240 165v10M82 176h170q12 0 12-12" fill="none" stroke="#6d4a34" stroke-width="4"/>` +
        digits.map((d, i) => { const [x, y] = [92 + i * 40, 100 + (i % 2) * -3]; return R(x, y, 37, 58 - (i % 2) * -3, '#bfe4f7', 'rx="4"') + R(x + 2.5, y + 2.5, 32, 53, '#8fc9e8', 'rx="3"') + P(`M${x + 5} ${y + 6}h9l-7 24h-2z`, '#fff', 'opacity=".55"') + T(x + 18.5, y + 43, 35, d, '#143a58', 'middle', plain.SERIF, 700) }).join('') + P('M88 98q14-10 40-5t44-2 44 0 36 6v5q-20 3-44 0t-44 1-40-1-36 1z', '#f3f9ff') +
        kit.board(126, 50, 88, 33) + small(170, 76, 12.5, label, 'middle')
      )
    const [face, ink] = isStadium ? ['#0b0f0c', '#ffc933'] : isRain ? ['#04150b', kit.accent] : ['#2b211d', '#ffdf9a']

    return R(108, 128, 8, 50, kit.post) + R(224, 128, 8, 50, kit.post) + kit.board(84, isRain ? 48 : 40, 172, isRain ? 104 : 112) + (isStadium ? R(90, 46, 160, 17, kit.accent) + T(98, 58.6, 10.5, isSolemn ? 'ON THIS DAY' : 'INSTANT REPLAY', '#231002', 'start', SANS, 800) + T(242, 58.6, 10.5, label, '#231002', 'end', SANS, 800) : '') + reels(isStadium ? 70 : 66, face, ink) + (isStadium ? T(170, 140, 10.5, isSolemn ? 'FROM THE RECORD BOOK' : 'UNDER REVIEW', '#bccbc2', 'middle', SANS, 700) : small(170, 138, 12, label, 'middle'))
  }

  return {
    timeScene: (year, stop, today, isSolemn) => {
      const ticket = R(20.6, 10.4, 6, 3.6, '#f6e3b0') + R(24.8, 10.4, 0.5, 3.6, '#b1843c')
      const goes = stop !== '' && stop.length <= 11 ? stop : `${Math.abs(year)}${year < 0 ? ' BC' : ''}`
      const says = kit.says.next(goes)

      const hush = isSolemn ? kit.hush : undefined
      const two = hush === undefined ? claude(300, 196, 'pilot', { k: 2.9, up: 'l', face: isSolemn ? 'busy' : 'done' }) + pal(42, 198, { k: 2.9, holds: ticket }) : figure('claude', 300, 196, { k: 2.9, wear: hush.wear }) + figure('pal', 42, 198, { k: 2.9, wear: hush.pal })

      return set(214, (hush !== undefined ? hush.room(214, 170) : isStadium ? kit.out(214, 170) : kit.room(214, 170)) + machine(year, today, isSolemn) + two + (isSolemn ? '' : beside(84, 184, says, [70, 188])) + (isStadium ? '' : title('On this day', kit.key === 'vegas' || kit.key === 'googie' ? 26 : 29)))
    },
    wordScene: (word, part) => {
      const says = criticOf(word)
      const shown = kit.isCaps ? word.toUpperCase() : word
      const brush = R(3.4, 7.2, 3, 1.2, kit.key === 'frozen' ? '#f4ead2' : '#8a5a30') + R(1.6, 6.8, 2, 2, kit.second)
      const head = isStadium ? R(36, 32, 268, 17, kit.accent) + T(46, 44.5, 10.5, 'WORD OF THE DAY', '#231002', 'start', SANS, 800) : kit.faint(isRain ? 42 : 48, isRain ? 56 : kit.key === 'frozen' ? 58 : 56, 11.5, isRain ? 'word --today' : 'Word of the day')
      const size = fit(shown, isRain ? 200 : 206, isStadium ? 44 : kit.key === 'googie' ? 50 : 42)

      return set(
        236,
        kit.out(236, 190) + R(66, 146, 8, 50, kit.post) + R(214, 146, 8, 50, kit.post) + kit.board(30, 26, 280, 124) + head + big(isRain ? 42 : 48, 101, size, shown) + (isRain ? R(42 + word.length * size * 0.566 + 4, 101 - size * 0.7, size * 0.5, size * 0.8, kit.accent, 'class="tw"') : '') + small(isRain ? 42 : 48, 128, 13, part) +
          (kit.own?.lift ?? ladder)(212) + claude(281, 122, 'painter', { k: 2.3, up: 'l', holds: isStadium || isRain ? '' : brush }) +
          pal(212, 224, { k: 2.8, face: 'done', holds: isStadium ? `<g transform="translate(22.600 13.200) rotate(-24)">${ballOf(kit.key)}</g>` : '' }) + beside(Math.max(8, Math.min(40, 178 - wide(says))), 196, says, [190, 212]),
      )
    },
    micScene: (text, who, source) => {
      const [size, max, gap] = text.length <= 64 ? [22, 24, 30] : text.length <= 135 ? [18.5, 27, 25] : [15.5, 32, 21]
      const said = lines(`“${text.trim()}”`, max)
      const credit = lines(source, 38, 2)
      const at = 84 + (said.length - 1) * gap
      const end = at + 32 + credit.length * 18
      const down = Math.max(0, end - 186)
      const shade = R(24, 52, 292, end - 40, '#000', `rx="12" opacity="${isRain ? 0.72 : 0.34}"`)

      return set(
        322 + down,
        kit.stage(322 + down, down) + shade + P(`M170 -20L30 ${n(300 + down)}h280z`, kit.light, 'opacity=".10"') + P(`M170 -20L80 ${n(300 + down)}h180z`, kit.light, 'opacity=".09" class="glow"') + `<ellipse cx="170" cy="${n(286 + down)}" rx="92" ry="15" fill="${kit.light}" opacity=".26"/>` +
          said.map((line, i) => T(170, 84 + i * gap, isRain ? size * 0.76 : size, line, isRain ? '#e4f7ea' : '#fffaf0', 'middle', isRain ? 'Menlo, monospace' : plain.SERIF, 500)).join('') + T(170, at + 32, 14, cut(who, 34), kit.tone.head, 'middle', isRain ? 'Menlo, monospace' : SANS) + credit.map((line, i) => T(170, at + 50 + i * 16, 12, line, kit.tone.dim, 'middle', SANS, 500)).join('') +
          `<g transform="translate(0 ${n(down)})">` + claude(160, 286, 'singer', { k: 3.2, up: 'l' }) + R(203, 224, 3, 62, '#aab0ba') + R(194, 284, 21, 4, '#7d838e') + `<g transform="rotate(-18 204 222)">${R(198, 210, 13, 18, '#2b2f38', 'rx="6"')}${R(198, 216, 13, 2, isRain ? kit.accent : '#8a919d')}</g>` +
          (kit.key === 'frozen' ? pal(300, 316, { k: 2.5, face: 'done', up: 'l' }) : pal(284, 316, { k: 2.7, face: 'done', up: 'lr' })) + claude(52, 318, 'fan', { k: 2.2, face: 'done', up: 'lr' }) + '</g>',
      )
    },
    dinerScene: next => {
      const told = next === null ? { plate: 'meal' as const, says: 'Quiet day. Pie?' } : dinerSays(next.name)
      const { plate } = told
      const says = told.says === '' ? '' : (kit.says.order[told.says] ?? told.says)
      const fork = R(21.8, 6.4, 0.7, 7, '#e6eaf0') + [20.9, 21.9, 22.9].map(x => R(x, 4.6, 0.5, 2.4, '#e6eaf0')).join('') + R(20.9, 6.4, 2.5, 0.6, '#e6eaf0')
      const [face, hands] = isRain ? ['#04150b', kit.second] : ['#fffaf0', '#39312b']
      const hand = (deg: number, w: number, long: number, f: string): string => `<rect x="${n(54 - w / 2)}" y="${76 - long}" width="${w}" height="${long + 2}" fill="${f}" transform="rotate(${n(deg)} 54 76)"/>`
      const isShort = next !== null && next.name.length <= 8 && next.time.length <= 8
      const time = (y: number): string => (isRain ? big(122, y, 27, next?.time ?? '') : isStadium ? big(122, y, 32, next?.time ?? '') : big(122, y, kit.key === 'googie' ? 27 : 26, next?.time ?? ''))
      const board =
        next === null
          ? faint(216, 70, 12, 'Next', 'middle') + small(216, 94, 18, 'Nothing booked', 'middle')
          : isShort
            ? faint(122, 66, 12, `Next, ${next.when}`) + time(96) + small(310, 95, next.name.length > 6 ? 14 : 16, next.name, 'end')
            : faint(122, 63, 12, `Next, ${next.when}, ${next.time}`) + lines(next.name, 21, 2).map((line, i, all) => small(122, (all.length === 1 ? 88 : 80) + i * 17, isRain ? 14 : 16, line)).join('')
      const plateY = R(207, 133, 26, 4, '#d9dce3')
      const hotdog = plateY + R(208, 127, 24, 6, '#e0a45a', 'rx="3"') + R(206, 124, 28, 5, '#b8432e', 'rx="2.500"') + R(208, 122.5, 24, 4, '#e9b76a', 'rx="2"') + `<path d="M210 125l3-2 3 2 3-2 3 2 3-2 3 2" fill="none" stroke="#ffd447" stroke-width="1.400"/>`
      const burger = plateY + R(211, 124, 18, 4, '#e9b75f') + R(210, 128, 20, 2.5, '#6fae4e') + R(211, 130.5, 18, 3, '#c9783a') + R(211, 120, 18, 5, '#d99a45', 'rx="2"')
      const soup = plateY + P('M209 124h22c0 7-4 9-6 9h-10c-2 0-6-2-6-9z', '#c0392b') + R(209, 122, 22, 3, '#ffb35a') + ''
      const cup = plateY + R(212, 120, 14, 13, isRain ? kit.accent : '#fffaf0', 'rx="2"') + R(226, 123, 5, 2, '#fffaf0') + R(229, 123, 2, 7, '#fffaf0') + R(226, 128, 5, 2, '#fffaf0') + R(212, 120, 14, 3, '#6b4327')
      const [top, front, line] = kit.counter

      return set(
        232,
        kit.room(232, 200) + C(54, 76, 33, isRain ? kit.accent : kit.key === 'frozen' ? '#5a3720' : kit.accent) + C(54, 76, 29, face) + span(12).map(i => `<rect x="53" y="50" width="2" height="5" fill="${hands}" transform="rotate(${i * 30} 54 76)"/>`).join('') +
          hand(((next?.hour ?? 10) % 12) * 30 + (next?.minute ?? 10) / 2, 3, 17, hands) + hand((next?.minute ?? 10) * 6, 1.8, 24, isRain ? kit.accent : '#e2574c') + C(54, 76, 3, hands) +
          kit.board(102, 40, 228, 74) + board + claude(188, 172, 'chef', { k: 3, hasLegs: false, up: 'r' }) + (plate === 'meal' ? (kit.own?.meal !== undefined ? plateY + kit.own.meal : isStadium ? hotdog : kit.key === 'frozen' ? soup : burger) : cup) +
          R(0, 162, 340, 12, top) + R(0, 174, 340, 58, front) + steps(16, 340, 24).map(x => R(x, 174, 3, 58, line)).join('') + (isRain ? R(0, 174, 340, 1.4, kit.accent) : '') +
          R(268, 212, 36, 7, '#2f3a44', 'rx="3"') + R(283, 218, 6, 14, '#aab0ba') + pal(286, 214, { k: 3, up: 'r', holds: plate === 'meal' ? fork : '', face: says === '' ? 'busy' : 'done' }) + (says === '' ? '' : beside(10, 124, says, [160, 142])) + title('Calendar', 28),
      )
    },
    roofScene: m => {
      const [none, full, other] = kit.says.roof
      const says = m.lit <= 3 ? none : m.lit >= 97 ? full : other

      return set(
        344,
        kit.out(344, 272, tint(moonArt(m.phase, 184, 122, 84))) + `<g transform="rotate(-34 128 292)">${R(112, 286, 52, 12, isRain ? kit.accent : '#d9dce3', 'rx="3"')}${R(158, 283, 12, 18, isRain ? '#0a4a22' : '#9aa3b5', 'rx="3"')}${R(104, 288, 10, 8, '#6b7199')}</g><path d="M136 296l-12 36M136 296l12 36M136 296v36" stroke="${kit.wood}" stroke-width="3.500"/>` +
          claude(82, 334, 'gazer', { k: 2.9 }) + P('M222 330l12-34h52l-8 20h-44l-6 14z', kit.accent) + R(228, 326, 4, 12, '#aab0ba') + R(272, 316, 4, 22, '#aab0ba') + pal(254, 322, { k: 2.8, face: m.lit <= 3 ? 'oh' : 'done' }) + above(330 - wide(says), 236, says, [256, 266]) + title('Sky tonight', 30, true),
      )
    },
    sunScene: (rise, set_, daylight) => {
      const sky = R(0, 0, 340, 152, 'url(#dw)')
      const land = R(0, 118, 340, 34, kit.own?.land?.[0] ?? (isStadium ? '#1c6b38' : kit.key === 'frozen' ? '#8fbcd6' : kit.key === 'googie' ? '#241453' : kit.key === 'vegas' ? '#3a1340' : kit.key.startsWith('club') ? kit.frame[1] : '#5a3350')) + P('M0 118l40-16 46 16 50-22 60 22 54-12 90 12z', kit.own?.land?.[1] ?? (isStadium ? '#17502c' : kit.key === 'frozen' ? '#f3f9ff' : kit.key === 'googie' ? '#3a1f66' : kit.key === 'vegas' ? '#5b2450' : '#7c4560'))

      return set(
        152,
        (isRain ? tint(sky + land) : sky + land) + `<path d="M36 118a134 72 0 0 1 268 0" fill="none" stroke="${isRain ? kit.second : '#fff0c4'}" stroke-width="2" stroke-dasharray="3 6"/>` + C(214, 50, 28, isRain ? kit.accent : '#ffd36b', 'opacity=".28" class="glow"') + C(214, 50, 16, isRain ? kit.accent : '#ffd36b') + claude(214, 37, 'sun', { k: 1.35 }) +
          C(36, 118, 5, isRain ? kit.accent : '#ffd36b') + C(304, 118, 5, isRain ? kit.accent : '#ff8f6b') + [[36, rise, 13], [304, set_, 13], [170, daylight, 12]].map(([x, t, size]) => T(Number(x), 142, Number(size), String(t), kit.key === 'frozen' ? '#143a58' : '#fff', 'middle')).join(''),
        fade('dw', [[0, '#4f7fb8'], [1, '#f0a37c']]),
      )
    },
    galleryScene: (canvas, wall, turn) => {
      const palette = '<ellipse cx="23.600" cy="13.400" rx="3.400" ry="2.400" fill="#d8b07a"/>' + R(21.6, 12.4, 1.1, 1.1, '#e2574c') + R(23.2, 11.8, 1.1, 1.1, '#5a9fe8') + R(24.8, 12.8, 1.1, 1.1, '#f6c445') + R(22.8, 14.2, 1.1, 1.1, '#6fd09c')
      const [lit, dark] = kit.frame

      return set(
        232,
        kit.room(232, 186) + R(20, 44, 112, 76, lit, 'rx="3"') + R(23, 47, 106, 70, dark, 'rx="2"') + (wall === '' ? R(26, 50, 100, 64, '#1c1220') : photo(wall, 26, 50, 100, 64)) + R(58, 36, 36, 5, lit) + P('M58 41h36l22 78H36z', kit.light, 'opacity=".13"') +
          `<path d="M196 112l-16 92M272 112l16 92M234 104v96" stroke="${kit.wood}" stroke-width="5"/>` + R(174, 38, 120, 90, lit, 'rx="3"') + R(178, 42, 112, 82, '#fffaf0') + (canvas === '' ? '' : photo(canvas, 180, 44, 108, 78)) + R(172, 126, 124, 6, kit.wood) +
          claude(308, 212, 'curator', { k: 2.9, holds: isRain ? '' : R(3.2, 8.6, 3.4, 1, '#8a5a30') + R(1.6, 8.2, 1.8, 1.8, kit.accent), up: 'l' }) + pal(74, 214, { k: 3, holds: palette }) + above(92, 142, pickOf(kit.says.gallery, turn), [96, 166]) + title('The gallery', 28),
      )
    },
    weatherScene: (w: Now) => {
      // the sky, the clouds and what falls are the day's own; the sign, the ground and the clothes are the theme's
      const { kind, isDay, feels } = w
      const isWet = kind === 'rain' || kind === 'storm'
      const isDull = isWet || kind === 'cloudy' || kind === 'fog' || kind === 'snow'
      const isCold = feels <= 45 || kind === 'snow'
      const [top, low] = isDay ? plain.SKIES[kind] : isDull ? ['#1a2036', '#434b66'] : kind === 'windy' ? ['#241d2e', '#5b4a4c'] : ['#0b0e2a', '#43357a']
      const roll = dice(41)
      const band = (x: number, y: number, wd: number): string => R(x, y, wd, 16, '#f1f1ef', `rx="8" opacity="${isDay ? 0.42 : 0.2}"`)
      const gray = isDay ? (isWet ? '#75839a' : '#eef2f6') : '#59637f'
      const light = kind === 'cloudy' || isWet || kind === 'fog' || kind === 'snow' ? '' : isDay ? C(286, 42, 32, '#ffe27a', 'opacity=".3" class="glow"') + C(286, 42, 20, '#ffd84d') : moonArt(w.phase, 286, 42, 19)
      const clouds = kind === 'clear' ? '' : kind === 'partly' ? cloud(258, 54, 0.95, gray) + cloud(206, 26, 0.5, gray, 'opacity=".8"') : kind === 'windy' ? '' : cloud(204, 38, 1.05, gray, 'opacity=".85"') + cloud(270, 32, 1.3, gray) + cloud(322, 48, 0.9, gray, 'opacity=".9"')
      const falls = isWet || kind === 'snow'
        ? span(34).map(() => {
            const [x, y, late] = [roll(4, 336), roll(66, 196), roll(0, 2.4)]
            const style = `class="fall" style="animation-delay:-${late.toFixed(1)}s"`

            return kind === 'snow' ? C(x, y, 2, isRain ? kit.second : '#fff', `opacity=".9" ${style}`) : R(x, y, 1.6, 9, isRain ? kit.accent : '#bfe0f5', `opacity=".75" ${style}`)
          }).join('')
        : ''
      const gusts = kind !== 'windy' ? '' : ['M186 34h48q12 0 12-9t-10-7', 'M190 48h56q12 0 12 9t-10 7'].map(d => `<path d="${d}" fill="none" stroke="${isRain ? kit.accent : '#fff4dc'}" stroke-width="2.600" stroke-linecap="round" opacity=".7"/>`).join('')
      const word = w.word.length > 15 ? 11 : 12.5
      const sign = R(52, 142, 7, 56, kit.post) + R(128, 142, 7, 56, kit.post) + kit.board(12, 40, 166, 106) + (isStadium || isRain ? big(93, 95, 42, `${shown(w.temp, w.isMetric)}°`, 'middle') : big(94, 96, 38, `${shown(w.temp, w.isMetric)}°`, 'middle')) + small(93, 113, word, w.word, 'middle') + faint(93, 128, 10.5, `feels like ${shown(feels, w.isMetric)}°`, 'middle')
      const scarf = (color: string): string => R(7.8, 15.6, 12.4, 1.8, color) + R(16.4, 16.8, 2.2, 3.2, color)
      const lean = kind === 'windy' ? -9 : 0
      const isHot = feels >= 84 && !isDull
      const [ink1, ink2] = isRain ? [kit.accent, kit.second] : [kit.accent, kit.light]
      const who = claude(212, 200, isHot && isDay ? 'sun' : 'lead', { k: 2.9, tilt: lean, face: kind === 'fog' ? 'oh' : 'busy', up: isWet ? 'r' : '', holds: isWet ? R(21.2, -4, 0.9, 16, '#5b4636') + P('M8 -3.6a13.6 9.6 0 0 1 27.2 0z', ink1) + P('M17 -3.6a4.6 9.6 0 0 1 9.2 0z', ink2) : isCold && kit.key !== 'frozen' && !isRain ? scarf(kit.accent) : '' })
      const friend = pal(288, 200, { k: 2.9, tilt: lean, face: kind === 'storm' || kind === 'snow' ? 'oh' : isCold ? 'busy' : 'done', up: kind === 'rain' || kind === 'snow' ? 'lr' : isHot ? 'r' : '', holds: isHot ? R(21.6, 8.6, 0.7, 3, '#e8d3a0') + R(20.4, 4, 3.2, 5.2, '#ff8fb0', 'rx="1.4"') : isCold && kit.key !== 'frozen' && !isRain ? scarf('#f6ead0') : '' })
      const [far, farDull, near, nearDull] = kit.key === 'frozen' ? (['#9dbdd4', '#8599ab', '#c5dcea', '#9fb2c1'] as const) : (['#6f9a72', '#6d7f7a', '#4c7a58', '#586b66'] as const)
      const hills = P('M0 170l36-26 30 10 44-30 40 22 36-16 48 28 42-22 64 26v52H0z', isDay ? (isDull ? farDull : far) : '#2a2346') + P('M0 184l60-16 70 12 80-18 60 14 70-10v50H0z', isDay ? (isDull ? nearDull : near) : '#1f1a37')
      const sky = R(0, 0, 340, 214, 'url(#wx)') + (isDay || isDull ? '' : stars(34, 336, 120, 9)) + light + clouds + (kind === 'storm' ? P('M212 48l-12 26h10l-8 24 24-32h-11l9-18z', '#ffe27a', 'class="glow"') : '') + hills

      return set(
        214,
        tint(sky) + kit.ground(214, 186) + (kind === 'fog' ? tint(band(120, 112, 240) + band(-20, 146, 260) + band(150, 166, 220)) : '') + falls + sign + gusts + who + friend + (kind === 'fog' ? band(130, 190, 230) + band(-20, 198, 190) : '') +
          (w.says === '' ? '' : above(334 - wide(w.says), 74, w.says, [289, 134])) + T(18, 28, 17, w.place, '#fff', 'start', isRain ? 'Menlo, monospace' : SANS, 700),
        fade('wx', [[0, top], [1, low]]),
      )
    },
    framed: (thumb, isOn) => {
      const [lit, dark] = kit.frame

      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 106" width="150" height="106">${R(0, 4, 150, 102, isOn ? '#ffd46b' : lit, 'rx="3"')}${R(3, 7, 144, 96, isOn ? '#e0a02c' : dark, 'rx="2"')}${R(6, 10, 138, 90, '#0d0b12')}${photo(thumb, 8, 12, 134, 86)}${R(55, 0, 40, 5, isOn ? '#fff3c4' : lit, 'rx="2"')}${P('M55 5h40l30 60H25z', '#fff', `opacity="${isOn ? 0.2 : 0.07}"`)}</svg>`
    },
    dayLeaf: (day, date, time, name, more) => {
      const leaf = plain.dayLeaf(day, date, time, name, more)

      return isRain
        ? leaf.replaceAll('#fffaf0', '#04150b').replaceAll('#39312b', kit.second).replaceAll('#7a6c5c', kit.accent).replaceAll('#dccfb4', kit.accent).replaceAll('#e2574c', kit.post).replaceAll('#8d979e', kit.accent)
        : leaf.replaceAll('#e2574c', isStadium ? '#c95f0c' : (kit.header ?? kit.accent))
    },
  }
}

const made = new Map<string, Sets>()
export const setsOf = (kit: Kit | undefined): Sets => {
  if (kit === undefined) return plain
  const kept = made.get(kit.key) ?? themed(kit)
  made.set(kit.key, kept)

  return kept
}
