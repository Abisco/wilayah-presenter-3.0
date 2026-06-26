# Phase 5.3: Manual Timer Announcements

Status: planned
Owner scope: personal open-source project
Date: 2026-06-26

## Goal

Add manual countdown timers to Announcements so an operator can quickly present
text such as `Maghrib in:` with a live countdown and optional supporting text.
Timers are manually configured by the operator and start when they are presented,
not when they are drafted, saved, or added to a playlist.

## Problem Frame

Mosque and house-majlis operators often need a short live utility display:
`Maghrib in: 31:44`, `Program resumes in: 10:00`, or `Break ends in: 05:00`.
The current announcement flow handles static text well, but a countdown cannot
be modeled as static announcement text without either stale playlist entries or
per-second session broadcasts.

This phase should make timers feel like part of Announcements while preserving
the live-output rules: no loading states, no silent clipping, and no
provider-generated text going live.

## Requirements

### Manual Timer Authoring

- R1. The Announcements tool supports a timer announcement mode with custom
  label text, custom duration, and optional supporting text.
- R2. Duration entry is manual, finite, and operator-facing as hours plus
  minutes, with validation for empty, zero, negative, malformed, or
  unreasonably long durations.
- R3. Saved timer drafts and quick starts store the manual label, duration, and
  supporting text, not an active countdown end time.

### Live Behavior

- R4. A timer starts when the operator presents it, including when a queued
  timer becomes the selected playlist item.
- R5. The live output and operator preview count down in real time from a stable
  `endsAt` value and show `Starting Soon` when the timer reaches zero.
- R6. Timer output works in `alert-banner`, `lower-third`, `lower-third-left`,
  and `full` looks without clipping or overlapping the label, digits, or
  supporting text.
- R7. Active timer instances retain `startedAt`, `endsAt`, and duration data so
  a future follow-room snapshot or late-joining audience client can derive the
  correct remaining time.

### Boundaries

- R8. Timer announcements remain manual-only; this phase does not calculate
  prayer times, ask for location, call namaaz/prayer-time APIs, or read calendar
  integrations.
- R9. Timer announcements remain ordinary operator-controlled content; no AI or
  provider output can generate live timer text.
- R10. Existing static announcement, custom text, lecture note, and quick-start
  behavior continues to work.

## Key Technical Decisions

- Decision: Represent manual timers as an announcement variant, not a new
  top-level content kind.
  Why: Announcements already own quick operational text, saving, templates,
  playlist insertion, and alert-banner defaults.
  Tradeoff: The announcement draft and content contracts gain timer-specific
  fields.
  Consequence: Future announcement variants should extend the announcement
  draft model rather than adding parallel content kinds.
  Revisit trigger: if timers later need scheduling, recurrence, room rules, or
  provider-backed prayer-time behavior.

- Decision: Store timer drafts as duration specs and create live timer instances
  only when presented.
  Why: A queued timer that starts when added to the playlist may expire before it
  reaches the output.
  Tradeoff: Presenter state needs a small activation step when a timer becomes
  live.
  Consequence: Saved timer drafts are reusable; active timer instances carry a
  stable `endsAt` timestamp.
  Revisit trigger: if operators ask for absolute target-time timers such as
  "count down until 8:15 PM".

- Decision: Let the output renderer update the displayed countdown from local
  time instead of broadcasting every second.
  Why: The output window and preview can derive the same remaining time from
  `endsAt`, avoiding noisy session writes.
  Tradeoff: Timer rendering becomes time-aware instead of purely static text.
  Consequence: Timer render blocks must be explicit and tested so ordinary
  religious/content rendering stays deterministic.
  Revisit trigger: if remote follow rooms need server-authoritative countdown
  synchronization.

- Decision: Make active timer timestamps audience-safe future snapshot data.
  Why: a user who joins a follow room after the timer starts must see the same
  remaining countdown as the room, not a fresh timer that starts on join.
  Tradeoff: timer live instances need a small stable payload beyond display
  text.
  Consequence: future follow-room snapshots can include timer timing metadata in
  the sanitized current item payload without exposing private operator state.
  Revisit trigger: if follow rooms adopt server-authoritative clocks or drift
  correction.

