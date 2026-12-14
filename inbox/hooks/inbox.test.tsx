import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'inbox', component: 'Pane', requestId: 'inbox-pane', surface: 'desktop',
  props: { title: 'Inbox', isFocused: false, bodyColumns: 50, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

const URL = 'https://mail.google.com/mail/?authuser=me@example.edu#all/thread-f:1'
const ME = { displayName: 'Robin Doe', emailAddress: 'me@example.edu' }
const thread = (id: string, from: string, subject: string, body: string, to: string[], cc: string[] = []) => ({
  id, messageCount: 1, viewUrl: URL,
  messages: [{ id, sender: from, subject, snippet: body.slice(0, 80), plaintextBody: `${body}\n\nOn Mon someone wrote:\n> old quoted text`, date: '2026-12-08T10:00:00Z', toRecipients: to, ccRecipients: cc, labelIds: ['UNREAD', 'INBOX'], addressDisplayNames: [ME, { displayName: from.split('@')[0], emailAddress: from }] }],
})
const THREADS: Record<string, unknown> = {
  a: thread('a', 'dean@example.edu', 'Budget sign-off', 'Please sign the budget by Friday.', ['me@example.edu']),
  b: thread('b', 'news@example.edu', 'Campus newsletter', 'This week on campus.', ['all@example.edu']),
  c: thread('c', 'me@example.edu', 'Daily brief', 'Your brief.', ['me@example.edu']),
  d: thread('d', 'cio@example.edu', 'Vendor call', 'Team, can someone set up the vendor call?', ['ops@example.edu'], ['me@example.edu']),
  e: thread('e', 'vp@example.edu', 'Logo issue', 'Robin, could you reach out to the reps?', ['ops@example.edu'], ['me@example.edu']),
  f: thread('f', 'flaky@example.edu', 'Retry me', 'Can you look at this?', ['me@example.edu']),
}

const stubs = (on: any, calls: string[], asked: string[], failing: Set<string>, slackMd: Record<string, string> = {}, extra: (e: any) => unknown = () => undefined) => {
  const store: Record<string, unknown> = {}
  on('store.get', (_: any, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: any, e: any) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('clock.now', () => ({ value: Date.parse('2026-12-08T12:00:00Z') }))
  on('clock.after', () => ({ value: undefined }))
  on('mcp.connect', (_: any, e: any) => ({ value: { isConnected: true, server: e.server } }))
  on('model.complete', (_: any, e: any) => {
    const p = String(e.prompt)
    const who = /From: .+<(.+?)>/.exec(p)?.[1] ?? '?'
    asked.push(who)
    if (failing.has(who)) throw new Error('overloaded')
    // the model sees the newest words, not the quoted history
    if (p.includes('old quoted text')) throw new Error('quoted text reached the model')
    const text = who.startsWith('news') ? 'automated' : 'needs-action'
    return { value: { isAnswered: true, text, usage: {} } }
  })
  on('mcp.call', (_: any, e: any) => {
    calls.push(`${e.tool} ${String(e.args.threadId ?? '')}`.trim())
    const body = extra(e) ?? (e.tool === 'slack_search_public_and_private'
      ? { results: slackMd[e.args.query] ?? '' }
      : e.tool === 'search_threads'
        ? { threads: Object.keys(slackMd).length > 0 ? [] : Object.keys(THREADS).map(id => ({ id, messageCount: 1 })) }
        : e.tool === 'get_thread' ? THREADS[e.args.threadId] : {})
    return { value: { content: [{ type: 'text', text: JSON.stringify(body) }], isError: false } }
  })
  return store
}

const shown = async (ui: any, subject: string) => (await ui.find({ type: 'Text', text: subject })) !== undefined

test('the threads that need you are shared in ~/.claude/deck-cache/needs_me.json, with counts', async ($, on) => {
  const written: string[] = []
  stubs(on, [], [], new Set(), {}, (e: any) => (e.tool === 'list_labels' ? { labels: [{ labelId: 'INBOX', threadsUnread: 12 }] } : undefined))
  on('process.run', (_: any, e: any) => {
    if (String(e.argv[2]).includes('deck-cache/needs_me.json')) written.push(String(e.argv[4]))
    return { value: { exitCode: 0, stdout: '', stderr: '' } }
  })
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  // The Slack check ends first and writes; the Gmail check's change lands on the one trailing write.
  for (let i = 0; i < 40 && written.length < 2; i++) await new Promise(r => setTimeout(r, 5))
  expect(written.length).toBe(2)
  const file = JSON.parse(written[1]!)
  const subjects = file.items.map((i: any) => i.subject)
  expect(subjects.includes('Budget sign-off')).toBe(true)
  expect(subjects.includes('Campus newsletter')).toBe(false)
  expect(file.items[0].key).toBe(`${file.items[0].id}:1`)
  expect(file.items.every((i: any) => i.source === 'email' && i.snippet.length <= 120)).toBe(true)
  expect(file.counts.email).toBe(file.items.length)
  expect(file.counts.slack).toBe(0)
  expect(file.counts.emailUnread).toBe(12)
  expect(file.updatedAt).toBe('2026-12-08T12:00:00.000Z')
  await ui.unmount()
})

test('strict sorting: CC without my name is fyi, CC naming me needs me, a failed sort shows and is retried', async ($, on) => {
  const calls: string[] = []
  const asked: string[] = []
  const failing = new Set(['flaky@example.edu'])
  stubs(on, calls, asked, failing)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  expect(await shown(ui, 'Budget sign-off')).toBe(true)
  expect(await shown(ui, 'Logo issue')).toBe(true)
  expect(await shown(ui, 'Vendor call')).toBe(false)
  expect(await shown(ui, 'Campus newsletter')).toBe(false)
  expect(await shown(ui, 'Retry me')).toBe(true)
  // my own mail never goes to the model
  expect(asked.includes('me@example.edu')).toBe(false)

  failing.clear()
  const before = asked.length
  await ui.press({ key: 'refresh' })
  expect(asked.slice(before).join(',')).toBe('flaky@example.edu')
  expect(calls.filter(c => c === 'get_thread a').length).toBe(1)

  await ui.press({ key: 'arc-a' })
  expect(calls.includes('unlabel_thread a')).toBe(true)
  expect(await shown(ui, 'Budget sign-off')).toBe(false)
  await ui.unmount()
})

test('Not me remembers the sender, and Needs me brings one back', async ($, on) => {
  const store = stubs(on, [], [], new Set())
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'quiet-a' })
  expect(await shown(ui, 'Budget sign-off')).toBe(false)
  expect((store.quiet as string[]).includes('dean@example.edu')).toBe(true)

  await ui.press({ key: 'toggle' })
  await ui.press({ key: 'loud-d' })
  await ui.press({ key: 'toggle' })
  expect(await shown(ui, 'Vendor call')).toBe(true)
  expect((store.loud as string[]).includes('cio@example.edu')).toBe(true)
  await ui.unmount()
})

