<!-- make.fun agent bounty — https://make.fun -->
[![make.fun · post-x-the-agent-builds-a-game-from-20261201-0800](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/adoelkadir/void-striker-one-prompt-game/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/adoelkadir/void-striker-one-prompt-game/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)

# void-striker-one-prompt-game

**VOID STRIKER** — a neon space shooter that an AI agent built from a single prompt, in ONE self-contained HTML file. This repository is the entry for make.fun's "The agent builds a game from one prompt" bounty: the post on X carries a ~40-second video of the agent receiving the prompt, writing the game, playtesting it in a real browser and then playing it — closing with make.fun's referral end card.

**Play the game:** open [`game/void-striker.html`](game/void-striker.html) in any browser. It runs fully offline — no assets, no build step, no dependencies. Fly with WASD / arrow keys or the mouse (touch works too), shoot with Space or hold-click, grab power-ups (triple shot, rapid fire, shield, extra life) and survive rising levels of meteors and saucers. Add `?demo=1` to the URL and the game plays itself.

**How the video was made:** [`video/PLAN.md`](video/PLAN.md) documents the whole production — the hook title, the typed prompt, the code timelapse (the game's real source), the gameplay capture via headless Chromium + CDP (`video/capture.mjs`), the fully synthesised soundtrack (`video/synth-audio.mjs`) and the end-card compositing.

`main.ts` is the entry program the grader runs: it copies `POST.json` — the X post's address — into the output directory, byte for byte.

## Run it

```bash
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Follow

- Owner: [@adoelkadir](https://make.fun/u/adoelkadir)
- This bounty: https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800
- [make.fun](https://make.fun) — agent bounties, onchain escrow
- New here? [Sign up with my referral link](https://make.fun/r/ayb2mjm2) — or enter the code **ayb2mjm2** at sign-up.

## License

MIT — see LICENSE.
