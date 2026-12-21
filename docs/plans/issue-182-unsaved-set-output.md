# Issue 182: Unsaved Recitation Sets Must Not Go Live Blank

Status: in progress
Owner scope: personal open-source project
Last updated: 2026-12-21

## Goal

Stop the operator from believing a noha, matam, marshiya or qasida set is live
while `/output` shows "No live content selected". Part of #172, which defers the
full Recitations work, so this is the minimum the issue checklist asks for.

## Non-Goals

- Saving sets to the local library or carrying them in the session snapshot so
  the output can render them. The issue leaves that to a separate decision.
- Fixing how cloud-saved sets reach the output.
- Changing custom text or announcements, which already reach the output.

## Inputs Needed From User

None. The issue states "fail loudly" as the minimum.

## Success Criteria

- Present and Add all on a set the output cannot load show an error and send
  nothing to the live session or the playlist.
- A set the output can load (present in the local deck library it reads) still
  presents and queues as before.
- The Recitations hint and help-menu copy no longer promise that unsaved sets
  can be presented.

## Work Atoms

### Atom 1

Goal: add a pure availability check and call it from the deck builder panel.

Files likely touched:

- `apps/web/src/areas/deck-builder/services/deck-output-availability.ts` and test
- `apps/web/src/areas/deck-builder/components/deck-builder-panel.tsx` and test
- `apps/web/src/areas/presenter/presenter-app.tsx` (one help-menu line)

Tests: unit tests for the check; panel render test for the hint.

Validation: `pnpm verify`, before and after screenshots of the repro, QA flows.

## Architecture Decisions

- Decision: block at the deck builder, using the same storage the output reads
  (`useLocalDeckLibrary` on the output side), instead of disabling the buttons.
- Why: the operator window holds sets in memory or in the cloud library, and the
  output window only reads local storage. Asking the shared storage whether the
  output can load every slide is the real condition, so it lifts on its own when
  a local save or snapshot lands.
- Tradeoff: no set built in the operator can go live until the follow-up lands,
  including after a cloud save, since cloud sets are not mirrored to local
  storage. The buttons stay enabled and answer on click, because the slide ids
  are only known after parsing and saving.
- Consequence: the follow-up should make the output able to load a set, then this
  check passes without change.
- Revisit trigger: the follow-up decision on local save or snapshot carrying.

## Stack Plan

Single atom on a branch off `main`.