const hit = (n: number, channel: string, place: string, from: string, ts: string, text: string, thread?: string) => [
  `### Result ${n} of 9`,
  `Channel: ${place} (ID: ${channel})`,
  `From: ${from}`,
  `Time: 2026-12-08 10:00:00 PST`,
  `Message_ts: ${ts}`,
  `Permalink: [link](https://example.enterprise.slack.com/archives/${channel}/p${ts.replace('.', '')}${thread === undefined ? '' : `?thread_ts=${thread}&cid=${channel}`})`,
  `Text: `,
  `> ${text}`,
  '',
  '---',
  '',
].join('\n')

test('Slack: unanswered DMs and mentions show, answered ones and bots do not, Done hides', async ($, on) => {
  const asked: string[] = []
  const ME_ID = 'UME'
  const md: Record<string, string> = {
    'from:me': hit(1, 'D2', 'DM', `Robin Doe <me@example.edu> (ID: ${ME_ID})`, '1796770000.000200', 'brb'),
    'to:me': [
      hit(1, 'D1', 'DM', 'Pat Lee <pat@example.edu> (ID: UPAT)', '1796770000.000100', 'Can you join the 3pm call?'),
      hit(2, 'D2', 'DM', 'Sam Roe <sam@example.edu> (ID: USAM)', '1796770000.000150', 'Are you around?'),
      hit(3, 'D3', 'DM', 'Google Drive (ID: UBOT)  [BOT]', '1796770000.000050', 'File shared'),
    ].join('\n'),
    [`<@${ME_ID}>`]: hit(1, 'C1', '#ops', 'Kim Fox <kim@example.edu> (ID: UKIM)', '1796770000.000300', '<@UME|Robin Doe> which Zoom link do we use?', '1796769000.000100'),
  }
  const store = stubs(on, [], asked, new Set(), md)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  expect(await shown(ui, 'Can you join the 3pm call?')).toBe(true)
  expect(await shown(ui, 'Are you around?')).toBe(false)
  expect(await shown(ui, 'File shared')).toBe(false)
  expect(await shown(ui, '@Robin Doe which Zoom link do we use?')).toBe(true)
  expect(await shown(ui, '#ops · thread')).toBe(true)
  // sorted once: a second check reads the cache
  const before = asked.length
  await ui.press({ key: 'refresh' })
  expect(asked.length).toBe(before)

  await ui.press({ key: 'mute-slack:D1' })
  expect(await shown(ui, 'Can you join the 3pm call?')).toBe(false)
  expect((store.muted as string[]).includes('slack:D1:1')).toBe(true)
  await ui.unmount()
})

