# Supabase

Phase 5.2 uses Supabase for a thin backend validation slice:

- public, read-only corpus mirror
- personal saved announcements
- personal saved recitation sets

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

## Security Rules

- `corpus_items` is public-read only when `moderation_state` is
  `approved_public`.
- `saved_announcements` and `saved_recitation_sets` are readable and writable
  only by the authenticated owner.
- Browser apps must use the publishable key only. Never commit service-role
  keys, database passwords, JWT secrets, or direct database URLs.
