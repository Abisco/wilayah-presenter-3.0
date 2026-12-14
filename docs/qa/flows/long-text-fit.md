# Flow: Long Verse and Hadith Auto-Fit

**Who:** a volunteer presenting a long verse or hadith, often to an output whose
size they do not control: a 1080p projector, a 720p OBS canvas, or an old 4:3
screen.

**Why it matters:** live output must never silently clip. Text that runs off
the frame or under the footer is lost to the hall, and the operator cannot see
it from the console.

## Setup

From the repository root, on Linux or macOS with Node 22 and agent-browser
(`npm i -g agent-browser && agent-browser install`):

```bash
corepack enable && pnpm install --frozen-lockfile
pnpm qa:server start --port 5173
```

Use another `--port` everywhere if 5173 is taken.

## Run

```bash
pnpm qa:flow long-text-fit --port 5173 --session qa-long-text-fit
```

It prints `PASS`, `FAIL` or `SKIP` for each step below, with the reason under a
failure, and exits 1 if any step failed. Screenshots and `report.json` go to
`tmp/qa/long-text-fit/`. A failed step also saves `NN-failed.png`. Fit steps
never block, so every size is checked even after one fails.

## Steps

1. Console opens and Present opens /output in a second window
2. Present "Al-Baqarah 2:282" from console search
3. "Al-Baqarah 2:282" fits 1920x1080 output with no clipping, overlap or text under 12px
4. "Al-Baqarah 2:282" fits 1280x720 output with no clipping, overlap or text under 12px
5. "Al-Baqarah 2:282" fits 1024x768 output with no clipping, overlap or text under 12px
6. Present "Al-Kafi - Hadith 4, Book 2, Chapter 1" from console search
7. "Al-Kafi - Hadith 4, Book 2, Chapter 1" fits 1920x1080 output with no clipping, overlap or text under 12px
8. "Al-Kafi - Hadith 4, Book 2, Chapter 1" fits 1280x720 output with no clipping, overlap or text under 12px
9. "Al-Kafi - Hadith 4, Book 2, Chapter 1" fits 1024x768 output with no clipping, overlap or text under 12px

Presenting types the query into the console search, waits for the result, and
presses Enter. Each fit step resizes the output, waits for two identical
measurements, then runs the fit check.

## Fit check

`pnpm qa:fit --session <name>` runs the same check on the active tab and prints
JSON: `pass`, `fontPx` per block (`ar`, `en`, `footer`), and `problems`. Problem
kinds: `clipped` (text past a clipping edge, with `side` and `overflowPx`),
`overlap` (two blocks share pixels), `below_min_font` (Arabic or English under
12px; the footer is exempt), `page_scroll`, `no_text`, and `no_live_output`.

## What good looks like

All nine steps pass. In every screenshot, the last line of English sits fully
inside the frame and above the footer, Arabic stays readable, and nothing
touches an edge.

On `main` at 7b0486c (2026-12-14, after auto-fit), steps 4, 5, 8 and 9 fail.
Nothing clips, but Arabic and English shrink to 9 to 11px at 1280x720 and
1024x768, and the console warns that the text is under the 12px minimum. #217
decides whether that result is a bug or the expected outcome.

## Evidence

Attach the `NN-<text>-<size>.png` screenshot for every failed step, plus the
printed problems JSON.

## Known quirks

- agent-browser has one viewport per session, so resizing `/output` resizes the
  console tab too. That is fine here; the console is not measured.
- Present opens `/output` as a second tab. Background tabs are throttled and
  stop syncing; the script runs `agent-browser tab keep live <tab>`.
- The local corpus has no long dua. Ziyarat Ashura lines are under 120
  characters; Dua Kumayl needs the cloud corpus.
- Arabic waqf marks render as boxes unless Noto Naskh Arabic is installed.
- Errors such as `CDP connection closed`, `no response came back`, or a
  first-step `Wait timed out` mean the browser died or agent-browser lost a
  reply, usually from memory pressure. Rerun once before reporting an app bug.

## Open questions

- Should the flow also cover the Full layout, or a long custom announcement?

## Teardown

```bash
pnpm qa:server stop --port 5173
```
