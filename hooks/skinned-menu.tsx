import { calm } from './calm'
import { CREW_TALL, LINE_TALL, NAMES_TALL, crewAreas, crewArt, lineAreas, nameAreas, namesArt, skinLine } from './club'
import type { Club, Crew, Member } from './club'
import { ROW_TALL, TABS } from './player'
import type { Track } from './player'
import {
  MAIN_AREAS, MIXER_AREAS, TAB_AREAS, areaRows, percent, skinListFoot, skinListTop, skinMain, skinMixer, skinRows, skinSearch, skinTabs,
} from './skinned'
import type { Area, SkinPack } from './skinned'
import type { Mix, Song } from './music'

export type PlayerView = {
  playing: string; isHeld: boolean; isWin: boolean; song: Song | undefined; source: string
  isListShown: boolean; isMixerShown: boolean; mix: Mix; tab: string
  rows: readonly Track[]; now: string; rowsAlt: string; note: string; onSearch: (words: string) => void
}

/** From one place to another, as a share of the whole. */
const span = (from: number, to: number, of: number): string => `${percent(to, of) - percent(from, of)}%`

/** A drawing with its click areas laid over it: `tall` high and `wide` across, in the areas' own units. */
export const laid = ({ Box, Client, Svg }: any, source: string, alt: string, tall: number, areas: readonly Area[], wide = 275): any => {
  let y = 0

  return (
    <Box flexDirection="column" flexShrink={0}>
      <Svg source={source} alt={alt} />
      <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column">
        {areaRows(areas).flatMap(row => {
          const first = row[0]!
          const above = span(y, first.y, tall)
          y = first.y + first.tall
          let x = 0

          return [
            <Box key={`over-${first.key}`} height={above} />,
            <Box key={`line-${first.key}`} height={span(first.y, first.y + first.tall, tall)} flexDirection="row" alignItems="stretch">
              {row.flatMap(one => {
                const before = span(x, one.x, wide)
                x = one.x + one.wide

                return [
                  <Box key={`gap-${one.key}`} width={before} />,
                  // A click area is never shorter than a line of text, so each one cuts its own off.
                  <Box key={`area-${one.key}`} width={span(one.x, one.x + one.wide, wide)} overflow="hidden" flexDirection="column" {...(one.isKey ? { hover: { backgroundColor: '#ffffff30' } } : {})}>
                    <Client key={one.key} module="./hit.tsx" flexGrow={1} />
                  </Box>,
                ]
              })}
            </Box>,
          ]
        })}
      </Box>
    </Box>
  )
}

/** The band on the player and, along the stage's foot, the pages of the one you are with. */
export const crewMenu = (ui: any, club: Club, members: readonly Member[], now: string, crew: Crew): any => {
  const { Box } = ui
  const here = members.find(one => one.pages.some(page => page.k === now)) ?? members[0]
  if (here === undefined) return null
  const said = (one: { name: string; count: number }): string => (one.count > 0 ? `${one.name}, ${one.count} waiting` : one.name)

  return (
    <Box key="crew" flexDirection="column" alignItems="center" rowGap={0} flexShrink={0}>
      {laid(ui, calm(crewArt(club, members, now, crew)), `The band. Left to right: ${members.map(one => said({ name: one.name, count: one.pages.reduce((sum, page) => sum + page.count, 0) })).join('; ')}`, CREW_TALL, crewAreas(members), 340)}
      {laid(ui, namesArt(club, here, now), `${here.name}: ${here.pages.map(said).join('; ')}`, NAMES_TALL, nameAreas(here), 340)}
    </Box>
  )
}

/** The line under the player, at one place and of one shape in every look: which app plays, and the skins with an arrow at each end. */
export const lineMenu = (ui: any, club: Club, name: string, source: string, hasSkins: boolean): any =>
  laid(ui, skinLine(club, name, source, hasSkins), hasSkins ? `Skin: ${name}` : 'Apple Music or Spotify', LINE_TALL, lineAreas(hasSkins), 340)

/** DECKAMP in a classic skin: the same windows, buttons and lists as the player's own look, under the same keys. */
export const skinnedMenu = (ui: any, club: Club, pack: SkinPack, view: PlayerView): any => {
  const { Box, Client, Svg } = ui
  const { isListShown, isMixerShown, mix, tab, rows, now, rowsAlt, note } = view
  return (
    <Box flexDirection="column" alignItems="center" rowGap={0}>
      {laid(ui, skinMain(pack, { ...view, now: Date.now() }), `Playing: ${view.playing}`, 116, MAIN_AREAS)}
      {lineMenu(ui, club, pack.name, view.source, true)}
      {isMixerShown ? laid(ui, skinMixer(pack, mix), `Equalizer, ${mix.isOn ? 'on' : 'off'}`, 116, MIXER_AREAS) : null}
      {/* The tabs stay when PL folds the list, so any of them opens it again. */}
      {laid(ui, skinTabs(pack, isListShown ? tab : ''), TABS.map(([, name]) => name).join(', '), 17, TAB_AREAS)}
      {isListShown ? <Svg source={skinListTop(pack)} alt="Playlist" /> : null}
      {isListShown && tab === 'search' && 'Input' in ui ? (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={skinSearch(pack)} alt="Search" />
          <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="row" alignItems="center" justifyContent="center">
            <ui.Input key="music-search" placeholder="Song, artist or album" submitLabel="search" onSubmit={view.onSearch} />
          </Box>
        </Box>
      ) : null}
      {isListShown && rows.length > 0 ? (
        <Box flexDirection="column" flexShrink={0}>
          <Svg source={skinRows(pack, rows, now, ROW_TALL)} alt={rowsAlt} />
          <Box position="absolute" top={0} bottom={0} left={0} right={0} flexDirection="column" alignItems="stretch">
            {rows.map(one => (
              <Box key={`row-${one.id}`} flexGrow={1} flexShrink={1} minHeight={0} overflow="hidden" flexDirection="column" hover={{ backgroundColor: '#ffffff26' }}>
                <Client key={`track-${one.id}`} module="./hit.tsx" flexGrow={1} />
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
      {isListShown ? <Svg source={skinListFoot(pack)} alt="" /> : null}
      {note === '' ? null : <ui.Text color="warning">{note}</ui.Text>}
    </Box>
  )
}