- Decision: Include cloud saved-announcement compatibility in scope.
  Why: current signed-in announcement saves use `saved_announcements`, so timer
  drafts would otherwise work locally but fail or lose data across cloud saves.
  Tradeoff: this requires a small Supabase migration and adapter test update.
  Consequence: linked development environments need the migration before
  cloud-saved timer drafts can be smoke-tested.
  Revisit trigger: if timer saves are intentionally kept local-only for beta.

## High-Level Technical Design

```mermaid
flowchart TB
  Draft["Timer draft: label, duration, supporting text"]
  Saved["Saved announcement or quick start"]
  Queue["Playlist entry references draft content"]
  Present["Present now or select queued item"]
  Instance["Live timer instance with startedAt and endsAt"]
  Frame["Presentation frame includes countdownTimer block"]
  Output["Output and preview render remaining time from local clock"]
  Snapshot["Future follow snapshot carries startedAt and endsAt"]
  Follower["Late-joining follower derives remaining time"]

  Draft --> Saved
  Draft --> Present
  Saved --> Queue
  Queue --> Present
  Present --> Instance
  Instance --> Frame
  Frame --> Output
  Instance --> Snapshot
  Snapshot --> Follower
```

The live instance is the only object that should know `startedAt` or `endsAt`.
Saved records and templates should remain reusable timer specs. Future follow
rooms should copy the active timer timing payload into the audience-visible
snapshot so late joiners can render the remaining time from the original start,
not from their join time.

## Scope Boundaries

### In Scope

- manual countdown announcement mode
- custom label, duration, and optional supporting text
- start-on-present lifecycle for present-now and playlist selection
- output and preview rendering for active countdowns
- timestamped active timer payloads that future follow-room snapshots can reuse
- local saved drafts and quick starts
- cloud saved-announcement adapter and migration support
- focused unit, component, browser, and screenshot validation

### Deferred To Follow-Up Work

- automatic prayer-time or namaaz countdowns
- location, calendar, or masjid settings integration
- absolute target-time timers
- recurring timers or scheduled automatic presentation
- custom zero-state/end-message text beyond the fixed `Starting Soon` state
- remote follow-room clock synchronization
- building the follow-room UI or realtime transport in this phase
- OBS, ATEM, or livestream switching integration

### Outside This Product's Identity

- replacing a dedicated production timer/media-switcher tool
- letting an external provider or AI generate religious or service text directly
  onto the live output

## Inputs Needed From User

- Confirm before implementation if the default maximum timer duration should be
  something other than 12 hours.
- Timer authoring uses hours and minutes only; the output still renders seconds
  while counting down.
- Apply the Supabase migration in linked development environments before
  validating cloud-saved timer drafts.

## Success Criteria

- An operator can create and present `Maghrib in:` with a `31:00` countdown in
  under 30 seconds.
- A queued timer starts when it becomes live, not when it is added to the
  playlist.
- A saved timer quick start can be reused without carrying an old end time.
- The active timer payload includes enough timing metadata for a future
  late-joining follower to calculate the same remaining countdown.
- The output and preview countdown once per second and switch to `Starting Soon`
  at zero.
- Existing static announcement and custom text tests still pass.
- UI screenshots cover desktop operator, narrow/mobile operator, alert-banner
  output, lower-third output over a busy background, and the zero-time state.

## Work Atoms

### Atom 1: Phase Plan

Goal: check in this plan and link it from the phase index.

Parent branch: `main`

Files likely touched:

- `docs/plans/phase-5-3-manual-timer-announcements.md`
- `docs/plans/README.md`

Tests: not applicable.

Validation: docs diff review.

Provider/user setup: none.

Review risks: accidentally expanding the scope into automated prayer-time logic.

### Atom 2: Timer Domain And Presenter Contract

Goal: add the typed timer spec and render-block contract needed for live
countdown output.

Parent branch: `codex/manual-timer-announcements`

Files likely touched:

- `packages/domain/src/index.ts`
- `packages/domain/src/index.test.ts`
- `packages/presenter/src/index.ts`
- `packages/presenter/src/index.test.ts`
- `docs/renderer-contract.md`

Approach: keep `ContentItem.kind` as `announcement`, add explicit timer metadata
for manual countdowns, and have `buildPresentationFrame` emit a timer render
block only for active timer instances.

Tests:

- static announcements still emit `announcementText`
- inactive timer specs do not pretend to be active live timers
- active timer instances emit a countdown render block with label, supporting
  text, `startedAt`, `endsAt`, and duration
