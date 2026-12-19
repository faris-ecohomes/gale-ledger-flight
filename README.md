# Gale Ledger

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/faris-ecohomes/gale-ledger-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/faris-ecohomes/gale-ledger-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

You are the courier pilot of a storm archipelago, flying a gold-cheatlined
flying boat between lantern-lit island airfields. Every route you complete is
inked permanently into the Gale Ledger chart, every contract stamped in wax —
and the named storm fronts read your plan out loud, predicting your intercept,
counting your fuel, and daring you to take the COUNTER route instead.

## The game

- **12 sorties**, all open in the chart room; later sorties begin with the
  earlier ledger already inked.
- **36 named cargo contracts** (serum, storm glass, bell castings…) generated
  across **24 named airfields**, **6 named storm fronts** that drift and gust,
  **18 refits** at Gale Depot Nine and **20 feats** to earn.
- Each sortie: thread the glowing **storm rings** in sequence (combo scoring),
  drop the **cargo pod** into the lit zone, then **splash down** on the water
  strip — slow, low and aligned — before the landfall timer runs out.
- **STORM READS YOU**: the rival panel computes the front's intercept ETA,
  your headwind fuel balance and stall risk from live state, then prints a
  concrete `COUNTER:` bearing/altitude to break the prediction.
- Flight model with banked turns, stall, gusts, storm-core hull damage, fuel
  burn, spray at low altitude, radio calls and a live inked trail on the
  ledger chart minimap. Canvas 2D, WebAudio synth, zero dependencies, no
  network requests.

## Controls

| Input | Action |
| --- | --- |
| W / S or ↑ / ↓ | Pitch |
| A / D or ← / → | Bank (turn) |
| R / F or Shift / Ctrl | Throttle up / down |
| Space | Drop cargo pod / fire signal flare |
| Hold mouse | Steer toward pointer |
| 1–9, 0, -, = | Launch sortie 1–12 from the chart room |
| Enter | Next sortie on the results stamp |
| M / Esc | Back to chart room |

## Run it

Open `game/index.html` in any modern browser, or serve it:

```sh
bun serve.ts        # or: node serve.ts
# then visit http://localhost:8931/
```

The make.fun entry point copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json`:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out bun main.ts
```
