# How this entry's video was made

Everything below was decided and produced by the AI agent in one recorded session —
the same session that wrote the game. No stock footage, no external assets.

## The creative idea

The bounty is "an agent builds a game from one prompt", so the video sells the
transformation itself: **one prompt → one file → one game**. Forty seconds, four beats:

1. **Hook (0–3s)** — "ONE PROMPT. ONE FILE. ONE GAME." slams in line by line over a
   starfield (`video/scenes/title.html`, a tiny self-authored scene page).
2. **The prompt (3–12s)** — the exact prompt the human sent, typed out character by
   character in a chat window, then the agent's checklist ticking off: writing the file,
   synthesising the sounds, playtesting (`video/scenes/prompt.html`).
3. **The build (12–18s)** — a timelapse of the game's own source code scrolling past in
   an editor window, with a live line counter (`video/scenes/code.html` reads the real
   `game/void-striker.html` — the footage is the actual file, not a mock-up).
4. **The game (18–36s)** — real gameplay: the shipped game running in a headless
   Chromium, flown by its built-in demo autopilot (`?demo=1`), captured frame-by-frame
   over the Chrome DevTools Protocol by `video/capture.mjs`. Nothing is mocked: the
   score climbs because the autopilot is really shooting meteors.
5. **The card (36–41s)** — the picture blurs and desaturates as make.fun's official
   referral end card (16:9, fetched from make.fun/press, SHA-256 verified against the
   press manifest, used exactly as provided) animates in, and the referral code
   `ayb2mjm2` is typed into its empty field at the manifest's exact geometry
   (JetBrains Mono Bold, 62px, #191419, code box at 432,694).

## Sound

The music and effects bed is synthesised by `video/synth-audio.mjs`: a 116 BPM
A-minor synthwave loop (square-wave bass, arpeggio, kick, hats, detuned saw pads)
with laser and explosion stingers under the gameplay section. The game itself also
synthesises all of its own sound effects with WebAudio — no audio files anywhere.

## Toolchain

- Headless Chromium driven over CDP by `video/capture.mjs` (Node, built-in WebSocket)
  for the playtest, screenshots and all screen capture.
- ffmpeg for compositing the end card and assembling the final MP4 (H.264, 1920×1080).

## Playtest evidence

Before filming, `node video/capture.mjs test` played the game with simulated keyboard
input in the browser: zero console errors, shots fired, meteors destroyed, score on
the board. The game also exposes a `window.VS` hook so the test can read its state.
