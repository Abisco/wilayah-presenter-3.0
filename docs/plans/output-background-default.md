# Output Background Default (#186)

## Phase

Name: Output background default for OBS Browser Source use

Status: in progress

Owner: Wilayah Presenter maintainers

## Goal

Make `/output` usable as an OBS Browser Source layered over a camera. The AV team
default is a solid black stage, with the colour changeable. Today `/output`
draws the green themed pattern stage on a cream page background.

## Maintainer Decision (issue #186 comment)

- Black is the default output background, with no pattern unless chosen.
- The colour stays changeable.
- The page background does not leak outside the stage.
- A transparent background choice is optional.
- A render check at lower-third size.

## Non-Goals

- A Transparent background choice (optional in the decision, see Decisions).
- Single-monitor OBS support, which is the open decision in #206.
- Changes to layouts, text fit, templates or the background image catalog.

## Work Atoms

One PR:

1. `defaultOutputBackgroundColor` (`#000000`) becomes the display default, so
   no pattern, background image or ornament renders until one is chosen.
2. Saved sessions: version 5 keeps an explicit "Style background" choice.
   Older saved sessions had `null` as the untouched default, so they read as
   the new default.
3. The `/output` document paints the chosen colour on `html`/`body`, so the
   cream operator page colour never shows around or behind the stage.
4. Render check at a 1280x720 lower-third output, plus a QA screenshot.
5. Help menu copy and the Background colour labels say what the default is.

## Decisions

- Decision: default `outputBackgroundColor` to `#000000` instead of adding a
  new "plain" background mode.
- Why: the colour override already suppresses the template pattern, background
  images and the ornament, so the default needs no new rendering path.
- Tradeoff: "Style background" (the green pattern) becomes an explicit choice
  stored as `null`, and background images clear the colour when picked.
- Consequence: future background features must treat a set colour as "plain".
- Revisit trigger: a Transparent choice, which needs a non-hex value.

- Decision: migrate saved `null` colours from sessions older than version 5 to
  black.
- Why: those sessions never chose the pattern, they just had the old default,
  so leaving them alone would defeat the decision for existing operators.
- Tradeoff: an operator who deliberately chose "Style background" before this
  change sees black once and must pick the style again.
- Revisit trigger: reports of lost style choices.

- Decision: paint the colour on the `/output` document rather than only on the
  stage.
- Why: the stage covers the viewport, but the cream `:root` colour leaks in the
  empty-session state, on overscroll and under small mobile layouts.
- Tradeoff: one small effect that touches `documentElement` and restores it.
- Consequence: a later Transparent choice sets the same document colour to
  `transparent`, which OBS needs to see through.

- Decision: leave Transparent out of this PR.
- Why: the decision calls it optional, and it needs a non-hex value in saved
  state, a preview treatment and a new alpha render check.
- Consequence: left as follow-up work; Chroma green stays the keyable option.

## Test Plan

- Display defaults are black and `parsePresenterSessionState` migrates old and
  keeps new sessions as described above.
- `OutputFrame` default render has the black background and no gradient,
  image or ornament, at lower-third size.
- Document background helper returns the chosen colour, or transparent.

## Verification

`pnpm verify`, QA flows `long-text-fit` and `dual-monitor`, and before/after
`/output` screenshots at 1280x720 by hand, as the `obs-crop` flow is a stub.
