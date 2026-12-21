# Present Now Keeps The Operator Layout

Tracks [#183](https://github.com/Abisco/wilayah-presenter-3.0/issues/183), part
of [#172](https://github.com/Abisco/wilayah-presenter-3.0/issues/172).

## Goal

Presenting an announcement or a deck set never changes the layout the operator
chose in Display. Content that prefers another look gets it while it is on air,
and Return brings back the operator's layout.

## Decisions

- `display.outputLook` is only the operator's layout. A look that content asks
  for is layered on top when the session state is read for rendering
  (`services/output-look-resolution.ts`), so there is nothing to restore and no
  way to forget to restore it.
- "Present now" stores its look in `temporaryOutputLook`, which is dropped as
  soon as anything else is presented. Playlist entries already carry
  `outputLookOverride`; selecting one no longer writes it into
  `display.outputLook` either.
- The Layout control shows the look on air, and says so when the live item set
  it. Choosing a layout wins: it sets the operator layout and drops the live
  item's own look, for that item only.
- A deck chorus keeps the look on air (`keepOnAirLook`), as it did when the look
  was global.

## Atom (one PR from `main`)

- `services/output-look-resolution.ts` and its test, plus the state field,
  persistence and hook wiring.
- Two lines in `presenter-app.tsx` (present-now) and one hint component.
- The `layout` scenario of `pnpm mock-run:display-stability`.

## Validation

`pnpm verify`, the `layout` scenario of `pnpm mock-run:display-stability`, and
the announcements and dual-monitor QA flows. Help menu: the Layout entry says
what announcements and decks can do and that the operator's pick wins.
