# makefun-fishing-game-20261213

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/thepik261/makefun-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/thepik261/makefun-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Dermaga Senja** — a complete fishing game on an Indonesian dusk pier. Charge a cast into three depth zones (shallows, reef, deep drop-off), read the bobber's teasing nibbles and strike only on the real bite, then fight the fish by managing line strain: reel while it rests, let go when it surges, and never let the line go slack. Fourteen species (kakap merah, kerapu macan, tenggiri, layur perak, a rare napoleon…) feed at different spots and hours as the day clock runs from dawn through noon and dusk to night, changing the sky, the sea and what bites. Every catch is weighed, sold and logged; the day's earnings buy better rods, lines and lures at the pier tackle shop, each tier visibly changing cast reach, strain capacity or bite rate. Canvas art and WebAudio sound are all generated in code — no assets, no network, no build step.

Controls: hold SPACE / mouse to charge, release to cast; SPACE on the "!" to strike; hold to reel, release during a surge; 1/2/3 pick a target spot; B opens the shop, L the catch log; arrows trim cast angle; M mutes.

## Run it

```sh
python3 -m http.server 8080 --directory game   # then open http://localhost:8080
# hand-in check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=ajkq5baq&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
