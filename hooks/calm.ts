// The Deck's pictures on one slow beat. A picture with one smooth fade in it is drawn again, all of it, 60 times a second,
// and a theme's frame is as tall as the pane, so that alone can keep the graphics chip busy. Here every movement of a picture
// is put on the same beat: 15 times a second for what travels, 7.5 for a fade or a slow drift. Its lengths, stops and delays
// are moved to the nearest beat, so all its parts change in the same frame. The look stays.
const BEAT = 1 / 15
const SLOW = 2 // beats
const PATIENT = 8 // px a second: slower than this, a drift needs no more frames than a fade

type Stop = { at: number; css: string; ease: string | undefined }
type Use = { seconds: number; ease: string }
const trim = (n: number, digits = 4): string => String(Number(n.toFixed(digits)))
const secondsOf = (text: string): number => parseFloat(text) * (/ms$/.test(text) ? 0.001 : 1)
const onBeat = (s: number, beats = 1): number => Math.round(s / (BEAT * beats)) * BEAT * beats
/** Splits at the commas that are not inside brackets. */
const parts = (text: string): string[] => text.split(/,(?![^(]*\))/)
const TIME = /^-?[\d.]+m?s$/
const EASE = /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|steps\(.*\)|cubic-bezier\(.*\))$/

const CURVES: Record<string, readonly [number, number, number, number]> = { ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] }
/** How far an eased movement is at `x` of its way. */
const eased = (ease: string, x: number): number => {
  const own = /^cubic-bezier\(([^)]+)\)$/.exec(ease)?.[1]?.split(',').map(Number)
  const [ax, ay, bx, by] = own?.length === 4 ? (own as [number, number, number, number]) : (CURVES[ease] ?? [0, 0, 1, 1])
  const on = (a: number, b: number, t: number): number => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  let [low, high] = [0, 1]
  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2
    if (on(ax, bx, mid) < x) low = mid
    else high = mid
  }
  return on(ay, by, low)
}
const NUMBER = /(-?(?:\d+\.?\d*|\.\d+))(px|%|deg)?/g
/** The style between two stops, number by number; undefined where they are not written alike. */
const between = (a: string, b: string, t: number): string | undefined => {
  if (/#|url\(|rgb|var\(/.test(a + b) || a.replace(NUMBER, '~') !== b.replace(NUMBER, '~')) return undefined
  const to = [...b.matchAll(NUMBER)]
  let i = 0
  return a.replace(NUMBER, (_, n: string, unit = '') => {
    const end = to[i++]
    return `${trim(Number(n) + (Number(end?.[1] ?? n) - Number(n)) * t)}${unit || (end?.[2] ?? '')}`
  })
}
/** How fast the quickest number goes from one stop to the next, a second. Fades and growing count as still. */
const speed = (a: string | undefined, b: string | undefined, seconds: number): number => {
  const moves = (css = ''): number[] => [...css.matchAll(/(?:translate[XY]?|rotate|skew[XY]?)\(([^)]*)\)|offset-distance:([^;]+)/g)].flatMap(m => (m[1] ?? `${parseFloat(m[2] ?? '0') * 6}`).split(',').map(parseFloat))
  const [from, to] = [moves(a), moves(b)]
  return Math.max(0, ...Array.from({ length: Math.max(from.length, to.length) }, (_, i) => Math.abs((to[i] ?? 0) - (from[i] ?? 0)))) / Math.max(seconds, 0.01)
}
const isJump = (ease: string): boolean => /^step-|^steps\(1[,)]/.test(ease)
/** The beats between two frames of a stretch: its own steps' length if it has steps, else by how fast it goes. */
const stride = (ease: string, beats: number, quick: number): number => {
  const steps = /^steps\((\d+)/.exec(ease)?.[1]
  if (steps !== undefined) return Math.max(1, Math.round(beats / Number(steps)))
  return quick > PATIENT ? 1 : SLOW
}
const stepsOf = (beats: number, each: number): string => `steps(${Math.max(1, Math.round(beats / each))})`

const stopsOf = (body: string): Stop[] =>
  [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .flatMap(([, where = '', css = '']) => {
      const ease = /animation-timing-function:([^;]+)/.exec(css)?.[1]
      const rest = css.replace(/animation-timing-function:[^;]+;?/, '').replace(/;$/, '')
      return where.split(',').map(one => ({ at: one.trim() === 'from' ? 0 : one.trim() === 'to' ? 1 : parseFloat(one) / 100, css: rest, ease }))
    })
    .sort((a, b) => a.at - b.at)

/** Every stop with every property: one left out at a stop is worked out from its neighbours, as the browser does. */
const filled = (stops: Stop[], ease: string): Stop[] => {
  const read = stops.map(stop => new Map(stop.css.split(/;(?![^(]*\))/).filter(Boolean).map(one => [one.slice(0, one.indexOf(':')).trim(), one.slice(one.indexOf(':') + 1).trim()] as const)))
  const names = [...new Set(read.flatMap(one => [...one.keys()]))]
  const at = (name: string, i: number): string | undefined => {
    const own = read[i]?.get(name)
    if (own !== undefined) return own
    const from = read.findLastIndex((one, j) => j < i && one.has(name))
    const to = read.findIndex((one, j) => j > i && one.has(name))
    const [a, b, now] = [stops[from], stops[to], stops[i]]
    if (a === undefined || b === undefined || now === undefined) return undefined
    const [was, will] = [read[from]?.get(name) ?? '', read[to]?.get(name) ?? '']
    return between(was, will, eased(a.ease ?? ease, (now.at - a.at) / Math.max(b.at - a.at, 0.0001))) ?? was
  }
  return stops.map((stop, i) => ({ ...stop, css: names.flatMap(name => { const value = at(name, i); return value === undefined ? [] : [`${name}:${value}`] }).join(';') }))
}
/** A movement's length in beats: an even number, so fades and drifts of any length change in the same frames. */
const lengthOf = (seconds: number): number => (seconds < 0.5 ? Math.max(1, Math.round(seconds / BEAT)) : SLOW * Math.round(seconds / BEAT / SLOW))
/** The beat of each stop: an even one, unless that would put two stops on one spot. */
const beatsOf = (stops: Stop[], whole: number): number[] => {
  const even = stops.map(stop => Math.min(whole, SLOW * Math.round((stop.at * whole) / SLOW)))
  return even.map((beat, i) => ((i > 0 && beat === even[i - 1] && stops[i]?.at !== stops[i - 1]?.at) || (beat === even[i + 1] && stops[i]?.at !== stops[i + 1]?.at) ? Math.round((stops[i]?.at ?? 0) * whole) : beat))
}

/** One movement's stops on the beat; an eased stretch becomes a few even ones, so it still speeds up and slows down. */
const calmStops = (stops: Stop[], use: Use): string => {
  const whole = lengthOf(use.seconds)
  const spots = beatsOf(stops, whole)
  const out: string[] = []
  const put = (beat: number, css: string, ease?: string): void => void out.push(`${trim((beat / whole) * 100)}%{${css}${ease === undefined ? '' : `;animation-timing-function:${ease}`}}`)
  stops.forEach((stop, i) => {
    const next = stops[i + 1]
    const from = spots[i] ?? 0
    if (next === undefined) return put(from, stop.css, stop.at < 1 ? (isJump(stop.ease ?? use.ease) ? 'steps(1)' : stepsOf(whole - from, stride(stop.ease ?? use.ease, whole - from, speed(stop.css, stops[0]?.at === 0 ? stops[0].css : undefined, (whole - from) * BEAT)))) : undefined)
    const beats = (spots[i + 1] ?? whole) - from
    if (beats <= 0) return stop.at === next.at ? put(from, stop.css, 'steps(1)') : undefined
    const ease = stop.ease ?? use.ease
    if (stop.css === next.css || isJump(ease)) return put(from, stop.css, 'steps(1)')
    const each = stride(ease, beats, speed(stop.css, next.css, beats * BEAT))
    const legs = ease === 'linear' || ease.startsWith('steps') ? 1 : Math.min(stops.length > 4 ? 3 : 6, Math.floor(beats / each))
    if (legs < 2 || between(stop.css, next.css, 0.5) === undefined) return put(from, stop.css, stepsOf(beats, each))
    const marks = Array.from({ length: legs + 1 }, (_, leg) => Math.round(((leg / legs) * beats) / each) * each)
    marks.slice(0, -1).forEach((mark, leg) => {
      const end = leg === legs - 1 ? beats : (marks[leg + 1] ?? beats)
      if (end > mark) put(from + mark, mark === 0 ? stop.css : (between(stop.css, next.css, eased(ease, mark / beats)) ?? stop.css), stepsOf(end - mark, each))
    })
  })
  return out.join('')
}

/** `animation-name:x;animation-timing-function:y;…` in one, the way the rest is written. */
const joined = (svg: string): string =>
  svg.replace(/animation-name:([\w-]+);animation-timing-function:([^;}]+);animation-iteration-count:(\w+)(;animation-direction:([\w-]+))?/g, (_, name: string, ease: string, times: string, _all?: string, way?: string) => `animation:${name} ${ease} ${times}${way === undefined ? '' : ` ${way}`}`)
const MOST = 24 // the most lengths of their own a picture's parts may have; the rest take the nearest one there is
const APART = 6 // beats between two such lengths

const redraw = (source: string): string => {
  const svg = joined(source)
  const uses = new Map<string, Use>()
  const frames = new Map([...svg.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(m => [m[1] ?? '', stopsOf(m[2] ?? '')]))
  const wholeOf = (s: number): number => lengthOf(s) * BEAT
  const lengths = [...svg.matchAll(/animation-duration:([\d.]+m?s)/g)].map(m => secondsOf(m[1] ?? '0'))
  // 1. each `animation:` with its times on the beat, and steps where it had a smooth run
  let text = svg.replace(/animation:([^;}"]+)/g, (all, value: string) => {
    const list = parts(value).map(one => {
      const words = one.trim().split(/ (?![^(]*\))/)
      const name = words.find(word => frames.has(word))
      if (name === undefined) return one
      const times = words.filter(word => TIME.test(word))
      const seconds = wholeOf(times[0] === undefined ? (lengths[0] ?? 10) : secondsOf(times[0]))
      const ease = words.find(word => EASE.test(word)) ?? 'ease'
      const stops = filled(frames.get(name) ?? [], ease)
      frames.set(name, stops)
      if (!uses.has(name)) uses.set(name, { seconds, ease })
      const first = stops[0]
      const isLate = first !== undefined && first.at > 0
      const run = isLate ? first.at : 1
      const beats = isLate ? (beatsOf(stops, lengthOf(seconds))[0] ?? 1) : lengthOf(seconds)
      const own = isJump(ease) ? 'steps(1)' : stepsOf(beats, stride(ease, beats, first?.at === 0 ? speed(first.css, stops[1]?.css, seconds * ((stops[1]?.at ?? 1) - first.at)) : speed(undefined, first?.css, seconds * run)))
      let nth = 0
      const said = words.map(word => (TIME.test(word) ? `${trim(nth++ === 0 ? seconds : onBeat(secondsOf(word), SLOW))}s` : EASE.test(word) ? own : word))
      return (words.some(word => EASE.test(word)) ? said : [...said, own]).join(' ')
    })
    return list.length === 0 ? all : `animation:${list.join(',')}`
  })
  // 2. lengths and delays written apart. A shape with a length of its own gets the beat for that length: its own steps
  // if it runs straight from one end to the other, else its own copy of the stops.
  const isPlain = (name: string): boolean => {
    const [use, stops] = [uses.get(name), frames.get(name) ?? []]
    return use !== undefined && stops.length <= 2 && stops.every(stop => (stop.at === 0 || stop.at === 1) && stop.ease === undefined) && (use.ease === 'linear' || use.ease.startsWith('step'))
  }
  const wears = new Map([...svg.matchAll(/\.([\w-]+)\{[^{}]*?animation:([^;}]+)/g)].map(m => [m[1] ?? '', parts(m[2] ?? '').flatMap(one => one.trim().split(' ').filter(word => frames.has(word)))]))
  const extra = new Map<string, string>()
  text = text
    .replace(/animation-delay:(-?[\d.]+m?s)/g, (_, s: string) => `animation-delay:${trim(onBeat(secondsOf(s), SLOW))}s`)
    .replace(/<\w+ [^>]*animation-duration:[^>]*>/g, tag => {
      const worn = (/class="([^"]*)"/.exec(tag)?.[1] ?? '').split(' ').flatMap(one => wears.get(one) ?? [])
      const name = worn.length === 1 ? worn[0] : undefined
      return tag.replace(/animation-duration:([\d.]+m?s)/, (_, s: string) => {
        const use = name === undefined ? undefined : uses.get(name)
        let beats = lengthOf(secondsOf(s))
        if (name === undefined || use === undefined || isPlain(name)) return `animation-duration:${trim(beats * BEAT)}s;animation-timing-function:${use !== undefined && isJump(use.ease) ? 'steps(1)' : `steps(${beats})`}`
        if (beats > 30) beats = APART * Math.round(beats / APART)
        const there = [...extra.keys()].filter(one => one.startsWith(`${name}-`)).map(one => Number(one.slice(name.length + 1)))
        if (extra.size >= MOST && !there.includes(beats)) beats = there.sort((a, b) => Math.abs(a - beats) - Math.abs(b - beats))[0] ?? lengthOf(use.seconds)
        const own = `${name}-${beats}`
        extra.set(own, `@keyframes ${own}{${calmStops(frames.get(name) ?? [], { ...use, seconds: beats * BEAT })}}`)
        return `animation-duration:${trim(beats * BEAT)}s;animation-name:${own}`
      })
    })
  // 3. the stops themselves. A plain from-to run needs none of its own: the steps above are its beat.
  const out = text.replace(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g, (all, name: string) => {
    const [use, stops] = [uses.get(name), frames.get(name) ?? []]
    return use === undefined || stops.length === 0 || isPlain(name) ? all : `@keyframes ${name}{${calmStops(stops, use)}}`
  })
  return extra.size === 0 ? out : out.replace('</style>', `${[...extra.values()].join('')}</style>`)
}

const kept = new Map<string, string>()
/** A picture on the beat; one that does not move, or cannot be read, comes back as it is. The last 60 are kept. */
export const calm = (svg: string): string => {
  if (!svg.includes('@keyframes')) return svg
  const had = kept.get(svg)
  if (had !== undefined) return had
  let out = svg
  try {
    out = redraw(svg)
  } catch {
    out = svg
  }
  if (kept.size >= 60) kept.delete(kept.keys().next().value ?? '')
  kept.set(svg, out)

  return out
}
