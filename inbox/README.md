# Inbox (part of On Deck)

A side pane of the Gmail threads and Slack messages that need you. `/inbox` opens it; `/inbox refresh` checks now.

- Every two minutes one open session lists unread inbox threads from the last four days (promotions, social and forums left out).
- A thread that is new, or has a new reply, is read once (the newest message, quoted history cut) and sorted by Haiku:
  reply, to do, fyi, or automated, with a strict rule: on CC or a list and not named in the message means fyi.
  Your own mail is never sent to the model; starred threads always show; a failed sort shows as "unsorted" and is retried.
- **Not me** / **Needs me** teach it a sender: that sender's mail is sorted that way from then on.
- Buttons: **Ask Claude** (hands the thread to the chat, which drafts a reply as a Gmail draft, never sent),
  **Archive**, **Read**, **Hide** (until a new reply), **Open** (Gmail, in your browser; it works on macOS, Windows
  and Linux).
- A toast says when something new needs you, once across all open sessions.

## Slack (0.3.0)

- DMs to you and messages that @mention you, from the last three days; bots left out.
- One card per conversation (a DM, or a channel thread). It shows while the newest message from someone else is newer
  than your own last message there, so answering in Slack clears it at the next check.
- Sorted by the same Haiku rules (a bare "ok thanks" is fyi). Not me / Needs me work on Slack senders too.
- Slack's read marks cannot be seen from here, so a message counts as seen once you have posted anywhere in Slack 30
  minutes or more after it came in. **Clear all** hides what is left.
- Buttons: **Ask Claude** (drafts a reply with Slack's draft tool, never sent), **Done** (hides it until someone writes
  again; the connector cannot mark Slack read), **Open** (the message's Slack link).

Needs the Gmail and Slack connectors in the session. Sorted items are kept in the mod's store. Texts are planned next.

## Look (0.4.0)

Coloured pills by urgency (reply amber, to do red), an amber wash that deepens the longer an item waits, initials
avatars (one colour per sender), drawn section icons with a count badge that pulses when something arrives, a sleeping
envelope when a section is clear, and a **Compact** switch (one line per item; press it for its buttons). Borders, titles
and pills use the theme's colour names, so each of the Deck's themes repaints them. The view switches sit at the top.

## Reading view

**More** on a card opens the whole conversation inside it: the last six messages, oldest first, each in its own words
(quoted history cut, Slack reactions left out). **Less** closes it. Opening one changes nothing in Gmail or Slack.

## Shared file (1.4.0)

After each check, and whenever you hide, archive or re-sort an item, the list of what needs you is written to
`~/.claude/deck-cache/needs_me.json` on your own computer, so another app there (a desktop widget, say) can show it:
`{ items: [{ id, key, source, from, subject | channel, snippet, at, url }], counts: { email, slack, emailUnread }, updatedAt }`.
`emailUnread` is Gmail's own unread total for the inbox. At most one write per 30 seconds, with one trailing write so
the last change is kept; a temporary file is renamed into place, so a reader never sees half a file. The write is never
waited for, so it cannot slow a check or a button. A failed check leaves the file as it was. Nothing leaves the computer.

## One session checks for all (1.5.0)

Every open session used to ask Gmail and Slack by itself every two minutes, so ten open sessions asked ten times. Now one
of them checks and the others show what it found.

- The checking moves to the session you last typed in, so its toasts appear where you are. When that session closes,
  another takes over within a minute or so.
- A session whose Gmail or Slack connector fails hands the checking to one where it works.
- **Archive**, **Read**, **Hide**, **Done**, **Not me** and **Needs me** count in every session, also when a check was
  running as you pressed. **Not me** now relabels every thread kept from that sender, not only the one you pressed.
- A thread the model cannot sort is tried three times, then at every tenth check; **Refresh** tries it at once.
- **Ask Claude** quotes the sender and subject, so their words cannot pass for yours.

After updating, a session that was already open keeps the old checking until it is restarted.
