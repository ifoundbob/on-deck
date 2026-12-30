// The Claude-Boy theme's backdrop: the chat behind the glass of an old instrument, a made-up
// valley under it in thin contour lines, and a pulse.
// - Two styles: the plain glass, and the same glass in a worn metal case. Both are measured from the window and the prompt
//   box each frame, so they fit any width, with the sidebar and the Deck open or closed.
// - While Claude works the pulse runs quickly; while the next word is yours it slows and the amber lamp breathes; on trouble
//   the picture leans and dims; a win sends rings out over the hills and lines of light up from the pulse.
// - Behind the words everything is held down (`outside`), by where the prompt box sits.
// The colours come from the still: six swatches in its lower left corner (../claudeboy.ts), so they are written down once.
// Only plain numbers are added and multiplied here, never whole vectors.
import { abs, buffer, clamp, composer, cos, dt, exp, first, floor, fract, int, max, min, mix, mod, picture, scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec4, PI } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// mood: 0 at rest, 1 working, 2 waiting for you, 3 trouble. look: 1 the metal case, + 2 the Deck is open.
const knobs = values({ mood: [0, 3], win: [0, 1], look: [0, 3], hour: [0, 24], minute: [0, 60], temp: [-60, 196], metric: [0, 1] })
const isCase = () => step(0.5, mod(floor(knobs.look + 0.5), 2))
const isDeck = () => step(1.5, floor(knobs.look + 0.5))
const near = (value: number, to: number) => step(abs(value - to), 0.5)

// ---- What moves. mood.xyzw: how much working, waiting, trouble there is, eased; and how long a win has run (-1: none). ----
const mood: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  if (first) return vec4(near(knobs.mood, 1), near(knobs.mood, 2), near(knobs.mood, 3), -1)
  const was = mood.at(vec2(0, 0))
  const gone = min(dt, 0.1)
  const ease = 1 - exp(-gone / 0.9)
  const on = step(0.5, knobs.win)
  return vec4(
    was.x + (near(knobs.mood, 1) - was.x) * ease,
    was.y + (near(knobs.mood, 2) - was.y) * ease,
    was.z + (near(knobs.mood, 3) - was.z) * ease,
    mix(-1, max(was.w, 0) + gone, on),
  )
})
// How far the pulse has run, in points; the slow light's place, 0 to 1; how much of a win shows.
const pace: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  if (first) return vec4(0, 0.5, 0, 0)
  const was = pace.at(vec2(0, 0))
  const now = mood.at(vec2(0, 0))
  const gone = min(dt, 0.1)
  const speed = 120 + 170 * now.x - 55 * now.y - 70 * now.z + 120 * was.z
  return vec4(mod(was.x + gone * speed, 65536), fract(was.y + gone * (0.045 + 0.05 * now.x)), was.z + (step(0.5, knobs.win) - was.z) * (1 - exp(-gone / 0.4)), 0)
})

// ---- Where things are, in points; y runs down from the top. ----
// The open strip between the sidebar and the Deck, read from the prompt box, which sits in the middle of it (as Googie does,
// ../googie/scene.ts, `shown`). With the Deck closed the sidebar's width follows from that and is kept (`seat`); with both
// open the kept width gives the Deck's. Before it was ever seen it is taken as a third of the prompt box.
const alone = () => step(size.x * 0.5 + 8, (composer.x + composer.z) * 0.5 * size.x) * (2 * (composer.x + composer.z) * 0.5 * size.x - size.x)
const seat: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  const was = first ? 0 : seat.at(vec2(0, 0)).x
  const known = step(0.001, composer.z - composer.x)
  return vec4(mix(was, alone(), known * (1 - isDeck()) * step(100, alone())), 0, 0, 0)
})
const strip = () => {
  const w = (composer.z - composer.x) * size.x
  const c = (composer.x + composer.z) * 0.5 * size.x
  const known = step(1, w)
  const deck = isDeck() * known
  const both = deck * step(size.x - 2 * c, 250)
  const kept = seat.at(vec2(0, 0)).x
  const a = mix((1 - deck) * known * alone(), mix(0.336 * w, kept, step(1, kept)), both)
  return vec2(clamp(a, 0, size.x * 0.5), clamp(mix(size.x, 2 * c - a, deck), size.x * 0.5, size.x))
}
const wordsMiddle = () => mix(0.5, (composer.x + composer.z) * 0.5, step(0.001, composer.z - composer.x)) * size.x
const wordsHalf = () => mix(350, (composer.z - composer.x) * 0.5 * size.x, step(0.001, composer.z - composer.x))
const outside = (x: number) => smoothstep(wordsHalf() - 60, wordsHalf() + 40, abs(x - wordsMiddle()))
const TOP = 40 // the title bar
const baseline = () => size.y * 0.688

