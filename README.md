# The Deck

A mod for the Claude desktop app. It adds a usage gauge above the prompt, a side pane of daily pages, and fifteen themes. A second plugin, the Band, adds a strip above the message box that matches the theme. A third, Stadium, puts a live game behind the chat, and a fourth, Sidekick, puts a little Claude beside the message box.

![Googie Signs](screenshots/googie.jpg)

## What you get

- **On Deck button and gauge:** the button opens the Deck. The gauge shows how much of your weekly limit is left, and whether you're on pace for the week.
- **Calendar:** your next two weeks, from the Google Calendar connected to Claude, with what is next on the board of a little diner.
- **On This Day:** events from history, from Wikipedia. A time machine is set to one of them; the grave ones get no jokes.
- **Word of the Day** and **Inspiration:** a new one each day, on a billboard and on a stage. **Next act** brings another quotation.
- **Sky:** tonight's moon, sunrise and sunset, and the weather for your city or ZIP code: now, the next hours and the coming days, in Fahrenheit in the United States and Celsius elsewhere. For places in the United States it also shows the National Weather Service's warnings. Type the place in the box on the Sky page.
- **Themes:** pictures of the fifteen themes. Click one, or its name, to put it on. **⚙️ Settings** opens the settings of the theme that is on (its hour, colour, weather and so on) as links. At the bottom, set your place for Sky and **Check for updates**. For more, see Anthropic's [Theme Examples](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/theme-examples).
- **DECKAMP:** a theme that turns the Deck into an old-school music player for Apple Music or Spotify. Behind the chat, slow ribbons of light drift with the song playing, at its tempo (its BPM in Music, where the song has one), and all but stand still while it is paused. A crew of little Claudes plays on top of the player, the list shows the song that is on and the ones that come next (**PL** folds it away), and the pages below are staged in a music club. Four looks (Classic, Chrome Sunset, Glacier and Ember) recolour the ribbons, the app and the Band. A win sets off fireworks over the ribbons. The player itself is Mac only: it drives the Music or Spotify app on a Mac. On Windows and Linux the theme, its looks and the backdrop still go on, but the player's buttons do nothing and the ribbons have no song to follow.
- **DECKAMP in your own Winamp skins:** put classic Winamp skins (`.wsz` files) in `~/Music/Winamp Skins`, and the **SKIN** box under the player turns through them with its ◀ and ▶. The player, its equalizer and its list wear the skin, and the ribbons, the app and the Band take its colours. No skin comes with the plugin: they belong to the people who made them. Reading one needs [Node](https://nodejs.org) on the Mac. Skins for Winamp 3 and later (`.wal`) are another kind and don't work.
- **Code Rain:** code falling down a black screen. Each column carries drops of half-width katakana and digits, white-hot at the front and fading behind, changing as they fall. Pick a colour (green, red, cyan, amber, violet or pink) a pace (calm, steady or urgent) and a column width (thin, narrow, medium or wide). Tap to send a ripple through the code. Its fireworks are made of code. The Deck's pane gets a terminal header that plays short sessions one after another: a trace, a boot, a decrypt, a chat, a process list and a scan.
- **Googie Signs:** a desert road at dusk after rain, lined with neon: a scalloped marquee with hanging drops, COCKTAILS over a little bar, the STARLITE MOTEL over its row of rooms, the DINER and CASINO pylons back on the horizon, and the Strip beyond. Where the app plays shaders the signs bloom and flicker, letters drop out, bulbs chase, cars pass on the wet road and it rains now and then. Tap a sign to make it spark. When a sidebar or the Deck's pane is open, the signs slide in from under it. The drizzle follows the rain in Las Vegas.
- **Frozen Lake:** a frozen lake seen from above, with cracks in the ice, open water with kayaks, skaters, snow drifts and a lit village on the shore. It follows your clock from night to day. Tap the ice: a quick tap throws a snowball and a held press cracks it.
- **Ant Farm:** a glass ant farm under a farmyard (a farmhouse, a barn, a windmill, a silo, hay bales and a tractor), its sky following your clock and the weather in Las Vegas. The colony digs real tunnels that stay, ants branching out on their own and carrying sand up a grain at a time; more come out and they dig faster while Claude works. A queen lays eggs in her chamber as the day goes on, and the colony grows with them. A new colony moves in each day (or with `/antfarm new`), with a shake of the glass like an etch-a-sketch. Tap to drop a crumb. On a win, winged ants pour out and spiral into the sky.
- **Cutline:** an arena seen from overhead, a dark etched deck with raised panels, where riders duel in square turns, each pulling a wall of light. They steer clear of the walls, the panels and each other, and now and then cut a rival off. A rider boxed in crashes in a ring of light and its walls dissolve; the last one riding wins the round, and the next lines up. Two riders while things are quiet; up to six, and faster, while Claude works. Tap to drop a block for them to steer round. A win is a victory lap round the arena's edge, then every wall bursts into pieces.
- **Reef Tank:** a living saltwater aquarium: coral and sponges on two rock reefs, with a school of chromis, a clownfish pair in their anemone, a yellow tang, a blue tang, a shy royal gramma in its cave, a goby sifting the sand and a hermit crab, each steering itself. Tiny Claude dives among them in a white suit and a clear dome: he makes his rounds, races the fish for the food, and holds up a sign beside the message box when it is your turn. Bubbles pour while Claude works; when it is your turn the fish come to the glass; food drops when a long job (90 seconds or more) is done, and on a win; they go low while a tool keeps failing; and each helper at work brings three baby fish. The light follows your clock, with moonlight after dark. Tap the water to feed them. The Deck becomes the tank's cabinet, with bubbling pipes, a small tank on top where a friend on the hood feeds them, pages staged on the sea floor, and a **🐠 Tank** page that shows who is in the tank and what they are up to. The Band is the floor of the tank, and Sidekick wears the dome too.
- **Claude-Boy:** the chat on the glowing screen of an old wrist instrument. Contour lines of a valley that is nowhere lie behind the glass, one dial shows the hour and the other the temperature where you are, and a pulse runs across: quick while Claude works, slow when it is your turn, flat and leaning when a tool keeps failing. A win sends rings of light over the valley. Pick one of five lights (green, amber, ice blue, paper white, red), and plain glass or a metal case with lamps and screws. The Deck becomes the instrument itself, with four tabs: **STATUS** (your limits as gauges round little Claude, what the other pages hold, and the Inbox, where you have it), **DATA** (This Day, Word, Quote, Calendar, Sky), **RADIO** (Apple Music or Spotify on a tuning dial, Mac only) and **LOOK**. The Band is a strip of the same glass with a clock for the turn, and Sidekick wears goggles. The temperature needs your place on the Sky page; without one the dial shows dashes.
- **Aurora Borealis, Ember Hearth, Semicolony and Sea Sparkle:** our versions of four of Anthropic's [Theme Examples](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/theme-examples) themes. Each has the **Original**, Theme Examples' own scene ported, and Aurora, Ember Hearth and Sea Sparkle also have our **Remix**: northern lights over mountains, pines, a cabin and a still lake; a fireplace with candles, a log pile and a moonlit window; a moonlit cove with a lighthouse and a boat. Semicolony is the specimen sheet where code punctuation lives as small creatures, brought into focus under a loupe at your pointer. Each comes in six colours (classic, pink, violet, cyan, amber, green), answers the session (brighter while Claude works, a sign when it is your turn), and puts on a show for a win. The Deck's pane and the Band follow the style and colour.
- **Pâtisserie:** a pink pastry shop's window seen from the street: pink pilasters, window boxes of roses and a striped awning hung with little lights; on the marble counter inside, a three-tier cake on a gold stand, a teacup, a cupcake under a glass cloche and a tower of macarons, with shelves of ribboned boxes and sweet jars behind. The whole app turns pink, your messages sit in raspberry bubbles and Claude's replies in pastry-box cards. The shop follows the session: while Claude works a piping bag pipes a bead border round each tier and drops a cherry on top; when it is your turn the cloche lifts off the cupcake; if a tool keeps failing the top macaron wobbles; and when a long job (90 seconds or more) is done, sprinkles shower down. By the clock the lamps and the awning's lights come on at 7 in the evening and the shop dims until 7 in the morning. On a win, and in place of fireworks, it rains sprinkles. The Deck's pane gets striped pink wallpaper and a plaque under the awning, its cards go raspberry and plum with a piped edge, and the Band becomes a conveyor belt of pink treats.
- **Pressed Paper:** a quiet, one-colour theme: a sheet of handmade paper with its fibres lit from the side, leaf shadows that sway and a patch of sunlight that drifts across it. Pick one of eleven inks (red, orange, gold, green, teal, blue, violet, pink, sage, slate, sand) and a shade from 1 (soft) to 10 (rich); the whole app takes the colour. The leaves stir while Claude works, the light pools warm when it is your turn, a cloud passes when a tool keeps failing, and when a long job is done (or on a win, in place of fireworks) two bursts of paper confetti fly up from the corners and pressed petals drift down. The Deck's pane gets a deckle-edged paper label as its header, and its cards turn the ink's deep shades. `/paper still` holds it still.
- **Vegas:** the Las Vegas skyline from the desert, alive. The sun and moon cross the sky, and the sky runs from day to dusk to night on today's real sunrise and sunset in Las Vegas. The weather is live too, read from Open-Meteo every 15 minutes: clouds drift with the wind, rain falls, and a thunderstorm brings lightning. After dark the hotel windows come on, the pyramid's beam goes up and the High Roller's lights chase. The Sphere plays shows all day: the yellow emoji, the Earth, a basketball, an eye, the moon and fireworks, depending on the hour. The Welcome to Las Vegas sign's bulbs chase in front. The Deck's side pane changes with the hour too. When a piece of your work is finished, fireworks go up over the Strip.

## The menu

Three big buttons, each with a little Claude, and under them the pages of the one you are in: **Today** (Calendar, Sky and, with its plugin, the Inbox), **Read** (This Day, Word and Quote) and **Look** (Themes, the scene by itself, and the pages of the Stadium and the Reef Tank while they are on).

On Stadium, Vegas, Googie Signs, the Frozen Lake, Code Rain and the Reef Tank the button you are on is a small stage in the theme's own place, and little Claude plays a part on it: warms up with the ball of the sport you follow, deals cards, spins a hoop, skates, writes the code, finds a treasure. Every other theme has the plain ones, bottom right:

![The menu on Stadium, Vegas, Googie Signs, the Frozen Lake, Code Rain and the plain one](screenshots/menus.png)

DECKAMP has the crew's stage and its player instead. The Claude-Boy has its four tabs. In the terminal, which draws no pictures, the menu is a few lines of links. The movement stops where the system asks for less motion.

## The pages

Each page opens on a small drawn scene with the day's facts in it:

![This Day, the weather, Inspiration, the moon, Word of the Day and the Calendar](screenshots/pages.jpg)

On Stadium, Vegas, Googie Signs, the Frozen Lake, Code Rain and the Reef Tank the scenes are drawn in the theme's own style. Code Rain's follow the colour you picked:

![The same pages on Stadium, Vegas, Googie Signs, the Frozen Lake and Code Rain](screenshots/pages-styles.jpg)

![The same pages on the Reef Tank](screenshots/reef-pages.jpg)

## Screenshots

| Frozen Lake, night | Frozen Lake, day | Vegas |
| --- | --- | --- |
| ![Frozen Lake at night](screenshots/frozen-night.jpg) | ![Frozen Lake by day](screenshots/frozen-day.jpg) | ![Vegas](screenshots/vegas.jpg) |

| DECKAMP (Chrome Sunset), with its player | DECKAMP's jackpot (Classic) |
| --- | --- |
| ![DECKAMP](screenshots/deckamp.jpg) | ![DECKAMP's jackpot](screenshots/deckamp-jackpot.jpg) |

| Code Rain | Ant Farm |
| --- | --- |
| ![Code Rain](screenshots/code-rain.jpg) | ![Ant Farm](screenshots/antfarm.jpg) |

| Cutline | Pâtisserie |
| --- | --- |
| ![Cutline](screenshots/cutline.jpg) | ![Pâtisserie](screenshots/patisserie.jpg) |

| Reef Tank, day | Reef Tank, night |
| --- | --- |
| ![Reef Tank by day](screenshots/reef-day.jpg) | ![Reef Tank at night](screenshots/reef-night.jpg) |

| Claude-Boy, green on plain glass | Claude-Boy, amber in the metal case |
| --- | --- |
| ![Claude-Boy](screenshots/claudeboy.jpg) | ![Claude-Boy in its metal case](screenshots/claudeboy-case.jpg) |

| Aurora Borealis (Remix) | Ember Hearth (Remix) |
| --- | --- |
| ![Aurora Borealis](screenshots/borealis.jpg) | ![Ember Hearth](screenshots/hearth.jpg) |

| Semicolony | Sea Sparkle |
| --- | --- |
| ![Semicolony](screenshots/semi.jpg) | ![Sea Sparkle](screenshots/sparkle.jpg) |

The terminal in the Deck's pane on Code Rain:

![Code Rain terminal](screenshots/code-rain-terminal.png)

These are the still pictures (the Reef Tank's, DECKAMP's and the Claude-Boy's are frames of the moving scene; the songs, messages and dates in them are made up). Where the app plays shaders, DECKAMP, the Claude-Boy, the Reef Tank, Code Rain, Googie, the Frozen Lake, the Ant Farm, Cutline, Semicolony, Sea Sparkle and Vegas move. The Pâtisserie's shop, Pressed Paper, Aurora Borealis, Ember Hearth, the Sea Sparkle Remix and the bands are animated drawings.

## The Band

A strip above the message box that matches the theme. On the Frozen Lake, snow falls behind the chat and piles up on the message box, and a llama, a penguin, a fox, a skater, a reindeer, a sled, a snowplow, a skier and someone shoveling cross it:

![Snow band](screenshots/band-snow.png)

On Googie Signs it becomes a desert at dusk, with a roadrunner, a coyote, a tumbleweed and a saucer:

![Desert band](screenshots/band-desert.png)

On Code Rain the code piles up instead, in the rain's colour. A white rabbit hops across, a black cat walks by twice, and a rubber duck, a red bug, a little robot overlord, a spoon and a mug of coffee take their turns. Now and then a terminal line types itself out:

![Code Rain band](screenshots/band-code-rain.png)

On Vegas it follows the hour: the desert by day, cruising the Strip at dusk and Fremont Street at night.

![Vegas band by day](screenshots/band-vegas-day.png)
![Vegas band at dusk](screenshots/band-vegas-dusk.png)
![Vegas band at night](screenshots/band-vegas-night.png)

On DECKAMP it is a player display: a little spectrum, the song playing on an LED marquee in the colours of the look or skin that is on, the play or pause sign and the song's length, and the llama trotting by now and then.

![DECKAMP band](screenshots/band-deckamp.png)

On the Ant Farm a file of ants marches along the grass, each carrying something over its head: a leaf, a stone, a crumb, a blueberry, a slice of pizza, a die. Now and then three of them share a load far too big. On a win the lead ant carries a coin and winged ants flutter up.

On Cutline it is a strip of the arena, with riders racing along its two lanes, each pulling a wall of light and cutting across now and then.

On Aurora Borealis it is a strip of the lights over the snow, on Ember Hearth a strip of firelight, on Semicolony a strip of the specimen sheet, and on Sea Sparkle a strip of the glowing sea (or the cove's shore on the Remix), each in the colour picked.

On the Claude-Boy it is a strip of the instrument's glass, in the light and frame you picked: how things stand (STANDING BY, WORKING, YOUR TURN, TROUBLE), the pulse, and a clock that counts the turn and then says how long it took.

On the Reef Tank it is the floor of the tank: coral, weed, a pair of clownfish at their anemone, and passers-by, now and then a turtle. More bubbles rise while Claude works, the fish hurry when they are fed, and it is night there when it is night in the tank.

On the Pâtisserie it is the bakery's conveyor belt, carrying strawberry macarons, frosted donuts, cupcakes, cake slices, éclairs, meringue kisses, cake pops and dipped strawberries between two gold rollers. It runs faster while Claude works, the service bell at its end rings when it is your turn, and sprinkles fall over it after a long job. After hours it dims under a string of little lights. `/patisserie belt off` takes it away.

On Pressed Paper it is a strip of the same paper, with light passing along it, leaves blowing across while Claude works, a warm glow when it is your turn and petals on a win. `/paper strip off` takes it away.

On themes from other plugins the Band stays out of the way.

## Stadium

A field, court, rink or pitch behind the chat that follows a real game while it is played. It is a plugin of its own, so install it only if you want it.

![A football field with the last plays drawn on it](screenshots/stadium.jpg)

It covers the NFL, NBA, WNBA, NHL, college football, men's and women's college basketball, the Premier League and international rugby:

![Basketball, hockey, soccer and rugby](screenshots/stadium-sports.jpg)

The game itself plays in a band above the message box, so you can follow it with the side pane closed. A little referee calls each play in a word bubble, from what the feed says: the yards, the foul, the penalty minutes, the goal:

![The five sports' bands](screenshots/stadium-bands.png)

- `/stadium` goes to whichever of your teams is playing now, or to a game that is on if you have not named a team. `/stadium nba BOS` picks a league and a team, and `/stadium add nba BOS` makes it your team there.
- Where the Deck is installed, Stadium has its picture on the Themes page and its scoreboard as a page of the Deck. Without the Deck, `/stadium board` opens the scoreboard in a pane of its own.
- `/stadium delay 30` holds each play back 30 seconds, so that it doesn't spoil a broadcast that runs behind.

Teams are shown by city, name and colours, without logos. More in [Stadium's own README](stadium/README.md).

## Sidekick

A little Claude to the right of the message box who acts out what is going on: he reads while files are read, types while code is written, paints, thinks, naps after five quiet minutes, waves when a message comes in, and cheers when a team of yours scores. It is a plugin of its own.

![Little Claude juggling, reading, writing, painting, asleep in a hammock, and dressed for five themes](screenshots/sidekick.png)

- He has forty or so doings, picked in turn, and on Vegas, Stadium, Code Rain, the Frozen Lake, Googie Signs, the Reef Tank and the Claude-Boy he wears a costume and has four or five more of each theme's own.
- `/sidekick off` puts him away and `/sidekick on` brings him back. `/sidekick score on` adds a small score card for the teams you added in Stadium; it is off until you ask. `/sidekick try all` shows everything he can do.
- He works with or without the Deck. The Inbox and Stadium, where you have them, tell him about messages and scores.

More in [Sidekick's own README](sidekick/README.md).

## The Inbox

A side pane of the email and Slack messages that need you, and only those. `/inbox` opens it, or the ✉ button in the Deck's row, which shows the count.

- **Email**: unread Gmail from the last four days (promotions, social and forums left out). A small model sorts each thread once: reply, to do, fyi or automated. It is strict: on CC and not named means fyi.
- **Slack**: your DMs and @mentions from the last three days. A conversation shows until you answer it in Slack.
- **Ask Claude** hands the message to the chat, which drafts a reply as a Gmail or Slack draft. Nothing is ever sent for you.
- **Archive** and **Read** change the real Gmail labels; **Done** and **Hide** hide an item until someone writes again; **Not me** and **Needs me** teach it a sender.
- **Compact** shows one line per item. Borders and labels follow the theme's colours.

It needs the Gmail and/or Slack connector (Settings, Connectors). Message text is sent only to the model the session already uses.

## Install

In the Claude desktop app, click **+** next to the prompt box, then **Plugins**, then **Add marketplace**. Enter `ifoundbob/on-deck`, then add **on-deck** (it brings the Inbox with it), **on-deck-band** for the Band and, if you like, **stadium** and **sidekick**.

Or, at the prompt:

```
/plugin marketplace add ifoundbob/on-deck
/plugin install on-deck@on-deck
/plugin install on-deck-band@on-deck
/plugin install stadium@on-deck
/plugin install sidekick@on-deck
```

Installing on-deck installs the Inbox too.

Start a new session after installing: a plugin loads when a session starts.

## Updating

On the Deck's Themes page, click **⟳ Check for updates** at the bottom. It compares your copy with the latest release and, if there is a newer one, updates the Deck, the Band, the Inbox, Stadium and Sidekick, whichever you have. Where it cannot run the update itself (on some Windows installs it cannot start the `claude` command), it tells you which version is out and which you have, and you type the commands yourself. At the prompt:

```
/plugin marketplace update on-deck
/plugin update on-deck@on-deck
/plugin update on-deck-band@on-deck
/plugin update stadium@on-deck
/plugin update sidekick@on-deck
```

Leave out the lines for the ones you don't have.

You can also turn on auto-update for the marketplace in the plugin settings (it is off by default for marketplaces other than Anthropic's). Either way, start a new session to use the new version.

## Set up

1. On the Sky page (or at the bottom of the Themes page), type your city or ZIP code. Or type `/deck home Chicago` or `/deck home 60601`.
2. For the calendar, connect Google Calendar in Settings, Connectors. Then type `/deck refresh`.
3. For the player (Mac only), type `/deckamp`. Your Mac asks once if Claude may control Music or Spotify.

## Commands

| Command | What it does |
| --- | --- |
| `/deck` | Opens the Deck |
| `/deck home <city or ZIP>` | Sets the place for Sky's sunrise, sunset and weather |
| `/deck refresh` | Reads everything again |
| `/deck shuffle` | Picks a different word and quote |
| `/deck off`, `/deck strip` | Hides and shows the gauge |
| `/deck diag` | Checks why a theme shows nothing (see below) |
| `/deckamp`, `/googie`, `/frozen`, `/code-rain`, `/vegas` | Puts on a theme. Add `off` to take it off. |
| `/vegas day`, `dusk`, `night`, `auto` | Holds Vegas at an hour, or gives it back to the clock |
| `/vegas sphere show`, `emoji`, `off` | Picks what the Sphere plays |
| `/vegas weather clear`, `cloudy`, `overcast`, `rain`, `storm`, `live` | Tries a sky; `live` goes back to the real weather |
| `/vegas fireworks` | Fireworks over the Strip |
| `/patisserie` | Puts on the Pâtisserie. Add `off` to take it off. |
| `/patisserie clock`, `day`, `night` | The time of day: by the clock (night from 7 in the evening to 7 in the morning), or always day or night |
| `/patisserie sprinkles off`, `gentle`, `lively` | What falls when a long job is done |
| `/patisserie belt on`, `off` | The treat belt above the message box |
| `/patisserie try busy`, `wait`, `trouble`, `party` | Shows a mood for half a minute (`party`: the sprinkles) |
| `/paper` | Puts on Pressed Paper. Add `off` to take it off. |
| `/paper <ink> <1-10>` | Picks the ink and shade, such as `/paper blue 6`, `/paper teal` or `/paper 8` |
| `/paper still`, `gentle` | Holds the sheet still, or lets it move again |
| `/paper strip on`, `off` | The paper strip above the message box |
| `/paper try busy`, `wait`, `trouble`, `party` | Shows a mood for half a minute (`party`: the petals) |
| `/reef` | Puts on the Reef Tank. Add `off` to take it off. |
| `/reef feed` | Drops a pinch of food |
| `/reef clock`, `day`, `dusk`, `night` | The tank's light: by the clock, or held at an hour |
| `/reef tap on`, `off` | Whether a tap on the water feeds the fish |
| `/reef try busy`, `wait`, `trouble`, `helpers` | Shows a mood for half a minute |
| `/claudeboy` | Puts on the Claude-Boy. Add `off` to take it off. |
| `/claudeboy green`, `amber`, `blue`, `white`, `red` | Picks its light |
| `/claudeboy glass`, `case` | Plain glass, or the metal case |
| `/claudeboy try busy`, `wait`, `trouble` | Shows a mood until your next message |
| `/claudeboy fireworks` | Rings of light over the valley |
| `/deckamp classic`, `sunset`, `glacier`, `ember` | Picks one of DECKAMP's own looks |
| `/code-rain green`, `red`, `cyan`, `amber`, `violet`, `pink` | Picks the rain's colour |
| `/code-rain calm`, `steady`, `urgent` | Picks how fast it falls |
| `/frozen dawn`, `day`, `dusk`, `night`, `auto` | Holds the lake at an hour, or gives it back to the clock |
| `/frozen toy off`, `/googie toy off`, `/code-rain toy off` | Turns tapping off (`on` brings it back) |
| `/googie fireworks`, `/frozen fireworks`, `/code-rain fireworks` | Fireworks over the scene |
| `/aurora`, `/ember`, `/semicolony`, `/sparkle` | Puts on one of the Theme Examples remixes. Add `off` to take it off. |
| `/aurora original`, `remix` (also `/ember`, `/sparkle`) | Theme Examples' own scene, or our Remix |
| `/aurora classic`, `pink`, `violet`, `cyan`, `amber`, `green` (also `/ember`, `/semicolony`, `/sparkle`) | Picks the colour |
| `/stadium` | Puts on a live game. Add `off` to take it off. |
| `/stadium <league> <TEAM>` | Follows a team's game, such as `/stadium nfl SF`, `/stadium nhl TOR` or `/stadium soccer LIV` |
| `/stadium add <league> <TEAM>`, `remove <league>` | Your own team in a league |
| `/stadium replay` | Plays the last game again |
| `/stadium delay <seconds>` | Holds plays back, for a broadcast that runs behind |
| `/stadium board`, `band off` | Opens the scoreboard in a pane; hides the game's band |
| `/sidekick on`, `off` | The little Claude beside the message box |
| `/sidekick score on`, `off` | His score card |
| `/sidekick try <word>` | Shows one of his doings, such as `juggle`; `all`, `themes` or `stop` |
| `/fireworks` | The win show for the theme that is on (where Theme Examples is installed, its `/fireworks` plays on its own themes) |
| `/snow`, `/snow shovel` | The Band: on and off, and clears the snow |
| `/jackpot` | Plays the win show of DECKAMP or the Claude-Boy |

## Good to know

- The player's buttons need a Mac (they use AppleScript to drive Music or Spotify). On Windows and Linux the player says so and starts nothing. Searching Spotify needs the Spotify connector in Claude.
- The equalizer is for show.
- A Winamp skin is read on your own Mac, by a small script of this plugin (`tools/skin-pack.mjs`) that writes nothing to disk. If the player says "Skins go in Music/Winamp Skins" where that box should be, the folder is empty or misspelt; a skin that cannot be read says why.
- DECKAMP, Code Rain, Googie, the Frozen Lake and Vegas move where the app plays shaders. Elsewhere it shows as a still picture. The skyline is drawn by Codex.
- The mod adds a short instruction to Claude (if another plugin answers the prompt hook first, as some company security plugins do, Claude may not get it; everything else still works): when a piece of your work is truly finished, Claude writes a "Jackpot" line, and that starts the win show.
- On This Day asks Wikipedia for its list once a day. It, the weather and the update check are fetched through the app itself, so no extra program (such as curl) is needed on any system.
- The Inbox's **Open** button uses the system's own opener: `open` on macOS, `start` on Windows, `xdg-open` on Linux.
- Setting your place (with `/deck home` or the box on the Sky or Themes page) sends the city or ZIP code you type to Open-Meteo to look up where it is; Sky then asks Open-Meteo for the weather there about every 15 minutes, and again when you press **Refresh**. For a place in the United States, and when no country is known, it also asks the National Weather Service (`api.weather.gov`) for active warnings at those coordinates. While the Claude-Boy is on it asks for your place in the same way, for its temperature dial; with no place set it asks nothing. Vegas and Googie ask Open-Meteo for the weather in Las Vegas (fixed coordinates, nothing of yours).
- Stadium reads ESPN's public scores feed. The feed is unofficial and can change or stop without notice. It is asked only while Stadium is on or its scoreboard is open, and the only thing sent is which game or team you follow. Stadium is not connected with ESPN, any league or any team. Sidekick reads the same feed for the teams you added in Stadium, and nothing when you have none.
- A few small files are kept in `~/.claude/deck-cache/` on your own computer. Nothing in them is sent anywhere. Some only save asking twice when several threads are open: the song playing and the next ones (`song-*.txt`, `next-apple.txt`) and the scores (`game-feed.json`, `sidekick-scores.json`). Two are there so another app (a desktop widget, say) can show the same numbers. `usage.json` (1.22.0) is the gauge's reading: each limit's percent used and reset time, the context percent and the session's cost, written at most every 30 seconds. `needs_me.json` (Inbox 1.4.0) is the Inbox's list of what needs you: sender, subject or channel, a snippet of up to 120 characters, the link, plus counts; it is rewritten after each check. Delete the folder whenever you like; the files come back while the app is open. Those two are written with `sh`, so on Windows they are skipped and everything else works.
- To add your own words and quotes, edit `data/words.json` and `data/quotes.json`.
- To add a terminal session to Code Rain's header, add it to `data/terminal-sessions.json` (the file says how) and run `npx -y tsx tools/make-terminal-head.mts`.

## If a theme shows nothing

If you put a theme on and the picture behind the chat does not appear (the Deck's pane and the Band may still draw), this finds out why. It is written with Windows in mind, where it has been seen.

1. Type `/frozen`. The reply is either "Frozen Lake is on." or "Frozen Lake is on, but nothing draws it yet:" followed by the app's own reason. Picking a theme on the Themes page shows the same reason on the page.
2. Type `/deck diag`. If it answers "The check is running", wait a few seconds and type `/deck diag` again. It reports the On Deck version, the Claude Code version and your system, then sets a plain gradient with no scene, then a scene (the theme that is on, or the Frozen Lake), and says what the app answered for each. It leaves your theme as it was. Copy the whole reply if you ask for help.
3. Read the two numbered lines:
   - **"not drawn"** on either: the reason after it is the app's own. Usually the app window that draws themes is not the one attached to this session, or this build of the app does not draw them. Update the Claude desktop app and try again.
   - **Both "drawn", and the gradient showed but the scene did not:** the app paints plain grounds but not scenes on this computer. Scenes are drawn in a sandboxed frame under the app's frosted panels; a company security tool or policy can block that frame.
   - **Both "drawn", and neither showed:** the backdrop layer is not being painted at all. In Windows Settings, open Accessibility, then Visual effects, and turn **Transparency effects** on; under Accessibility, Contrast themes, choose **None**. Both make the app's panels opaque, which hides everything behind them. A remote desktop session can do the same.
4. To rule this plugin out, disable `on-deck` and `on-deck-band`, start a new session, and put on a theme from Anthropic's Theme Examples plugin. If that is blank too, the cause is the app or the computer, not the Deck.

`/deck diag` checks a plain ground and one scene. It does not test a shader on its own: where the app does not play shaders a scene shows as its still picture, which is expected.

## Releasing

Bump `version` in `.claude-plugin/plugin.json` and `band/.claude-plugin/plugin.json` on every release, even for a small fix, and in `inbox/.claude-plugin/plugin.json`, `stadium/.claude-plugin/plugin.json` or `sidekick/.claude-plugin/plugin.json` when that plugin changes. Installed copies only update when the version changes, and **Check for updates** compares it too.

Run the Band's, the Inbox's, Stadium's and Sidekick's tests from their own folders (`band/`, `inbox/`, `stadium/`, `sidekick/`): from the repository root they load the Deck instead and fail.
