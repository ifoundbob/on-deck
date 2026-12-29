// Reads a classic Winamp 2 skin (.wsz: a zip of BMP sheets and two colour files) without writing anything to disk.
// Where each part sits on its sheet follows MacAmp's SpriteCatalog.swift (github.com/alexrel/macamp, MIT).
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { inflateRawSync } from 'node:zlib'

const MOST_BYTES = 64 << 20 // a skin that unpacks to more is not a skin
const MOST_SIDE = 4096
export const SHEETS = ['MAIN', 'TITLEBAR', 'CBUTTONS', 'NUMBERS', 'NUMS_EX', 'PLAYPAUS', 'POSBAR', 'VOLUME', 'BALANCE', 'SHUFREP', 'MONOSTER', 'TEXT', 'EQMAIN', 'PLEDIT']

/** The files in a zip: name (as stored) and a way to read each. */
function unzip(zip) {
  let end = zip.length - 22
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end -= 1
  if (end < 0) throw new Error('This file is not a zip, so it is not a .wsz skin.')
  const files = []
  let at = zip.readUInt32LE(end + 16)
  let left = MOST_BYTES
  for (let count = zip.readUInt16LE(end + 10); count > 0 && zip.readUInt32LE(at) === 0x02014b50; count -= 1) {
    const [how, packed, nameLong, extraLong, noteLong, from] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)]
    const name = zip.toString('latin1', at + 46, at + 46 + nameLong).replace(/\\/g, '/')
    files.push({
      name,
      read: () => {
        const start = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28)
        const body = zip.subarray(start, start + packed)
        if (how !== 0 && how !== 8) throw new Error(`${name} is packed in a way this reader does not know (${how}).`)
        const data = how === 0 ? body : inflateRawSync(body, { maxOutputLength: left })
        left -= data.length
        if (left <= 0) throw new Error('This skin unpacks to far more than a skin should.')
        return data
      },
    })
    at += 46 + nameLong + extraLong + noteLong
  }
  return files
}

/** A BMP as plain RGBA rows, top row first. Magenta is see-through, as MacAmp treats it. */
export function readBmp(b) {
  if (b.toString('latin1', 0, 2) !== 'BM') throw new Error('not a BMP')
  const start = b.readUInt32LE(10)
  const head = b.readUInt32LE(14)
  const isOld = head === 12
  const w = isOld ? b.readUInt16LE(18) : b.readInt32LE(18)
  const tall = isOld ? b.readInt16LE(20) : b.readInt32LE(22)
  const h = Math.abs(tall)
  const bits = b.readUInt16LE(isOld ? 24 : 28)
  const packing = isOld ? 0 : b.readUInt32LE(30)
  if (w < 1 || h < 1 || w > MOST_SIDE || h > MOST_SIDE) throw new Error(`size ${w} x ${h}`)
  const used = isOld ? 0 : b.readUInt32LE(46)
  const step = isOld ? 3 : 4
  const inks = 14 + head + (packing === 3 && head === 40 ? 12 : 0)
  const count = bits > 8 ? 0 : Math.min(used || 1 << bits, 1 << bits)
  const ink = i => (i < count && inks + i * step + 2 < b.length ? [b[inks + i * step + 2], b[inks + i * step + 1], b[inks + i * step]] : [0, 0, 0])
  const data = Buffer.alloc(w * h * 4)
  const put = (x, row, [r, g, bl]) => {
    if (x < 0 || x >= w || row < 0 || row >= h) return
    const at = ((tall > 0 ? h - 1 - row : row) * w + x) * 4
    data[at] = r; data[at + 1] = g; data[at + 2] = bl; data[at + 3] = r >= 250 && g <= 5 && bl >= 250 ? 0 : 255
  }

  if (packing === 1 || packing === 2) {
    // Run-length packed: (how many, which ink), or a 0 and an order.
    for (let i = 0; i < w * h; i += 1) put(i % w, Math.floor(i / w), ink(0))
    let [at, x, row] = [start, 0, 0]
    const nibble = (byte, i) => (packing === 1 ? byte : i % 2 === 0 ? byte >> 4 : byte & 15)
    while (at + 1 < b.length) {
      const [many, what] = [b[at], b[at + 1]]
      at += 2
      if (many > 0) for (let i = 0; i < many; i += 1) put(x++, row, ink(nibble(what, i)))
      else if (what === 0) { x = 0; row += 1 }
      else if (what === 1) break
      else if (what === 2) { x += b[at]; row += b[at + 1]; at += 2 }
      else {
        const bytes = packing === 1 ? what : Math.ceil(what / 2)
        for (let i = 0; i < what; i += 1) put(x++, row, ink(nibble(b[at + (packing === 1 ? i : i >> 1)] ?? 0, i)))
        at += bytes + (bytes % 2)
      }
    }
    return { w, h, data }
  }
  if (packing !== 0 && packing !== 3) throw new Error(`packing ${packing}`)

  const line = Math.ceil((w * bits) / 32) * 4
  const masks = packing === 3 ? [54, 58, 62].map(at => b.readUInt32LE(at)) : [0x7c00, 0x3e0, 0x1f]
  const part = (value, mask) => {
    if (mask === 0) return 0
    const low = 31 - Math.clz32(mask & -mask)
    return Math.round((((value & mask) >>> low) / (mask >>> low)) * 255)
  }
  for (let row = 0; row < h; row += 1) {
    for (let x = 0; x < w; x += 1) {
      const at = start + row * line + Math.floor((x * bits) / 8)
      if (at + Math.ceil(bits / 8) > b.length) break
      if (bits <= 8) put(x, row, ink((b[at] >> (8 - bits - ((x * bits) % 8))) & ((1 << bits) - 1)))
      else if (bits === 16) put(x, row, masks.map(mask => part(b.readUInt16LE(at), mask)))
      else if (bits === 32 && packing === 3) put(x, row, masks.map(mask => part(b.readUInt32LE(at), mask)))
      else put(x, row, [b[at + 2], b[at + 1], b[at]])
    }
  }
  return { w, h, data }
}