// ---- The land: the heights of a made-up valley, 42 by 28 points 2.25 km apart, row by row from the north-west, four to a whole number. ----
// <LAND>
const LAND = table([
  [-17834288, -807473925], [-1649492026, -1953591662], [-2088203639, 1651077754], [2003591775, -1685093252], [-1111972198, -2053527115], [-540384656, -235013393], [-1161307417, -2003852625], [-1751672946, 2038532755],
  [1734698349, -2088863124], [-1499882612, -1447510594], [1803456923, -220017219], [-605358860, -1666534204], [-1853194104, -2138337392], [1566929271, 1851678044], [-1820164994, -1212636007], [-1767989598, -1146589054],
  [-252712236, -1278879769], [2139592614, -2037938299], [1752464770, 1532450140], [2138728026, -1617525120], [-1819172439, 1920961423], [-523851627, -655888917], [-1868779580, 2038070659], [1920235899, 1330928746],
  [1666864979, 2071886959], [-1785163131, -2088269430], [-1702336138, -421277513], [-1447177502, 1903987608], [1718053227, 1347902820], [1330202443, 1935892310], [2054451573, -2138666106], [1466333311, -1062760835],
  [-841162028, -2070566982], [1566533750, 1263621723], [1027819593, 1464418877], [1818978655, -2004781456], [1819835783, -2139993770], [-859655530, -1447376431], [1617985170, 1196183892], [1027423552, 858861880],
  [1481786937, 1869374556], [2105375865, 1028547444], [-1433503637, -909327943], [2140450493, 1179540335], [875969085, 640429875], [858333730, 1582319165], [1785423976, 1517185897], [1969763397, -927225460],
  [-1295657771, 1601339285], [808796238, 657074732], [370547490, 1144334364], [1768512594, 1566071652], [758927204, -1399817878], [-690301757, -2053260595], [1079010165, 623258162], [320545317, 571936270],
  [1531920176, 1348495976], [1163416396, -2140395982], [-926829671, -993211959], [1719637678, 657473616], [505422114, 168497432], [925441555, 1818842949], [1330138464, 590101837], [-1466268307, -1162366033],
  [-1581660991, 1095986312], [505423152, 236198173], [504432648, 1413625129], [1163291496, 926958144], [-2140593110, -1364548457], [-1010845259, 1938729148], [607142488, 353967135], [185010446, 959259158],
  [1735022150, 960184656], [589902136, -1517061790], [-943737939, -1481195324], [1113093264, 404562992], [101059859, 706680077], [1582318389, 1112629609], [758462266, 1986011941], [-1213554541, -1211905083],
  [2005967533, 590431064], [50859801, 521670921], [1363490859, 1735354201], [842548052, 572795183], [-1802602143, -960251229], [-1565938501, 1163754641], [135273776, 437521671], [1211508511, 1801937754],
  [1162962544, 640430650], [2019631393, -1231188086], [-1397046336, -2120899414], [422331744, 403968017], [706681625, 1902662717], [1718710385, 876497237], [488580139, -1953861026], [-994399594, -1464944961],
  [1164215449, 404299309], [404232729, 1345988637], [1886284642, 1264413042], [556348477, 1868306460], [-1567585912, -1094532684], [-2002931528, 657870443], [387455261, 588977942], [1397571376, 1818844502],
  [758465887, 404430371], [-1970835112, -1196383342], [-1128020286, 1551143081], [421473602, 353703191], [875241753, 1380532796], [1113285980, 522398771], [1884560413, -1516991610], [-876300882, -1750022966],
  [860842624, 353703453], [555357974, 1077490475], [1717523785, 808928605], [589571371, -1887082673], [-1230265963, -1094398522], [1888001973, 303970388], [454563348, 959390751], [1649559363, 1298558314],
  [792082750, 1565141548], [-1600613510, -859327062], [-1531463236, 1045655435], [421339436, 706944541], [1330200116, 1953459291], [1162368365, 791951682], [-1854382257, -1162893666], [-959983412, 1955508676],
  [926829404, 522200110], [1110912293, 1902335823], [1568047228, 1146049874], [1767651391, -1331392390], [-623655751, -1026171942], [1618118043, 792546389], [773987876, 1666401080], [-1936752526, 1684105342],
  [1179472988, -1803586198], [-927156566, -353836585], [-1749954328, 1500017281], [556284747, 1262432292], [-1769573796, 1988268957], [1684564080, 2003787101], [-1398565245, -607338315], [-655231248, 2005180093],
  [1095785580, 891889454], [-2140710839, -1767991150], [1650814851, 1717921894],
], 'int')
// </LAND>
const COLS = 42
const ROWS = 28
const CELL = 2.25 // km
const heightAt = (i: number, j: number) => {
  const at = clamp(j, 0, ROWS - 1) * COLS + clamp(i, 0, COLS - 1)
  const four = floor(at / 4)
  const two = LAND.at(floor(four / 2))
  const held = mod(four, 2) < 0.5 ? two[0] : two[1]
  return unsigned(int((held >>> int(8 * mod(at, 4))) & 255))
}
const spline = (k: number, f: number) => (k < 0.5 ? (1 - f) * (1 - f) * (1 - f) : k < 1.5 ? 3 * f * f * f - 6 * f * f + 4 : k < 2.5 ? -3 * f * f * f + 3 * f * f + 3 * f + 1 : f * f * f) / 6
const smooth = (x: number, y: number) => {
  const i = floor(x)
  const j = floor(y)
  let sum = 0
  for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) sum += heightAt(i + a - 1, j + b - 1) * spline(a, x - i) * spline(b, y - j)
  return sum
}
// x: which line a place is at (a whole number is on one); y, z: how that changes across and down, a kilometre.
const LINES = 7
const land = buffer({ size: [512, 342], float: 16, filter: 'linear', once: true }, p => {
  const x = ((p.cell.x + 0.5) / 512) * COLS - 0.5
  const y = (1 - (p.cell.y + 0.5) / 342) * ROWS - 0.5
  const here = smooth(x, y)
  return vec4(here / LINES, (smooth(x + 0.1, y) - here) / (LINES * 0.1 * CELL), (smooth(x, y + 0.1) - here) / (LINES * 0.1 * CELL), 1)
})

