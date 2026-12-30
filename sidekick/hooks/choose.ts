// Which doing the little Claude is at: what kind of work a tool is, which doings belong to an activity on a theme, and the
// pick among them. The pick is kept in $.state, and the next one follows from the one before it, so a redraw never
// rolls dice of its own: the same state gives the same picture.
import { byTheCase, inPhosphor } from './claudeboy'
import { MOODS } from './moods'
import { OWN, THEMES, ballOf, dressOf, inkOf, themeOf } from './outfits'
import { actOf, cut } from './pal'
import type { Activity, Doing, Kind } from './moods'
import type { Theme } from './outfits'
import type { Act, Pose } from './pal'
import type { SidePick } from '../types'

// ---- what a tool does, by its name alone: what it was given is never looked at
const TOOLS: Record<string, Kind> = {
  Read: 'read', Glob: 'read', Grep: 'read', LS: 'read', NotebookRead: 'read', TaskOutput: 'read', TaskList: 'read', TaskGet: 'read', Skill: 'read', ToolSearch: 'read', ListAgents: 'read',
  Write: 'write', Edit: 'write', MultiEdit: 'write', NotebookEdit: 'write', TodoWrite: 'write', TaskCreate: 'write', TaskUpdate: 'write', Artifact: 'write',
  Bash: 'run', PowerShell: 'run', Monitor: 'run', KillShell: 'run', TaskStop: 'run', Workflow: 'run',
  WebFetch: 'search', WebSearch: 'search', SearchPlugins: 'search', SearchSkills: 'search',
  Agent: 'talk', Task: 'talk', SendMessage: 'talk', AskUserQuestion: 'talk',
  EnterPlanMode: 'think', ExitPlanMode: 'think',
}
// the tools of other programs, by the words in their names; the first that fits
const WORDS: readonly (readonly [Kind, RegExp])[] = [
  ['search', /browser|chrome|playwright/i],
  ['talk', /ask_agent|send_message|slack|gmail|_reply|comment/i],
  ['paint', /image|paint|draw|chart|visuali[sz]e|canvas|render|photo|gamma/i],
  ['search', /web|fetch|context7|research|docs__search|search_docs|hf_fs/i],
  ['read', /(^|_|-)(get|read|list|search|find|query|status|show|describe|load|check)/i],
  ['write', /(^|_|-)(create|update|write|edit|append|add|set|publish|move|rename|copy|insert|store)/i],
]
export const jobOf = (tool: string): Kind => TOOLS[tool] ?? WORDS.find(([, words]) => words.test(tool))?.[0] ?? 'run'

/** What a pose is as an activity: work is told apart by its kind. While helpers run, and he only waits, he is with them. */
export const activityOf = (pose: Pose, kind: Kind, helpers = 0): Activity => {
  const is: Activity = pose === 'work' ? kind : pose

  return helpers > 0 && (is === 'think' || is === 'talk' || is === 'idle' || is === 'sleep') ? 'crew' : is
}

/** The least time between two kinds of work, so that he does not jump about. */
export const GAP_MS = 6_000
/** No tool for this long, and he is thinking. */
export const REST_MS = 6_000
/** calls: tools running now. wants: what the newest is for. restAt: when the last one ended. kindAt: when `kind` began. */
export type Notes = { calls: number; wants: Kind; restAt: number; kindAt: number }
/** The kind of work to show from now on, and in how many ms to look again (0: not before something happens). */
export const workNow = (kind: Kind, n: Notes, now: number): { kind: Kind; wait: number } => {
  // a tool that took a blink is still what he was at
  const next: Kind = n.calls > 0 || now - n.restAt < REST_MS ? n.wants : 'think'
  if (next !== kind && now - n.kindAt < GAP_MS) return { kind, wait: n.kindAt + GAP_MS - now }

  return { kind: next, wait: n.calls === 0 && next !== 'think' ? n.restAt + REST_MS - now : 0 }
}

// ---- the pick
/** About how long one doing lasts before another of the same activity takes its place. */
export const STAY_MS = 2 * 60_000
export const NO_PICK: SidePick = { key: '', id: '', at: 0, n: 0, lasts: {} }
const FIRST: Record<Pose, Activity> = { sleep: 'sleep', idle: 'idle', work: 'run', done: 'done', cheer: 'cheer', wave: 'wave' }
const doings = (of: Record<string, Doing>, activity: Activity): string[] => Object.keys(of).filter(word => of[word]?.when.includes(activity) === true)

