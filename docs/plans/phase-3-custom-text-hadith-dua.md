# Phase 3: Custom Text, Templates, Hadith, Dua, Ziyarat

Status: local implementation shipped; search polish and closeout validation pending
Owner: personal open-source project
Date: 2026-06-21

## Goal

Make Wilayah Presenter useful beyond Quran lookup by adding fast custom text,
announcement templates, lecture notes, and first-class presentation workflows
for the Phase 2 hadith and dua/ziyarat corpus. This phase should prove that a
single live queue can mix Quran, announcements, hadith, dua, and ziyarat without
turning the operator page back into a dense control booth.

## Implementation Status

The local-first Phase 3 stack has shipped for:

- local custom content library
- compact Create tab
- built-in announcement templates
- local saved templates
- custom content presentation and playlist insertion
- static Quran, Ziyarat Ashura, and Al-Kafi corpus search/presentation through
  the Phase 2 corpus adapter
- local feedback intake from Phase 2.5

Before Phase 4 begins, the phase needs:

- `pnpm mock-run:phase3` validation
- search UI polish for source labels, filters, and more intentional ranking
- a closeout decision that remote Thaqalayn, remote feedback, auth/workspaces,
  and database storage remain deferred

## Phase Entry Gate

Phase 3 can begin after Phase 2 is merged. Phase 2.5 feedback intake may merge
before Phase 3 or continue as an independent stack, but Phase 3 must not depend
on feedback provider setup.

Before implementation starts:

- Confirm whether the first Phase 3 implementation stays local-only.
- Confirm whether remote Thaqalayn fetching is allowed in this phase or whether
  we continue using curated/static fixtures until provider behavior is reviewed.
- Confirm which default announcement templates should ship first.

## Non-Goals

- No Supabase auth, accounts, workspaces, sharing, or RLS.
- No public publishing or public moderation UI.
- No AI generation, AI translation, AI slide breaking, or AI import cleanup.
- No full noha/matam/marshiya deck builder.
- No database migrations.
- No automatic PDF upload/import.
- No replacement for OBS or PowerPoint.

## Inputs Needed From User

Needed before or during implementation:

- starter announcement templates, such as `Please move forward`, `Maintain
  silence`, `Parking/towing notice`, `Ladies section`, or `Program will begin`
- preferred default look for announcements: `alert-banner`, `lower-third`, or a
  dedicated preset per template
- whether custom text should allow Arabic/Urdu/Farsi right away or just treat
  language/direction as `auto`
- whether saved lecture notes are local-only drafts in this phase
- whether Thaqalayn API calls should be live, cached, or deferred behind static
  corpus fixtures

Can be decided later:

- mosque/workspace template sharing
- template approval/public sharing
- bulk import workflow
- screenshot attachment for bug reports

## Success Criteria

- An operator can create and present a parking/towing alert in under 30 seconds.
- An operator can choose an announcement template, edit it, and present it.
- An operator can save a local custom text item or note for later in the same
  browser.
- A mixed queue can contain Quran, announcement/custom text, hadith, and
  dua/ziyarat items.
- Browse Mode still advances ordered source material, while Playlist Mode still
  advances only the prepared queue.
- Hadith, dua, and ziyarat search results can be presented, queued, and
  identified clearly enough for the operator.
- Source metadata remains visible where useful without cluttering the output.
- Phase 1 mock run still passes.
- New Phase 3 mock run covers custom text/template and mixed-source playlist
  flows with screenshots.

## Architecture Decisions

Decision: Keep Phase 3 local-first.

- Why: accounts and workspaces are Phase 5. Local-first lets the product become
  useful in live programs without blocking on auth/database work.
- Tradeoff: saved templates and notes are browser/device local.
- Consequence: persistence must use explicit versioned storage so later sync can
  migrate local drafts into personal/workspace libraries.
- Revisit trigger: when Supabase auth/workspaces begin.

Decision: Treat custom text as normal `ContentItem`s.

- Why: playlists, output layouts, search, and rendering already understand
  mixed-source content through `ContentItem`.
