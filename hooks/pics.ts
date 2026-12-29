// Pixel pictures, 12 by 12, in the same hand as the little Claudes. One letter is one pixel; '.' is empty.
const INKS: Record<string, string> = {
  W: '#f4f1ea', L: '#d5dae2', S: '#98a2b3', K: '#1d2230', N: '#2c3b66', R: '#e0605a', O: '#f0906b', Y: '#f6c445', G: '#6fd09c', D: '#3f8f5f',
  B: '#5a9fe8', C: '#7fd4ee', P: '#f09ac8', V: '#8f86ea', T: '#c7a56a', M: '#7d5230', F: '#d97757',
}
const grid = (rows: string): string[] => rows.trim().split(/\s+/)
export const PICS: Record<string, string[]> = {
  scroll: grid('.TTTTTTTTTT. TMWWWWWWWWTM TMWWWWWWWWTM .MWSSSSSSW.. ..WWWWWWWW.. ..WSSSSSSW.. ..WWWWWWWW.. ..WSSSSWWW.. ..WWWWWWWW.. .TWWWWWWWWTT .MTTTTTTTTMT ..MMMMMMMMM.'),
  book: grid('............ .WWWWWLWWWWW RWSSSWLWSSSW RWWWWWLWWWWW RWSSSWLWSSSW RWWWWWLWWWWW RWSSSWLWSSWW RWWWWWLWWWWW RWWWWWLWWWWW RRRRRRRRRRRR .RRRRRRRRRRR ............'),
  quote: grid('............ .VVV....VVV. VVVVV..VVVVV VVVVV..VVVVV VVVVV..VVVVV .VVVV...VVVV ...VV.....VV ..VVV....VVV .VVV....VVV. .VV.....VV.. ............ ............'),
  calendar: grid('..S......S.. RRSRRRRRRSRR RRSRRRRRRSRR RRRRRRRRRRRR WWWWWWWWWWWW WSSWSSWSSWWW WWWWWWWWWWWW WSSWRRWSSWWW WWWWRRWWWWWW WSSWSSWSSWWW WWWWWWWWWWWW LLLLLLLLLLLL'),
  moon: grid('....YYYY...W ..YYYY...... .YYYY....W.. .YYY........ YYYY......W. YYYY........ YYYYY....... .YYYYY....Y. .YYYYYYYYYY. ..YYYYYYYY.. ....YYYY.... .W..........'),
  palette: grid('............ ...TTTTTT... ..TTRRTTTTT. .TTTRRTTBBTT .TTTTTTTBBTT TTYYTTTTTTTT TTYYTTTT.TT. TTTTTTT...T. .TTGGTTT.TT. .TTGGTTTTT.. ..TTTTTPPT.. ....TTTTT...'),
  night: grid('NNNNNNNNNNNN NNWNNNNNYYNN NNNNNNNNYYNN NNNNNNWNNNNN NNNVVNNNNNNN NWNVVNNPPPNN NNNVYNNPYPNN NBBVVBBPPPNN NBYVYYBPYPCC NBBVVBBPPPCY NBYVYBYPYPCC NNNNNNNNNNNN'),
  fish: grid('............ .........C.. ....OOOO..C. O..OOOOOO... OO.OWOOOOO.. OOOOWOOOKOO. OOOOWOOOOOO. OO.OWOOOOO.. O..OOOOOO... ....OOOO.... ............ GG.GG..G.GG.'),
  football: grid('............ ......MMMMM. ....MMMMMMMM ...MMMMWMMMM ..MMMMWMMMMM .MMMMWMWMMMM .MMMWMWMMMM. MMMMMWMMMM.. MMMMWMMMM... MMMMMMMM.... .MMMMM...... ............'),
  mail: grid('............ ............ WWWWWWWWWWWW WSWWWWWWWWSW WWSWWWWWWSWW WWWSWWWWSWWW WWWWSWWSWWWW WWWSWSSWSWWW WWSWWWWWWSWW WSWWWWWWWWSW WWWWWWWWWWWW ............'),
  star: grid('.....YY..... .....YY..... ....YYYY.... YYYYYYYYYYYY .YYYYYYYYYY. ..YYYYYYYY.. ..YYYYYYYY.. ..YYYYYYYY.. .YYYYYYYYYY. .YYYY..YYYY. .YY......YY. ............'),
}
/** The picture as SVG shapes, its top left corner at x, y and each pixel `px` wide. A name that is not here is the star. */
export const pic = (name: string, x: number, y: number, px: number): string =>
  `<g transform="translate(${x} ${y}) scale(${px})" shape-rendering="crispEdges">` +
  (PICS[name] ?? PICS.star ?? [])
    .flatMap((row, r) => [...row.matchAll(/([A-Z])\1*/g)].map(m => `<rect x="${m.index}" y="${r}" width="${m[0].length}" height="1" fill="${INKS[m[1] ?? ''] ?? '#fff'}"/>`))
    .join('') +
  '</g>'

export const FONT = '-apple-system, BlinkMacSystemFont, Helvetica, sans-serif'
export const safe = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const frame = (w: number, h: number, inside: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inside}</svg>`
/** A small round count, its right edge at x. */
export const badge = (text: string, x: number, y: number): string => {
  const w = Math.max(15, 8 + text.length * 6.6)

  return `<rect x="${x - w}" y="${y}" width="${w}" height="15" rx="7.5" fill="#f6c445"/><text x="${x - w / 2}" y="${y + 11.2}" text-anchor="middle" font-family="${FONT}" font-size="10.5" font-weight="700" fill="#3d2600">${safe(text)}</text>`
}
