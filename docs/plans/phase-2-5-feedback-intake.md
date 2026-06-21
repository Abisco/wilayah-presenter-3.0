# Phase 2.5: Feedback And Bug Intake

Status: local implementation shipped; remote provider deferred
Owner: personal open-source project
Date: 2026-06-21

## Goal

Add a small, reliable feedback loop so beta users can submit bugs and product
feedback from inside Wilayah Presenter. The reports should be easy for the
project owner to read and easy for a future LLM agent to summarize into tasks,
without turning this into a full support desk or requiring accounts/workspaces.

## Implementation Status

The local/dev intake path has shipped. Users can open the feedback dialog from
the operator header, choose bug or feedback, submit a report, and continue
presenting without a remote provider dependency.

Still deferred:

- real remote destination, such as Notion, Supabase, email/webhook, or GitHub
  Issues
- screenshot attachments
- spam/abuse handling for anonymous public beta reports
- final privacy wording for maintainer and AI-assisted review

## Non-Goals

- No public issue tracker posting by default.
- No full helpdesk, comment threads, assignment workflow, or SLA tracking.
- No real Notion/Supabase provider integration until the destination is chosen.
- No automatic screenshot upload unless the user explicitly includes it.
- No blocking behavior if feedback submission fails during a live program.
- No auth requirement for the first beta feedback loop.

## Inputs Needed From User

Not required for the first implementation PR:

- preferred feedback destination: Notion, Supabase, email/webhook, GitHub
  Issues, or another provider
- whether anonymous beta feedback is allowed in production
- whether screenshots should be supported early or deferred
- user-facing privacy wording for reports reviewed by maintainer and AI tooling

Provider setup needed before a real remote destination ships:

- destination credentials or webhook URL
- destination schema fields
- confirmation that reports may be reviewed by LLM agents
- spam/abuse approach if anonymous reports are allowed publicly

## Success Criteria

- A user can open feedback from the app shell without leaving the presenter.
- Bug reports and product feedback are separate types.
- The form can collect message, optional contact, optional reproduction steps,
  and safe app context.
- Submission never disrupts presenting.
- A typed application service exists so Notion/Supabase/email can be plugged in
  later without rewriting UI components.
- Reports are represented in a format an LLM agent can read and summarize.
- Tests cover validation, payload creation, and storage/provider behavior.
- Browser screenshots show the desktop and mobile feedback flow before review.

## Architecture Decisions

Decision: Use a provider adapter boundary immediately.

- Why: the destination is intentionally undecided.
- Tradeoff: the first PR has a small amount of abstraction before a real
  provider exists.
- Consequence: UI code submits typed payloads to a service, not directly to
  Notion, Supabase, GitHub, or email.
- Revisit trigger: once the production destination is chosen and the adapter
  surface proves too small or too broad.

Decision: Start with a local/dev intake adapter and no external side effect.

- Why: it lets us build and test the user flow before provider setup.
- Tradeoff: beta users cannot yet send reports to the maintainer from deployed
  production unless a remote adapter is added.
- Consequence: the UI can be reviewed now, and the remote provider becomes a
  small follow-up PR.
- Revisit trigger: when `beta.wilayahpresenter.com` is ready for real testers.

Decision: Keep bug and feedback schemas related but distinct.

- Why: bug reports need reproduction details and environment context, while
  product feedback often needs a suggestion, workflow, or pain-point field.
- Tradeoff: slightly more form logic.
- Consequence: agent summaries can separate defects from product ideas.
- Revisit trigger: if operators find the distinction confusing.

Decision: Do not include religious/presentation text automatically.

- Why: feedback context can accidentally include private majlis content.
- Tradeoff: some bug reports may need manual detail.
- Consequence: the default context should include safe technical metadata, such
  as route, app version, layout mode, browser, viewport, and timestamp.
- Revisit trigger: if beta bugs cannot be diagnosed without richer context.

## Stack Plan

The first implementation can be a single PR from `main`.

```text
main
  codex/phase-2-5-feedback-intake
```

Do not merge the implementation PR without user review. Plan amendments may be
merged.

## PR Size Budget

Target:

- files changed: 8-12
- changed lines: under 600
- screenshot evidence needed: yes, because this adds UI

If the UI and service exceed the size budget, split into:

1. feedback domain/service foundation
2. feedback UI shell and browser validation

## Work Atoms

### Atom 1: Phase Plan

Goal: check in this plan and link it from the plan index.

Parent branch: `main`

Files likely touched:

- `docs/plans/phase-2-5-feedback-intake.md`
- `docs/plans/README.md`

Tests: not applicable.

Validation: docs diff review.

Provider/user setup: none.

Review risks: over-scoping the phase.

### Atom 2: Feedback Domain And Service

Goal: define typed report payloads, validation, safe app context collection,
and a local/dev provider adapter.

Parent branch: `main`

Files likely touched:

- `apps/web/src/areas/feedback/**`
- `apps/web/src/areas/feedback/**/*.test.ts`
- possibly app config or shared domain package if a pattern already exists

Tests:

- valid bug report payload
- valid product feedback payload
- required message validation
- safe context excludes live religious/presentation text
- local adapter stores or records reports without network calls

Validation:

- focused tests
- `pnpm verify`

Provider/user setup: none.

Review risks:

- abstracting too much before choosing provider
- accidentally collecting sensitive content

### Atom 3: Feedback UI

Goal: add a compact in-app feedback entry point and modal/drawer form for bug
reports and product feedback.

Parent branch: `main` or Atom 2 branch if split.

Files likely touched:

- `apps/web/src/areas/presenter/**`
- `apps/web/src/areas/feedback/**`
- `apps/web/src/areas/feedback/**/*.test.tsx`

Tests:

- opens form from app shell
- toggles bug/feedback type
- validates required message
- submits through service and shows success
- submission failure shows a non-blocking error

Browser validation:

- desktop operator flow screenshot
- mobile operator flow screenshot
- verify the modal/drawer does not cover the output route
- verify presenting still works after closing feedback

Provider/user setup: none.

Review risks:

- cluttering the operator surface
- adding a feedback control that competes with `Present`
- poor mobile behavior

### Atom 4: Remote Provider Decision Follow-Up

Goal: choose and implement the first real destination.

Parent branch: future branch after user/provider decision.

Provider candidates:

- Notion database
- Supabase `feedback_reports`
- email/webhook
- GitHub Issues for intentionally public technical bugs only

Tests:

- adapter maps payload fields correctly
- provider failures are non-blocking
- provider secrets are not exposed to the browser

Validation:

- one test submission reaches the chosen private destination
- maintainer can read report
- an LLM agent can summarize report records

Provider/user setup:

- chosen provider credentials or setup access
- destination schema
- privacy wording approval

Review risks:

- leaking secrets
- publicizing private feedback
- making the app depend on a provider during live presenting

## Test Plan

Unit:

- feedback payload validation
- context collection
- local/dev adapter
- provider service error handling

Integration:

- UI submits through the service boundary
- success and failure states do not mutate presenter state unexpectedly

Browser:

- desktop feedback form
- mobile feedback form
- output route remains unaffected

Manual:

- report a fake bug
- report a fake product suggestion
- close the form and continue presenting
- confirm local/dev adapter output is readable by a future agent

## Open Questions

- Should the first real provider be Notion because it is easy to review, or
  Supabase because it becomes the long-term system of record?
- Should anonymous reports be allowed on the public beta, or only reports with
  a contact field?
- Should screenshots be deferred until we have explicit privacy copy?
- Where should the feedback entry point live: app header help menu, keyboard
  shortcut, settings/session panel, or a small help icon?
