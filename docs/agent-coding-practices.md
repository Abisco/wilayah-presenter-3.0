# Agent Coding Practices

These rules apply to every coding agent working in this repo.

## Reviewable PRs

Break implementation into reviewable PRs. The default target is:

- roughly 10 files or fewer
- roughly 500 changed lines or fewer
- one clear review theme per PR

Prefer a small stack over one large PR. Good stack slices include:

- phase plan only
- tooling/config only
- domain contracts and tests
- data adapters and tests
- one UI workflow
- one renderer/output layout family
- docs update for the feature just built

If a PR needs to exceed the size target, the phase plan and PR body must explain
why it cannot be split further. "It was faster" is not a valid reason.

## UI Screenshot Validation

Every UI-affecting PR must include screenshot validation before it is considered
ready. This includes CSS, layout, output rendering, controls, navigation, and
copy changes that affect visible screens.

Minimum screenshot set:

- desktop operator viewport
- narrow viewport
- any changed live-output layout
- lower-third over a busy/video-like background when lower-third behavior is
  affected

For each screenshot pass, the agent must check:

- no horizontal overflow
- no clipped headings or controls
- no overlapping text
- live output remains visually dominant where relevant
- the default path feels modern and approachable, not like a dense admin panel
- advanced controls are hidden or grouped unless they are needed for the main
  flow
- Arabic and translation text remain readable
- long text has a deliberate behavior

If screenshots reveal issues, fix them before asking for review. If screenshot
capture tooling fails, either fix the tooling or explicitly mark the PR as not
ready for UI review.

## Sharing Visual Evidence

When the user asks about design, visuals, clutter, layout quality, or "how it
looks", provide screenshots directly in chat and ask design questions before
locking in the direction.

Do not rely only on a verbal description for UI work. The agent should look at
the rendered page and give its own critique.

## PR Readiness

A PR is not ready until:

- the phase plan atom matches the work
- the PR is small enough to review or explains why it is not
- `pnpm verify` passes, unless a failure is documented and accepted
- UI screenshots are captured for visible changes
- mandatory review findings are fixed
- remaining questions for the user are listed plainly
