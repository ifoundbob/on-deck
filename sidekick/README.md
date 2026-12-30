# Sidekick

A little Claude to the right of the message box. He works while a turn runs, is glad when it is done, waves when a message comes in, cheers when your team scores, and naps after five quiet minutes. Click him and he hops. Desktop app only. He asks no model anything.

```
/plugin marketplace add ifoundbob/on-deck
/plugin install sidekick@on-deck
```

## What he does
For each of these he has a few doings, and one is picked each time. The word is the one for `/sidekick try`.

| When | Doings |
|---|---|
| Nothing to do | `idle` looks around, `juggle`, `coffee`, `plant` waters a flower, `balloon` lifts him a little, `hum` |
| Reads files | `read` a big book, `magnify` |
| Writes or edits | `write` with a big pencil, `type` on a typewriter |
| Runs a command | `work` at the laptop, `treadmill` |
| On the web | `surf`, `globe` |
| Talks to an agent, or asks something | `team` with two small ones, `megaphone` |
| Helpers run, and he only waits | `crew` he conducts them, `tower` they stand on each other: one small figure for each helper, three at most |
| Makes a picture | `paint`, `photo` |
| Thinks (no tool for 6 seconds) | `think`, `bulb`, `cube` |
| A turn is done | `done` confetti, `trophy`, `dance`, `fireworks`, `finish` flag |
| Asleep | `sleep`, `bed`, `sheep`, `hammock`, `snore` bubble |
| A message came | `wave`, `bell`, `letter`, `picket`: all with the number that waits |
| Your team scored | `cheer`, `banner` |

## Dressed for the theme
On seven of the Deck's themes he wears a costume in everything above, and has doings of his own there. They turn up about half the time.

| Theme | Wears | Doings of its own |
|---|---|---|
| Vegas | dealer's visor, bow tie | `cards`, `slot`, `crooner`, `jackpot` |
| Stadium | coach's cap, headset | `whistle`, `finger`, `catch` (with the ball of the ground that is up), `cooler` |
| Code Rain | shades, long coat, in the rain's color | `code`, `dodge`, `pills`, `fly` |
| Frozen Lake | wool hat, scarf | `fishing`, `skate`, `snowman`, `snowball` |
| Googie Signs | carhop's cap, bow tie | `carhop`, `milkshake`, `saucer`, `jetpack` |
| Reef Tank | white diving suit, clear dome | `bubbles`, `treasure`, `swim`, `school` |
| Claude-Boy | goggles, wrist instrument, all in the light you picked; in his own colors by the metal case | `wrist`, `meter`, `robot`, `flare`, `camp` |

## What he takes from the other plugins
Everything works without them; each adds something.

- **on-deck** or **on-deck-band**: the theme, for the costume.
- **inbox**: the messages that need a reply or something done. He waves for three minutes when a new one comes, and holds up how many wait.
- **stadium**: your teams, as you added them there (`/stadium add nfl SF`). He cheers in the team's color for 40 seconds when one scores. No rugby: the feed has no page for a rugby team.

## The score card (off until asked for)
`/sidekick score on` puts a card over him: a game of one of your teams that is on, else one that ended in the last two hours, else one that starts within twelve. Nothing when there is none, and not the game Stadium already shows. The scores come from ESPN's public feed, asked every 40 seconds while a game is on and once for all open threads together.

A side narrower than 13 columns has no card; under about 10 he goes too.

## Command
`/sidekick on | off` for him (off hides the card too), `/sidekick score on | off`. `/sidekick try` with a word from the tables above, or `game`, shows a sample for 45 seconds. `/sidekick try vegas` (or `stadium`, `rain`, `frozen`, `googie`, `reef`, `claudeboy`) goes through that theme's own, `try themes` through all seven, `try all` through everything, 4 seconds each; `/sidekick try stop` ends it.

## What it looks at
A `tool.call` hook reads the name of the tool in use, on the main thread only, and keeps one word for what kind of work it is. What the tool was given is never looked at, and the call goes on first, as it came.

## Files
`hooks/register.tsx` puts it on screen. `hooks/choose.ts` picks what he does: the pick is kept in `$.state` and the next one follows from it, so the same state always gives the same picture. `hooks/pal.ts` has his body and his first six poses, `hooks/moods.ts` the rest of what he does everywhere, `hooks/outfits.ts` the costumes and doings of the seven themes (`hooks/claudeboy.ts` has the Claude-Boy's). `hooks/scores.ts` reads the scores, `hooks/cards.ts` lays out the card, `hooks/blocks.ts` has the shared pieces, and `hooks/flip.tsx` turns the frames.

To add a doing, put it in `MOODS` in `moods.ts` (or in a theme in `outfits.ts`): the activities it is for, how many beats of 240 ms a frame stays (two at least), and up to six frames of rectangles on the grid of 28 by 23. Its word works in `/sidekick try` by itself, and the tests check that it stays inside the picture.
