# Flow: Blank and Present

**Who:** a volunteer running the console in a dim hall who needs to clear the
screen at once, for a pause, a talk or a handover, and bring the next slide back
with one action.

**Why it matters:** blank is a live-safety control (#229, part of the console
redesign #226). The hall must see only the output's background when the operator
blanks. The operator must never be left guessing: the console says
"On air: Blank" and the Blank control reads as pressed. Presenting, stepping or
pressing B again must bring a slide back, and a refresh must never turn a blank
into text.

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
pnpm qa:flow blank-and-present --port 5173 --session qa-blank-and-present
```

It prints `PASS`, `FAIL` or `SKIP` for each step below, with the reason under a
failure, and exits 1 if any step failed. Screenshots and `report.json` go to
`tmp/qa/blank-and-present/`. A failed step also saves `NN-failed.png`. Every step
after the first depends on the one before it, so a failure skips the rest.

## Steps

1. Console opens and Present opens /output in a second window
2. Typing 2:255 in search and pressing Enter puts Al-Baqarah 2:255 on /output
3. The Blank button empties /output and the console says On air: Blank
4. Presenting 2:255 again unblanks and puts it back on /output
5. B blanks the output
6. B again unblanks and brings 2:255 back
7. B blanks the output once more
8. Next while blanked unblanks and shows 2:256
9. B blanks the output before a refresh
10. Refreshing /output while blanked keeps it blank, and no frame ever shows text or a loading message
11. Refreshing the console while blanked still says On air: Blank
12. B after the refresh unblanks and brings 2:256 back
13. Enter while blanked, with 2:256 selected and on air, only unblanks it
14. Ctrl+B and Cmd+B do not blank the output
15. B while typing in the search field types the letter and does not blank
16. Browsing another result while blanked keeps the output blank
17. Start while blanked unblanks and puts the first Queue row, 2:255, on /output
18. A blank with nothing on air shows a blank output, not "No live content selected"

Each step acts on the console tab and asserts both windows. The console is
driven at 1440x900 and the output is checked at 1920x1080.

On the console, blanked means the on-air line reads exactly `On air: Blank`, its
screen-reader announcement (`role="status"`) reads `Output is blank`, and the
Blank button has `aria-pressed="true"`. Unblanked means the line does not say
Blank, the announcement reads `Output is live` and the button is not pressed.

On `/output`, blank means a `main[data-output-state="blank"]` element, no
`Live output` section, no visible text at all, and the body background computed
as black (`rgb(0, 0, 0)`, the default output background). Text such as "loading"
or "No live content selected" fails the step, because blank must never look like
an idle or loading output. Unblanked means the `Live output: <title>` section
shows the expected verse.

Steps 5 to 7 and 9 press `b` after dropping focus from the search box, since
hotkeys ignore typing targets. Step 8 clicks the **Next** card. Steps 10 and 11
reload each tab with the session blanked, which proves the blank survives a
refresh on the output window and on the console.

Step 10 checks more than the end state. It reloads `/output` in a full-window
iframe on the output tab and watches every document that load creates, from the
moment the document exists: a `MutationObserver` on each new document, backed by
a 1 ms poll and a frame loop. Any state with visible text, a `Live output`
section or a loading message fails the step, and so does any sampled frame, once
the document has a body, whose document element is not painted the blank colour
(the operator cream before React mounts; an inline script in `index.html` paints
it first), and so does a load that never reaches the blank. agent-browser cannot add an init script to a running
session, so the iframe stands in for a reload; it runs the same code against the
same storage. Then it reloads the real tab and checks the end state.

Step 13 blanks with `b`, then presses Enter with 2:256 both selected and on air:
the hall only unblanks, and the unit tests pin that the on-air look of a
present-now item survives it. Step 14 presses Control+B and Meta+B with focus
outside the search box and waits 400 ms, so a wrongly fired hotkey has time to
reach the other window. Step 15 also checks that the `b` landed in the search
field. Step 16 types `1:1` in search and clicks that result by its id
(`quran:1:1`; typing `1:1` also ranks Al-Baqarah 2:1 first), which only selects
it (the **Selected** card reads Al-Fatihah 1:1), then checks the output stayed
blank; the unit tests cover `select` on a blanked session. Step 17 adds 2:255 to the Queue from the search results, checks the console still says
**On air: Blank**, clicks **Start**, and expects the blank gone and 2:255 on `/output`; it removes
the row afterwards. Step 18 edits the stored session to
`live: null` to model "never presented", first reloads with it unblanked to
prove the edit leaves the idle message, then reloads blanked and expects the
blank output.

## What good looks like

- `03-console.png`: the preview header reads "On air: Blank" in red, the Blank
  button is filled red, and the preview still shows the selected slide, so the
  stage does not move when the output is blanked.
- `03-output.png`: a plain black screen. Nothing else.
- `04-output.png`: Al-Baqarah 2:255 back, laid out as before.
- `10-output.png`: still black after the reload, not a flash of text.
- `17-console.png`: Start has unblanked the console and the Queue row is on air.
- `18-output.png`: black again, with nothing on air.

## Evidence

Attach `03-console.png` and `03-output.png` to the PR, plus the printed
PASS/FAIL lines.

## Known quirks

- agent-browser has one viewport per session, not per tab. The script resizes
  when it switches tabs, so do the same when driving by hand.
- Present opens `/output` as a second tab. Background tabs are throttled and
  stop syncing; the script runs `agent-browser tab keep live <tab>` to prevent
  that. Refs go stale after switching tabs, so snapshot again.
- After a cold start Present can open the second tab blank and never navigate it. The
  script handles that in `openOutputWindow`: it polls fresh `tab list` calls for 10
  seconds, then closes the blank tab and clicks the Output button again, up to four
  times. Only if all four fail does the step report `Present opened no /output tab`,
  and then it is worth an app bug report.
- Errors such as `CDP connection closed`, `no response came back`, or a
  first-step `Wait timed out` mean the browser died or agent-browser lost a
  reply, usually from memory pressure. Rerun once before reporting an app bug.
- The follow room is not covered here. Blank reaching a follow room device is
  covered by unit tests of the room publish input and the audience view.

## Teardown

```bash
pnpm qa:server stop --port 5173
```