/** The words of an activity; a theme's own stand in the list twice, so that he is at them about half the time. */
export const poolOf = (activity: Activity, theme: Theme | ''): string[] => {
  const own = theme === '' ? [] : doings(OWN[theme], activity)

  return [...own, ...own, ...(Object.keys(FIRST) as Pose[]).filter(p => FIRST[p] === activity), ...doings(MOODS, activity)]
}
export const keyOf = (activity: Activity, theme: Theme | ''): string => `${activity} ${theme}`
const dice = (text: string): number => {
  let seed = 2166136261
  for (const ch of text) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619)
  seed = Math.imul(seed ^ (seed >>> 15), 2246822507)

  return (seed ^ (seed >>> 13)) >>> 0
}
/** The pick after `was`: never what he is at now, nor what he did the last time he was at this. Only `at` depends on the time. */
export const nextPick = (was: SidePick, activity: Activity, theme: Theme | '', now: number): SidePick => {
  const pool = poolOf(activity, theme)
  const fresh = pool.filter(id => id !== was.id && id !== was.lasts[activity])
  const from = fresh.length > 0 ? fresh : pool.filter(id => id !== was.id)
  const key = keyOf(activity, theme)
  const id = from[dice(`${key} ${was.n} ${was.at}`) % Math.max(1, from.length)] ?? pool[0] ?? 'idle'

  return { key, id, at: now, n: was.n + 1, lasts: { ...was.lasts, [activity]: id } }
}
export const isOver = (p: SidePick, key: string, now: number): boolean => p.key !== key || now - p.at >= STAY_MS

// ---- the picture for a word
const SIX = Object.keys(FIRST) as Pose[]
export const ownerOf = (word: string): Theme | '' => THEMES.find(t => Object.hasOwn(OWN[t], word)) ?? ''
/** scene: the theme's, as its mod names it. A theme's own doing keeps its costume when it is shown on another. */
export type Show = { scene?: string; rain?: string; /** The Claude-Boy's light, and whether it has its metal case on. */ boy?: string; isCased?: boolean; count?: number; color?: string }
export const pictureOf = (word: string, { scene = '', rain = 'green', boy = 'green', isCased = false, count = 0, color = '#1f8fd0' }: Show = {}): Act => {
  const theme = ownerOf(word) || themeOf(scene)
  const ink = inkOf(scene, rain)
  const d = dressOf(theme, ink)
  const doing: Doing | undefined = Object.hasOwn(MOODS, word) ? (MOODS as Record<string, Doing>)[word] : theme === '' ? undefined : OWN[theme][word]
  const act: Act = doing === undefined ? actOf((SIX as string[]).includes(word) ? (word as Pose) : 'idle', count, color, d) : { hold: doing.hold, frames: cut(doing.draw({ d, count, color, ink, ball: ballOf(scene) })) }
  if (theme !== 'claudeboy') return act
  if (isCased) return { hold: act.hold, frames: byTheCase(act.frames, boy) }
  // on the instrument's glass he is all in one color; the number that wants a look is in its lamp's, a team's score in the team's
  const is = (activity: Activity): boolean => poolOf(activity, '').includes(word)

  return { hold: act.hold, frames: inPhosphor(act.frames, boy, is('wave'), is('cheer') ? color : '') }
}

/** Every word that /sidekick try takes for him, in the order in which `try all` goes through them. */
const ORDER: readonly Activity[] = ['idle', 'read', 'write', 'run', 'search', 'talk', 'crew', 'paint', 'think', 'done', 'sleep', 'wave', 'cheer']
export const PLAIN: readonly string[] = ORDER.flatMap(a => poolOf(a, ''))
export const themed = (theme: Theme): string[] => Object.keys(OWN[theme])
export const EVERY: readonly string[] = [...PLAIN, ...THEMES.flatMap(themed)]
/** What a word after `try` stands for: a doing, all of them, all of a theme's, or nothing known. */
export const wordsFor = (said: string): readonly string[] => {
  const word = said === 'claude-boy' ? 'claudeboy' : said // with its hyphen too

  return word === 'all' ? EVERY : word === 'themes' ? THEMES.flatMap(themed) : (THEMES as readonly string[]).includes(word) ? themed(word as Theme) : EVERY.includes(word) ? [word] : []
}
