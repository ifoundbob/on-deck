# The Deck

A mod for the Claude desktop app. It adds a usage gauge above the prompt, a side pane of daily pages, and four animated themes.

## What you get

- **On Deck button and gauge:** the button opens the Deck. The gauge shows how much of your weekly limit is left, and whether you're on pace for the week.
- **Calendar:** your next two weeks, from the Google Calendar connected to Claude.
- **On This Day:** events from history, from Wikipedia.
- **Word of the Day** and **Inspiration:** a new one each day.
- **Sky:** tonight's moon, plus sunrise and sunset for your city.
- **Themes:** pictures of the four themes. Click one to put it on. For more, see Anthropic's [Theme Examples](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/theme-examples).
- **BOBAMP:** a theme that turns the Deck into an old-school music player for Apple Music or Spotify.

## Install

In the Claude desktop app, click **+** next to the prompt box, then **Plugins**, then **Add marketplace**. Enter `ifoundbob/on-deck`, then click **Add plugin**.

Or, at the prompt of a terminal session:

```
/plugin install on-deck --marketplace ifoundbob/on-deck
```

Answer `y` to add the marketplace, then pick a scope.

## Set up

1. Type `/deck home` and your city, such as `/deck home Chicago`.
2. For the calendar, connect Google Calendar in Settings, Connectors. Then type `/deck refresh`.
3. For the player, type `/bobamp`. Your Mac asks once if Claude may control Music or Spotify.

## Commands

| Command | What it does |
| --- | --- |
| `/deck` | Opens the Deck |
| `/deck home <city>` | Sets the city for Sky |
| `/deck refresh` | Reads everything again |
| `/deck shuffle` | Picks a different word and quote |
| `/deck off`, `/deck strip` | Hides and shows the gauge |
| `/bobamp`, `/googie`, `/code-rain`, `/code-rain-red` | Puts on a theme. Add `off` to take it off. |
| `/jackpot` | Plays the BOBAMP win show |

## Good to know

- The player's buttons need a Mac. Searching Spotify needs the Spotify connector in Claude.
- The equalizer is for show.
- The mod adds a short instruction to Claude: when a piece of your work is truly finished, Claude writes a "Jackpot" line, and that starts the win show.
- On This Day asks Wikipedia for its list once a day.
- `/deck home` sends the city name to Open-Meteo to look up where it is.
- To add your own words and quotes, edit `data/words.json` and `data/quotes.json`.
