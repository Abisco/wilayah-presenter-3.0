# Phase 5.2: Backend Sync Spike

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-22

## Goal

Connect Wilayah Presenter to Supabase in the smallest useful way so beta testing
can validate real app data across sessions and devices before full workspace
sharing exists.

This phase is a backend-backed validation slice, not the full Phase 6/7 cloud
product. It should prove that authenticated personal data, read-only public
corpus data, and local-first presentation can coexist without making the live
output fragile.

## Product Decisions

- Auth uses email magic link/OTP.
- Cloud saves require a signed-in user.
- Guest users can still search, browse, present, and use temporary live content,
  but Phase 5.2 does not preserve new saved announcements, recitation sets, or
  cloud records for signed-out users.
- Existing local test data does not need to migrate. Data loss from current
  local-only development records is acceptable.
- First personal cloud-save targets are saved announcements and saved
  recitation sets.
- Playlists, display templates, workspace sharing, and Programs wait until the
  first save targets prove the backend path.
- Corpus is read-only in this phase and should mirror the locally curated
  corpus: Quran, Ziyarat Ashura, and Al-Kafi samples.
- Personal cloud only. No mosque workspace/org sharing, invites, approvals, or
  public publishing.
- The early beta database is disposable. If schema or seed data goes wrong in
  this spike, it is acceptable to reset/recreate the database instead of
  building heavy migration repair paths.

## Why This Phase Moves Earlier

The original roadmap placed backend persistence in Phase 6 after the full Phase
5 deck builder. The app is now useful enough locally that cross-device beta
testing is the bigger unknown. Pulling forward a thin backend slice lets us test
real authentication, RLS, deploy environment variables, and saved user records
without locking the product into the full workspace model.

## Non-Goals

- No workspace or mosque organization model.
- No platform super admin UI.
- No public moderation queue.
- No AI features.
- No local-to-cloud migration for existing development data.
- No offline sync queue.
- No production-grade migration rollback/repair tooling.
- No replacement for local/static corpus fallback.
- No playlist cloud persistence until announcements and recitations work.
- No direct Supabase calls from React components.

## Architecture Decisions

### Supabase Stays Behind Adapters

Decision: UI code must not call Supabase directly.

- Why: the product domain should remain stable if storage changes or if Tauri
  later needs a different local/offline path.
- Tradeoff: small adapter/service layer before feature UI can use cloud data.
- Consequence: implement `auth`, `cloud content`, and `corpus` repositories that
  map Supabase rows into domain/app models.

### Use Publishable Browser Keys

Decision: the web app uses `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY`.

- Why: Supabase's newer browser key model names this a publishable key, while
  `anon` is legacy terminology.
- Tradeoff: older docs and examples may still say anon key.
- Consequence: docs and env examples should use publishable-key naming.

### Account-Required Saves In This Spike

Decision: saved announcements and recitation sets require sign-in.

- Why: the user does not need current local development data backed up, and
  account-required saves reduce migration, conflict, and privacy complexity.
- Tradeoff: signed-out users lose saved drafts after reload unless a later phase
  reintroduces guest-local persistence for those items.
- Consequence: the UI should clearly label save actions as sign-in-required and
  keep temporary presenting available without an account.

### Corpus Mirror, Not Source Of Truth Yet

Decision: Supabase corpus tables are a read-only mirror/cache of curated local
corpus data in Phase 5.2.

- Why: Quran, Ziyarat Ashura, and Al-Kafi already work locally and live output
  should never depend on a first-time network fetch.
- Tradeoff: import/admin workflows are deferred.
- Consequence: app search can prefer backend corpus when available but must
  retain local/static fallback.

### Browser Data Entry Point

Decision: browser runtime code imports app-safe data helpers from
`@wilayah/data/browser`, while seed generation, importers, and server-oriented
utilities stay behind narrower package paths.

- Why: Vite dependency scanning follows package barrels. Keeping browser code on
  an explicit entry point prevents local dev from crawling seed SQL generation,
  importer helpers, and other heavy corpus build paths.
