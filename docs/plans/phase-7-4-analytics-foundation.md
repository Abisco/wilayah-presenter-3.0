# Phase 7.4: Analytics Foundation

Status: analytics boundary, first product events, and env-gated PostHog adapter in progress
Owner scope: personal open-source project
Last updated: 2026-06-26

## Goal

Start privacy-conscious product analytics with PostHog while keeping religious
text, private workspace content, email addresses, and provider SDK calls out of
ordinary UI components.

Analytics should answer basic beta questions:

- Which surfaces are used?
- Where do users get stuck?
- Which beta admin/workspace flows need polish?
- Are feedback, workspace requests, background assets, Programs, and output
  modes discoverable?

## Scope

### Must Ship

- An app-level analytics adapter boundary with a no-op implementation.
- A PostHog browser adapter enabled only when configured.
- A small event taxonomy using `snake_case` event names and camelCase
  properties in app code.
- Initial events for high-value flows:
  - app loaded
  - feedback submitted
  - workspace request submitted
  - workspace request reviewed
  - workspace invitation created
  - Program created
  - background asset submitted
  - background asset reviewed
  - output opened
  - presentation mode changed
- Documentation for Cloudflare Pages environment variables and privacy rules.

### Must Not Ship

- No default autocapture.
- No session replay until privacy policy and consent are clear.
- No religious text, translations, duas, ziyarat lines, hadith text, or Quran
  text in analytics payloads.
- No email addresses, contacts, workspace names, request messages, feedback body,
  or invitation tokens in analytics payloads.
- No direct PostHog SDK calls from React components.
- No analytics requirement on the live output path that could block presenting.

## Architecture Decisions

### Analytics Sits Behind An Adapter

Decision: UI and service code should call an app analytics port, not PostHog
directly.

- Why: the app needs a no-op local/default path, tests need deterministic
  capture, and the provider may change later.
- Tradeoff: a small adapter layer is needed before the first event can be sent.
- Consequence: provider SDK imports stay in the analytics adapter boundary.

### Start With Intentional Events

Decision: use hand-authored events for important flows before enabling
autocapture or replay.

- Why: Wilayah Presenter may handle religious text, mosque context, and private
  beta feedback. Automatic capture is too broad for the first analytics slice.
- Tradeoff: we will have fewer events at first.
- Consequence: every event must have a named purpose and a reviewed payload
  shape.

### PostHog Is A Browser Provider, Not A Source Of Truth

Decision: PostHog helps understand product behavior but does not own audit,
feedback, auth, workspace state, or feature behavior.

- Why: Supabase and in-app audit events are the source of record for user and
  admin mutations.
- Tradeoff: some operational questions still require Supabase/admin-console
  inspection.
- Consequence: analytics events should reference opaque ids and categories only
  when useful, never private row contents.

## Event Payload Rules

Allowed examples:

- route or surface: `operator`, `workspace_settings`, `maintainer_console`
- content kind: `quran_verse`, `dua`, `ziyarat`, `hadith`, `announcement`
- source kind: `quran`, `duas_org`, `thaqalayn`, `custom`
- output look: existing output look ids
- status values: `submitted`, `approved`, `rejected`, `error`
- booleans and counts that do not reveal private content

Disallowed examples:

- source text or translation text
- workspace names, emails, contacts, request notes, and feedback messages
- invite tokens or token hashes
- raw Supabase access tokens or provider keys
- browser screenshots or DOM snapshots

## PR Atoms

### U1. Analytics Plan And Event Taxonomy

- **Goal:** Check in this plan and define the first event taxonomy.
- **Parent:** `main` or the workspace-admin plan branch if this stacks behind
  workspace admin work.
- **Verification:** docs review and naming review.

### U2. Analytics Port And No-Op Adapter

- **Goal:** Add a provider-neutral analytics interface, no-op adapter, and test
  recorder.
- **Files:** `apps/web/src/areas/analytics/services/*`,
  `apps/web/src/areas/analytics/index.ts`,
  `apps/web/src/areas/analytics/services/*.test.ts`.
- **Verification:** unit tests prove no-op capture is safe and payload
  sanitization rejects disallowed fields.

### U3. PostHog Adapter

- **Goal:** Wire PostHog only when `VITE_POSTHOG_KEY` is configured.
- **Files:** `apps/web/src/areas/analytics/services/posthog-analytics-provider.ts`,
  `apps/web/.env.example`, `docs/provider-setup.md`,
  `docs/hosting-and-environments.md`.
- **Verification:** tests cover configured/unconfigured setup, no default
  autocapture, and no direct provider calls outside the adapter.

### U4. First Product Events

- **Goal:** Capture the first intentional events at service boundaries and route
  transitions.
- **Files:** feedback services, workspace request/admin services, Program prep
  services, background asset services, presenter route/bootstrap code, and
  focused tests next to each changed area.
- **Verification:** tests prove events fire once for successful actions, do not
  include private text/contact fields, and never block the user action when
  analytics fails.

Current slice:

- Route load events are captured through the app-level analytics boundary.
- Feedback submission is tracked after persistence returns a receipt.
- Workspace request submission, workspace request review, invitation creation,
  Program creation, background asset submission/review, output opening, and
  presentation mode changes emit reviewed payloads.
- The browser analytics provider defaults to no-op when `VITE_POSTHOG_KEY` is
  absent.
- The PostHog adapter initializes only from `VITE_POSTHOG_KEY` and
  `VITE_POSTHOG_HOST`.
- The PostHog browser SDK is lazy-loaded so unconfigured or idle sessions do not
  include the provider in the initial app path.
- The initial PostHog configuration disables autocapture, automatic
  pageview/pageleave capture, session recording, surveys, performance capture,
  exception capture, and feature-flag fetching.

### U5. Analytics Closeout

- **Goal:** Document event names, payload rules, and beta review questions.
- **Files:** `docs/provider-setup.md`, `docs/hosting-and-environments.md`,
  optional analytics reference under `docs/`.
- **Verification:** `pnpm verify` and a manual beta smoke confirming the app
  still works when PostHog env vars are absent.

## Success Criteria

- The app is fully usable with analytics unconfigured.
- Configuring PostHog in Cloudflare Pages starts sending only reviewed,
  intentional events.
- Event payloads cannot include religious text, feedback body, contact fields,
  workspace names, or invitation secrets.
- Analytics failures never affect presenting, feedback submission, workspace
  requests, admin review, or background asset workflows.

## Deferred

- Session replay.
- Autocapture.
- Feature flags backed by PostHog.
- Sentry integration.
- Analytics dashboards and recurring product pulse reports.
