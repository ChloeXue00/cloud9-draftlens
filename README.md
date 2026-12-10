# DraftLens

DraftLens is a pre-match workspace for an esports coach planning a best-of-five under Hard Fearless rules. It connects three questions: what did this opponent repeat, which options remain eligible for this game, and what can our team prepare instead?

## Try the walkthrough

1. Open the demo at [GitHub Pages](https://chloexue00.github.io/cloud9-draftlens/). It opens a fictional Northstar series at Game 3.
2. The board carries 20 picks from both games and separates one current-game ban. Sable leads our available jungle pool and Zephyr is the next option. The example's prior-game Sable ban has expired.
3. Select patch 16.24. Bramble changes from 3/6 to 2/4. Open its evidence to see NS-01 and NS-02, then compare their patch and side.
4. Open **Edit current draft** and try banning Bramble. The editor will reject it because a team picked it in a completed game. Fill both lineups to enable the next game.
5. Export the Markdown brief with your current scope, alternatives, evidence and restrictions.

## Methodology

Historical match rows use unique game IDs. The denominator is the number of completed historical games that meet the patch and opponent-side filters. Pick frequencies count opponent picks by role. Historical ban counts are combined across the two teams because the input stores bans at game level. Each display links back to the matching IDs. Fewer than four matching games triggers a sparse-sample note. These counts describe the sample and do not estimate win probability or causal impact.

The current scenario is independent of historical filtering. Both teams’ earlier picks carry forward and current bans and picks block selection. Earlier standard bans can become available. This follows the [published Hard Fearless rule description](https://lolesports.com/en-US/news/lol-esports-in-2025). The coach sets an ordered comfort pool for each role. The app highlights the first eligible option and keeps the other eligible choices visible. Coaches retain final draft decisions.

The bundled data consists of fictional teams, champions and match rows. No Riot API, game client, artwork, licensed match feed or runtime AI service is used. The tool models completed lineups and current restrictions, with draft order and live game integration outside its scope. The demo has no professional team validation. DraftLens is an independent prototype and is not endorsed by Riot Games.

## Run locally

Requires Python 3 for the static server and a modern browser.

```sh
python3 -m http.server 8743 --bind 127.0.0.1
```

Open http://127.0.0.1:8743/. Run the regression checks with Node.js 20+ and `node --test`.

## Bring your data

Download the workspace JSON to see the accepted shape. Update `opponent`, `source`, `history`, the five `series` game objects, and your ordered role `pool`. Only import logs you are authorized to use. The browser processes uploaded JSON locally. Draft edits live in the current tab until you download the updated workspace. An export brief captures the selected game and filters.

You can convert a CSV with one row per pick. Use the columns `game_id,patch,opponent_side,team,role,champion,bans`. The last column contains pipe-separated bans repeated for all ten rows of the game. Use `ours` or `opponent` for the team, `Blue` or `Red` for opponent side, and `Top`, `Jungle`, `Mid`, `Bot` or `Support` for the role. Keep stable game IDs in the exported log so the evidence can be reconciled.

```sh
python3 tools/import_history.py workspace.json match-picks.csv --opponent Northstar --source "Authorized match log" > prepared-workspace.json
```

Import the resulting JSON. The CSV script preserves your existing series and comfort pool from the input workspace, so review them for the new opponent.

## JetBrains development workflow

PyCharm Community Edition 2025.2.5 formatted the Python CSV converter and inspected it using the checked-in DraftLens profile. Its type checker flagged ambiguous inference in the nested game dictionaries. Explicit `TypedDict` records for picks and games clarify the schema. A CSV round trip retained all six fixture games and 60 picks, and the converter rejected a file with an incomplete lineup. Use `inspect.sh` from PyCharm with `.idea/inspectionProfiles/DraftLens.xml` and the `tools` folder to repeat the static analysis.
