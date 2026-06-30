# Phase 7.1: Beta Content And Background Asset Intake

Status: implemented, including the automatic background recommendation defaults
that earlier remained follow-up work (automatic/manual/style background modes
applied in operator preview and live output)
Owner scope: personal open-source project
Last updated: 2026-06-30

## Goal

Give the platform admin console a safe path toward richer beta content and
background assets before building the full remote follow-room experience.

This phase should make it practical to add reviewed duas, hadith, marsiya, noha,
qasida, matam, and background assets for everyone to use, without turning the
browser admin UI into an unaudited database editor.

## Product Decisions

- Phase 7.1 comes before full Phase 7.5 follow rooms because beta testers need a
  richer public corpus and better visual defaults before audience-follow mode is
  useful.
- Follow-room contracts may remain in the codebase, but operator/follower UI and
  realtime behavior wait until content/admin readiness is stronger.
- Public religious content must enter through import, validation, review, and
  publish states. Direct row editing is not the first admin mutation.
- Background images are admin-managed assets with tags, source/license metadata,
  readability metadata, and recommendation rules.
- Admin background upload must process the selected image before it becomes an
  asset record. The browser may preview the local original, but only processed
  output variants and metadata are persisted.
- Background recommendation should mirror display-template defaults: explicit
  work/content preferences win before general content-kind or global fallbacks.

## Scope

### Must Ship

- Domain contracts for public content import packages, validation issues, review
  status, source metadata, reviewer notes, and publish readiness.
- Domain contracts for background asset upload metadata, source/license fields,
  moderation/review status, readability guidance, and allowed output looks.
- Background asset recommendation rules for:
  - specific work defaults, such as Ziyarat Ashura
  - content-kind defaults, such as Quran, dua/ziyarat, hadith, announcement, and
    poetic/service content
  - source-kind defaults
  - reviewed tag/occasion matches
  - global fallback
- Supabase-compatible schema and repository boundaries for future admin-managed
  import jobs and background assets.
- Platform-admin console sections for inspecting import packages and background
  assets before enabling mutation-heavy workflows.
- Repeatable validation for import reports, recommendation resolution, RLS, and
  browser admin smoke.

### Must Not Ship

- No user-submitted public publishing without platform review.
- No service-role key in browser code.
- No unaudited public corpus row editing.
- No destructive deletes from admin UI.
- No AI-generated religious text or automatic AI tagging.
- No normal-user background uploads.
- No unedited original background images persisted by the admin upload flow.
- No object URLs or long data URLs stored in `background_assets.src`.
- No full service-worker/Tauri offline dependency.
- No full remote follow-room UI/realtime implementation.

## Architecture Decisions

### Import Review Before Public Publishing

Decision: adding public religious content flows through import packages and
review state transitions before rows become `approved_public`.

- Why: religious material needs source trust, provenance, language/translator
  metadata, validation, and review before all users see it.
- Tradeoff: a platform admin cannot paste arbitrary text directly into the live
  corpus as the first mutation.
- Consequence: early admin work should preview package reports, approve or
  reject packages, and publish through audited state transitions.

### Background Assets Are Reviewed Content

Decision: background images, artwork, patterns, and textures use reviewed asset
metadata instead of a generic file bucket.

- Why: output backgrounds affect readability and public presentation quality,
  and assets need source/license attribution.
- Tradeoff: upload UI takes longer than a raw storage form.
- Consequence: each asset stores tags, source/license, storage location,
  moderation state, allowed output looks, recommended overlay, and readability
  guidance.

### Processed Background Uploads Use R2 Behind A Server Boundary

Decision: processed background assets should use Cloudflare R2 for object
storage, with Supabase continuing to store the `background_assets` metadata row.
The planned beta bucket is `wilayah-presenter-background-assets-beta`, bound to
the Pages app as `BACKGROUND_ASSETS`. Public metadata should store a short,
same-origin route such as `/background-assets/{assetId}/{variant}.webp`, not a
long data URL or a raw R2 credentialed URL.