const VIS = [[0, 0, 0], [24, 33, 41], [239, 49, 16], [206, 41, 16], [214, 90, 0], [214, 102, 0], [214, 115, 0], [198, 123, 8], [222, 165, 24], [214, 181, 33], [189, 222, 41], [148, 222, 33], [41, 206, 16], [50, 190, 16], [57, 181, 16], [49, 156, 8], [41, 148, 0], [24, 132, 8], [255, 255, 255], [214, 214, 222], [181, 189, 189], [160, 170, 175], [148, 156, 165], [150, 150, 150]]

/** The skin: its sheets, the 24 spectrum colours, the playlist's colours, and what it lacks or could not be read. */
export function readSkin(path) {
  const files = unzip(readFileSync(path))
  const stem = name => basename(name).toUpperCase()
  // Some skins were packed inside a folder: everything is taken from beside MAIN.BMP.
  const main = files.find(f => stem(f.name) === 'MAIN.BMP')
  if (main === undefined) throw new Error('No MAIN.BMP inside, so this is not a classic Winamp 2 skin.')
  const folder = main.name.slice(0, main.name.length - 'MAIN.BMP'.length)
  const find = name => files.find(f => f.name.startsWith(folder) && !f.name.slice(folder.length).includes('/') && stem(f.name) === name)
  const sheets = {}
  const trouble = []
  for (const name of SHEETS) {
    const file = find(`${name}.BMP`)
    if (file === undefined) { if (name !== 'NUMS_EX') trouble.push(`${name} is not in the skin`); continue }
    try { sheets[name] = readBmp(file.read()) } catch (error) { trouble.push(`${name} could not be read: ${error.message}`) }
  }
  const words = name => find(name)?.read().toString('latin1').split(/\r\n|\r|\n/) ?? []
  const vis = words('VISCOLOR.TXT').map(line => line.split('//')[0].split(',').map(one => Number.parseInt(one, 10)).filter(Number.isFinite)).filter(rgb => rgb.length >= 3).map(rgb => rgb.slice(0, 3).map(one => Math.max(0, Math.min(255, one))))
  const list = { normal: '#00ff00', current: '#ffffff', normalbg: '#000000', selectedbg: '#0000c6', font: 'Arial' }
  for (const line of words('PLEDIT.TXT')) {
    const [, key, value] = /^\s*(\w+)\s*=\s*(.+?)\s*$/.exec(line) ?? []
    const color = /^#?([0-9a-f]{6})/i.exec(value ?? '')?.[1]
    if (key?.toLowerCase() === 'font') list.font = value.replace(/[^\w .-]/g, '')
    else if (key?.toLowerCase() in list && color !== undefined) list[key.toLowerCase()] = `#${color}`
  }
  // The window's shape, where the skin cuts one: polygons, by window. What lies outside them is not part of the picture.
  const shapes = {}
  let part = ''
  for (const line of words('REGION.TXT')) {
    const clean = line.split(';')[0].trim()
    const [, section] = /^\[(\w+)\]/.exec(clean) ?? []
    const [, key, value = ''] = /^(\w+)\s*=\s*(.*)$/.exec(clean) ?? []
    if (section !== undefined) part = section.toLowerCase()
    else if (key !== undefined && part !== '') (shapes[part] ??= {})[key.toLowerCase()] = (value.match(/-?\d+/g) ?? []).map(Number)
  }
  const region = {}
  for (const [name, { numpoints = [], pointlist = [] }] of Object.entries(shapes)) {
    const polygons = []
    let at = 0
    for (const count of numpoints) {
      if (count < 3 || (at + count) * 2 > pointlist.length) break
      polygons.push(Array.from({ length: count }, (_, i) => [pointlist[(at + i) * 2], pointlist[(at + i) * 2 + 1]]))
      at += count
    }
    if (polygons.length > 0) region[name] = polygons
  }
  if (vis.length < 24) trouble.push('no spectrum colours of its own')
  return { name: basename(path).replace(/\.\w+$/, ''), sheets, vis: vis.length >= 24 ? vis.slice(0, 24) : VIS, list, region, trouble }
}
