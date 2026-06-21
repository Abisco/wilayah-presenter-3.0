# Phase 2 Implementation Report

Status: complete and merged
Owner scope: personal open-source project
Date: 2026-06-21
Stack base: `main` after Phase 1 PR 12

## Outcome

Phase 2 created the static, no-database Shia corpus foundation for Wilayah
Presenter. The presenter can now search Quran, Ziyarat Ashura, and a review
Al-Kafi chapter through corpus-shaped services while preserving Phase 1 Quran
behavior, virtual Bismillah navigation, explicit Playlist Mode, and the mock
run.

This phase did not create a public API, Supabase schema, auth flow, automatic
import job, moderation queue, AI workflow, or publishing surface.

## Merged PRs

- PR #21: Quran corpus repository adapter.
- PR #22: initial Shia fixture adapters for Ziyarat Ashura and Al-Kafi.
- PR #23: unified corpus search and ranking policy.
- PR #24: presenter adapter from corpus items to presentation content.
- PR #25: presenter corpus library service.
- PR #26: source-browse phase split planning docs.
- PR #27: full Ziyarat Ashura and Al-Kafi fixture depth.
- PR #28: source Browse navigation for Quran, Ziyarat, and hadith sequences.
- PR #29: guard tests for presentable ordered recitation instructions.
- PR #30: API-shaped corpus serializers and readable import review reports.
- PR #31: operator search routed through the presenter corpus search service.

## Validation

Final validation before closing the phase:

- `pnpm verify`
- `pnpm mock-run:phase1`
- focused corpus/search/navigation tests across Quran, Ziyarat Ashura,
  presentable instructions, Al-Kafi hadith, API serializers, and import review
  reports

The Phase 1 mock run produced screenshots at:

- `/tmp/wilayah-presenter-phase-1-mock-run/operator-light.png`
- `/tmp/wilayah-presenter-phase-1-mock-run/operator-dark.png`
- `/tmp/wilayah-presenter-phase-1-mock-run/operator-mobile.png`
- `/tmp/wilayah-presenter-phase-1-mock-run/output-lower-third.png`

## Shipped

- Corpus model for works, passages, lines, translations, sources, tags,
  moderation state, owners, hierarchy, and presentation hints.
- Access context on corpus lookup/search, even without real auth.
- Quran repository behind the corpus contract.
- Ziyarat Ashura static fixture with ordered Arabic, English, transliteration,
  and recitation instruction passages.
- Al-Kafi Volume 1, Book 2, Chapter 1 static hadith fixture with full chapter
  ordering.
- Unified search across Quran, dua/ziyarat, and hadith fixtures.
- Presenter corpus adapter that keeps rendering concerns out of the future
  public corpus API.
- Browse Mode source sequencing, separate from Playlist Mode.
- Ordered recitation instructions, including repeat/prostration prompts, shown
  as presentable sequence steps by default.
- API-shaped serializers for future `/api/corpus/*` responses.
- Human-readable import review report helpers and planned command name:
  `pnpm corpus:review path/to/import.json`.

## Deferred

- Real Supabase schema, row-level security, and storage.
- Real user/org auth.
- Public corpus API deployment.
- Automatic import jobs or refresh commands.
- Moderation queue and publishing workflow.
- AI-assisted import cleanup, translation, tagging, or abuse review.
- Full corpus beyond the selected Quran source, Ziyarat Ashura, and one Al-Kafi
  chapter.
- Moving the static review corpus out of the client bundle.

## Notes

The static review corpus is bundled client-side for now. That is acceptable for
Phase 2 because it lets us validate model, search, presentation, and navigation
behavior without introducing database state. Replace it with API/database
loading before broader production rollout.