- Why: R2 fits the Cloudflare Pages hosting path, keeps object storage separate
  from relational review metadata, and lets the app serve processed public assets
  without exposing write credentials in browser code.
- Tradeoff: real persistence needs a Pages Function or Worker plus an R2 binding,
  so the first UI slice should not pretend browser code can write directly to the
  bucket.
- Consequence: React components call an explicit upload adapter/repository. The
  real adapter posts processed blobs to a server-side endpoint; the editor/export
  spike may use a stub adapter while preserving the same boundary.
- Revisit trigger: reconsider Supabase Storage only if Cloudflare setup or public
  serving creates more operational burden than the small asset corpus warrants.

### Recommendations Stay Data-Driven

Decision: background recommendations use explicit data rules rather than
hard-coded UI conditionals.

- Why: the same rule family can drive presenter defaults, deck builder
  suggestions, admin previews, and later follow-mode display.
- Tradeoff: a small resolver/catalog contract is needed before the UI can feel
  useful.
- Consequence: rules should resolve in a predictable order and be testable
  without rendering React components.

## Data Model Direction

Phase 7.1 should prepare backend-compatible records for:

- `content_import_packages`
- `content_import_items`
- `content_import_validation_issues`
- `background_assets`
- `background_asset_rules`
- `background_asset_review_events`
- audit events for publish, archive, supersede, and metadata correction

Initial storage should prefer a hosted static/object-storage URL behind an
adapter. Supabase Storage is acceptable later, but the domain should not depend
on browser components knowing which storage provider is used.

Processed upload records should capture enough edit metadata to reproduce review
intent without keeping the original image:

- target variant, initially `desktop` and `mobile`
- output width, height, MIME type, and quality
- crop/focal position and zoom/scale
- blur radius
- generated object key or same-origin public URL for each processed variant

Do not store unedited originals, object URLs, or data URLs in
`background_assets.src`.

## Current Implementation Notes

The first background image editor and operator integration slices have now
landed.

Shipped background-admin behavior:

- Platform admins can crop, reposition, zoom, blur, and preview desktop/mobile
  background variants before saving.
- Processed variants upload through Cloudflare Pages Functions and the
  `BACKGROUND_ASSETS` R2 binding.
- Supabase stores reviewed background metadata and recommendation rules; R2
  stores processed image blobs.
- The maintainer console has separate tabs for platform, content intake,
  background assets, feedback, and corpus diagnostics.

Shipped operator behavior:

- The Display panel loads the approved background catalog through an explicit
  presenter catalog repository.
- Recommended backgrounds are ranked first for the current content and output
  look, with other approved compatible assets after them.
- Operators can manually choose an approved background, clear back to the style
  background, and keep that choice in presenter session persistence.
- Operator previews and `/output` render the selected approved asset instead of
  the built-in template background.
- If a selected asset is no longer approved or is incompatible with the current
  layout, the operator sees a warning and output falls back safely.

Still needed:

- automatically apply recommendation rules when the operator has not chosen a
  manual background
- add more reviewed background assets so the picker is useful beyond test data
- keep screenshot validation on any picker/layout polish PR

## PR Atoms

### U1. Phase 7.1 Plan And Domain Contracts

- **Goal:** Check in this plan and add domain-level contracts for content import
  review and background asset recommendation.
- **Parent:** `main`.
- **Verification:** domain unit tests and docs review.

### U2. Import Package Validation

- **Goal:** Add importer-side validation helpers and repeatable reports for
  hadith, dua, ziyarat, noha, marsiya, matam, and qasida packages.
- **Parent:** U1.
- **Verification:** fixture import tests for required source metadata,
  translator/language handling, duplicate IDs, and validation failure output.

### U3. Background Asset Repository Boundary

- **Goal:** Add Supabase-compatible background asset tables, mappers, and
  read-only/admin repository boundaries.
