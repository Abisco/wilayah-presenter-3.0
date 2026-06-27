# Supabase

Phase 5.2 introduced Supabase for a thin backend validation slice:

- public, read-only corpus mirror
- personal saved announcements
- personal saved recitation sets
- write-only beta feedback reports

Phase 7 extends the linked project with workspace collaboration, Program
preparation, guarded platform-admin access, feedback triage, and audit-event
tables. Those tables are intentionally exposed through browser-safe RLS and
application repositories; browser code must not use service-role credentials.

The database is intentionally resettable during this early beta spike. Do not
store production-only user data here until the project has a documented backup,
rollback, and migration recovery path.

## Apply Locally Or Remotely

The Supabase CLI was not installed when this migration was created. Once it is
available, use the standard Supabase workflow from the repo root:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

For now, the SQL in `migrations/` can also be reviewed and run manually in the
Supabase SQL editor.

## Seed The Phase 5.2 Corpus

Generate the Quran, Ziyarat Ashura, and Al-Kafi sample corpus seed SQL from the
repo source data:

```bash
pnpm supabase:seed:phase5.2
```

By default this writes:

```text
/tmp/wilayah-presenter-phase-5-2-corpus-seed.sql
```

Run that generated SQL in the Supabase SQL editor after applying the migration.
Set `WILAYAH_CORPUS_SEED_OUTPUT` to write the generated SQL somewhere else.

## Seed The Reviewed Dua And Ziyarat Pack

Generate the approved-public corpus seed SQL for the reviewed Duas.org dua and
ziyarat pack:

```bash
pnpm supabase:seed:dua-ziyarat
```

By default this writes:

```text
/tmp/wilayah-presenter-reviewed-dua-ziyarat-corpus-seed.sql
```

The generated SQL upserts all rows into `public.corpus_items` as
`approved_public`. It is intended for the resettable development project after
the checked-in source files have been reviewed.

## Phase 5.2 Backend Smoke Run

After the migration and Phase 5.2 corpus seed are applied, run the backend smoke
gate from the repo root:

```bash
pnpm mock-run:phase5.2:backend
```

The smoke run reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from
the shell or `apps/web/.env.local`. It checks:

- Supabase browser env values are present and use the publishable-key naming.
- `corpus_items` is publicly readable for approved Quran, Ziyarat, and Hadith
  rows.
- Ashura text search returns public corpus results.
- signed-out users cannot save announcements or recitation sets.
- signed-out users can submit write-only feedback but cannot read the feedback
  queue.

To include authenticated save/load/delete checks, sign into the app, copy a
temporary access token for that user, and run:

```bash
SUPABASE_SMOKE_ACCESS_TOKEN=<signed-in-user-access-token> pnpm mock-run:phase5.2:backend
```

The script writes its report to
`/tmp/wilayah-presenter-phase-5-2-backend-smoke-run/report.json` by default. Set
`WILAYAH_BACKEND_SMOKE_OUTPUT_DIR` to override the report location.

## Auth Redirects

The browser app requests magic-link redirects to `{current origin}/auth/callback`.
Before testing sign-in on a new deployment origin, add that exact callback URL to
Supabase Auth URL Configuration. For the current development project, the useful
entries are documented in `docs/provider-setup.md`, including the Cloudflare
Pages origin, local Vite origins, `beta.wilayahpresenter.com`,
`wilayahpresenter.com`, and the wildcard for future `*.wilayahpresenter.com`
subdomains.

If a magic link lands on `http://localhost:3000/#access_token=...`, Supabase is
falling back to a stale Site URL or rejecting the requested redirect URL. Update
the project Site URL and redirect allow-list before debugging browser session
code.

## Phase 7 Workspace/Admin Smoke Run

After the Phase 7 migration has been pushed to the linked development project,
run the workspace/admin closeout gate from the repo root:

```bash
pnpm mock-run:phase7
```

The Phase 7 gate checks:

