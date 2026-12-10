// The Welcome to Las Vegas sign, drawn in neon for the Vegas theme's foreground (vegas.ts).
import { bulbs, spokes, tube, word } from './neon'
import type { Point } from './neon'

const SCARLET = '#ff1f3d'

// The old sign at the city's edge: a diamond on two posts, WELCOME over LAS VEGAS, bulbs round its rim and a star on top.
export function welcome(cx = 252, cy = 742, scale = 1.35): string {
  // The bulbs ride a dark scarlet band round a cream face trimmed in a scarlet tube. 32 bulbs, 8 to an edge, on a diamond 64 x 34.5 (vegas/scene.ts chases them by those numbers).
  const x = 252
  const rim: Point[] = [[x - 64, 742], [x, 707.5], [x + 64, 742], [x, 776.5], [x - 64, 742]]
  return (
    `<g transform="translate(${cx} ${cy}) scale(${scale}) translate(${-x} -742)">` +
    `<path d="M${x - 24} 770V840M${x + 24} 770V840" stroke="#2a2833" stroke-width="4"/>` +
    `<path d="M${x - 72} 742L${x} 703L${x + 72} 742L${x} 781Z" fill="#4a0a16" stroke="#1c0308" stroke-width="1.2"/>` +
    `<path d="M${x - 57} 742L${x} 711L${x + 57} 742L${x} 773Z" fill="#f1ece2"/>` +
    tube(`M${x - 57} 742L${x} 711L${x + 57} 742L${x} 773Z`, SCARLET, '#ffd9d4', 0.7) +
    bulbs(rim, 9, 1.9) +
    tube(word('WELCOME', x, 729, 1.3), SCARLET, '#ffd9d4', 1) +
    tube(word('LAS VEGAS', x, 743, 1.72), SCARLET, '#ffd9d4', 1.2) +
    `<path d="M${x} 703V692" stroke="#2a2833" stroke-width="2"/>` + tube(spokes(x, 688, 10), '#ffb02e', '#fff3cf', 1) + '</g>'
  )
}
