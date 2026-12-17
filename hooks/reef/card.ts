// Who's in the tank: the card for the Deck's Tank page, and the tiles that work the tank. 340 wide, like the rest of the Deck.
const WIDE = 340
const FONT = 'font-family="-apple-system, sans-serif"'
const INK = '#eaf7fb'
const SOFT = '#9cc7d8'

export type TankMood = { isBusy: boolean; isWaiting: boolean; isTrouble: boolean; isFeeding: boolean; isNight: boolean; helpers: number }

// One fish facing right round 0,0, about 60 long.
const fish = (kind: string): string => {
  const eye = (x: number, y: number, r = 2.6): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + 0.5}" cy="${y}" r="${r * 0.62}" fill="#0c1420"/>`
  switch (kind) {
    case 'clown':
      return `<path d="M-18-3Q-28-12-31-9Q-27 0-31 9Q-28 12-18 3Z" fill="#ff8a2a" stroke="#1a1014" stroke-width="1.6"/><path d="M-12-9Q-2-19 12-11L8-6H-12ZM-8 9Q0 18 8 10L4 6Z" fill="#ff8a2a" stroke="#1a1014" stroke-width="1.4"/><path d="M27 1Q18-13 0-12Q-13-10-20-3V3Q-12 11 0 12Q18 13 27 1Z" fill="#ff7a1c"/><path d="M15-10Q11 0 15 11L9 12Q5 0 9-12ZM1-12Q6 0 1 12L-6 11Q-1 0-6-11ZM-14-7Q-12 0-14 7L-18 4V-4Z" fill="#fff" stroke="#1a1014" stroke-width="1.4"/>${eye(20, -3)}`
    case 'yellow':
      return `<path d="M-20-4L-31-12L-28 0L-31 12L-20 4Z" fill="#ffe25a"/><path d="M28 3Q14-24-8-21Q-20-14-22-3V3Q-18 16-8 20Q14 22 28 3Z" fill="#ffd21e"/><path d="M-19-7Q-8-17 8-14" fill="none" stroke="#e6b000" stroke-width="1.6"/><path d="M-21 0h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>${eye(18, -4)}`
    case 'blue':
      return `<path d="M-20-4L-32-12L-29 0L-32 12L-20 4Z" fill="#ffd21f"/><path d="M28 2Q14-19-8-17Q-19-11-23-2V2Q-18 13-8 16Q14 18 28 2Z" fill="#2a5cf0"/><path d="M17-7Q4-16-10-11L-22-2Q-8-5 0 5Q10 4 8-3Q12-3 17-7Z" fill="#101a3c"/><path d="M-12 1L-24-3V3Z" fill="#ffd21f"/>${eye(19, -3)}`
    case 'gramma':
      return `<path d="M-18-3L-29-8L-27 0L-29 8L-18 3Z" fill="#ffd027"/><path d="M26 1Q17-10 2-10Q-12-8-20-3V3Q-12 9 2 10Q17 10 26 1Z" fill="#ffc81f"/><path d="M26 1Q17-10 2-10L-3 0L2 10Q17 10 26 1Z" fill="#a63bd6"/>${eye(18, -3, 2.3)}`
    case 'goby':
      return `<path d="M-22-2L-32-8L-30 0L-32 7L-22 3Z" fill="#f1e2cb"/><path d="M-10-5Q0-14 8-6Z" fill="#f1e2cb"/><path d="M30 2Q24-7 8-6Q-12-5-24-2V3Q-10 6 8 7Q26 8 30 2Z" fill="#f6f1e6"/><g fill="#f5872a"><circle cx="14" cy="1" r="1.8"/><circle cx="7" cy="-2" r="1.8"/><circle cx="1" cy="2" r="1.8"/><circle cx="-6" cy="-1" r="1.8"/><circle cx="-13" cy="1" r="1.8"/></g>${eye(23, -3, 2.3)}`
    case 'crab':
      return `<g stroke="#e8512e" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M4 8L8 15M9 8L14 15M14 7L21 14M14-2L16-9M18-1L22-8"/></g><ellipse cx="21" cy="6" rx="7" ry="4.6" fill="#ee5a36"/><circle cx="16" cy="-10" r="2.6" fill="#0c1420"/><circle cx="22" cy="-9" r="2.6" fill="#0c1420"/><circle cx="-4" cy="0" r="14" fill="#d98a5c"/><path d="M-4 0q4-4 5 1t-7 5t-8-8t11-9t13 9" fill="none" stroke="#fff0d6" stroke-width="3" stroke-linecap="round"/>`
    default: {
      const one = '<path d="M11 0Q4-6-6-2L-13-6L-10 0L-13 6L-6 2Q4 6 11 0Z" fill="#62dcd6"/><circle cx="6.500" cy="-1" r="1.200" fill="#0c1420"/>'
      return [[-14, -9], [9, -13], [-20, 4], [4, 1], [22, -2], [-6, 13], [17, 11]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.8)">${one}</g>`).join('')
    }
  }
}