- workspace, Program, admin, and audit domain contracts
- workspace, Program, feedback, and corpus repository mappers
- workspace, Program, maintainer, and route render contracts
- linked Supabase migration dry-run status
- Phase 6 and Phase 5.2 backend smoke compatibility

The script writes its report to
`/tmp/wilayah-presenter-phase-7-workspaces/report.json` by default. Set
`WILAYAH_PHASE_7_SMOKE_OUTPUT_DIR` to override the report location.

## Platform Admin Test Account

The maintainer console requires a row in `platform_admin_grants`. For local
development, the repeatable bootstrap path is:

```bash
pnpm admin:grant-platform
```

The script reads `VITE_SUPABASE_URL` plus one target account identifier from the
shell or ignored `apps/web/.env.local`:

- `SUPABASE_PLATFORM_ADMIN_USER_ID`
- `SUPABASE_PLATFORM_ADMIN_EMAIL`
- `SUPABASE_SMOKE_EMAIL`

It also needs `SUPABASE_SERVICE_ROLE_KEY` in the shell or ignored
`apps/web/.env.local`. Do not prefix that key with `VITE_`; service-role
credentials must never reach browser code.

If Supabase MCP is authenticated in Codex, the same dev-only grant can also be
created through MCP database access instead of a local service-role key. Keep
that path limited to the resettable development project.

## Content Intake Tables

Decision: content import review state lives in `content_import_packages`,
`content_import_items`, and `content_import_validation_issues`, with browser
code reading through the maintainer repository boundary.

Why: Phase 7.1 needs admins to inspect reviewed packages before any direct corpus
mutation UI exists.

Tradeoff: package rows duplicate summary counts from import reports so the
console can stay fast and read-only.

Consequence: future import or publishing scripts should update these review
tables through an adapter, then publish corpus rows through a separate audited
step.

## Follow Room Tables

Phase 7.5 adds schema for short-lived remote follow rooms:

- `follow_rooms`
- `follow_room_state`
- `follow_room_snapshots`
- `follow_room_events`

Authenticated operators and workspace editors manage rooms through RLS helpers.
Anonymous followers do not receive table grants; they read the current
audience-visible snapshot through `read_follow_room_snapshot_by_code`, passing a
lowercase hex hash of the human room code. Live-only rooms return an empty strip
payload even if a stale or buggy publisher attempted to include one. Malformed
hashes return `invalid_code`; valid hashes without a matching room return
`not_found`.

Room operator reads are allowed after a room ends so admins can inspect history,
but state, snapshot, and event writes require the room to still be active and
unexpired. Normal operator RLS can keep an active room active or mark it ended;
expiry status is reserved for trusted cleanup paths.

Program-backed rooms must carry the Program workspace. RLS enforces this for
normal inserts, and a trigger keeps the invariant intact for trusted write
paths.

## Maintainer Console Screenshots

Install the pinned Playwright browser once:

```bash
pnpm playwright:install
```

Capture deterministic desktop and mobile screenshots for review evidence:

```bash
pnpm screenshot:maintainer
```

The script builds `@wilayah/web`, renders a fixture-backed maintainer console,
and writes screenshots to:

```text
tmp/screenshots/maintainer-console/
```

## Security Rules

- `corpus_items` is public-read only when `moderation_state` is
  `approved_public`.
- `saved_announcements` and `saved_recitation_sets` are readable and writable
  only by the authenticated owner.
- `feedback_reports` is insert-only from the browser for signed-out guests and
  signed-in users. Browser clients cannot read the private feedback queue.
- Phase 7 workspace/admin tables rely on RLS helpers for platform-admin,
  workspace-admin, editor, viewer, and personal-owner access.
- Platform-admin console foundations are read/triage oriented. Destructive
  corpus or workspace mutations should require explicit audited service
  methods in future PRs.
- Browser apps must use the publishable key only. Never commit service-role
  keys, database passwords, JWT secrets, or direct database URLs.