- Tradeoff: the composer must create source/citation metadata even for manual
  content.
- Consequence: announcements, notes, and custom text can enter the same queue as
  Quran/hadith/dua/ziyarat without special playlist code.
- Revisit trigger: if custom text needs rich document/deck behavior that no
  longer fits a single item.

Decision: Templates create drafts, not live output by themselves.

- Why: operators should be able to adjust wording under pressure before
  presenting.
- Tradeoff: one more click compared with a raw emergency alert button.
- Consequence: template cards should open a compact composer with the text
  prefilled, then allow `Present` or `Add`.
- Revisit trigger: if common alerts need one-click live presentation.

Decision: Keep religious source fetching behind corpus services.

- Why: Phase 2 created the corpus boundary so UI code does not know whether a
  hadith/dua result came from static fixtures, cache, or an API.
- Tradeoff: live API integration may need a separate adapter PR.
- Consequence: Phase 3 UI should consume presenter/corpus search services, not
  call Thaqalayn or duas.org directly.
- Revisit trigger: when a remote provider adapter is approved.

Decision: Prefer compact UI surfaces over more side drawers.

- Why: prior testing showed drawers can block the preview and the app can feel
  too operator-heavy.
- Tradeoff: some controls may live inside segmented tabs or collapsible panels.
- Consequence: custom text/templates should fit into the existing left/session
  workspace without hiding the live preview on desktop.
- Revisit trigger: if mobile layout becomes too constrained.

## Stack Plan

Use a stack, because custom text, template persistence, corpus UI, and mixed
playlist validation touch adjacent areas.

```text
main
  codex/phase-3-plan
  codex/phase-3-custom-text-domain
    codex/phase-3-custom-text-ui
      codex/phase-3-template-library
        codex/phase-3-corpus-result-polish
          codex/phase-3-mixed-source-mock-run
```

Do not merge implementation PRs without user review. Plan amendments may merge.

## PR Size Budget

Target per implementation PR:

- files changed: 6-10
- changed lines: under 500 when practical
- screenshot evidence needed: yes for UI PRs

If a PR exceeds this, split by service/domain, UI shell, persistence, and
browser validation.

## Work Atoms

### Atom 1: Phase Plan

Goal: check in this plan and link it from the phase index.

Parent branch: `main`

Files likely touched:

- `docs/plans/phase-3-custom-text-hadith-dua.md`
- `docs/plans/README.md`

Tests: not applicable.

Validation: docs diff review.

Provider/user setup: answer the open questions before implementation.

Review risks: accidentally pulling auth/workspaces into Phase 3.

### Atom 2: Custom Text Domain And Local Library

Goal: create helpers for manual content items and versioned local persistence
for custom text, announcements, and lecture notes.

Parent branch: `main`

Files likely touched:

- `apps/web/src/areas/custom-content/**`
- `apps/web/src/lib/browser-storage.ts` only if a shared helper is needed
- tests under the same area

Tests:

- create announcement content item with manual source metadata
- create custom text with primary/translation/transliteration segments where
  provided
- infer text direction by language or `auto`
- persist and restore local drafts/templates safely
- ignore malformed persisted entries

Validation:

- focused tests
- `pnpm verify`

Provider/user setup: none if local-only.

Review risks:

- making a local model that cannot migrate to personal/workspace libraries
- collecting too many fields before the operator workflow is proven

### Atom 3: Quick Custom Text Composer

Goal: add a compact composer that can present now or add to playlist.

Parent branch: Atom 2 branch.

Files likely touched:

- `apps/web/src/areas/custom-content/**`
- `apps/web/src/areas/presenter/presenter-app.tsx`

Tests:

- render composer
- required text validation
- `Present now` creates item and exits Playlist Mode into Browse Mode
- `Add` creates a queue entry without changing live Browse item

Browser validation:

- desktop custom announcement flow
- mobile custom announcement flow
- output screenshot for alert/lower-third presentation

Provider/user setup: confirm default output look.

Review risks:

