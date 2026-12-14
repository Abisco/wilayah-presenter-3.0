# Flow: Dual Monitor

**Who:** a booth volunteer with a laptop wired to a projector or TV. The console
stays on the laptop screen and `/output` runs full screen on the second display.

**Why it matters:** this is the default majlis setup. If `/output` scrolls,
shows a loading or empty state, or stops following the console, the hall sees
it.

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
pnpm qa:flow dual-monitor --port 5173 --session qa-dual-monitor
```

It prints `PASS`, `FAIL` or `SKIP` for each step below, with the reason under a
failure, and exits 1 if any step failed. Screenshots and `report.json` go to
`tmp/qa/dual-monitor/`. A failed step also saves `NN-failed.png`. A failed setup
step (1, 2 or 5) skips the steps after it; steps 3 and 4 never block.

## Steps

1. Console opens at 1440x900 with no page scroll
2. Present opens /output in a second window
3. Output fills the screen with no scrollbars, loading text or empty state
4. Output shows the same item as the console
5. Next on the console moves the output to the next item

Step 2 clicks the green **Present** button (title "Open the live output
window"), then sizes the browser to 1920x1080. Step 5 clicks the **Next** card
(label starts `Next:`) on the console and waits for `/output` to follow.

## What good looks like

Open each screenshot and check what the script cannot:

- `01-console-1440x900.png`: preview visible without scrolling, nothing clipped.
- `02-output-1920x1080.png`: Al-Fatihah 1:1, Arabic above English in the lower
  third, readable at a distance, nothing cut at any edge.
- `05-console-after-next.png` and `05-output-after-next.png`: both on
  Al-Fatihah 1:2.

## Evidence

Attach `02-output-1920x1080.png` and `05-output-after-next.png` to the PR, plus
the printed PASS/FAIL lines.

## Known quirks

- agent-browser has one viewport per session, not per tab. The script resizes
  before each screenshot, so do the same when driving by hand.
- Present opens `/output` as a second tab. Background tabs are throttled and
  stop syncing; the script runs `agent-browser tab keep live <tab>` to prevent
  that.
- A real second display cannot be tested headless. Full screen means the stage
  fills the viewport; check a real projector by hand before an event.
- Arabic waqf marks render as boxes unless Noto Naskh Arabic is installed
  (`~/.fonts` on Linux).
- Errors such as `CDP connection closed`, `no response came back`, or a
  first-step `Wait timed out` mean the browser died or agent-browser lost a
  reply, usually from memory pressure. Rerun once before reporting an app bug.

## Teardown

```bash
pnpm qa:server stop --port 5173
```
