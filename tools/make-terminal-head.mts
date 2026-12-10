// The Deck's Code Rain header: a terminal over the code rain that plays the sessions in data/terminal-sessions.json one
// after another, in each colour, and the pane's slice of the rain in each colour. Add a session to that file and run:
//   npx -y tsx tools/make-terminal-head.mts
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { codeRainScene } from '../hooks/code-rain.ts'

// fileURLToPath, not .pathname: on Windows a URL's pathname starts with a slash before the drive letter.
const HERE = fileURLToPath(new URL('..', import.meta.url))
const OUT = `${HERE}data/theme-art/`
type Ink = { code: string; dim: string; hot: string; back: string; glow: string }
const INKS: Record<string, Ink> = {
  green: { code: '#3dff94', dim: '#1a8f52', hot: '#e2ffee', back: '#020a06', glow: '#5dffa6' },
  red: { code: '#ff3b46', dim: '#8f1a26', hot: '#ffd9d4', back: '#0b0203', glow: '#ff5a62' },
  cyan: { code: '#33d9ff', dim: '#1a7f99', hot: '#d9f7ff', back: '#02080b', glow: '#5ce1ff' },
  amber: { code: '#ffad26', dim: '#99661a', hot: '#fff2cc', back: '#0a0602', glow: '#ffc04d' },
  violet: { code: '#b366ff', dim: '#6a3d99', hot: '#f0e0ff', back: '#07030b', glow: '#c48aff' },
  pink: { code: '#ff5fa8', dim: '#993d6a', hot: '#ffe0ef', back: '#0b0307', glow: '#ff85be' },
}
const GLYPHS = [...'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=*+']
type Session = { title: string; lines: readonly string[] }
const SESSIONS: readonly Session[] = (JSON.parse(readFileSync(`${HERE}data/terminal-sessions.json`, 'utf8')) as { sessions: Session[] }).sessions

