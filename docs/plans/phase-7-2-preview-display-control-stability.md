# Phase 7.2 Preview Display Control Stability

## Goal

Make preview and display controls understandable and stable under ordinary
operator changes.

## Product Decisions

- The visual preview should show the exact live output composition by default.
- Operator readability should come from a separate bounded text summary that
  shows the main slide text, not from zooming or cropping the visual preview.
- Arabic and English visibility controls belong in Display settings beside
  layout, color, and text-fit controls. They should be an exclusive segmented
  choice (`Both`, `Arabic`, `English`) instead of independent checkboxes so the
  UI cannot imply that output text can be fully disabled.
- Auto text fit needs source/readable overrides so an operator can keep Arabic
  or English/readable text automatic while manually tuning the other group.
- Display changes must not blank, remount, or visibly flash the preview.

## Scope

- Remove the Readable/Exact preview toggle from the main preview header.
- Add a compact, readable slide-text panel under the visual preview, capped so
  dense slides do not create a second long scrolling surface.
- Move Arabic and Translation visibility into Display settings with an exclusive
  output-language selector.
- Add Arabic and English/readable auto-fit toggles and keep the existing text
  amount/balance controls when automatic fitting can still use them.
- Add a browser smoke test that exercises language toggles, text amount, and
  balance while asserting the visual preview stays mounted and nonblank.
- Add huge dual-language verse coverage in unit tests and the browser smoke so
  long Arabic plus translation content remains bounded.

## Non-Goals

- No live output route changes.
- No content model changes.
- No provider, database, or follow-room behavior changes.
- No new visual-template system.

## Verification

- Unit tests cover per-language auto-fit behavior and persisted settings.
- Component tests cover the Display settings copy/control surface.
- Browser smoke test checks no preview blank/remount during display changes.
- Browser smoke test presents Qur'an 2:282 to cover a long real verse.
- Desktop and mobile screenshots confirm the controls are findable and the
  preview remains clear.
- `pnpm verify` passes before merge.
