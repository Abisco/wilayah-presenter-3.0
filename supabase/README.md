# Supabase

Phase 5.2 uses Supabase for a thin backend validation slice:

- public, read-only corpus mirror
- personal saved announcements
- personal saved recitation sets
- write-only beta feedback reports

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

## Security Rules

- `corpus_items` is public-read only when `moderation_state` is
  `approved_public`.
- `saved_announcements` and `saved_recitation_sets` are readable and writable
  only by the authenticated owner.
- `feedback_reports` is insert-only from the browser for signed-out guests and
  signed-in users. Browser clients cannot read the private feedback queue.
- Browser apps must use the publishable key only. Never commit service-role
  keys, database passwords, JWT secrets, or direct database URLs.
