import type { ClientModule } from 'claude-code'

/** A clear area over a drawing. It tells the Deck how far across and down it was clicked, each from 0 to 1; its key says which one it is. */
const Hit: ClientModule = (_, surface) => {
  const { Box } = surface.elements

  surface.onPointer(event => {
    if (event.type === 'down' && event.button === 'left') {
      const part = (at: number, size: number): number => (size === 0 ? 0 : Math.min(1, Math.max(0, at / size)))
      surface.post({ x: part(event.fine?.x ?? event.x + 0.5, surface.columns), y: part(event.fine?.y ?? event.y + 0.5, surface.rows) })
    }
  })

  return <Box flexGrow={1} />
}

export default Hit
