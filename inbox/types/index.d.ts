// One unread inbox thread, as the inbox mod last read it.
export type InboxItem = {
  id: string
  // Messages in the thread when it was sorted; a new reply sorts it again.
  count: number
  from: string
  fromEmail: string
  subject: string
  snippet: string
  // ISO time of the newest message.
  date: string
  url: string
  // How you are addressed on the newest message.
  addressed: 'to' | 'cc' | 'other'
  label: InboxLabel
  isStarred: boolean
  // Where it came from; Gmail when absent (items stored before Slack).
  source?: 'gmail' | 'slack'
  // Slack only: the conversation (a DM, or a channel thread) and its root message.
  channelId?: string
  threadTs?: string
  // Slack only: the newest unanswered message.
  ts?: string
}

// One message of a conversation, for the reading view.
export type InboxMessage = { from: string; date: string; text: string }

// The conversation open in the reading view: loading, its messages, or why it could not be read.
export type InboxReading = { id: string; isLoading: boolean; messages: InboxMessage[]; error?: string }

export type InboxLabel = 'needs-reply' | 'needs-action' | 'fyi' | 'automated' | 'unsorted'

export type InboxStatus = { checkedAt: number; isChecking: boolean; error?: string; hidden: number }

declare module 'claude-code' {
  interface PluginState {
    inbox: { items: InboxItem[]; status: InboxStatus; slackStatus: InboxStatus; showAll: boolean; busy: string[]; compact: boolean; openCard: string; reading: InboxReading | null }
  }
}
