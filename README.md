# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/durov001/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/durov001/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

LANTERN REEF RUSH — a bright coral-reef arcade survival dodger

## The game

You are a lanternfish in a bright coral lagoon. Dodge the ember eels, eat
the glowing plankton, and chain pickups into a combo that pays more the
longer it lives. The bottom third of the lagoon is the Deep Zone: pickups
there pay double, but the eels are denser and faster — and a telegraphed
sweep crosses it on a timer.

One rule, learned in ten seconds: don't touch the red eels, eat the glowing
plankton, chains pay more. A hundred tides to master: eel formations
(lanes, rings, spirals) are telegraphed before they arrive, near misses
pay a graze bonus, and a dash with a cooldown gets you out of trouble —
but never through an eel.

## How to play

- Swim through plankton chains to score. Each pickup inside a 3-second
  window raises your chain multiplier (capped at x8); every fifth pickup
  pays a completion bonus.
- Graze an eel — pass close and leave its danger band alive — for a
  near-miss bonus scaled by tide.
- Dive into the Deep Zone for double points, and get out before the sweep.
- Clear a tide (20 seconds of spawns, all eels gone by second 24) for a
  tide-clear bonus, then face the next, faster tide.
- You have 3 lives. A hit breaks your combo, clears nearby eels, and gives
  you 1 second of blinking respawn protection. Lose them all and the reef
  goes dark.

## Controls

- **Move:** WASD / arrow keys, or steer with the mouse (whichever device
  you used most recently drives the fish).
- **Dash:** Space or click — a short burst, 2.5 s cooldown.
- **Start / restart:** Enter or click to dive; R or click to dive again
  instantly, even mid-death-sequence.
- **Pause:** P. **Mute:** M.

## Run it

```sh
node main.ts
```

That copies `game/` and `screenshots/` into the output directory
(`MAKEFUN_OUTPUT_DIR`, default `/output`) and writes `dossier.json` there.
To play in a browser instead, serve the `game/` folder and open
`index.html` — no build step, no assets, no network.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
