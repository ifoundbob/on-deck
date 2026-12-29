// Pictures made of colored blocks: the room beside the message box draws no vector pictures, only boxes and text.
// A piece is x, y, width, height and color in a picture's own pixels; a picture is its frames, shown in turn.
export type Piece = readonly [number, number, number, number, string]
export type Frame = readonly Piece[]

/** A character cell is about twice as tall as it is wide: rows for one column. */
export const FLAT = 0.491

export const move = (frame: Frame, dx: number, dy: number): Piece[] => frame.map(([x, y, w, h, c]) => [x + dx, y + dy, w, h, c])
export const tint = (frame: Frame, color: string): Piece[] => frame.map(([x, y, w, h]) => [x, y, w, h, color])

/** Rows of a drawing in letters, each letter a color; a run of one letter is one piece. */
export const rows = (lines: readonly string[], colors: Record<string, string>, x = 0, y = 0): Piece[] =>
  lines.flatMap((line, j) => {
    const out: Piece[] = []
    for (let i = 0; i < line.length; ) {
      let to = i
      while (to < line.length && line[to] === line[i]) to += 1
      const color = colors[line[i] ?? '']
      if (color !== undefined) out.push([x + i, y + j, to - i, 1, color])
      i = to
    }

    return out
  })

// 3 by 5 figures
const FIGURES: Record<string, string> = {
  0: 'xxx x.x x.x x.x xxx', 1: '.x. xx. .x. .x. xxx', 2: 'xxx ..x xxx x.. xxx', 3: 'xxx ..x xxx ..x xxx', 4: 'x.x x.x xxx ..x ..x', 5: 'xxx x.. xxx ..x xxx',
  6: 'xxx x.. xxx x.x xxx', 7: 'xxx ..x .x. .x. .x.', 8: 'xxx x.x xxx x.x xxx', 9: 'xxx x.x xxx ..x xxx', '-': '... ... xxx ... ...', '!': '.x. .x. .x. ... .x.',
}
/** A number in big figures: its pieces and how wide it came out. */
export const figures = (text: string, color: string): { pieces: Piece[]; width: number } => {
  // the degree sign is a dot of its own, finer than the figures' pixels
  const pieces = [...text].flatMap((ch, i): Piece[] => (ch === '°' ? [[i * 4 - 0.2, 0, 1.4, 1.4, color]] : rows((FIGURES[ch] ?? '').split(' '), { x: color }, i * 4)))

  return { pieces, width: Math.max(0, text.length * 4 - (text.endsWith('°') ? 2.6 : 1)) }
}
