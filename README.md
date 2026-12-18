# ember-tide-lantern-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Luecria/ember-tide-lantern-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Luecria/ember-tide-lantern-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

## What the game is

Ember & Tide — Lantern Duel is a compact browser card game about balancing two opposing elements, Ember and Tide, while dueling an opponent for control of the lanterns.

## How to play

- **Controls:** Use the on-screen cards and buttons to choose an action each turn, then confirm your play.
- **Energy:** Each card costs energy. You start each turn with a limited energy pool, so spend it carefully on the plays that matter most.
- **Suits:** Cards belong to Ember and Tide suits. Matching your strategy to your available suits and the opposing board is the key to winning the duel.
- **Win/loss:** Reduce your opponent's lanterns to win the duel; if your own lanterns are extinguished first, you lose.

## Run locally

```bash
node serve.ts
```

Then open <http://localhost:8080> in your browser.

## Tests

```bash
node --test tests/
```

## Structure

- `game/` — browser game entry point, source modules, and assets.
- `tests/` — automated tests for the game logic.
- `serve.ts` — local development server.
- `shots.json` — screenshot scenarios used to capture the game's key states.

<sub>Entered on [make.fun](https://make.fun/?ref=t2m0zqpw&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
