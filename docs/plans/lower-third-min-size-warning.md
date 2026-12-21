# Lower-Third Minimum Size Warning

Implements #217. The maintainer decision of 2026-12-14: keep the fixed
lower-third band, allow text under 12px as a last resort, and make the console
say so loudly with a one-click way out.

## Decision

- The band never changes height and nothing on the live output moves, resizes
  or gains a badge. Only the console changes.
- When the preview's fit result is `below_floor` or `overflow`, a warning shows
  under the preview with "Show only Arabic" and "Show only English". The
  existing badge on the preview stays.
- The actions only change `showArabic` / `showTranslation` when the operator
  clicks. They are disabled when they could not change anything: the language
  is already the only one showing, or the slide has no text in it.
- The warning sits in a slot of fixed height that is always rendered, so the
  preview does not jump when a slide triggers it. While text fits, the slot
  shows a quiet one-line status.

## Tradeoff

Long verses can still be unreadable on a 720p stream if the operator ignores the
warning. The reserved slot costs vertical space in the console. OBS compositing
stays stable because the band height never changes. Revisit if the AV team
reports unreadable text in practice.

## Slices

One PR:

1. Pure logic in `services/text-fit-warning.ts`: when to warn, what each
   action sets, when it is disabled. Unit tests first.
2. `TextFitWarning` and `OutputPreviewWithFitWarning` components, wired into the
   console preview. The preview frame reports its fit result through
   `onTextFitChange`.
3. `long-text-fit` passes a below-minimum step only when the console shows the
   warning and both actions; `docs/qa/flows/long-text-fit.md` says so.
4. Help-menu "Text size" copy mentions the warning.

## Out of scope

Changing the 12px floor, the fit engine, or the band height. A second warning
inside the output window.
