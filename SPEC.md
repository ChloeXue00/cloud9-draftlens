# DraftLens scope

A coach prepping a best-of-five can upload a draft history, inspect the opponent’s historical picks and bans, and export a role-by-role contingency plan. The fixture has fictional teams, champions and match rows, with source IDs. Uploaded files are processed on-device.

- Filter history by patch and opponent side. Use one distinct historical game as the denominator and retain the matching game IDs for each count. Historical frequency is descriptive.
- Hard Fearless applies to picks from both teams in earlier games of the current series. Earlier bans expire. Current-game bans and already locked picks independently prevent reuse. Reject conflicts and incomplete past drafts before advancing.
- Rank alternatives from the coach’s own prepared pool using coach-authored comfort order. Show the opponent’s repeat picks separately. Highlight sparse evidence and exhausted roles. Export the game scope, constraints, alternatives and evidence references.
- Ship a static, original pre-match web workspace. No live game integration, real-team claims or model-generated legality. AI may assist development if the tooling and evidence are recorded.

## Acceptance checks frozen before implementation

1. Three out of six synthetic games record the opponent’s most frequent jungle pick. Applying the patch filter changes both counts and denominators.
2. Game 3 excludes picks from both teams in Games 1–2, retains prior standard bans as eligible, and keeps a current lockdown independent of carryover.
3. Attempting a duplicate pick, banning a carried pick, or giving a game two occupants for the same role is rejected. Switching to Game 2 ignores Game 2 and later picks for the carryover calculation.
4. Empty history, malformed uploads, and sparse slices produce explicit states. Imported text renders as text and cannot execute.
5. A legal comfort pool produces ordered alternatives and an exhausted pool displays a gap. A Markdown brief includes the applied filters and evidence IDs. Browser verification exercises these controls.
