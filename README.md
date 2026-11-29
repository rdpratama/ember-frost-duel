# Ember & Frost — Duel of the Last Lantern

[![Make the best two-player fighting game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rdpratama/ember-frost-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/rdpratama/ember-frost-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Pyra the Ember Knight vs Glacia the Frost Warden, duelling on a stone bridge
at dusk under a big moon, between two glowing lantern posts. A complete
two-player fighting game that runs offline in a desktop browser from static
files: best of 3 rounds, 60-second timer, health and meter, jab / heavy /
special bolt, block, dash, jump, hitstop, screen shake, sparks, a CPU
opponent, and synthesised WebAudio sound. All art is vector shapes drawn on
canvas 2D in code; all sound is synthesised — no images, no audio files, no
network requests.

## Play

Serve `game/` with any static server, for example:

```sh
node serve.ts
```

then open http://localhost:8080.

- **Title screen:** press `1` for 1P vs CPU, `2` for two players (or click the buttons).
- **P1:** A/D move · W jump · S block · F jab · G heavy · H special · Left Shift dash
- **P2:** arrow keys move/jump/block · `,` jab · `.` heavy · `/` special · Right Shift dash
- **M** mute · **Esc** pause · **R** rematch on the end screen

Land hits to fill your meter; at 25 meter your special is ready and fires a
fire or frost bolt. Blocking turns a hit into 1 chip damage. First to 2 round
wins takes the Last Lantern.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — constants, frame data, fighter colours
- `game/src/input.js` — keyboard and mouse input
- `game/src/fighter.js` — one duellist and its state machine
- `game/src/combat.js` — melee, projectiles, sparks, meter flow
- `game/src/render.js` — the stage, fighters, HUD and screens
- `game/src/audio.js` — synthesised WebAudio effects and drone
- `game/src/shots.js` — `?shot=title|fight|special|ko` staging for screenshots
- `game/src/main.js` — the match loop, CPU opponent, menus
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only)
- `screenshots/` — four renders of the game itself