// ---- Letters: 5 by 7 dots, the upper four rows in one number, the lower three in the other. ----
// <GLYPHS>
const POW = table([1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288])
const GLYPHS = table([
  [714286, 14899], [135364, 14468], [279086, 31812], [266527, 14896], [305544, 8479], [539711, 14896], [492620, 14897], [139807, 2114], [476718, 14897], [1001006, 6416],
  [4224, 132], [206118, 0], [492607, 1057], [0, 0], [1033774, 17969], [509487, 15921], [34350, 14881], [574759, 7473], [492607, 31777], [951854, 31281],
  [1033777, 17969], [135310, 14468], [270620, 6440], [103729, 17701], [33825, 31777], [710513, 17969], [708145, 17977], [575022, 14897], [509487, 1057], [509487, 17701],
  [459838, 15888], [135327, 4228], [575025, 14897], [575025, 4433], [706097, 10933], [345649, 4228], [1015808, 0], [70950, 22837],
])
// HOUR / OUTSIDE / WORK / YOU / FAULT / CLAUDE-BOY MARK IV
const WORDS = table([20, 27, 32, 29, 27, 32, 31, 30, 21, 17, 18, 34, 27, 29, 23, 35, 27, 32, 12, 14, 32, 24, 31, 16, 24, 14, 32, 17, 18, 36, 15, 27, 35, 13, 25, 14, 29, 23, 13, 21, 33])
// </GLYPHS>
const dotOf = (code: number, u: number, v: number) => {
  if (u < 0 || u >= 5 || v < 0 || v >= 7) return 0
  const glyph = GLYPHS.at(code)
  const col = floor(u)
  const row = floor(v)
  return row < 4 ? mod(floor(glyph.x / POW.at(row * 5 + col)), 2) : mod(floor(glyph.y / POW.at((row - 4) * 5 + col)), 2)
}
// One of the fixed words, `count` letters from `from` in WORDS, its upper left corner at (left, top), each dot `dot` points.
const word = (x: number, y: number, left: number, top: number, dot: number, from: number, count: number) => {
  const u = (x - left) / dot
  const v = (y - top) / dot
  const at = floor(u / 6)
  return at < 0 || at >= count ? 0 : dotOf(WORDS.at(from + at), u - at * 6, v)
}

