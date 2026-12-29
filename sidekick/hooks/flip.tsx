import type { ClientModule } from 'claude-code'

import { FLAT, move } from './blocks'
import { HEART } from './pal'
import type { Frame } from './blocks'

/** u: columns for one pixel. hold: beats of 240 ms for each frame. canPet: a click makes it hop, with a heart. */
export type FlipProps = { frames: Frame[]; hold: number; u: number; w: number; h: number; canPet?: boolean }
type Now = { at: number; hop: number }

/** A picture of blocks that turns its frames. It rests while nobody looks at the window or less motion is asked for. */
const Flip: ClientModule<FlipProps, Now> = (p, surface) => {
  const { Box } = surface.elements
  if (surface.state === undefined) {
    let [beat, at, hop] = [0, 0, 0]
    // a frame that is the one before it once more is not drawn again
    const looks = p.frames.map(f => JSON.stringify(f))
    if (p.frames.length > 1 || p.canPet === true)
      surface.every(240, () => {
        if (hop === 0 && (!surface.isWindowFocused || surface.isMotionReduced)) return
        beat += 1
        const next = Math.floor(beat / p.hold)
        const isSame = next === at || looks[next % looks.length] === looks[at % looks.length]
        at = next
        if (isSame && hop === 0) return
        hop = Math.max(0, hop - 1)
        surface.setState({ at, hop })
      })
    if (p.canPet === true)
      surface.onPointer(event => {
        if (event.type !== 'down') return
        hop = 7
        surface.setState({ at, hop })
      })
    surface.setState({ at: 0, hop: 0 })
  }
  const { at, hop } = surface.state ?? { at: 0, hop: 0 }
  const frame = p.frames[at % Math.max(1, p.frames.length)] ?? []
  const up = hop > 0 && hop % 2 === 1 ? -1 : 0
  // no name here may be `h`: the JSX compiles to calls of it
  const pieces = [...move(frame, 0, up), ...(hop > 0 ? move(HEART, 0.2, 1 + (hop % 2) * 0.6) : [])]

  return (
    <Box width={p.w * p.u} height={p.h * p.u * FLAT}>
      {pieces.map(([x, y, wide, tall, color], i) => (
        <Box key={`p${i}`} position="absolute" left={x * p.u} top={y * p.u * FLAT} width={wide * p.u} height={tall * p.u * FLAT} backgroundColor={color} />
      ))}
    </Box>
  )
}

export default Flip
