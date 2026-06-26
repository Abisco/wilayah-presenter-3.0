# Reviewed Dua And Ziyarat Pack Dev Publication

Published at: `2026-06-26`
Target: Supabase development `public.corpus_items`
Seed command: `pnpm supabase:seed:dua-ziyarat`
Generated SQL: `/tmp/wilayah-presenter-reviewed-dua-ziyarat-corpus-seed.sql`
Remote migration name: `seed_reviewed_dua_ziyarat_public_corpus`
Remote migration version: `20260626165758`

## Published Rows

```text
Rows: 2932
Moderation: approved_public=2932
Content kinds: dua=2443, ziyarat=489
Rows with source license metadata: 2932
Rows matching audit/provenance text in search_text: 0
```

## Work Counts

| Work                   | Published rows |
| ---------------------- | -------------- |
| Dua Kumayl             | 249            |
| Dua Tawassul           | 169            |
| Dua Jawshan al-Kabeer  | 1299           |
| Dua al-Nudba           | 363            |
| Ziyarat Jamiah Kabeera | 412            |
| Dua Mujeer             | 274            |
| 12th Imam Dua          | 8              |
| Ziyarat Ale Yasin      | 77             |
| Dua Ahad               | 81             |

## Verification

- Supabase count query confirmed all 2932 rows are `approved_public`.
- Supabase count query confirmed all rows preserve the Duas.org license metadata.
- Supabase count query confirmed legal/provenance audit text is not indexed in
  `search_text`.
- Publishable-key read check returned
  `dua:twelfth-imam:passage:001` as `approved_public`.
- No service-role key was committed or copied into the worktree.
