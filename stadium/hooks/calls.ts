// What the referee says in hockey, basketball, soccer and rugby. Football's are saysOf in gameband.ts, the bubble itself is
// speak in bandkit.ts. Every call comes from what the feed told of the play; '' is a referee who keeps quiet.
import type { HoopStep, PitchStep, RinkStep, RugbyStep } from '../types'

export type Call = { words: string; paper?: string; ink?: string }
const FLAG = '#ffe07a' // the yellow of football's flag: somebody did something wrong
const OUT = { paper: '#ffd0c8', ink: '#a3160c' } // sent off
const COUNT: Record<number, string> = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 10: 'Ten' }

// ---- hockey ----
/** Between two plays of the feed: why the whistle went. null: nothing to say, the last call stands; '': the puck is dropped again. */
export function rinkWhistle(text: string, kind: RinkStep['kind']): string | null {
  if (kind === 'face') return ''
  if (kind !== 'other') return null
  return /^start of/i.test(text) ? 'Drop the puck!' : /^icing/i.test(text) ? 'Icing!' : /^off-?side/i.test(text) ? 'Offside!' : /hand pass/i.test(text) ? 'Hand pass!' : /high stick/i.test(text) ? 'High stick!'
    : /video review/i.test(text) ? 'Let’s look again!' : /tv timeout/i.test(text) ? 'TV timeout!' : /timeout/i.test(text) ? 'Timeout!' : /in crowd/i.test(text) ? 'Souvenir!'
      : /netting|benches/i.test(text) ? 'Out of play!' : /net dislodged/i.test(text) ? 'The net’s off!' : null
}
export function rinkSays(s: RinkStep, isThird = false): Call {
  if (s.kind === 'goal') return { words: s.isShootout ? 'It’s in!' : isThird ? 'Hat trick!' : /empty net/i.test(s.text) ? 'Empty net!' : s.isPower ? 'Power-play goal!' : s.isShort ? 'Short-handed goal!' : 'Good goal!' }
  if (s.kind === 'save') return { words: 'Saved!' }
  if (s.kind === 'miss') return { words: /hit (left|right) post/i.test(s.text) ? 'Off the post!' : /off crossbar/i.test(s.text) ? 'Off the bar!' : /above crossbar/i.test(s.text) ? 'Over the top!' : /wide/i.test(s.text) ? 'Wide!' : 'No goal!' }
  if (s.kind === 'block') return { words: 'Blocked!' }
  if (s.kind === 'hit') return { words: 'Boom!' }
  if (s.kind === 'take') return { words: 'Stolen!' }
  // as a referee says it over the loudspeaker: "Two minutes, tripping!"
  if (s.kind === 'penalty') {
    const why = /too many/i.test(s.type) ? 'too many men' : /^[a-z' -]+$/i.test(s.type) ? s.type.toLowerCase() : ''
    return { words: `${COUNT[s.minutes] ?? s.minutes} minutes${why === '' ? '' : `, ${why}`}!`, paper: FLAG }
  }
  return { words: s.kind === 'end' ? 'That’s the period!' : '' }
}

// ---- basketball ----
export function courtWhistle(type: string): string | null {
  if (/challenge|review/i.test(type)) return /overturned/i.test(type) ? 'Overturned!' : /stands/i.test(type) ? 'The call stands!' : /challenge/i.test(type) ? 'Challenge!' : 'Let’s look again!'
  return /kicked ball/i.test(type) ? 'Kicked ball!' : /delay/i.test(type) ? 'Delay of game!' : /^jump ?ball/i.test(type) ? 'Jump ball!' : /^travel/i.test(type) ? 'Traveling!' : /charge/i.test(type) ? 'Charge!' : null
}
/** isAndOne: the foul came with a basket that counted. */
export function courtSays(s: HoopStep, isAndOne = false): Call {
  if (s.kind === 'shot' && s.isMade) {
    const far = s.at === null ? 0 : Math.hypot(s.at.x - 25, s.at.y)
    const isLast = /^0?0:00|^0\.0$/.test(s.clock)
    return { words: `+${s.points}${isLast ? ', at the buzzer!' : s.isDunk ? (/alley/i.test(s.type) ? ', alley-oop!' : ', slam!') : s.isThree ? (far >= 29 ? ', from way out!' : '!') : /tip/i.test(s.type) ? ', tipped in!' : ''}` }
  }
  if (s.kind === 'shot') return { words: /\bblocks\b/i.test(s.text) ? 'Blocked!' : s.isDunk ? 'Off the rim!' : 'No good!' }
  if (s.kind === 'free') return { words: s.isMade ? '+1' : 'No good!' }
  if (s.kind === 'foul') {
    const kind = /technical/i.test(s.type) ? 'Technical foul!' : /flagrant/i.test(s.type) ? 'Flagrant foul!' : /clear path/i.test(s.type) ? 'Clear path foul!' : /offensive|charge/i.test(s.type) ? 'Offensive foul!' : /loose/i.test(s.type) ? 'Loose ball foul!' : isAndOne ? 'And one!' : /shooting/i.test(s.type) ? 'Shooting foul!' : 'Foul!'
    return { words: kind, paper: FLAG }
  }
  if (s.kind === 'turnover') {
    const all = `${s.type} ${s.text}`
    return { words: /shot clock/i.test(all) ? 'Shot clock!' : /travel/i.test(all) ? 'Traveling!' : /(3|three).second/i.test(all) ? 'Three seconds!' : /(5|five).second/i.test(all) ? 'Five seconds!' : /(8|eight).second/i.test(all) ? 'Eight seconds!' : /double dribble/i.test(all) ? 'Double dribble!' : /back ?court/i.test(all) ? 'Backcourt!' : /offensive foul/i.test(all) ? 'Offensive foul!' : /out of bounds/i.test(all) ? 'Out of bounds!' : /steal/i.test(all) ? 'Stolen!' : 'Turnover!' }
  }
  return { words: s.kind === 'timeout' ? (/tv/i.test(s.type) ? 'TV timeout!' : 'Timeout!') : s.kind === 'end' ? 'That’s time!' : '' }
}

// ---- soccer ----
export const pitchWhistle = (type: string, text: string): string | null =>
  /^start delay/i.test(type) || /^delay in match/i.test(text) ? (/injury/i.test(text) ? 'Physio, please!' : 'Hold on!') : /^end delay/i.test(type) || /^delay over/i.test(text) ? 'Play on!' : null
export function pitchSays(s: PitchStep): Call {
  const all = `${s.type} ${s.text}`
  if (s.kind === 'goal') return { words: s.isShootout ? 'It’s in!' : s.isOwn ? 'Own goal!' : s.isPenalty ? 'Goal, from the spot!' : /header/i.test(all) ? 'Goal! What a header!' : /volley/i.test(s.type) ? 'Goal! What a volley!' : /free.?kick/i.test(s.type) ? 'Goal, from the free kick!' : 'Goal!' }
  if (s.kind === 'save') return { words: s.isPenalty ? 'Penalty saved!' : 'Saved!' }
  if (s.kind === 'miss') return { words: /too high/i.test(s.text) ? 'Over the bar!' : /is close|just/i.test(s.text) ? 'So close!' : 'Wide!' }
  if (s.kind === 'block') return { words: 'Blocked!' }
  if (s.kind === 'post') return { words: /\bbar\b/i.test(s.text) ? 'Off the bar!' : 'Off the post!' }
  if (s.kind === 'corner') return { words: 'Corner!' }
  if (s.kind === 'offside') return { words: 'Offside!', paper: FLAG }
  if (s.kind === 'foul') return { words: /handball/i.test(all) ? 'Handball!' : 'Free kick!', paper: FLAG }
  if (s.kind === 'card') return s.isRed ? { words: /second yellow/i.test(all) ? 'Second yellow! Off you go!' : 'Red card! Off you go!', ...OUT } : { words: 'Yellow card!', paper: FLAG }
  if (s.kind === 'sub') return { words: 'All change!' }
  if (s.kind === 'note') {
    const added = /(\d+) minutes? of added time/i.exec(s.text)?.[1]
    if (added !== undefined) return { words: `+${added} ${added === '1' ? 'minute' : 'minutes'}!` }
    if (/no goal|cancelled|overturned/i.test(all)) return { words: 'No goal!', ...OUT }
    if (/VAR/i.test(all)) return { words: 'Let’s look again!' }
    return { words: /shootout begins/i.test(s.text) ? 'Penalties!' : /half begins/i.test(s.text) ? (/second/i.test(s.text) ? 'Second half!' : 'Off we go!') : '' }
  }
  return { words: '' }
}

// ---- rugby ----
/** at half-time, over the little Claudes' scrum */
export const SCRUM = ['Crouch!', 'Bind!', 'Set!'] as const
export function rugbySays(s: RugbyStep): Call {
  switch (s.kind) {
    case 'try': return { words: 'Try! +5' }
    case 'conversion': return { words: 'It’s good! +2' }
    case 'penalty': return { words: 'It’s good! +3' }
    case 'drop': return { words: 'Drop goal! +3' }
    case 'missed': return { words: 'No good!' }
    case 'yellow': return { words: 'Ten minutes!', paper: FLAG }
    case 'red': return { words: 'Red card! Off you go!', ...OUT }
    case 'sub': return { words: 'All change!' }
    default: return { words: '' }
  }
}