- active timer timing metadata is suitable for future follow-room snapshots
- live-output validation still rejects loading states and accepts timer frames

Validation: focused domain and presenter tests.

Provider/user setup: none.

Review risks: making the renderer contract too time-aware without isolating that
behavior to timer blocks.

### Atom 3: Timer Draft Persistence And Cloud Adapter

Goal: persist manual timer draft data locally and through the saved-announcement
cloud path without losing existing static drafts.

Parent branch: `codex/manual-timer-contract`

Files likely touched:

- `apps/web/src/areas/custom-content/services/custom-content-library.ts`
- `apps/web/src/areas/custom-content/services/custom-content-library.test.ts`
- `apps/web/src/areas/custom-content/services/custom-content-template-library.ts`
- `apps/web/src/areas/custom-content/services/custom-content-template-library.test.ts`
- `apps/web/src/areas/custom-content/services/supabase-custom-content-library.ts`
- `apps/web/src/areas/custom-content/services/supabase-custom-content-library.test.ts`
- `packages/data/src/cloud/cloud-repositories.ts`
- `supabase/migrations/*_manual_timer_announcements.sql`

Approach: version the custom-content draft shape so existing schema-version 1
records read as static announcements, then add timer fields to the local and
cloud adapters. Prefer nullable timer columns over overloading text fields.

Tests:

- existing static draft JSON restores as a static announcement
- timer draft JSON restores with duration, label, and supporting text
- malformed duration or missing label produces field errors before save
- Supabase row mapping preserves timer fields round-trip
- cloud rows without timer fields still map to static announcements

Validation: focused custom-content and Supabase adapter tests.

Provider/user setup: linked Supabase development project needs the new migration
before cloud save smoke validation.

Review risks: breaking signed-in static announcement saves while adding timer
columns.

### Atom 4: Announcement Timer Authoring UI

Goal: add compact timer controls to the Announcements tool without making the
operator surface feel like a scheduler.

Parent branch: `codex/manual-timer-drafts-cloud`

Files likely touched:

- `apps/web/src/areas/custom-content/components/custom-content-panel.tsx`
- `apps/web/src/areas/custom-content/components/custom-content-panel.test.tsx`
- `apps/web/src/areas/presenter/presenter-app.tsx`

Approach: add a text/timer mode inside the existing Announcements surface, keep
static text as the default, and use simple hours/minutes controls for duration
plus supporting text. Timer controls should be visible only when timer mode is
selected.

Tests:

- default panel still renders static alert/text/note controls
- selecting timer mode reveals label, duration, supporting text, Present, and
  Add controls
- invalid timer input shows field errors without presenting or saving
- Present Now passes a timer draft to the presenter with the selected output
  look
- Add to playlist stores the reusable timer spec rather than an active end time

Validation: component tests plus desktop and narrow screenshots.

Provider/user setup: none beyond the cloud migration for saved timer drafts.

Review risks: adding too much explanatory text or burying the normal static
announcement path.

### Atom 5: Live Timer Lifecycle And Output Rendering

Goal: start timers at the live moment and render the countdown safely in the
preview and output window.

Parent branch: `codex/manual-timer-authoring-ui`

Files likely touched:

- `apps/web/src/areas/presenter/services/presenter-state.ts`
- `apps/web/src/areas/presenter/services/presenter-state.test.ts`
- `apps/web/src/areas/presenter/services/presenter-persistence.ts`
- `apps/web/src/areas/presenter/services/presenter-persistence.test.ts`
- `apps/web/src/areas/presenter/hooks/use-presenter-session.ts`
- `apps/web/src/areas/presenter/components/output-frame.tsx`
- `apps/web/src/areas/presenter/components/output-frame-utils.ts`
- `apps/web/src/areas/presenter/components/output-frame.test.tsx`
- `apps/web/src/areas/presenter/presenter-output.tsx`
- `apps/web/src/areas/presenter/presenter-output.test.tsx`

Approach: activate a timer by creating a live instance with `startedAt` and
`endsAt` when the operator presents it or selects it from the playlist. The
output frame should tick from local time, format remaining time consistently,
and clamp at zero.

Tests:

