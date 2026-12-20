# sunward-post

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/miswa-ungkala/sunward-post/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/miswa-ungkala/sunward-post/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Sunward Post** — an archipelago mail flight game. One little plane, three
sorties, one postmaster clock: thread four dawn sky rings (centred rings build
your combo multiplier), drop three mailbags onto island zones while the wind
shifts on a forecast you can read ahead, then bring her home to Sunward Field
slow with the gear down before par runs out. A live grade forecast reads your
pace the whole way, fuel and hull turn every shortcut into a decision, and
stalling, belly landings and ditching all read as what they are.

Controls: bank ◀ ▶ / A D, pitch ▲ ▼ / W S, throttle R/F, SPACE drops a
mailbag, G toggles gear, P pauses, M mutes; the mouse steers too.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Static files only, no build step, no network: `game/index.html` plus the ES
modules in `game/src/` (config, world, flight, missions, render, hud, input,
audio, shots, main), all sound synthesised with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?ref=sg70sg70&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