// ---- The glass. How far a place is outside it, in points (less than 0: inside). Its sides bow, as an old tube's did. ----
// In a small window the metal gives way, so the words never touch it.
const metalOf = () => clamp(wordsMiddle() - wordsHalf() - strip().x + 4, 24, 50)
const glassOf = () => {
  const ab = strip()
  const inset = mix(8, metalOf(), isCase())
  return vec4(ab.x + inset, TOP + mix(9, 38, isCase()), ab.y - inset, size.y - mix(2, 130, isCase()))
}
const away = (x: number, y: number, box: { x: number; y: number; z: number; w: number }) => {
  const halfX = (box.z - box.x) * 0.5
  const halfY = (box.w - box.y) * 0.5
  const u = (x - box.x) / halfX - 1
  const v = (y - box.y) / halfY - 1
  const r = 34
  const qx = abs(u) * halfX - (halfX - 9 * v * v) + r
  const qy = abs(v) * halfY - (halfY - 9 * u * u) + r
  return sqrt(max(qx, 0) * max(qx, 0) + max(qy, 0) * max(qy, 0)) + min(max(qx, qy), 0) - r
}

// The pulse's height at a place along it.
const beat = (x: number) => {
  const at = mod(x + 40, 236)
  const hump = (middle: number, wide: number) => { const o = (at - middle) / wide; return exp(-o * o) }
  return 9.4 * hump(92, 7) - 14 * hump(116, 3.4) + 75 * hump(124, 4) - 24 * hump(133, 4) + 14 * hump(168, 12)
}

// A win: rings over the hills from the middle, and seven shots up from the pulse. When, how far from the middle of the words
// (1: their edge), how high (0 the bottom, 1 the top), how large.
const SHOTS = table([[0.5, -1.1, 0.72, 1], [1.2, 1.08, 0.78, 1], [2, -0.45, 0.84, 0.9], [2.8, 0.55, 0.76, 1], [3.6, -1.06, 0.58, 1.1], [4.4, 1.1, 0.6, 1.1], [5.2, 0.02, 0.8, 1.5]])
const RISE = 0.8
const RAYS = 28
const swatch = (at: number) => scene.sample(vec2(0.0025 + at * 0.005, 0.0025))
const [GROUND, LIT, MID, INK, BRIGHT, DEEP] = [0, 1, 2, 3, 4, 5]
const hash = (a: number, b: number) => fract(sin(a * 127.1 + b * 311.7) * 43758.5453)
const blob = (x: number, y: number, r: number) => sqrt(x * x + y * y) - r