- **Parent:** U2.
- **Verification:** mapper tests, RLS smoke, and no Supabase imports in React
  components.

### U4. Admin Intake Console Preview

- **Goal:** Extend the platform admin console with read-only import package and
  background asset inspection.
- **Parent:** U3.
- **Verification:** component tests plus desktop/narrow browser smoke.

### U5. First Reviewed Beta Content Pack

- **Goal:** Add a small reviewed pack of additional hadith/duas/ziyarat or
  poetic/service content through the import path.
- **Parent:** U4.
- **Verification:** import report, backend seed/upsert smoke, presenter search
  smoke, and admin inspection smoke.

### U6. Background Image Editor And Processed Upload

- **Goal:** Replace the metadata-only upload path with a platform-admin-only
  background image editor that exports processed variants before creating a
  reviewed background asset record.
- **Status:** First implementation landed. The live implementation includes the
  editor/export path, R2 upload/read Pages Functions, and Supabase metadata
  persistence.
- **Parent:** U5.
- **Confirmed provider direction:** processed assets use Cloudflare R2 through a
  server-side Pages Function or Worker with the `BACKGROUND_ASSETS` binding.
  Metadata stays in Supabase. Browser code never receives Cloudflare write
  credentials.
- **Landed scope:** Canvas crop, reposition, zoom, blur, desktop/mobile preview,
  sample verse overlay preview, upload repository interface, R2 upload/read
  Pages Functions, and maintainer-console wiring.
- **Verification:** transform math tests, form readiness tests, upload adapter
  boundary tests, admin browser smoke, desktop/narrow screenshots, and output
  readability smoke for selected assets.

### U7. Operator Background Asset Selection

- **Goal:** Let operators select an approved background asset from the presenter
  display tools after a platform admin has uploaded, reviewed, and approved the
  asset metadata.
- **Status:** First implementation landed.
- **Parent:** U6.
- **Provider boundary:** the presenter reads approved `background_assets`
  metadata through an explicit catalog repository. R2 object listings are not the
  operator catalog; R2 remains the processed asset blob store and
  `background_assets.src` remains the public same-origin image URL.
- **Landed scope:** load the approved asset catalog, show a compact background
  picker in the Display panel, persist the selected asset id in presenter
  session display settings, and render that selected asset in previews and the
  output window. Built-in styles remain available, and clearing the manual
  selection returns to the selected/automatic template background.
- **Follow-up scope:** apply recommendation rules automatically from the active
  content context before falling back to manual selection or built-in template
  defaults.
- **Verification:** catalog adapter tests, presenter session persistence tests,
  output-frame render tests, focused presenter component tests, and desktop/narrow
  screenshots of the operator picker.

## Stack Shape

```text
main
  codex/phase-7-1-content-asset-intake-plan
    codex/phase-7-1-import-validation
      codex/phase-7-1-background-asset-repository
        codex/phase-7-1-admin-intake-console
          codex/phase-7-1-beta-content-pack
            codex/phase-7-1-background-editor-processed-upload
              codex/phase-7-1-operator-background-picker
```

Each branch should stay reviewable and remain open unless the user explicitly
asks to merge it.

## Success Criteria

- Platform admins can understand what content or asset is being reviewed before
  it becomes public.
- Religious content cannot become public without source metadata and review
  status.
- Background assets carry tags, source/license metadata, readability guidance,
  allowed output looks, and recommendation rules.
- Presenter/default-template behavior can suggest specific backgrounds before
  falling back to general ones.
- Operators can manually choose an approved background asset without accessing
  admin tooling or storage credentials.
- Normal operators are not exposed to admin tooling.
- Guest/local presenter behavior and static corpus fallback remain intact.

## Deferred

- Community public submissions.
- Bulk remote source crawling.
- Full corpus row editor.
- Destructive asset deletion.
- AI import cleanup or auto-tagging.
- Full remote follow-room implementation.
