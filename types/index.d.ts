export type DeckLimit = { kind: string; percentUsed: number; resetsAt?: string }

export type DeckUsage = { limits: DeckLimit[]; contextPercent?: number; usd?: number }

export type DeckView = 'both' | 'strip' | 'line' | 'off'

export type DeckEvent = { start: string; end?: string; title: string; where?: string; isAllDay: boolean }

export type DeckSlot = {
  kind: 'onthisday' | 'word' | 'inspiration' | 'calendar' | 'sky'
  label: string
  short: string
  title: string
  body: string
  links: { label: string; url: string }[]
  footer: string
  events?: { year: number; text: string }[]
  entry?: { word: string; part: string; meaning: string; origin: string; use: string }
  quote?: { text: string; who: string; source: string }
  agenda?: { written: string; events: DeckEvent[] }
}

declare module 'claude-code' {
  interface PluginState {
    'on-deck': {
      usage: DeckUsage | null; mode: DeckView; slots: DeckSlot[]; slotIndex: number; paneKind: string; bakeRev: number; themeNow: string
      isDeckOpen: boolean; win: string; hasOther: boolean
    }
  }
}