- Tradeoff: web imports are a little more explicit than the package root import.
- Consequence: new browser-facing data helpers should be added to
  `packages/data/src/browser/index.ts` intentionally instead of exporting every
  data package module to the app.
- Revisit trigger: if the data package is split into separate runtime and
  tooling packages.

### Explicit Vite Dependency Optimization

Decision: local web dev uses the React Vite plugin, disables dependency
discovery, and avoids crawl-end/pre-transform request waiting instead of
prebundling over this workspace during startup.

- Why: default dependency discovery crawls the whole workspace source graph
  before the dev server can serve reliably. Moving the checkout out of the
  File Provider-managed Documents folder makes the React plugin viable again,
  and the plugin is needed for React 19 development runtime compatibility.
- Tradeoff: local dev keeps Vite HMR/page reloads but does not get React Fast
  Refresh until the plugin/optimizer issue is revisited.
- Consequence: source/package boundaries still carry the architecture; Vite
  config avoids local workspace module lists, ignores generated cache/build
  outputs plus false TypeScript-config change events, and keeps React Fast
  Refresh available.
- Related tooling choice: React runtime dependencies are explicitly listed in
  `optimizeDeps.include` because dependency discovery is disabled.
- Related tooling choice: Tailwind sources are extension-scoped to app/UI
  `ts`/`tsx` files plus `index.html`, avoiding broad stylesheet self-watching
  while still covering runtime UI classes.
- Revisit trigger: if Vite dependency discovery becomes fast enough for this
  workspace or the app moves to built package outputs.

### Keep Database Operations Light

Decision: Phase 5.2 may use disposable beta database resets while schema and
seed shape are still being validated.

- Why: there is no production user data yet, and speed matters more than
  durable migration history for this spike.
- Tradeoff: this is not acceptable once real beta users depend on cloud saves.
- Consequence: implementation can use simple forward migrations/seeds and a
  documented reset path, while still enforcing RLS and avoiding secret leakage.

## Required Setup

The user has created a Supabase project and Cloudflare Pages variables should
be configured for Preview and Production:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Do not provide or commit:

- database password
- direct database URI
- secret key
- service role key
- JWT secret

Local development should use `apps/web/.env.local`, based on
`apps/web/.env.example`.

## Data Scope

### Read-Only Public Corpus

Initial mirror:

- Quran
- Ziyarat Ashura
- Al-Kafi samples already present in the local corpus

The schema should support later expansion to full corpus import, moderation,
and platform-admin repair, but this phase should not build admin editing.

### Personal Saved Announcements

Fields should support:

- title
- type, such as alert, text, or note
- text body
- preferred output look
- owner user id
- created/updated timestamps

### Personal Recitation Sets

Fields should support:

- title
- kind, such as noha, marshiya, matam, or qasida
- raw structured text
- parsed slide/set JSON matching the local deck model
- tags/language metadata where available
- owner user id
- created/updated timestamps

## PR Atoms

### U1. Phase Plan And Environment Naming

- **Goal:** Check in this plan and align docs around Supabase publishable-key
  naming and the earlier backend slice.
- **Branch:** `codex/phase-5-2-backend-sync-plan`
- **Files:** `docs/plans/phase-5-2-backend-sync-spike.md`,
  `docs/plans/README.md`, `docs/master-plan.md`,
  `docs/architecture.md`, `docs/provider-setup.md`,
  `docs/hosting-and-environments.md`, `apps/web/.env.example`
- **Verification:** docs format/check and review by user.

### U2. Supabase Client And Adapter Skeleton

- **Goal:** Add Supabase dependency, environment validation, and app-level
  adapters without changing user-facing behavior.
- **Dependencies:** U1
- **Files:** config/env service, Supabase client factory, auth/corpus/content
  repository interfaces.
- **Verification:** unit tests for missing env, adapter construction, and no UI
  component importing Supabase directly.

### U3. Database Migrations And RLS Baseline

- **Goal:** Add Supabase migrations for profiles, read-only corpus mirror, saved
  announcements, and saved recitation sets.
