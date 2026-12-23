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
6. The console stage does not move when the selection differs from what is on air
7. The console stage does not move or resize for a 16:9, 16:10 or 4:3 output window
8. The console stage does not move when the text-size warning appears or goes
9. The left column clips nothing in the Library, the set form and the Notices tab with every section open, at 1280, 1440, 1024 and 390
10. A real click on Next or a Library row moves no slot and no scroll container, at 1024x768 and 1440x600
11. A real click on Add, Start, a Queue row or Remove moves no slot and no scroll container, and the Queue clips nothing, at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844
12. Add to Queue and Present now sit apart and do not move for 600ms after typing in the Notices tab, at 1440x900, 1280x720, 1024x768 and 390x844
13. A real click or key on a Library tab, a hadith row or Load later hadith moves no slot and no scroll container, at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844
14. A real click or key on the Recitations tab, a set slide, New text, New set, Edit or Back moves no slot and no scroll container, at 1440x900, 1280x720, 1024x768, 1440x600 and 390x844

Step 10 reloads the console at each size and fails if loading alone scrolled the page or any scrollable ancestor of the stage. It then makes a real click on **Next** (and, after scrolling it into view, on a Library row), waits 900 ms, and fails if any stage slot rect or ancestor `scrollTop` moved (`readConsoleGeometry`, `expectGeometryUnmoved`). The Library list must scroll only itself: `scrollIntoView` on a row also scrolls the console and the page when the list is below the fold.

Step 11 does the same for the Queue (#234). At each size it reloads the console, adds 2:255 and 2:260 from the search results, scrolls **Start** into view (the Queue sits below the
fold at 1024px), and makes a real click on **Start**, on the second Queue row's select button and
on its **Remove** button, comparing the stage slot rects and every ancestor `scrollTop` against
the state just before each click, and fails if any control or text in the Queue panel sticks out of it or
is cut off, or the page scrolls sideways (`readQueueClipping`). It removes the rows again, so the Queue is empty for any later run.

Step 12 guards the one control in the Notices tab that goes on air. At each size it opens the Notices tab (the announcement form moved there from Tools with #233), types a title and text, waits 150ms for the browser's one-off scroll to reveal the field, then fails if the **Add to Queue** or **Present now** rect moves in the next 600ms, or if the two are fewer than 40px apart. The tools column used to scroll smoothly, so focus scrolling kept moving the form for a few hundred milliseconds after typing, and a click aimed at Add to Queue could land on Present.

Step 14 guards the Recitations tab and the editors (#235). At each size it seeds one set in the local deck library the output reads, reloads the console and, with each target scrolled into view first, makes a real click on the **Recitations** tab, on a set slide, on **New text**, presses Esc, then **New set**, **Back**, **Edit** and Esc again. After each it waits 900 ms and fails if any stage slot rect or ancestor `scrollTop` moved, or if the editor that should be open is not. The editors replace the Library list inside the Library panel, so opening one must never change the stage or scroll the page.

Step 13 guards the Library's tabs and hadith list (#232). At each size it reloads the console and, with each target scrolled into view first, makes a real click on the **Hadith** tab, on **Load later hadith** and on a hadith row, then presses Alt+1 and Alt+2. After each it waits 900 ms and fails if any stage slot rect or ancestor `scrollTop` moved, and checks the pressed tab is the one the key or click named. The hadith list pages and prepends inside its own scroller, so a click there must never scroll the console.

Step 7 also checks the drawn output canvas fits the preview slot in both width and
height. Step 9 first checks the Library panel (search box, surah picker and rows) the same way, then opens the set builder with **Details** expanded, then the Library's Notices tab with
**More options** expanded in Text and Timer mode, at four widths including 390px, and fails if any input, select, textarea or button sticks out of the left
column, clips its value or label, or makes the column scroll sideways
(`readLeftColumnClipping`).

Steps 1 and 5 read what the console says is **on air** (`p[data-on-air-state]`),
not the preview, which follows the selection. Step 4 compares that with what the
`/output` tab shows (`Live output: <title>`), and step 5 waits for the console's
on-air line to change before it waits for `/output` to follow. Every title helper
in `scripts/qa/operator-console.ts` names its source: `readOutputTitle` reads
`/output`, `readOnAirTitle` the console's on-air line, `readSelectedTitle` the
console preview.

Steps 6 to 8 check the fixed geometry of the console stage (#230): the status
row, the preview slot, the action row and the text-size warning slot must have
exactly the same rectangle at 1440x900 whether the selection is what is on air or
not (6), whichever aspect ratio the output window has (7), and whether the
warning shows or not (8). The preview slot is always 16:9 and letterboxes the
output inside it; step 7 also checks the drawn output has the window's aspect
ratio and fits the slot. The harness shares one viewport between tabs, so
steps 7 and 8 make the console receive the output window's size report directly
(`simulateOutputViewport`) instead of resizing a real second window.

Step 2 clicks the header **Output** button (title "Open the live output
window"), then sizes the browser to 1920x1080. Step 5 clicks the **Next** card
(label starts `Next:`) on the console and waits for `/output` to follow.

## What good looks like

Open each screenshot and check what the script cannot:

- `01-console-1440x900.png`: preview visible without scrolling, nothing clipped.
- `02-output-1920x1080.png`: Al-Fatihah 1:1, Arabic above English in the lower
  third, readable at a distance, nothing cut at any edge.
- `05-console-after-next.png` and `05-output-after-next.png`: both on
  Al-Fatihah 1:2.
- `07-console-4x3.png`: the same stage as 16:9, with the preview letterboxed in
  the same box.
- `08-console-warning.png`: the warning in its slot, the action row and the Library
  where they were.

## Evidence

Attach `02-output-1920x1080.png` and `05-output-after-next.png` to the PR, plus
the printed PASS/FAIL lines.

## Known quirks

- After a cold start Present can open the second tab blank and never navigate it. The
  script handles that in `openOutputWindow`: it polls fresh `tab list` calls for 10
  seconds, then closes the blank tab and clicks the Output button again, up to four
  times. Only if all four fail does the step report `Present opened no /output tab`.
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