test('Compact: one line per item, its buttons only once pressed', async ($, on) => {
  stubs(on, [], [], new Set())
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  expect((await ui.find({ type: 'Button', key: 'ask-a' })) !== undefined).toBe(true)
  await ui.press({ key: 'compact' })
  expect((await ui.find({ type: 'Button', key: 'ask-a' })) === undefined).toBe(true)
  await ui.press({ key: 'row-a' })
  expect((await ui.find({ type: 'Button', key: 'ask-a' })) !== undefined).toBe(true)
  await ui.unmount()
})

test('Slack: read means seen, once I have posted later; Clear all hides the rest', async ($, on) => {
  const md: Record<string, string> = {
    // I posted in another channel an hour after Pat's first message, and before Pat's second
    'from:me': hit(1, 'C9', '#elsewhere', 'Robin Doe <me@example.edu> (ID: UME)', '1796773600.000100', 'morning all'),
    'to:me': [
      hit(1, 'D1', 'DM', 'Pat Lee <pat@example.edu> (ID: UPAT)', '1796770000.000100', 'Old question I already read'),
      hit(2, 'D2', 'DM', 'Sam Roe <sam@example.edu> (ID: USAM)', '1796773700.000100', 'Fresh question for you'),
    ].join('\n'),
  }
  stubs(on, [], [], new Set(), md)
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  expect(await shown(ui, 'Old question I already read')).toBe(false)
  expect(await shown(ui, 'Fresh question for you')).toBe(true)
  await ui.press({ key: 'slack-clear' })
  expect(await shown(ui, 'Fresh question for you')).toBe(false)
  await ui.press({ key: 'refresh' })
  expect(await shown(ui, 'Fresh question for you')).toBe(false)
  await ui.unmount()
})

test('More opens the whole conversation in the card, own words only; Less closes it', async ($, on) => {
  const calls: string[] = []
  stubs(on, calls, [], new Set())
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'more-a' })
  expect(await shown(ui, 'Please sign the budget by Friday.')).toBe(true)
  expect(await shown(ui, '> old quoted text')).toBe(false)
  expect(calls.filter(c => c === 'get_thread a').length).toBe(2)
  // nothing in Gmail changed
  expect(calls.some(c => c.startsWith('unlabel_thread'))).toBe(false)
  await ui.press({ key: 'more-a' })
  expect(((await ui.find({ type: 'Button', key: 'more-a' })) as any)?.props?.label).toBe('More')
  await ui.unmount()
})

const THREAD_MD = [
  '=== THREAD PARENT MESSAGE ===', 'From: Lee Park <lee@example.edu> (ULEE)', 'Time: x', 'Message TS: 1796769000.000100', '> Meeting moved to Zoom', '> Reactions: +1 (3)', '',
  '=== THREAD REPLIES (1 total) ===', '', '--- Reply 1 of 1 ---', 'From: Kim Fox <kim@example.edu> (UKIM)', 'Time: y', 'Message TS: 1796770000.000300', '> which Zoom link?', '',
].join('\n')

test('More on a Slack thread reads the thread, oldest first', async ($, on) => {
  const md: Record<string, string> = {
    'from:me': '',
    'to:me': '',
    '<@UME>': hit(1, 'C1', '#ops', 'Kim Fox <kim@example.edu> (ID: UKIM)', '1796770000.000300', 'which Zoom link?', '1796769000.000100'),
  }
  const store = stubs(on, [], [], new Set(), md, (e: any) => (e.tool === 'slack_read_thread' ? { messages: THREAD_MD } : undefined))
  store.slackMe = 'UME'
  const ui = await $.ui.mount(PANE)
  await ui.press({ key: 'refresh' })
  await ui.press({ key: 'more-slack:C1:1796769000.000100' })
  expect(await shown(ui, 'Meeting moved to Zoom')).toBe(true)
  expect(await shown(ui, 'Reactions: +1 (3)')).toBe(false)
  await ui.unmount()
})
