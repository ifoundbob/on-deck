import { calm } from './calm'
import { figureAt } from './claudes'
import type { Dress, Mood } from './claudes'
import { FONT, badge, frame, pic, safe } from './pics'
import { R, T, figure } from './scenes'
import type { Kit } from './kits'

// The Deck's menu: three big buttons, each with its little Claude, and under them the pages of the one you are in. The
// DECKAMP theme keeps its player's own menu, and a surface without pictures gets the plain links.

export type MenuPage = { k: string; name: string; art: string; count: number; isOff: boolean }
export type MenuGroup = { id: string; name: string; tint: string; dress: Dress; mood: Mood; to: string; pages: MenuPage[] }

const heroSvg = (g: MenuGroup, isNow: boolean, isLight: boolean): string => {
  const W = 108
  const count = g.pages.reduce((sum, p) => sum + p.count, 0)

  return frame(
    W,
    82,
    `<rect x="1" y="1" width="${W - 2}" height="80" rx="13" fill="${isNow ? g.tint : isLight ? '#ffffff' : '#2b2a28'}" fill-opacity="${isNow ? 0.3 : isLight ? 0.75 : 0.8}" stroke="${isNow ? g.tint : isLight ? '#cfc6b8' : '#45423d'}" stroke-width="${isNow ? 2 : 1}"/>` +
      figureAt(g.dress, g.mood, 19, 3, 2.5) +
      `<text x="${W / 2}" y="73" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="${isNow ? 700 : 600}" fill="${isLight ? '#2a2620' : isNow ? '#ffffff' : '#cfcac1'}">${safe(g.name)}</text>` +
      (count > 0 ? badge(String(count), 7 + Math.max(15, 8 + String(count).length * 6.6), 7) : ''),
  )
}
const pageSvg = (p: MenuPage, w: number, isNow: boolean, tint: string, isLight: boolean): string =>
  frame(
    w,
    54,
    `<g opacity="${p.isOff ? 0.35 : 1}"><rect x="1" y="1" width="${w - 2}" height="52" rx="9" fill="${isNow ? tint : isLight ? '#ffffff' : '#ffffff'}" fill-opacity="${isNow ? 0.26 : isLight ? 0.6 : 0.05}" stroke="${tint}" stroke-opacity="${isNow ? 1 : 0}" stroke-width="1.5"/>` +
      pic(p.art, (w - 28.8) / 2, 6, 2.4) +
      `<text x="${w / 2}" y="47" text-anchor="middle" font-family="${FONT}" font-size="10" font-weight="${isNow ? 700 : 500}" fill="${isLight ? '#2a2620' : isNow ? '#ffffff' : '#cfcac1'}">${safe(p.name)}</text></g>` +
      (p.count > 0 ? badge(String(p.count), w - 2, 2) : ''),
  )

// On a theme with a kit the same buttons are made of what the theme is made of, and Claude wears its clothes (kits.ts).
const PARTS: Record<string, 'lead' | 'painter' | 'curator' | 'fan'> = { today: 'lead', read: 'painter', look: 'curator' }
const ASKS: Record<string, string> = { asks: R(23.3, 9.6, 0.9, 9, '#a88650') + R(20.2, 2.6, 7.2, 7.4, '#f6c445', 'rx="1"') + R(23.2, 3.9, 1.1, 3.4, '#4a2c00') + R(23.2, 8, 1.1, 1, '#4a2c00') }
const kitHero = (g: MenuGroup, isNow: boolean, kit: Kit): string => {
  const W = 108
  const m = kit.menu
  const count = g.pages.reduce((sum, p) => sum + p.count, 0)
  const part = PARTS[g.id] ?? 'lead'
  const name = T(W / 2, 74, 13, g.name, isNow ? (m.heroText ?? m.nowText) : m.text, 'middle', m.font, 700) + (count > 0 ? badge(String(count), 7 + Math.max(15, 8 + String(count).length * 6.6), 7) : '')
  if (m.hero !== undefined) return frame(W, 82, m.hero(g.id, isNow, g.mood) + name)

  return frame(
    W,
    82,
    `<rect x="1" y="1" width="${W - 2}" height="80" rx="${m.rx}" fill="${isNow ? m.now : m.tile}" fill-opacity=".95" stroke="${isNow ? m.nowEdge : m.edge}" stroke-opacity="${isNow ? 1 : 0.65}" stroke-width="${isNow ? 2 : 1.4}"/>` + m.ground(W, isNow) + (m.over?.(W, 82, isNow) ?? '') +
      figure('claude', 54, 57.4, { k: 2.35, wear: (g.id === 'look' ? kit.wears.fan : kit.wears[part]) ?? kit.wears.lead, face: g.mood === 'done' ? 'done' : g.mood === 'rests' ? 'rests' : 'busy', up: g.mood === 'asks' ? 'r' : '', holds: ASKS[g.mood] ?? '' }) +
      name,
  )
}
const kitPage = (p: MenuPage, w: number, isNow: boolean, kit: Kit): string => {
  const m = kit.menu
  const art = pic(p.art, (w - 28.8) / 2, 6, 2.4)

  return frame(
    w,
    54,
    `<g opacity="${p.isOff ? 0.35 : 1}">${kit.tint === undefined ? '' : `<defs>${kit.defs}</defs>`}<rect x="1" y="1" width="${w - 2}" height="52" rx="${Math.min(12, m.rx)}" fill="${isNow && m.now !== m.pageNow ? m.now : m.tile}" fill-opacity=".93" stroke="${isNow ? m.pageNow : m.edge}" stroke-opacity="${isNow ? 1 : 0.38}" stroke-width="${isNow ? 2 : 1}"/>${kit.tint?.(art) ?? art}` +
      T(w / 2, 47, m.font.startsWith('Menlo') ? 9 : 10, p.name, isNow ? (m.now === m.pageNow ? m.pageNow : m.nowText) : m.text, 'middle', m.font, isNow ? 700 : 500) + '</g>' + (p.count > 0 ? badge(String(p.count), w - 2, 2) : ''),
  )
}

export const houseMenu = (ui: any, groups: readonly MenuGroup[], now: string, isLight: boolean, press: (k: string) => void, kit?: Kit): any => {
  const { Box, Button, Svg } = ui
  const here = groups.find(g => g.pages.some(p => p.k === now)) ?? groups[0]
  if (here === undefined) return null
  const w = Math.min(64, Math.floor((340 - (here.pages.length - 1) * 6) / here.pages.length))
  const card = (key: string, name: string, count: number, k: string, source: string, isOff = false): any => {
    const art = <Box><Svg source={calm(source)} alt={name} /></Box>

    return isOff ? <Box key={key}>{art}</Box> : <Button key={key} plain label={count > 0 ? `${name}, ${count} waiting` : name} onPress={() => press(k)}>{art}</Button>
  }

  return (
    <Box flexDirection="column" alignItems="center" rowGap={1} flexShrink={0}>
      <Box key="menu-groups" flexDirection="row" justifyContent="center" columnGap={1}>
        {groups.map(g => card(`go-${g.id}`, g.name, g.pages.reduce((sum, p) => sum + p.count, 0), g.to, kit === undefined ? heroSvg(g, g === here, isLight) : kitHero(g, g === here, kit)))}
      </Box>
      <Box key="menu-pages" flexDirection="row" justifyContent="center" columnGap={0.75}>
        {here.pages.map(p => card(`page-${p.k}`, p.name, p.count, p.k, kit === undefined ? pageSvg(p, w, p.k === now, here.tint, isLight) : kitPage(p, w, p.k === now, kit), p.isOff))}
      </Box>
    </Box>
  )
}
