# Garuda Kickoff — a 5 v 5 soccer game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/MediocreMindX/garuda-kickoff-v2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/MediocreMindX/garuda-kickoff-v2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original 2D canvas soccer game built for [make.fun's "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600). Garuda FC (red) takes on Komodo FC (blue) in a two-minute match: pass, sprint, shoot, and shape a move instead of chasing the ball.

## Play

Serve it locally and open it in desktop Chrome:

```
node serve.ts
# open http://localhost:8080
```

No build step, no network requests — every file the game loads lives under `game/`.

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Move the highlighted player (gold ring) |
| Space / J | Pass to a teammate in the direction faced |
| Click / tap | Pass toward the mouse |
| Shift / K | Shoot (the ball rises) |
| L (hold) | Sprint — drains stamina, which refills when you ease off |
| P | Pause |
| M | Mute |
| R | Restart the match |

The highlighted player switches automatically to the Garuda player nearest the ball. Below 25 stamina you run slower and your passes go astray, so sprint with a plan.

## The match

- 5 v 5, 2:00 on the clock, kickoff after every goal by the team that conceded.
- Teammates hold formation and make runs; opponents press in pairs and tackle; goalkeepers track the ball and dive at fast shots.
- A goal brings a GOOOL! banner, confetti and a crowd cheer. At full time you get the result and the match stats (passes, shots, tackles).
- All sound is synthesised with the Web Audio API — kick, whistle, crowd, goal horn. No audio files.

## Layout

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — pitch, teams, timing, stamina constants.
- `game/src/random.js` — seeded random generator for reproducible scenes.
- `game/src/audio.js` — synthesised sound effects.
- `game/src/input.js` — keyboard and mouse input, one-shot pass/shoot actions.
- `game/src/world.js` — match state: kickoff, dribbling, passing, shooting, tackling, goals, clock.
- `game/src/ai.js` — teammate runs, opponent pressing, goalkeeper dives.
- `game/src/physics.js` — ball movement, friction, wall bounces, shot rise.
- `game/src/render.js` — pitch, stands, players, ball, scoreboard, overlays.
- `game/src/shots.js` — deterministic `?shot=start|play|end` scenes for screenshots.
- `game/src/main.js` — game loop and wiring.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — three real browser renders of the game (title, mid-match, full time).

## Screenshots

The three screenshots are real renders of the game's own code in a browser (`?shot=start|play|end&seed=1`, 1280×720).
