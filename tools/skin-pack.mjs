// Cuts a classic Winamp skin into the pieces DECKAMP draws (hooks/skinned.ts). The skins stay in your own folder; none is part of this plugin.
//   node skin-pack.mjs "<skin.wsz>"   prints the pieces as JSON
import { basename } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { readSkin } from './skin-read.mjs'

const [path] = process.argv.slice(2)

const W = 275
const HIGH = 116
const SIDES = 14 // the playlist's side pieces, repeated for the longest list the Deck shows
const SHARP = 3 // how many times the size each piece is handed over, so the app can scale it evenly
const canvas = (w, h) => ({ w, h, data: Buffer.alloc(w * h * 4) })
const hex = rgb => `#${rgb.map(one => one.toString(16).padStart(2, '0')).join('')}`
const written = ({ w, h, data }, way) => {
  const colors = new Map()
  for (let at = 0; at < data.length && colors.size <= 256; at += 4) { const one = data[at + 3] === 0 ? 0 : data.readUInt32BE(at); if (!colors.has(one)) colors.set(one, colors.size) }
  if (way === 'palette' && colors.size > 256) return undefined
  const size = way === 'palette' ? 1 : 4
  const rows = Buffer.alloc(h * (w * size + 1))
  for (let y = 0; y < h; y += 1) {
    const to = y * (w * size + 1) + 1
    if (way === 'palette') for (let x = 0; x < w; x += 1) { const at = (y * w + x) * 4; rows[to + x] = colors.get(data[at + 3] === 0 ? 0 : data.readUInt32BE(at)) }
    else if (way === 'plain') data.copy(rows, to, y * w * 4, (y + 1) * w * 4)
    else {
      rows[to - 1] = 1 // each pixel as its difference from the one before
      for (let x = 0; x < w * 4; x += 1) rows[to + x] = data[y * w * 4 + x] - (x < 4 ? 0 : data[y * w * 4 + x - 4])
    }
  }
  const chunk = (type, body) => {
    const named = Buffer.concat([Buffer.from(type), body])
    const [long, check] = [Buffer.alloc(4), Buffer.alloc(4)]
    long.writeUInt32BE(body.length); check.writeUInt32BE(crc32(named))
    return Buffer.concat([long, named, check])
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, way === 'palette' ? 3 : 6, 0, 0, 0], 8)
  const list = [...colors.keys()]
  const palette = way === 'palette' ? [chunk('PLTE', Buffer.from(list.flatMap(one => [one >>> 24, (one >>> 16) & 255, (one >>> 8) & 255]))), chunk('tRNS', Buffer.from(list.map(one => one & 255)))] : []
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), ...palette, chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64')
}
/** The same picture written three ways; the shortest is kept. */
const png = part => ['plain', 'steps', 'palette'].map(way => written(part, way)).filter(one => one !== undefined).sort((one, two) => one.length - two.length)[0]
/** Each pixel as a block of whole ones. Stretched straight from 275 to 340, a skin's pixels come out 2 or 3 wide by turns, and small letters go muddy. */
const grown = ({ w, h, data }) => {
  const to = canvas(w * SHARP, h * SHARP)
  for (let y = 0; y < to.h; y += 1) for (let x = 0; x < to.w; x += 1) {
    const at = (Math.floor(y / SHARP) * w + Math.floor(x / SHARP)) * 4
    data.copy(to.data, (y * to.w + x) * 4, at, at + 4)
  }
  return to
}
/** A part as a PNG of at most `most` characters: the app refuses a drawing over 131,072. A picture too rich for that loses its finest shades. */
const uri = (small, most = 4800) => {
  const part = grown(small)
  let made = png(part)
  for (let bits = 1; made.length > most && bits < 7; bits += 1) {
    const step = 1 << bits
    made = png({ ...part, data: part.data.map((one, at) => (at % 4 === 3 ? one : Math.min(255, Math.floor(one / step) * step + (step >> 1)))) })
  }
  return made
}
const cut = (from, x, y, w, h) => {
  const to = canvas(w, h)
  for (let row = 0; row < h; row += 1) from.data.copy(to.data, row * w * 4, ((y + row) * from.w + x) * 4, ((y + row) * from.w + x + w) * 4)
  return to
}
const copy = from => ({ ...from, data: Buffer.from(from.data) })
/** Clears what lies outside the shape the skin cuts for a window. */
const shaped = (to, polygons) => {
  if (polygons === undefined) return to
  for (let y = 0; y < to.h; y += 1) for (let x = 0; x < to.w; x += 1) {
    let turns = 0
    for (const points of polygons) points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length]
      if (ay <= y + 0.5 === by <= y + 0.5) return
      if (ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax) > x + 0.5) turns += by > ay ? 1 : -1
    })
    if (turns === 0) to.data[(y * to.w + x) * 4 + 3] = 0
  }
  return to
}