function head(name: string, k: Ink): string {
  let seed = 77
  const next = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (): string => GLYPHS[Math.floor(next() * GLYPHS.length)] ?? '0'
  let rain = ''
  for (let x = 8; x < 380; x += 13 + next() * 10) {
    const dur = (3 + next() * 4).toFixed(2)
    let col = ''
    for (let i = 0; i < 5; i += 1) col += `<text x="${x.toFixed(1)}" y="${i * 11}" opacity="${(0.15 + i * 0.17).toFixed(2)}">${pick()}</text>`
    rain += `<g class="hr" style="animation-duration:${dur}s;animation-delay:-${(next() * 7).toFixed(2)}s">${col}</g>`
  }
  const STEP = 2.2
  const SLOT = 6 * STEP + 6 // every session gets six line-slots, so a short one holds a little longer
  const period = SESSIONS.length * SLOT
  const pc = (v: number): string => `${((Math.max(0, Math.min(period, v)) / period) * 100).toFixed(3)}%`
  const esc = (t: string): string => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const anim = (name: string, steps?: number): string => `animation:${name} ${period}s ${steps === undefined ? 'linear' : `steps(${steps})`} infinite`
  let css = ''
  let body = ''
  SESSIONS.forEach((session, si) => {
    const t0 = si * SLOT
    const end = t0 + SLOT - 0.4
    css += `@keyframes hs${si}{0%,${pc(t0 - 0.01)}{opacity:0}${pc(t0)},${pc(end)}{opacity:1}${pc(end + 0.01)},100%{opacity:0}}`
    let lines = `<text x="16" y="21.5" class="ht">${esc(session.title)}</text>`
    session.lines.forEach((raw, i) => {
      const id = `${si}_${i}`
      const y = 40 + i * 17
      const from = t0 + i * STEP
      const until = i === session.lines.length - 1 ? end : t0 + (i + 1) * STEP
      css += `@keyframes hv${id}{0%,${pc(from - 0.01)}{opacity:0}${pc(from)},${pc(until - 0.01)}{opacity:1}${pc(until)},100%{opacity:0}}`
      const cursor = (x: number): string => `<g style="${anim(`hv${id}`)}"><rect x="${x}" y="${y - 10}" width="7" height="13" fill="${k.code}" class="hc"/></g>`
      if (raw === '%') {
        lines += `<g style="${anim(`hp${id}`)}"><text x="22" y="${y}" class="hk">$</text>${cursor(32)}</g>`
        css += `@keyframes hp${id}{0%,${pc(from - 0.01)}{opacity:0}${pc(from)},${pc(end)}{opacity:1}${pc(end + 0.01)},100%{opacity:0}}`
        return
      }
      if (raw.startsWith('%bar ')) {
        const label = raw.slice(5)
        const filled = from + 1.6
        css += `@keyframes hb${id}{0%,${pc(from)}{transform:scaleX(0)}${pc(filled)},100%{transform:scaleX(1)}}`
        css += `@keyframes hn${id}{0%,${pc(filled - 0.01)}{opacity:0}${pc(filled)},100%{opacity:1}}`
        css += `@keyframes ho${id}{0%,${pc(from - 0.01)}{opacity:0}${pc(from)},100%{opacity:1}}`
        lines += `<g style="${anim(`ho${id}`)}"><text x="22" y="${y}" class="hs">&gt; ${esc(label)}</text>` +
          `<rect x="${22 + (label.length + 3) * 6.62}" y="${y - 8}" width="90" height="9" fill="none" stroke="${k.code}" stroke-opacity=".6"/>` +
          `<rect x="${23.5 + (label.length + 3) * 6.62}" y="${y - 6.5}" width="87" height="6" fill="${k.code}" style="${anim(`hb${id}`)};transform-box:fill-box;transform-origin:left"/>` +
          `<text x="${22 + (label.length + 3) * 6.62 + 96}" y="${y}" class="hs" style="${anim(`hn${id}`)}">100%</text></g>`
        return
      }
      if (raw.startsWith('%scramble ')) {
        const word = raw.slice(10)
        const land = from + 1.4
        const noise = (n: number): string => Array.from({ length: word.length }, () => (word === ' ' ? ' ' : pick())).join('').slice(0, word.length + n * 0)
        css += `@keyframes hz${id}{0%,${pc(from - 0.01)}{opacity:0}${pc(from)},${pc(land - 0.01)}{opacity:1}${pc(land)},100%{opacity:0}}`
        css += `@keyframes hw${id}{0%,${pc(land - 0.01)}{opacity:0}${pc(land)},100%{opacity:1}}`
        lines += `<g style="${anim(`hz${id}`)}"><g class="hq"><text x="22" y="${y}" class="hs">&gt; ${noise(0)}</text></g><g class="hq hq2"><text x="22" y="${y}" class="hs">&gt; ${noise(1)}</text></g><g class="hq hq3"><text x="22" y="${y}" class="hs">&gt; ${noise(2)}</text></g></g>` +
          `<text x="22" y="${y}" class="hk" style="${anim(`hw${id}`)}">&gt; ${esc(word)}</text>`
        return
      }
      const w = raw.length * 6.62
      const typed = from + Math.min(1.6, 0.05 * raw.length + 0.3)
      css += `@keyframes ht${id}{0%,${pc(from)}{transform:translateX(0)}${pc(typed)},100%{transform:translateX(${w.toFixed(1)}px)}}`
      const isCmd = raw.startsWith('$') || raw.startsWith('<you>')
      lines += `<text x="22" y="${y}" class="${isCmd ? 'hk' : 'hs'}">${esc(raw)}</text>` +
        `<g style="${anim(`ht${id}`, raw.length)}"><rect x="22" y="${y - 12}" width="${(w + 10).toFixed(1)}" height="16" fill="${k.back}"/>${cursor(22)}</g>`
    })
    body += `<g style="${anim(`hs${si}`)}">${lines}</g>`
  })
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 150" width="1000" height="395">` +
    '<style>text{font-family:Menlo,Hiragino Sans,monospace;font-weight:600;white-space:pre}' +
    `.hr{font-size:9px;fill:${k.code};animation:hr 5s linear infinite}@keyframes hr{from{transform:translateY(-60px)}to{transform:translateY(170px)}}` +
    `.hs{font-size:11px;fill:${k.code}}.hk{font-size:11px;fill:${k.hot}}.ht{font-size:8px;fill:${k.dim}}.hc{animation:hc 1s steps(1) infinite}@keyframes hc{50%{opacity:0}}` +
    '.hq{animation:hq .36s steps(1) infinite}.hq2{animation-delay:-.12s}.hq3{animation-delay:-.24s}@keyframes hq{0%{opacity:1}33%{opacity:0}}' +
    '.hf{animation:hf 4s ease-in-out infinite}@keyframes hf{50%{opacity:.75}}.hscan{animation:hscan 7s linear infinite}@keyframes hscan{from{transform:translateY(-20px)}to{transform:translateY(150px)}}' +
    css + '</style>' +
    `<defs><linearGradient id="hb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.back}"/><stop offset=".85" stop-color="${k.back}" stop-opacity=".85"/><stop offset="1" stop-color="${k.back}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="hsl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.glow}" stop-opacity="0"/><stop offset="1" stop-color="${k.glow}" stop-opacity=".07"/></linearGradient>` +
    `<clipPath id="hclip"><rect x="10" y="14" width="360" height="122"/></clipPath></defs>` +
    `<rect width="380" height="150" fill="url(#hb)"/><g opacity=".4">${rain}</g>` +
    `<rect x="10" y="14" width="360" height="122" fill="${k.back}" opacity=".9"/>` +
    `<path d="M10 14H370V136H10Z" fill="none" stroke="${k.code}" stroke-opacity=".45" class="hf"/>` +
    `<path d="M10 24H370" stroke="${k.code}" stroke-opacity=".3"/>` +
    `<circle cx="362" cy="19" r="2" fill="${k.code}" class="hf"/>` +
    `<g clip-path="url(#hclip)">${body}` +
    `<path d="${Array.from({ length: 41 }, (_, i) => `M10 ${14 + i * 3}H370`).join('')}" stroke="#000" stroke-opacity=".22" stroke-width="1"/>` +
    `<rect x="10" y="0" width="360" height="20" fill="url(#hsl)" class="hscan"/></g>` +
    '</svg>'
  )
}
for (const [name, k] of Object.entries(INKS)) writeFileSync(OUT + `code-rain-head-${name}.svg`, head(name, k))
// The pane's slice of the rain: the right-hand strip of the backdrop's still, in each colour.
for (const name of ['red', 'cyan', 'amber', 'violet', 'pink'] as const) writeFileSync(OUT + `code-rain-${name}.svg`, codeRainScene(name).replace('viewBox="0 0 1600 1000"', 'viewBox="1220 42 380 958"'))
console.log(`${SESSIONS.length} sessions, ${Object.keys(INKS).length} colours`)
