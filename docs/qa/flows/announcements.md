# Flow: Announcements

Scripted: `pnpm qa:flow announcements` covers the return to an earlier item and the drafts. The
Notices tab itself (Add to Queue against Present now, timers, geometry) is covered by
`quick-present` steps 65 to 73. Run commands are at the end.

**Who:** an organiser who interrupts the programme with a parking notice, a
prayer-time reminder, or a countdown, then returns to the recitation.

**Why it matters:** announcements are short-lived. If returning leaves the
output in the wrong layout, every item after it looks wrong.

## Intent

Prove an announcement can be written, presented and dismissed, and that the
output returns to the previous item in its previous layout.

## Steps

1. Console opens, Present opens /output, and the live item and its layout are noted
2. The Notices tab takes a notice, and Present now puts it on /output in its own layout, fitting
3. Presenting the earlier slide again restores its item and layout, and the notice draft is still in the Notices tab
4. New set keeps a pasted set across closing, and neither editor clears without its own button

## What good looks like

The notice is readable and fits, no loading state appears, and selecting it again restores
both the item and the layout. Switching tabs or modes never clears the draft; only Clear does.

## Open questions

- On 2026-12-14, presenting custom content changed the global layout for good
  ([#183](https://github.com/Abisco/wilayah-presenter-3.0/issues/183)). It is
  fixed, and `WILAYAH_DISPLAY_STABILITY_SCENARIO=layout pnpm
mock-run:display-stability` asserts it. Should this flow assert it too?
- Do timers and countdowns belong here or in their own flow?

## Run

```bash
pnpm install --frozen-lockfile && pnpm qa:server start --port 5173
pnpm qa:flow announcements --port 5173 --session qa-announcements
pnpm qa:server stop --port 5173
```

Screenshots and `report.json` go to `tmp/qa/announcements/`. The fit check of an open
`/output` is also `pnpm qa:fit --session qa-announcements`.