const view = picture(p => {
  const x = p.point.x
  const y = size.y - p.point.y
  const now = mood.at(vec2(0, 0))
  const run = pace.at(vec2(0, 0))
  const won = run.z
  const box = glassOf()
  const far = away(x, y, box)
  const ab = strip()
  const mid = (ab.x + ab.y) * 0.5
  const clear = outside(x)
  const cased = isCase()

  // Behind the glass. On trouble the lines lean, slowly.
  const lean = now.z * 7 * sin(y / 61 + time * 0.9)
  const gx = x + lean
  const wide = max(ab.y - ab.x, 320)
  const ox = (gx - mid) / (wide * 0.72)
  const oy = (y - size.y * 0.45) / (size.y * 0.74)
  const deep = sqrt(ox * ox + oy * oy)
  const base = 1 - smoothstep(0, 1, deep) // how much of LIT there is in the ground
  // the slow light that wanders down the glass
  const sweep = fract((y - box.y) / max(box.w - box.y, 1) - run.y)
  let ink = 0.055 * smoothstep(0.72, 0.97, sweep) * (1 - smoothstep(0.97, 1, sweep))

  // the hills: as many points to a kilometre as fill the strip
  const scale = max(wide / 84, size.y / 62)
  const km = vec2(((gx - mid) / scale / (COLS * CELL)) + 0.5, 0.5 - (y - size.y * 0.47) / scale / (ROWS * CELL))
  const hill = land.sample(km)
  const slope = sqrt(hill.y * hill.y + hill.z * hill.z) / scale // lines to a point
  const part = fract(hill.x)
  const off = min(part, 1 - part) / max(slope, 0.0005)
  const isFifth = step(abs(mod(hill.x + 0.5, 5) - 0.5), 0.5)
  const inside = step(0, km.x) * step(km.x, 1) * step(0, km.y) * step(km.y, 1)
  const contour = clamp(mix(1, 1.35, isFifth) - off, 0, 1) * (1 - 0.75 * smoothstep(0.1, 0.24, slope)) * inside
  // rings of light that run out over them
  const reach = sqrt((x - mid) * (x - mid) + (y - size.y * 0.47) * (y - size.y * 0.47))
  let ring = 0
  for (let k = 0; k < 3; k++) {
    const front = (now.w - 0.2 - k * 2.1) * 300
    ring += step(0, front) * exp(-abs(reach - front) / 60) * (1 - smoothstep(500, 1100, front))
  }
  ink += contour * mix(0.14, mix(0.29, 0.44, isFifth), clear) * (1 + won * 1.2 * ring) + won * 0.1 * ring * mix(0.4, 1, clear)

  // the pulse: a point of light runs along it and it fades behind, never quite away
  const line = baseline()
  const at = gx - box.x
  const weak = 1 - 0.75 * now.z
  const before = beat(at - 0.4) * weak
  const after = beat(at + 0.4) * weak
  const high = line - (before + after) * 0.5
  const rise = (after - before) / 0.8
  const gap = abs(y - high) / sqrt(1 + rise * rise)
  const long = box.z - box.x + 260
  const behind = mod(run.x - at, long)
  const lit = 0.3 + 0.7 * exp(-behind / 420)
  const strong = mix(0.34, 1, clear) * lit
  ink += (clamp(1.7 - gap, 0, 1) * 0.95 + 0.16 * exp(-gap / 5)) * strong
  const head = blob(at - mod(run.x, long), y - high, 0)
  let hot = 0.9 * clamp(3.6 - head, 0, 1) * mix(0.5, 1, clear)

  // the two scales, where there is room for them beside the words
  const room = smoothstep(mix(76, 60, cased), mix(88, 67, cased), wordsMiddle() - wordsHalf() - box.x)
  const from = size.y * 0.165
  const to = size.y * 0.655
  const left = box.x + mix(26, 16, cased)
  const right = box.z - mix(26, 16, cased)
  const isLeft = step(x, mid)
  const inward = mix(right - x, x - left, isLeft) // points from the scale's line towards the words
  const share = clamp((to - y) / (to - from), -0.2, 1.2)
  const isMetric = step(0.5, knobs.metric)
  const marks = mix(mix(18, 12, isMetric), 24, isLeft) // OUTSIDE: 20 to 110 degrees Fahrenheit, or -10 to 50 Celsius, by fives; HOUR: 0 to 24
  const tick = abs(fract(share * marks + 0.5) - 0.5) * ((to - from) / marks)
  const nth = floor(share * marks + 0.5)
  const isBig = step(mod(nth, mix(mix(3, 2, isMetric), 4, isLeft)), 0.5)
  const between = step(from - 1, y) * step(y, to + 1)
  let gauge = between * max(clamp(1.2 - abs(inward), 0, 1) * 0.75, step(0, inward) * step(inward, mix(6, 13, isBig)) * clamp(1.1 - tick, 0, 1) * mix(0.6, 1, isBig))
  // its numbers
  const lowest = mix(20, -10, isMetric)
  const named = mix(lowest + nth * 5, nth, isLeft)
  const labelX = mix(right - 20 - 24, left + 20, isLeft)
  const letter = floor((x - labelX) / 8)
  const digit = letter < 0 || letter > 2 ? -1 : named < 0 && letter < 0.5 ? 36 : named < 10 && isLeft < 0.5 && letter > 0.5 && letter < 1.5 && named >= 0 ? 13 : mod(floor(abs(named) / (letter < 0.5 ? 100 : letter < 1.5 ? 10 : 1)), 10)
  const isShown = isBig * step(from - 7, y) * step(y, to + 7) * step(0, nth) * step(nth, marks) * (letter < 0.5 ? max(step(100, named), step(named, -1)) : 1)
  const reading = mix((floor(knobs.temp + 0.5) - lowest) / mix(90, 60, isMetric), (floor(knobs.hour + 0.5) + floor(knobs.minute + 0.5) / 60) / 24, isLeft)
  const readY = to - clamp(reading, 0, 1) * (to - from)
  const markY = to - (nth / marks) * (to - from)
  if (digit >= 0) gauge = max(gauge, 0.62 * isShown * step(15, abs(markY - readY)) * dotOf(digit, (x - labelX - letter * 8) / 1.3, (y - markY + 4.5) / 1.3))
  gauge = max(gauge, 0.85 * (isLeft > 0.5 ? word(x, y, left, from - 26, 1.3, 0, 4) : word(x, y, right - 53, from - 26, 1.3, 4, 7)))
  // where it stands now: a pointer, and what it says in a lit box
  const tipX = -inward - 4
  gauge = max(gauge, step(0, tipX) * step(tipX, 10) * clamp(tipX * 0.55 + 0.6 - abs(y - readY), 0, 1))
  const cardX = mix(right - 17 - 50, left + 17, isLeft)
  const isCard = step(cardX, x) * step(x, cardX + 50) * step(abs(y - readY), 9.5)
  const u = (x - cardX - 4) / 1.4
  const spot = floor(u / 6)
  const hour = floor(knobs.hour + 0.5)
  const minute = floor(knobs.minute + 0.5)
  const warm = floor(abs(knobs.temp) + 0.5)
  const clock = spot < 0.5 ? floor(hour / 10) : spot < 1.5 ? mod(hour, 10) : spot < 2.5 ? 10 : spot < 3.5 ? floor(minute / 10) : mod(minute, 10)
  const isCold = step(knobs.temp, -0.5)
  // no place is set yet: two dashes
  const isUnread = step(knobs.temp, -59.5)
  const degrees = spot > 3.5 ? (isUnread > 0.5 ? 13 : mix(12, 16, isMetric)) : spot > 2.5 ? 11 : isUnread > 0.5 ? (spot < 0.5 ? 13 : 36) : spot < 0.5 ? (warm >= 100 ? 1 : isCold > 0.5 && warm >= 10 ? 36 : 13) : spot < 1.5 ? (warm >= 10 ? mod(floor(warm / 10), 10) : isCold > 0.5 ? 36 : 13) : mod(warm, 10)
  const says = spot < 0 || spot > 4 ? 0 : dotOf(isLeft > 0.5 ? clock : degrees, u - spot * 6, (y - readY + 4.9) / 1.4)
  // the hour's box breathes while the next word is yours
  const card = isCard * (1 - says) * mix(1, 0.8 + 0.2 * sin(time * 1.6), now.y * isLeft)
  gauge = max(gauge * (1 - isCard), card)
  ink += gauge * room * mix(0.9, 0.78, cased)

  // the glass itself: thin dark lines, darker corners, a little light from the upper left. Trouble dims it.
  const lines = 1 - 0.17 * (0.5 + 0.5 * cos((2 * PI * y) / 3)) * (1 - smoothstep(1.05, 1.5, p.px))
  const corner = 1 - 0.6 * smoothstep(0.55, 1.25, deep)
  const shineX = (x - box.x - wide * 0.26) / (wide * 0.5)
  const shineY = (y - box.y) / (size.y * 0.32)
  const shine = 0.055 * max(0, 1 - sqrt(shineX * shineX + shineY * shineY))
  const dim = corner * lines * (1 - 0.35 * now.z)
  const edge = clamp(1.2 - abs(far + 1.5), 0, 1) * 0.5
  const seen = clamp(0.5 - far, 0, 1)

  // Round it. The plain glass stands in the dark; the case is worn olive metal.
  const down = y / size.y
  let metal = mix(mix(0.42, 0.3, smoothstep(0, 0.25, down)), 0.13, smoothstep(0.25, 1, down))
  let warmth = 0 // how far to brass or a label's cream
  let glow = 0
  let hue = 0 // 0 the phosphor, 1 amber, 2 red
  if (cased > 0.5 && seen < 1) {
    const thick = metalOf()
    const isRoomy = step(44, thick)
    metal *= 0.86 + 0.2 * hash(floor(x), floor(y)) + 0.1 * (hash(floor(x / 7), floor(y / 2)) - 0.5)
    // paint chipped off, more of it low down
    const cx = floor(x / 13)
    const cy = floor(y / 13)
    const chip = hash(cx + 3, cy)
    const chipX = (fract(x / 13) - 0.3 - 0.4 * hash(cx, cy + 9)) * 13
    const chipY = (fract(y / 13) - 0.3 - 0.4 * hash(cx + 5, cy)) * 13
    metal += 0.2 * step(0.985 - 0.02 * down, chip) * clamp(1 + 2.4 * hash(cy, cx) - abs(chipX) * 0.7 - abs(chipY + chipX * 0.3), 0, 1)
    metal *= 1 - 0.6 * clamp(2.5 - min(x - ab.x, ab.y - x), 0, 1)
    metal += 0.16 * clamp(1.5 - abs(y - TOP - 1), 0, 1) * step(ab.x, x) * step(x, ab.y)
    // the rim, dark above and light below
    const rim = clamp(9.5 - far, 0, 1)
    metal = mix(metal, mix(0.05, 0.36, smoothstep(0.35, 0.9, (y - box.y) / (box.w - box.y))), rim)
    metal = mix(metal, 0.05, clamp(3 - far, 0, 1))
    // screws in the corners and halfway
    const sx = min(x - ab.x, ab.y - x) - thick * 0.38
    const isLow = step(size.y * 0.5, y)
    const sy = abs(y - size.y * 0.465) < 20 ? y - size.y * 0.465 : mix(y - TOP - 19, y - size.y + 22, isLow)
    const screw = blob(sx, sy, mix(7, 5, step(abs(y - size.y * 0.465), 20)))
    const turn = 0.5 + 2.1 * hash(isLow, step(mid, x))
    metal = mix(metal, 0.06, clamp(1.6 - screw, 0, 1) * 0.7)
    metal = mix(metal, 0.5 - sy * 0.02, clamp(0.5 - screw, 0, 1))
    metal = mix(metal, 0.07, clamp(0.5 - screw, 0, 1) * clamp(1.6 - abs(sx * sin(turn) + sy * cos(turn)), 0, 1))
    // slots to let the heat out
    const slot = fract((y - size.y * 0.565) / 13) * 13
    const isSlot = step(size.y * 0.565, y) * step(y, size.y * 0.565 + 168) * step(abs(x - ab.y + thick * 0.42), thick * 0.26)
    metal = mix(metal, 0.05, isSlot * step(slot, 5))
    metal += 0.16 * isSlot * step(5, slot) * step(slot, 6)
    // three lamps: WORK, YOU, FAULT. In a win they take turns.
    for (let k = 0; k < 3; k++) {
      const lx = x - ab.x - thick * 0.5
      const ly = y - size.y * (0.572 + 0.07 * k)
      const lamp = blob(lx, ly, 8)
      const breath = 0.82 + 0.18 * sin(time * 1.6)
      const on = max(k < 0.5 ? now.x : k < 1.5 ? now.y * breath : now.z, won * smoothstep(0.3, 0.8, sin(time * 3 - k * 2.1)))
      metal = mix(metal, 0.06, clamp(3 - lamp, 0, 1))
      metal = mix(metal, 0.36, clamp(1.6 - abs(lamp - 1.6), 0, 1) * 0.7)
      const bulb = clamp(0.5 - lamp, 0, 1)
      const light = bulb * mix(0.2, 1, on) + (1 - bulb) * 0.4 * on * exp(-max(lamp, 0) / 7)
      if (light > glow) { glow = light; hue = k }
      const white = clamp(3 - blob(lx + 2.6, ly + 2.8, 0), 0, 1) * mix(0.25, 0.8, on) * bulb
      metal += white * 0.6
      const name = k < 0.5 ? word(x, y, ab.x + 25 - 11.5, size.y * 0.572 + 17, 1, 11, 4) : k < 1.5 ? word(x, y, ab.x + 25 - 8.5, size.y * 0.642 + 17, 1, 15, 3) : word(x, y, ab.x + 25 - 14.5, size.y * 0.712 + 17, 1, 18, 5)
      warmth = max(warmth, name * 0.8 * isRoomy)
    }
    // the maker's plate
    const plate = max(abs(x - mid) - 82, abs(y - TOP - 14) - 8)
    metal = mix(metal, 0.11, clamp(0.5 - plate, 0, 1))
    warmth = max(warmth, clamp(1.1 - abs(plate + 0.5), 0, 1) * 0.55)
    warmth = max(warmth, 0.62 * word(x, y, mid - 70, TOP + 14 - 4.5, 1.3, 23, 18))
  }

  const [ground, bulb, middle, light, bright, dark] = [swatch(GROUND), swatch(LIT), swatch(MID), swatch(INK), swatch(BRIGHT), swatch(DEEP)]
  const tone = clamp(ink, 0, 1)
  const lane = (g: number, l: number, m: number, i: number, b: number, d: number, iron: number, brass: number, amber: number, red: number) => {
    const under = mix(mix(d, g, 0.75), l, base * 0.86) // the ground of the glass
    const drawn = mix(mix(under, m, smoothstep(0, 0.5, tone) * min(1, tone * 1.8)), i, smoothstep(0.4, 1, tone))
    const inside = mix(drawn, b, hot) * dim + shine * b * 0.7 + edge * m * 0.7
    const lampLit = hue < 0.5 ? i : hue < 1.5 ? amber : red
    const outsideOf = cased > 0.5 ? mix(mix(metal * iron, brass, warmth), lampLit, glow) : d * 0.6
    return mix(outsideOf, inside, seen)
  }
  return vec4(
    lane(ground.r, bulb.r, middle.r, light.r, bright.r, dark.r, 1.02, 0.85, 1, 0.89),
    lane(ground.g, bulb.g, middle.g, light.g, bright.g, dark.g, 0.98, 0.72, 0.7, 0.34),
    lane(ground.b, bulb.b, middle.b, light.b, bright.b, dark.b, 0.73, 0.46, 0.28, 0.24),
    1,
  )
})

