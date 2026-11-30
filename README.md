# ember-vs-tide

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yanxiaoxv/ember-vs-tide/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yanxiaoxv/ember-vs-tide/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember vs Tide** is a two-player fighting game on one keyboard, set on a rooftop dojo at sunset. Ember, the Flame Brawler (orange-red), faces Tide, the Wave Guardian (teal-blue): first to win 2 rounds takes the match, 60 seconds a round, 100 health each. Jab, kick, jump-in attacks, blocking with chip damage, and a fireball special that costs 50 meter — with hit-stop, hit sparks, screen shake on heavy blows, slow-motion KOs and a win pose to finish. Everything is hand-written vanilla JavaScript on a canvas — no libraries, no build step, no network — with synthesised WebAudio sound.

Controls: P1 — A/D move · W jump · S block · F jab · G kick · H special. P2 — ←/→ move · ↑ jump · ↓ block · J jab · K kick · L special. Esc pauses, Enter restarts after a match.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser — or just open game/index.html

# the hand-in program (Node 22): copies game/ and screenshots/ and writes the dossier
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=7yd20ms9&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