const LETTERS = ['abcdefghijklmnopqrstuvwxyz"@   ', "0123456789….:()-'!_+\\/[]^&%,=$#", 'åöä?*']

function pack(skin) {
  const { sheets, vis, list, region } = skin
  /** Lays one part of a sheet on a canvas; what the sheet does not hold leaves the canvas as it was. */
  const lay = (to, sheet, sx, sy, w, h, x, y) => {
    const from = sheets[sheet]
    if (from === undefined) return
    for (let row = 0; row < h && sy + row < from.h; row += 1) for (let col = 0; col < w && sx + col < from.w; col += 1) {
      const at = ((sy + row) * from.w + sx + col) * 4
      if (from.data[at + 3] !== 0 && x + col < to.w && y + row < to.h) from.data.copy(to.data, ((y + row) * to.w + x + col) * 4, at, at + 4)
    }
  }
  const dot = (to, x, y, rgb) => to.data.set([...rgb, 255], (y * to.w + x) * 4)
  const write = (to, text, x, y) => [...text].forEach((letter, at) => {
    const row = LETTERS.findIndex(line => line.includes(letter))
    lay(to, 'TEXT', LETTERS[row].indexOf(letter) * 5, row * 6, 5, 6, x + at * 5, y)
  })

  // ---- The main window: what never changes, then each changing part as it looks on it ----
  const main = canvas(W, HIGH)
  lay(main, 'MAIN', 0, 0, W, HIGH, 0, 0)
  lay(main, 'TITLEBAR', 27, 0, W, 14, 0, 0)
  lay(main, 'TITLEBAR', 304, 0, 8, 43, 10, 22)
  write(main, '192', 111, 43)
  write(main, '44', 156, 43)
  lay(main, 'MONOSTER', 29, 12, 27, 12, 212, 41)
  lay(main, 'MONOSTER', 0, 0, 29, 12, 239, 41)
  const even = sheets.BALANCE === undefined ? 'VOLUME' : 'BALANCE'
  lay(main, even, even === 'BALANCE' && sheets.BALANCE.w < 47 ? 0 : 9, 0, 38, 13, 177, 57)
  if ((sheets[even]?.h ?? 0) >= 430) lay(main, even, 15, 422, 14, 11, 189, 58) // shorter, and the knob is painted in
  lay(main, 'POSBAR', 0, 0, 248, 10, 16, 72)
  ;[[0, 23, 16], [23, 23, 39], [46, 23, 62], [69, 23, 85], [92, 22, 108]].forEach(([from, wide, x]) => lay(main, 'CBUTTONS', from, 0, wide, 18, x, 88))
  lay(main, 'CBUTTONS', 114, 0, 22, 16, 136, 89)
  lay(main, 'SHUFREP', 0, 0, 28, 15, 210, 89)
  // The spectrum's bars, all fully lit; the Deck moves a cover over each.
  for (let y = 0; y < 16; y += 1) for (let x = 0; x < 76; x += 1) dot(main, 24 + x, 43 + y, x % 4 < 3 ? vis[2 + y] : vis[0])
  const cover = canvas(3, 18)
  for (let y = 0; y < 18; y += 1) for (let x = 0; x < 3; x += 1) dot(cover, x, y, y === 16 ? vis[23] : vis[x % 2 === 0 && y % 2 === 0 ? 1 : 0])
  const on = (sheet, sx, sy, w, h, x, y) => {
    const to = copy(main)
    lay(to, sheet, sx, sy, w, h, x, y)
    return uri(cut(to, x, y, w, h))
  }
  const state = isPlaying => {
    const to = copy(main)
    lay(to, 'PLAYPAUS', isPlaying ? 0 : 9, 0, 9, 9, 26, 28)
    if (isPlaying) lay(to, 'PLAYPAUS', 36, 0, 3, 9, 24, 28)
    return uri(cut(to, 24, 28, 11, 9))
  }
  const volume = Array.from({ length: 28 }, (_, frame) => {
    const to = copy(main)
    lay(to, 'VOLUME', 0, frame * 15, 68, 13, 107, 57)
    if ((sheets.VOLUME?.h ?? 0) >= 430) lay(to, 'VOLUME', 15, 422, 14, 11, 107 + frame * 2, 58)
    return uri(cut(to, 107, 57, 68, 13))
  })
  const digits = canvas(9, 200)
  for (let digit = 0; digit < 10; digit += 1) lay(digits, sheets.NUMS_EX === undefined ? 'NUMBERS' : 'NUMS_EX', digit * 9, 0, 9, 13, 0, digit * 20)
  const seek = canvas(29, 10)
  lay(seek, 'POSBAR', 248, 0, 29, 10, 0, 0)
  // The letters, each with its own edge repeated round it, so no neighbour shows when it is drawn at another size.
  const font = canvas(31 * 7, 3 * 8)
  for (let row = 0; row < 3; row += 1) for (let col = 0; col < 31; col += 1) for (let y = 0; y < 8; y += 1) for (let x = 0; x < 7; x += 1) {
    lay(font, 'TEXT', col * 5 + Math.min(4, Math.max(0, x - 1)), row * 6 + Math.min(5, Math.max(0, y - 1)), 1, 1, col * 7 + x, row * 8 + y)
  }
  // The ink the letters are written in, for a title the skin's letters cannot spell.
  const letter = canvas(130, 6)
  lay(letter, 'TEXT', 0, 0, 130, 6, 0, 0)
  // Of the shades they are made of it is the one that stands out most from the paper: the commonest can be a faint edge.
  const count = {}
  for (let at = 0; at < letter.data.length; at += 4) if (letter.data[at + 3] !== 0) { const shade = hex([...letter.data.subarray(at, at + 3)]); count[shade] = (count[shade] ?? 0) + 1 }
  const blank = canvas(5, 6)
  lay(blank, 'TEXT', 145, 0, 5, 6, 0, 0)
  const paper = blank.data[3] === 0 ? list.normalbg : hex([...blank.data.subarray(0, 3)])
  const light = one => [1, 3, 5].reduce((sum, at, i) => sum + parseInt(one.slice(at, at + 2), 16) * [0.3, 0.59, 0.11][i], 0)
  const drawn = Object.entries(count).reduce((all, [one, many]) => (one === paper ? all : all + many), 0)
  const ink = Object.entries(count).filter(([one, many]) => one !== paper && many >= drawn * 0.08).map(([one]) => one).sort((one, two) => Math.abs(light(two) - light(paper)) - Math.abs(light(one) - light(paper)))[0] ?? list.normal

  // What the club under the player is painted with (hooks/club.ts): the window's average colour, the paper the letters stand on, and the spectrum from the bottom up.
  const shape = shaped(copy(main), region.normal)
  const sum = [0, 0, 0, 0]
  for (let at = 0; at < shape.data.length; at += 4) if (shape.data[at + 3] !== 0) for (let part = 0; part < 4; part += 1) sum[part] += part === 3 ? 1 : shape.data[at + part]
  const paint = {
    body: hex(sum.slice(0, 3).map(one => Math.round(one / Math.max(1, sum[3])))),
    paper,
    bars: Array.from({ length: 16 }, (_, at) => hex([...vis[17 - at]])),
  }

  // ---- The equalizer ----
  const eq = canvas(W, HIGH)
  lay(eq, 'EQMAIN', 0, 0, W, HIGH, 0, 0)
  lay(eq, 'EQMAIN', 0, 134, W, 14, 0, 0)
  lay(eq, 'EQMAIN', 36, 119, 32, 12, 40, 18)
  lay(eq, 'EQMAIN', 224, 164, 44, 12, 217, 18)
  lay(eq, 'EQMAIN', 0, 294, 113, 19, 86, 17)
  const eqOn = isOn => {
    const to = copy(eq)
    lay(to, 'EQMAIN', isOn ? 69 : 10, 119, 26, 12, 14, 18)
    return uri(cut(to, 14, 18, 26, 12))
  }
  const slider = Array.from({ length: 28 }, (_, frame) => {
    const to = canvas(14, 63)
    lay(to, 'EQMAIN', 13 + (frame % 14) * 15, 164 + Math.floor(frame / 14) * 65, 14, 63, 0, 0)
    lay(to, 'EQMAIN', 0, 164, 11, 11, 1, Math.round((1 - frame / 27) * 51))
    return uri(to, 2600)
  })
  const curve = Array.from({ length: 19 }, (_, y) => {
    const at = sheets.EQMAIN === undefined || sheets.EQMAIN.h < 313 ? -1 : ((294 + y) * sheets.EQMAIN.w + 115) * 4
    return at < 0 ? list.current : hex([...sheets.EQMAIN.data.subarray(at, at + 3)])
  })

  // ---- The playlist's frame ----
  const top = canvas(W, 20)
  for (let x = 25; x < 250; x += 25) lay(top, 'PLEDIT', 127, 0, 25, 20, x, 0)
  lay(top, 'PLEDIT', 0, 0, 25, 20, 0, 0)
  lay(top, 'PLEDIT', 26, 0, 100, 20, 87, 0)
  lay(top, 'PLEDIT', 153, 0, 25, 20, 250, 0)
  const [left, right, foot, knob] = [canvas(12, 29 * SIDES), canvas(20, 29 * SIDES), canvas(W, 38), canvas(8, 18)]
  for (let y = 0; y < 29 * SIDES; y += 29) {
    lay(left, 'PLEDIT', 0, 42, 12, 29, 0, y)
    lay(right, 'PLEDIT', 31, 42, 20, 29, 0, y)
  }
  lay(foot, 'PLEDIT', 0, 72, 125, 38, 0, 0)
  lay(foot, 'PLEDIT', 126, 72, 150, 38, 125, 0)
  lay(knob, 'PLEDIT', 52, 53, 8, 18, 0, 0)

  return {
    main: uri(shape, 80000), paint, play: state(true), pause: state(false), volume, seek: uri(seek), digits: uri(digits), font: uri(font), ink, cover: uri(cover),
    shuffle: [on('SHUFREP', 28, 0, 47, 15, 164, 89), on('SHUFREP', 28, 30, 47, 15, 164, 89)],
    eqKey: [on('SHUFREP', 0, 61, 23, 12, 219, 58), on('SHUFREP', 0, 73, 23, 12, 219, 58)],
    listKey: [on('SHUFREP', 23, 61, 23, 12, 242, 58), on('SHUFREP', 23, 73, 23, 12, 242, 58)],
    eq: uri(shaped(eq, region.equalizer), 72000), eqOn: [eqOn(false), eqOn(true)], slider, curve,
    top: uri(top, 24000), left: uri(left, 12000), right: uri(right, 12000), foot: uri(foot, 24000), knob: uri(knob),
    colors: { normal: list.normal, current: list.current, ground: list.normalbg, picked: list.selectedbg, font: list.font },
  }
}

if (path === undefined) {
  console.error('Usage: node skin-pack.mjs "<skin.wsz>"')
  process.exit(2)
}
try {
  const file = basename(path)
  console.log(JSON.stringify({ file, name: file.replace(/\.wsz$/i, '').replaceAll('_', ' ').replace(/\s+/g, ' ').trim(), ...pack(readSkin(path)) }))
} catch (error) {
  console.error(error.code === 'ENOENT' ? 'it is no longer in the folder' : error.message)
  process.exit(1)
}
