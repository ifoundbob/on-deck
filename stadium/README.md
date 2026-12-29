# Stadium (part of On Deck)

A football field, basketball court, ice rink, soccer pitch or rugby field behind the chat that follows a real game while it is played. The game itself plays in a band above the message box, where a little referee calls each play in a word bubble, and a scoreboard can sit beside the chat. It works with or without [the Deck](../README.md).

![A football field with the last plays drawn on it](../screenshots/stadium.jpg)

![The five sports' bands](../screenshots/stadium-bands.png)

## Install

```
/plugin marketplace add ifoundbob/on-deck
/plugin install stadium@on-deck
```

Start a new session afterwards, then type `/stadium`.

## Picking a game

| Command | What it does |
| --- | --- |
| `/stadium` | Whichever of your teams is playing now. When none is, your team in the league you last followed, or a game that is on if you have not named a team |
| `/stadium <league> <TEAM>` | Follows that team, such as `/stadium nfl SF`, `/stadium cbb DUKE`, `/stadium soccer LIV` or `/stadium rugby IRE` |
| `/stadium add <league> <TEAM>` | Makes it your team in that league: its games come first, and its scores get the full show |
| `/stadium remove <league>` | You have no team there any more |
| `/stadium replay [league] [TEAM] [1-20]` | Plays the last game again, up to twenty times as fast |
| `/stadium delay <0-300>` | Shows each play that many seconds after it happened, so that it doesn't spoil a broadcast that runs behind |
| `/stadium board` | Opens the scoreboard beside the chat, with the week's games to choose from |
| `/stadium band off`, `on` | Hides or shows the game's band |
| `/stadium off` | Takes it off |

The leagues are `nfl`, `cfb` (college football), `nba`, `wnba`, `cbb` and `wcbb` (men's and women's college basketball), `nhl`, `soccer` and `rugby`. Teams go by the short names the scoreboards use. The chooser lists the Premier League for soccer; a club from the Championship can be followed by its short name too.

Where the Deck is installed, Stadium has its picture on the Deck's Themes page, and the scoreboard is a page of the Deck.

## Good to know

- Scores and plays come from ESPN's public feed. It is unofficial, and it can change or stop without notice. It is asked only while Stadium is on or its scoreboard is open, and the only thing sent is which game or team you follow.
- The referee's calls come from the feed: a play it does not explain gets no call.
- The feed does not say everything. Where it doesn't say where a play went, the picture places it by the words of the play; the players in the band are drawn for show and are not tracked positions.
- Where two football teams wear nearly the same colour, the visitors in the band are in white, with their second colour on the helmet.
- Teams are shown by city, name and colours, without logos. Stadium is not connected with ESPN, any league or any team.
- Picking another theme takes Stadium off.
