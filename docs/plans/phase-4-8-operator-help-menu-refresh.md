# Phase 4.8: Operator Help Menu Refresh

Status: in progress

Parent phase: after the Phase 4.5 operator chrome pass and current Phase 7
operator updates.

## Goal

Make the help popover useful for a non-technical room operator. It should answer
"what do I press next?" without becoming a manual or competing with the live
preview.

## Current Context

The current help popover lists a few terms and then shows every shortcut. Since
that landed, the operator surface has grown: search covers more sources, the
tools panel now owns Playlist, Display, Recitations, and Announcements, latest
`main` adds visible text-fit, background, timer, and salaat-countdown work, and
the open Phase 7 PR stack adds audience follow rooms beside `Present`.

Open PRs considered:

- #133 account popover workspace summary
- #135 workspace-admin mock-run closeout
- #140 through #145 follow-room adapters, operator controls, audience route, and
  live sync

## Product Decisions

- Decision: start help with "What is Wilayah Presenter?", "How to use it", and
  "Advanced features" before specific control groups.
- Why: new volunteers usually think in tasks, not product nouns such as
  repositories, snapshots, or display contracts, and the first question is often
  what the screen is for.
- Tradeoff: the menu is less exhaustive than a documentation page.
- Consequence: future controls should join the closest task group with one plain
  sentence, not a new long section.
- Revisit trigger: if the popover grows beyond one quick scroll on a phone.

- Decision: use an always-visible start section plus expandable "More help"
  topics instead of tabs.
- Why: tabs keep the popover short, but they hide the full help map. Expandable
  topics let an operator see what help exists, then open only the part they need.
- Tradeoff: opening a topic can make the popover scroll on a phone.
- Consequence: advanced topics should be broken into small named parts inside
  their own expandable section instead of compressed into one paragraph.
- Revisit trigger: if the help popover becomes a full documentation surface or
  needs deep cross-linking.

- Decision: describe follow rooms as "share to phones" in user-facing help.
- Why: the feature is for people following the current item on their own device;
  the database and realtime model do not belong in operator copy.
- Tradeoff: maintainers must map this plain label back to the `Follow` code path
  when debugging.
- Consequence: help and future PR copy should avoid implementation terms unless
  the audience is a maintainer.
- Revisit trigger: if the visible control name changes from `Follow`.

- Decision: keep keyboard shortcuts secondary and collapsible.
- Why: shortcuts help power users, but the first read should explain the screen.
- Tradeoff: a shortcut takes one more click to inspect.
- Consequence: new shortcuts should still be listed, but the popover should lead
  with workflows.
- Revisit trigger: if user testing shows operators look for shortcuts first.

- Decision: every user-visible feature change must check whether the operator
  help menu needs an update.
- Why: the presenter surface changes quickly, and stale help makes the app feel
  harder than it is.
- Tradeoff: every feature PR has one more review question.
- Consequence: feature PRs either update the help menu or explicitly state that
  no help-menu change was needed.
- Revisit trigger: if Wilayah Presenter gets a separate full documentation
  surface with ownership for operator-facing guidance.

## Scope

Must ship:

- replace the term-only help list with short task groups
- include current operator features: search, Browse, Playlist, preview,
  next/previous, Present, display settings, backgrounds, text fit, recitations,
  announcements, timers/countdowns, feedback, and account/save expectations
- account for the active follow-room PR stack with plain "share to phones" copy
- keep shortcuts discoverable without letting them dominate the popover
- keep help off the live output route

Out of scope:

- adding new follow-room behavior
- changing the live output renderer
- building a full documentation page
- provider setup or analytics changes

## PR Shape

One focused UI/copy PR. If it is stacked on the follow-room work, the parent is
`codex/phase-7-18-follow-room-live-sync`; otherwise the follow-room sentence must
remain conditional enough that it does not promise a missing control.

## Validation

- `pnpm typecheck`
- focused presenter/app tests if existing tests cover the touched copy
- browser screenshot with help popover open at desktop width
- browser screenshot with help popover open at narrow width
- quick visual check that the popover does not introduce horizontal overflow and
  the live output route remains unchanged
