// Las Vegas, from Codex's skyline. Codex's skyline exactly as
// he drew it (codex_vegas.ts), pulled back: set in a taller frame (its own 1600 x 720 drawing moved down 180) with more
// sky above and more ground below, so the window shows the whole width. In front, our Welcome-to-Las-Vegas sign; behind
// the Sphere, a warm glow.
//
// This is the still picture. Where the app plays shaders, vegas/scene.ts lays the life over it: the sun crossing the sky
// with the clock and setting behind the mountains, the sky from day to dusk to night, stars, the hotel windows and the
// boulevard lighting up after dark, the High Roller's lights chasing round, the Sphere glowing, and the celebration.
// The shader's numbers (DROP, the sky's stops, the Sphere, the wheel, the hotel faces) are this file's: keep them together.
import { CODEX_VEGAS } from './codex_vegas'
import { welcome } from './welcome'

/** How far down Codex's drawing sits in the 1600 x 1000 frame. */
export const DROP = 180

// Codex's drawing without its own frame and its own sky rectangle (the sky is ours now, taller).
const body = CODEX_VEGAS.slice(CODEX_VEGAS.indexOf('>') + 1, CODEX_VEGAS.lastIndexOf('</svg>')).replace('<path fill="url(#vo-sky)" d="M0 0H1600V720H0Z"/>', '')
  // the Sphere's glow, over the mountains and the valley but behind the hotels and the wheel
  .replace('<g id="vo-hotels">', '<ellipse cx="1172" cy="497" rx="120" ry="104" fill="url(#vg-sphere-glow)"/><g id="vo-hotels">')

export function vegasScene(): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">' +
    // the sky, Codex's colours carried higher (the shader keeps the same stops)
    '<defs><linearGradient id="vg-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900">' +
    '<stop offset="0" stop-color="#6f9fb0"/><stop offset=".2" stop-color="#8ab1b5"/><stop offset=".64" stop-color="#efd2b2"/><stop offset="1" stop-color="#f6b77f"/></linearGradient>' +
    '<radialGradient id="vg-sphere-glow"><stop offset="0" stop-color="#ffc08a" stop-opacity=".75"/><stop offset=".45" stop-color="#ff9a7a" stop-opacity=".3"/><stop offset="1" stop-color="#ff9a7a" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="1600" height="900" fill="url(#vg-sky)"/>' +
    `<rect y="895" width="1600" height="105" fill="#1a2e38"/>` +
    `<g transform="translate(0 ${DROP})">${body}</g>` +
    welcome(190, 800, 1.8) +
    '</svg>'
  )
}
