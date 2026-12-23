# Strike Lab

A browser instrument: draw a shape, choose a material, then strike, scrape or bow it.

**Read `SPEC.md` before any work. Update it after any work** that changes a goal,
decision, reason or acceptance criterion.

## Workflow
1. No building until the user has approved `SPEC.md`.
2. One builder at a time while the app is one file. Ask the user before parallel work or agent teams.
3. After building, run the `reviewer` subagent, fix what it finds, then report what changed and what is still open.
4. Show before-and-after screenshots for every UI change (Playwright and Chromium). If that is impossible, say so.
5. When the user sends an annotated screenshot, fix every marked issue.

## Code rules
- The app is one file, `index.html`. No build step, server, CDN, web font, sample or runtime dependency.
  It must work when opened from `file://`.
- Vanilla JavaScript. Worker and AudioWorklet code is embedded in the page. Load the Worker
  from a Blob URL and the AudioWorklet from a `data:` URL (Blob worklets fail on `file://` in Chromium).
- Output is always stereo, including with no room effect. Keep it mono-compatible.
- Tests and dev tooling may live in other files, but the app never needs them.
- In the audio thread: no allocation, locks or logging inside `process()`. Smooth every
  parameter that can change while sound is ringing. Guard against NaN and runaway energy.
- Live playback and offline export use the same DSP code.
- All variation randomness comes from the seeded generator, never `Math.random()`.
- Keep DSP, solver, drawing and UI in separate, labelled sections so they can be split later.
- Do not claim a sound is "convincing" from code or measurements alone. Listening is the user's call.

## Visual rules
- The canvas is the hero: about 60% of the width on the left, with controls on the right and the
  spectrum, waveform and record lane at the bottom.
- Dark, warm workshop look. Starting palette from the brief: near-black brown `#1f1a17`,
  orange accent `#d9822b`, off-white text. Define all colours as CSS custom properties.
- Orange means action or energy: the primary control, active state, ringing modes. Not decoration.
- System font stack; tabular numerals for values. Show units (Hz, ms, dB).
- Nodal patterns use two hues for opposite phase, distinguishable without red-green vision.
- Every control has a visible label, keyboard access and a visible focus ring. Text contrast is at least 4.5:1.
- Respect `prefers-reduced-motion`.
