# Flow: Announcements

Status: partly scripted. The Notices tab is covered by `quick-present` steps 64 to 68 (Add to
Queue against Present now, the draft surviving tab and mode switches, timers, geometry). The
rest is by hand with the commands at the end.

**Who:** an organiser who interrupts the programme with a parking notice, a
prayer-time reminder, or a countdown, then returns to the recitation.

**Why it matters:** announcements are short-lived. If returning leaves the
output in the wrong layout, every item after it looks wrong.

## Intent

Prove an announcement can be written, presented and dismissed, and that the
output returns to the previous item in its previous layout.

## Draft steps

1. Open the console at 1440x900 and Present `/output`.
2. Note the live item and its layout (`data-layout` on the live output section).
3. Open the Notices tab with Alt+4, fill "Parking notice" and a body, and press Present now
   (Add to Queue only queues it).
4. Screenshot `/output` and run the fit check.
5. Select the earlier item in the Library (or press Blank) and confirm the output shows it in its
   earlier layout.

## What good looks like

The notice is readable and fits, no loading state appears, and selecting it again restores
both the item and the layout. Switching tabs or modes never clears the draft; only Clear does.

## Open questions

- On 2026-12-14, presenting custom content changed the global layout for good
  ([#183](https://github.com/Abisco/wilayah-presenter-3.0/issues/183)). It is
  fixed, and `WILAYAH_DISPLAY_STABILITY_SCENARIO=layout pnpm
mock-run:display-stability` asserts it. Should this flow assert it too?
- Do timers and countdowns belong here or in their own flow?

## Drive it by hand

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
mkdir -p tmp/qa/announcements
agent-browser --session qa-announcements set viewport 1440 900
agent-browser --session qa-announcements open http://127.0.0.1:5173/
agent-browser --session qa-announcements snapshot -i     # element refs such as @e12
agent-browser --session qa-announcements screenshot tmp/qa/announcements/01-console.png
pnpm qa:fit --session qa-announcements                    # overflow check of the active tab, JSON
agent-browser --session qa-announcements close && pnpm qa:server stop --port 5173
```

The console is `/` and the output is `/output`. **Output** (or the F key)
opens `/output` as a second tab; run `agent-browser --session qa-announcements tab keep
live t2` or it stops syncing in the background. The viewport is shared by both
tabs. Refs go stale after switching tabs, so snapshot again. Click hidden radio
inputs through their label.