// A shot is 29 thin lines: the first goes up from the pulse, the others fly out of the burst, every other one less far, and sink.
const sparks = shapes(
  { count: 4, instances: 7 * (RAYS + 1), cover: 0.2, draw: 'strip' },
  (vertex, instance) => {
    const since = mood.at(vec2(0, 0)).w
    const k = floor(instance / (RAYS + 1))
    const ray = instance - k * (RAYS + 1)
    const shot = SHOTS.at(k)
    const age = since - shot.x - RISE
    const sx = wordsMiddle() + shot.y * wordsHalf()
    const sy = (1 - shot.z) * size.y
    const isUp = step(ray, 0.5)
    const end = step(1.5, vertex) // 0 where the line fades out, 1 at its head
    const side = 2 * mod(vertex, 2) - 1
    const turn = (2 * PI * ray) / RAYS + k
    const long = 150 * shot.w * mix(1, 0.6, step(0.4, fract(ray / 2))) * (1 - exp(-2.6 * max(age, 0)))
    const r = long * mix(0.25 + 0.5 * smoothstep(0, 1.6, age), 1, end)
    const gone = clamp(-age / RISE, 0, 1)
    const far = side * 1.9
    const x = mix(sx + cos(turn) * r - sin(turn) * far, sx + far, isUp)
    const y = mix(sy + sin(turn) * r + cos(turn) * far + 16 * age * age, mix(sy, baseline(), gone * gone) + (1 - end) * (90 * gone + 6), isUp)
    const lives = mix(step(0, age) * (1 - smoothstep(1.1, 2.4, age)), step(-RISE, age) * step(age, 0), isUp)
    const strength = lives * end * pace.at(vec2(0, 0)).z * mix(0.5, 0.95, outside(sx))
    return { at: vec2((x / size.x) * 2 - 1, 1 - (y / size.y) * 2), a: vec4(far, strength, 0, 0), hide: since < 0 || lives < 0.004 }
  },
  spot => {
    const alpha = clamp(1.3 - abs(spot.a.x), 0, 1) * spot.a.y * clamp(0.5 - away(spot.point.x, size.y - spot.point.y, glassOf()), 0, 1)
    const c = swatch(BRIGHT)
    return vec4(c.r * alpha, c.g * alpha, c.b * alpha, alpha)
  },
)

export default shader({ fps: 30, passes: [seat, mood, pace, land, view, sparks] })