- Present Now starts a timer using the current time
- adding a timer to the playlist does not start it
- selecting a queued timer starts it once for that live presentation
- output and preview render the same remaining time for a supplied clock value
- a serialized active timer payload lets a late-joining follow client derive the
  same remaining time
- remaining time formats as `MM:SS` below one hour and `H:MM:SS` at one hour or
  more
- expired timers render `Starting Soon`
- long label and supporting text trigger bounded text fit rather than clipping

Validation: focused state, persistence, output-frame, and output-route tests.

Provider/user setup: none.

Review risks: stale active timer instances in persisted presenter state after a
reload, and layout regressions in lower-third output.

### Atom 6: Browser Validation And Closeout Evidence

Goal: prove the timer workflow in the browser and produce review-ready visual
evidence.

Parent branch: `codex/manual-timer-live-output`

Files likely touched:

- `apps/web/scripts/phase-three-mock-run.mjs` or a focused timer mock-run script
- `docs/testing-guide.md`
- optional phase implementation report if the stack needs closeout notes

Approach: extend the existing announcement/custom-content validation path rather
than creating a new visual test system.

Tests:

- create and present a timer from Announcements
- add a timer to the playlist and verify it starts only when selected
- observe countdown movement in preview and output
- verify zero-time clamp
- verify alert-banner and lower-third over a busy background

Validation:

- `pnpm verify`
- browser screenshots for desktop operator, narrow/mobile operator, alert-banner
  output, lower-third output over busy background, and zero-time state
- PR body includes rendered screenshots or durable screenshot links

Provider/user setup: Supabase migration applied only if cloud-saved timer drafts
are included in browser smoke validation.

Review risks: screenshot evidence showing timer digits overlap label/supporting
text on narrow layouts.

## Stack Plan

Use a stack because the timer contract, persistence, UI, and live-output
lifecycle are reviewable as separate atoms.

```text
main
  codex/manual-timer-announcements
    codex/manual-timer-contract
      codex/manual-timer-drafts-cloud
        codex/manual-timer-authoring-ui
          codex/manual-timer-live-output
            codex/manual-timer-validation
```

## PR Size Budget

Target per implementation PR:

- files changed: 6-10
- changed lines: under 500 when practical
- screenshot evidence needed: yes for UI and live-output PRs

If a PR exceeds this, split by domain/render contract, persistence/cloud
adapter, authoring UI, and output validation.

## Test Plan

Unit:

- domain timer metadata and validation helpers
- presenter frame builder timer render block
- custom-content draft validation, migration, and persistence
- presenter state timer activation
- output countdown formatting and `Starting Soon` zero state

Integration:

- saved announcement cloud adapter row mapping
- presenter session persistence with timer instances
- present-now and playlist-selection lifecycle
- late-join/follow-snapshot timing payload derivation

Browser:

- desktop operator timer authoring
- narrow/mobile timer authoring
- output route countdown movement
- playlist timer start-on-select

Visual:

- alert-banner timer with short and long labels
- lower-third timer over a busy/video-like background
- full-slide timer
- zero-time state

PR body screenshot evidence:

- desktop operator timer form
- narrow/mobile operator timer form
- alert-banner live output
- lower-third live output over busy background
- zero-time output

Manual:

- confirm static announcements still present and save
- confirm saved timer quick start can be loaded and reused
- confirm no prayer-time, location, calendar, or external provider setup appears
  in the UI

## Design Checklist

- operator can identify the live output first
- primary action is obvious
- static announcement path remains simple
- timer controls appear only in timer mode
- duration fields do not resize the form when values change
- lower-third timer remains readable over busy video
- long label/supporting text has bounded fit behavior
- no text overlap in alert-banner, lower-third, or full output
- no loading state appears on the output route

## Rollback Plan

Timer support can be hidden by removing timer mode from the Announcements UI
while leaving static announcements untouched. If a migration has been applied,
nullable timer columns can remain unused until the feature is re-enabled.

## Review Questions

1. Should the first implementation include seconds in authoring?
   Decision: no. Authoring uses hours and minutes only; output still shows
   seconds while the countdown is running.
2. Is a 12-hour maximum duration acceptable for manual timers?
   Recommendation: yes. It prevents accidental day-long countdowns without
   blocking normal program and prayer-adjacent use.
3. Should zero-time show custom end text in this phase?
   Decision: no custom text yet. Use the fixed `Starting Soon` state when the
   timer reaches zero.