- cluttering the search area
- making emergency announcements take too many clicks

### Atom 4: Announcement Templates

Goal: ship a small local template picker with editable defaults.

Parent branch: Atom 3 branch.

Files likely touched:

- `apps/web/src/areas/custom-content/**`
- `apps/web/src/areas/presenter/**`

Tests:

- starter templates are available
- selecting a template pre-fills composer
- edited template output does not mutate the original template
- saved local template survives reload

Browser validation:

- choose `Parking/towing notice`, edit text, present
- save and reuse a local template

Provider/user setup: starter template list.

Review risks:

- too many templates on first screen
- local persistence behaving like cloud sharing before accounts exist

### Atom 5: Hadith/Dua/Ziyarat Result Polish

Goal: improve non-Quran search result and presentation affordances enough for
operators to trust what they are selecting.

Parent branch: Atom 4 branch, or `main` if this remains independent.

Files likely touched:

- `apps/web/src/areas/presenter/services/**`
- `apps/web/src/areas/presenter/presenter-app.tsx`
- possibly `packages/presenter/src/index.ts`

Tests:

- search result labels for hadith, dua, and ziyarat
- source/work/chapter metadata is available to the operator
- presenting a recitation instruction is allowed
- Browse next/previous remains source-specific

Browser validation:

- search Ziyarat Ashura and present a recitation instruction
- search Al-Kafi chapter fixture and present a hadith
- add Quran, hadith, and ziyarat to a queue

Provider/user setup:

- confirm whether static fixtures are enough for this phase or live Thaqalayn
  search is allowed

Review risks:

- output metadata becoming cluttered again
- hadith/dua search ranking feeling surprising

### Atom 6: Mixed-Source Playlist And Phase 3 Mock Run

Goal: prove Phase 3 works as a live program workflow.

Parent branch: latest Phase 3 implementation branch.

Files likely touched:

- `apps/web/scripts/phase-three-mock-run.mjs`
- `apps/web/src/areas/presenter/**`
- docs/testing guide if a new script is added

Tests:

- existing unit tests
- Phase 1 mock run still passes
- new Phase 3 mock run passes

Browser validation:

- create custom alert
- present it
- save/reuse a template
- build mixed queue: Quran, announcement, hadith, ziyarat
- navigate Browse and Playlist modes without confusion
- capture screenshots for PR review

Provider/user setup: none if local/static.

Review risks:

- mock run becoming too broad and brittle
- screenshots revealing the operator UI has become crowded

## Test Plan

Unit:

- custom content creation
- local library persistence
- template selection/editing
- mixed queue entry creation
- non-Quran source labels and navigation

Integration:

- composer to presenter session
- template picker to composer
- search result to presenter frame
- local reload persistence

Browser:

- desktop custom text flow
- mobile custom text flow
- lower-third/alert output screenshots
- mixed playlist flow
- Phase 1 mock run
- Phase 3 mock run

Manual:

- create a towing alert in under 30 seconds
- edit a saved template
- search/present Ziyarat Ashura
- search/present Al-Kafi hadith
- build a queue mixing at least three source types

## Open Questions

1. Should Phase 3 custom content be local-only, or should it wait for accounts?
   Recommendation: local-only now, sync later.
2. Which starter announcement templates should ship first?
3. What should the default custom announcement layout be?
   Recommendation: `alert-banner` for emergency/towing alerts and
   `lower-third` for general announcements.
4. Should custom text support separate Arabic, transliteration, and translation
   fields immediately?
   Recommendation: support optional fields in the model, but keep the first UI
   simple unless a real use case needs all three.
5. Should Thaqalayn search be live in Phase 3?
   Recommendation: keep static fixtures unless API behavior/rate limits are
   reviewed; add live search as a separate adapter PR.
6. Where should custom text live in the operator UI?
   Recommendation: a tab/action near search, not a drawer that blocks preview.
7. Should saved lecture notes be presentable one line at a time or as full text?
   Recommendation: full text for Phase 3; line/deck splitting belongs closer to
   the deck builder phase.
