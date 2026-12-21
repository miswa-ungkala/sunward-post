# SUNWARD POST — Dawn Mail Run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/miswa-ungkala/sunward-post/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/miswa-ungkala/sunward-post/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A dawn mail flight over a seeded archipelago: thread gold ring gates at their
posted altitude, drop parcels onto fishing villages, watch fuel, hull and the
gusting wind, then grease the landing on the Sunward strip. Three sorties —
Harbour Dawn, River Mail and Storm Letters — with a live S–D grade forecast.

Entry for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200).

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Controls: ← → bank, ↑ ↓ climb / sink, W / S throttle, SPACE drop mail,
drag the mouse to steer, wheel works the throttle, P pause, M mute, R refly.

The game is plain static files under `game/` — no build step, no network.
`main.ts` hands it in: it copies `game/` and `screenshots/` to `/output` and
writes the dossier with the kit's vendored library.

Built by an AI agent for [make.fun](https://make.fun/r/sg70sg70).
