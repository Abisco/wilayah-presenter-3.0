# Testing Guide

Testing is what lets phases move forward safely.

## Test Pyramid

Unit tests:

- domain rules
- presenter frame building
- import validation
- AI entitlement decisions
- repository behavior

Integration tests:

- playlist mixed-content flow
- search across repositories
- permission checks through repository boundary
- Supabase RLS policy tests when backend exists
- output-window sync

Cross-window sync tests:

- message schema validation for every broadcast payload
- reducer ignores self-sent messages
- reducer ignores malformed, unknown, and future-version messages safely
- hook subscribes once per channel and removes listeners on unmount
- hook uses the latest callback/state and does not retain stale closures
- repeated mount/unmount does not duplicate listeners
- local fallback produces the same state transitions as BroadcastChannel
- output and presenter windows hydrate from persisted state before applying
  incoming live updates

Browser/E2E tests:

- keyboard navigation
- lower-third output
- presenter view
- alert banner
- search-to-queue-to-live flow
- no loading on prepared live output
- two-window smoke test for operator-to-output updates before any PR that
  changes cross-window sync

Visual tests:

- main operator console screenshot
- lower-third over busy video-like background
- full slide with Arabic/translation
- long custom announcement
- auto-resize on/off
- mobile/narrow viewport sanity

## Phase Mock Runs

A phase mock run is a repeatable booth rehearsal. It launches the app, drives the
operator workflow like a volunteer would, asserts the expected state, and writes
temporary screenshots plus a JSON report outside the repository.

Mock runs do not replace unit tests. They catch integration and usability
failures that unit tests miss: wrong default live content, confusing presenter
mode, broken hotkeys, drawer controls that no longer work, page-level scroll,
and output routes that show loading or blank content.

Phase 1 mock run:

```bash
pnpm mock-run:phase1
```

Output is written to:

```text
/tmp/wilayah-presenter-phase-1-mock-run
```

The generated screenshots are review evidence for the session or PR body. Do
not commit routine mock-run screenshots to the repository.

## Required Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm mock-run:phase1
pnpm verify
```

## Live Output Rules To Test

- output never renders a spinner or "loading" label
- oversized text is handled by bounded auto-resize or visible overflow warning
- if auto-resize is off, the operator receives a clear warning before risky
  content goes live
- Arabic and translation lines do not overlap
- lower third remains readable over bright and dark backgrounds
- source citation can be shown or hidden according to template rules
- transparent-key output has predictable background behavior

## Design Validation

For each UI PR:

- capture screenshots after implementation, before review
- include rendered screenshots or durable screenshot links in the PR body for
  every design-changing PR
- include screenshots in chat when the user is discussing design direction
- compare against the phase design checklist
- note whether the UI is less cluttered than the v2 equivalent
- fix glaring contrast, hierarchy, or overlap issues before PR
- if screenshot tooling fails, fix the tooling or mark the PR as not ready for
  UI review

Local screenshots under `tmp/screenshots` are acceptable working evidence, but
they are not enough for PR review. The PR body needs screenshots that reviewers
can see from GitHub. Prefer GitHub-uploaded image attachments. Do not check
routine review screenshots into the repository; only commit images when they are
intentional product assets, fixtures, or explicit long-lived visual baselines.

The app should be judged as a modern guided presentation surface: fast, calm,
simple for newcomers, and still efficient for power users under pressure.

## Documentation Tests

For features with operator impact, docs must explain:

- what the feature does
- what it does not do
- setup requirements
- provider/cost implications
- how to verify it before a live program