const whatOf = (kind: string, m: TankMood): string => {
  if (m.isTrouble) return kind === 'gramma' ? 'deep in its cave' : kind === 'goby' || kind === 'crab' ? 'keeping low' : 'down by the rocks until it passes'
  if (m.isFeeding) return kind === 'goby' ? 'waiting for what sinks' : kind === 'crab' ? 'on its way over' : 'after the food'
  if (kind === 'gramma') return m.isNight ? 'asleep in its cave' : 'in its cave, out for a peek now and then'
  if (kind === 'goby') return 'sifting the sand'
  if (kind === 'crab') return 'plodding along the bottom'
  if (m.isWaiting) return 'at the glass, watching you'
  if (m.isBusy && kind === 'school') return 'riding the bubbles'
  if (m.isNight) return kind === 'clown' ? 'tucked into the anemone' : 'drifting, half asleep'
  return { school: 'crossing the tank together', clown: 'at home in the anemone', yellow: 'grazing the reef', blue: 'on patrol' }[kind] ?? ''
}

const CAST = [
  ['school', 'Chromis school', 12], ['clown', 'Clownfish pair', 2], ['yellow', 'Yellow tang', 1], ['blue', 'Blue tang', 1],
  ['gramma', 'Royal gramma', 1], ['goby', 'Sand goby', 1], ['crab', 'Hermit crab', 1],
] as const

// The cast, each in its own lit pane of the cabinet.
export const tankCard = (m: TankMood): { source: string; alt: string } => {
  const rows = m.helpers > 0 ? [...CAST, ['fry', 'Baby chromis', m.helpers * 3] as const] : CAST
  const step = 46
  const tall = 44 + rows.length * step + 8
  const water = m.isNight ? ['#12335f', '#081a38'] : ['#1387c4', '#0a4d86']
  const body = rows.map(([kind, name, count], k) => {
    const y = 44 + k * step
    const what = kind === 'fry' ? 'here while the helpers work' : whatOf(kind, m)
    const art = kind === 'fry' ? `<g transform="scale(.7)">${fish('school')}</g>` : fish(kind)
    return `<g transform="translate(10 ${y})"><rect width="74" height="40" rx="8" fill="url(#tk-w)"/><g transform="translate(37 20) scale(.86)"${m.isNight ? ' opacity=".8"' : ''}>${art}</g><rect x=".5" y=".5" width="73" height="39" rx="7.500" fill="none" stroke="#7fd4ee" stroke-opacity=".35"/><text x="86" y="17" ${FONT} font-size="13" font-weight="600" fill="${INK}">${name}${count > 1 ? ` <tspan fill="${SOFT}" font-weight="400">${count}</tspan>` : ''}</text><text x="86" y="33" ${FONT} font-size="11.500" fill="${SOFT}">${what}</text></g>`
  }).join('')
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${tall}" width="${WIDE}" height="${tall}"><defs><linearGradient id="tk-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${water[0]}"/><stop offset="1" stop-color="${water[1]}"/></linearGradient></defs><rect x=".5" y=".5" width="${WIDE - 1}" height="${tall - 1}" rx="12" fill="#08202f" fill-opacity=".92" stroke="#3f93ad" stroke-opacity=".6"/><text x="12" y="27" ${FONT} font-size="15" font-weight="700" fill="${INK}">Who’s in the tank</text><text x="${WIDE - 12}" y="27" text-anchor="end" ${FONT} font-size="12" fill="${SOFT}">${m.isNight ? 'moonlight' : 'lights on'}</text>${body}</svg>`
  return { source, alt: `Who's in the tank: ${rows.map(([kind, name]) => `${name}, ${kind === 'fry' ? 'here while the helpers work' : whatOf(kind, m)}`).join('; ')}` }
}

// A control: a small icon, what it does, and how it stands.
export const tankTile = (icon: 'feed' | 'light' | 'tap', label: string, value: string, isLit: boolean): string => {
  const art = icon === 'feed'
    ? '<g fill="#ff9a4a"><circle cx="14" cy="13" r="2.400"/><circle cx="22" cy="17" r="2"/><circle cx="17" cy="24" r="2.200"/></g><circle cx="25" cy="26" r="1.800" fill="#ffd24a"/>'
    : icon === 'light'
      ? '<circle cx="19" cy="19" r="6" fill="#ffe08a"/><g stroke="#ffe08a" stroke-width="2" stroke-linecap="round"><path d="M19 8v2M19 28v2M8 19h2M28 19h2M11 11l1.500 1.500M27 27l-1.500-1.500M11 27l1.500-1.500M27 11l-1.500 1.500"/></g>'
      : '<circle cx="19" cy="19" r="3" fill="#8fe3f5"/><g fill="none" stroke="#8fe3f5" stroke-width="1.600"><circle cx="19" cy="19" r="7" opacity=".7"/><circle cx="19" cy="19" r="11" opacity=".35"/></g>'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} 38" width="${WIDE}" height="38"><rect x=".5" y=".5" width="${WIDE - 1}" height="37" rx="9" fill="${isLit ? '#0f5672' : '#0a2a3c'}" fill-opacity=".95" stroke="#3f93ad" stroke-opacity=".6"/>${art}<text x="40" y="24" ${FONT} font-size="13" font-weight="600" fill="${INK}">${label}</text><text x="${WIDE - 12}" y="24" text-anchor="end" ${FONT} font-size="12" fill="${SOFT}">${value}</text></svg>`
}
