"""Replace workspace history with a coach-authorized CSV pick log."""
import argparse
import csv
import json
from pathlib import Path
from typing import TypedDict

FIELDS = {"game_id", "patch", "opponent_side", "team", "role", "champion", "bans"}
ROLES = {"Top", "Jungle", "Mid", "Bot", "Support"}
TEAMS = {"ours", "opponent"}


class Pick(TypedDict):
    team: str
    role: str
    champion: str


class Game(TypedDict):
    id: str
    patch: str
    side: str
    bans: list[str]
    picks: list[Pick]


def read_games(log) -> list[Game]:
    rows = csv.DictReader(log)
    if len(rows.fieldnames or []) != len(FIELDS) or set(rows.fieldnames or []) != FIELDS:
        raise ValueError("Expected CSV columns: " + ", ".join(sorted(FIELDS)))
    games: dict[str, Game] = {}
    for line, row in enumerate(rows, start=2):
        if None in row or any(value is None for value in row.values()):
            raise ValueError(f"Line {line}: CSV row has the wrong number of fields.")
        game_id, patch, side, team, role, champion, ban_list = (
            row[column].strip() for column in
            ("game_id", "patch", "opponent_side", "team", "role", "champion", "bans")
        )
        if any(not value or len(value) > 75 or not value.isprintable()
               for value in (game_id, patch, champion)):
            raise ValueError(f"Line {line}: invalid ID, patch or champion.")
        if team not in TEAMS or role not in ROLES or side not in {"Blue", "Red"}:
            raise ValueError(f"Line {line}: invalid team, role or side.")
        bans = [value.strip() for value in ban_list.split("|") if value.strip()]
        if len(bans) > 10 or len(set(bans)) != len(bans) or any(
                len(value) > 75 or not value.isprintable() for value in bans
        ):
            raise ValueError(f"Line {line}: invalid or duplicate bans.")
        game = games.setdefault(game_id, {"id": game_id, "patch": patch,
                                          "side": side, "bans": bans, "picks": []})
        if (patch, side, set(bans)) != (game["patch"], game["side"], set(game["bans"])):
            raise ValueError(f"Line {line}: inconsistent metadata for {game_id}.")
        if champion in bans or any(pick["champion"] == champion or
                                   (pick["team"], pick["role"]) == (team, role) for pick in game["picks"]):
            raise ValueError(f"Line {line}: reused slot or unavailable champion in {game_id}.")
        game["picks"].append({"team": team, "role": role, "champion": champion})
    if len(games) > 1000:
        raise ValueError("The workspace supports at most 1,000 historical games.")
    for game in games.values():
        if len(game["picks"]) != 10:
            raise ValueError(f"{game['id']}: expected five picks for each team.")
    return list(games.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace", type=Path)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--opponent", required=True)
    parser.add_argument("--source", required=True, help="Provenance label for the exported game log")
    args = parser.parse_args()
    try:
        workspace = json.loads(args.workspace.read_text(encoding="utf-8"))
        with args.csv.open(encoding="utf-8-sig", newline="") as log:
            history = read_games(log)
        workspace.update(history=history, source=args.source, opponent=args.opponent)
    except (OSError, ValueError, AttributeError) as error:
        parser.error(str(error))
    print(json.dumps(workspace, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