- **Dependencies:** U2
- **Verification:** migration applies locally or in Supabase; RLS policies allow
  public corpus reads and user-owned personal saves only.

### U4. Email Magic Link Auth

- **Goal:** Add sign-in/sign-out state with magic link flow while preserving
  guest presentation.
- **Dependencies:** U2, U3
- **Verification:** browser smoke for sign-in UI; unit tests for auth adapter and
  signed-out save gating.

### U5. Read-Only Corpus Mirror

- **Goal:** Seed or import Quran, Ziyarat Ashura, and Al-Kafi samples into
  Supabase and read them through the corpus adapter with local fallback.
- **Dependencies:** U3
- **Verification:** search returns expected Quran, Ziyarat Ashura, and Al-Kafi
  results from backend when available; local fallback still passes. Use
  `pnpm supabase:seed:phase5.2` to generate the beta seed SQL from the local
  corpus source data.

### U6. Saved Announcements Cloud Path

- **Goal:** Save, update, delete, and load personal announcements for signed-in
  users.
- **Dependencies:** U4
- **Verification:** signed-out users see save disabled/sign-in-required;
  signed-in records are scoped to the current user.

### U7. Saved Recitation Sets Cloud Path

- **Goal:** Save, update, delete, and load personal noha/marshiya/matam/qasida
  sets for signed-in users.
- **Dependencies:** U4, U6
- **Verification:** saved recitation set can be presented after reload on the
  same signed-in account.

### U8. Closeout Mock Run

- **Goal:** Make backend validation repeatable.
- **Dependencies:** U5, U6, U7
- **Verification:** backend smoke covers auth, public corpus read, announcement
  save/load, recitation save/load, and local fallback. Add
  `pnpm mock-run:phase5.2:backend` as the repeatable command. UI screenshots
  include signed-out and signed-in save states when browser automation is
  available.

## Success Criteria

- Cloudflare Preview and Production builds can read Supabase env variables.
- A user can sign in with email magic link.
- Signed-out users can present but cannot save cloud-backed records.
- Backend-backed search can read Quran, Ziyarat Ashura, and Al-Kafi samples
  while local fallback remains available.
- Signed-in users can save/load announcements.
- Signed-in users can save/load recitation sets.
- RLS blocks one user from reading or mutating another user's saved records.
- No secret keys are committed or exposed to the browser.
- No React component imports Supabase directly.

## Risks

- Email magic links can be awkward in local testing if redirect URLs are not
  configured carefully.
- Cloudflare Preview and Production need matching env variables or builds will
  look different from local.
- Pulling backend earlier can slow Phase 5 UI work if this grows into
  workspaces or migration. Keep this spike personal-only.
- Corpus mirroring can accidentally become an import/admin phase. Keep it
  read-only and fixture-sized until the backend path is proven.
- Disposable DB resets are acceptable only while no real user cloud data matters.
  Before wider beta, the project must revisit backups, migrations, and recovery.

## User Alignment Checkpoint

Resolved before this plan PR:

- Auth method: email magic link.
- First save targets: saved announcements and recitation sets.
- Corpus scope: Quran, Ziyarat Ashura, and Al-Kafi samples.
- Cloud scope: personal only.
- Signed-out saves: disabled for new backend-backed saved records.
- Early database posture: disposable/resettable during this spike.
- Cloudflare env vars: `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY` for Preview and Production.

Questions to revisit before implementation PR U3:

1. Should Supabase migrations live in a top-level `supabase/` folder, or under
   `packages/data/supabase/`?
   Recommendation: top-level `supabase/`, because Supabase CLI expects it and
   it keeps provider migrations easy to find.
2. Should local dev require Supabase CLI immediately?
   Recommendation: no for U2, yes by U3 when migrations/RLS are introduced.
3. Should email magic links redirect to `/` or a dedicated auth callback route?
   Recommendation: dedicated `/auth/callback` route, even if implemented
   lightly, so future auth handling is easier to isolate.
