import { expect, test } from 'claude-code/testing'

import { sharedJson } from './source'

const FILE = '/home/x/.claude/deck-cache/game-feed.json'
/** Stands in for the engine: a home, files in memory, and a feed that counts how often it is asked. */
const engine = () => {
  const files = new Map<string, { text: string; mtimeMs: number }>()
  let asked = 0
  const $ = {
    env: { get: async () => '/home/x' },
    fs: {
      stat: async (path: string) => {
        const f = files.get(path)
        if (f === undefined) throw new Error('ENOENT')
        return f
      },
      read: async (path: string) => files.get(path)?.text ?? '',
      write: async (path: string, text: string) => void files.set(path, { text, mtimeMs: Date.now() }),
    },
    http: { fetch: async () => ({ status: 200, ok: true, text: JSON.stringify({ page: (asked += 1) }) }) },
  }
  return { $: $ as never, files, asked: () => asked }
}

test('the first thread asks the feed, the next ones read its answer', async () => {
  const { $, files, asked } = engine()
  for (let i = 0; i < 12; i += 1) expect(await sharedJson($, 'https://feed/1', 9000)).toEqual({ page: 1 })
  expect([asked(), ...files.keys()]).toEqual([1, FILE])
})

test('an old answer, another game or a file cut short is asked for again', async () => {
  const { $, files } = engine()
  await sharedJson($, 'https://feed/1', 9000)
  expect(await sharedJson($, 'https://feed/2', 9000)).toEqual({ page: 2 })
  files.set(FILE, { ...files.get(FILE)!, mtimeMs: Date.now() - 9500 })
  expect(await sharedJson($, 'https://feed/2', 9000)).toEqual({ page: 3 })
  files.set(FILE, { text: '{"url":"https://feed/2","pa', mtimeMs: Date.now() })
  expect(await sharedJson($, 'https://feed/2', 9000)).toEqual({ page: 4 })
})

test('a file that cannot be written changes nothing but the sharing', async () => {
  const { $ } = engine()
  ;($ as any).fs.write = async () => { throw new Error('EPERM') }
  expect(await sharedJson($, 'https://feed/1', 9000)).toEqual({ page: 1 })
})
