# Architecture

## Shape

This repo is a pnpm monorepo.

```text
apps/web             React + Vite web app
apps/desktop         Future Tauri shell
packages/domain      Product vocabulary and rules
packages/presenter   Render-block and output contracts
packages/data        Repository interfaces, corpus services, and data adapters
packages/ai          AI provider and entitlement boundaries
packages/importers   Corpus import validation
packages/config      App config and feature flags
packages/ui          Shared tokens/components
packages/test-utils  Test factories and helpers
docs/                Plans, policies, and phase docs
```

## Layering Rules

UI components may import:

- `@wilayah/domain`
- `@wilayah/presenter`
- `@wilayah/config`
- `@wilayah/ui`
- app-local features

UI components must not directly call:

- Supabase
- PostHog
- OpenAI or any AI provider
- Thaqalayn API
- Quran APIs
- filesystem APIs
- Tauri APIs

Those calls belong behind adapters in package or app service layers.

## Corpus Boundary

Wilayah Presenter should be the first customer of a reusable Shia corpus layer.
The app should consume Quran, hadith, dua, ziyarat, custom text, and future
noha/matam/marshiya sources through corpus repository/service contracts rather
than source-specific UI calls.

The corpus boundary should be API-shaped even before a public API exists:

- search across supported sources
- get content item by stable id
- get work by stable id
- get passage by stable id
- expose pure source data that another app could consume without inheriting
  Wilayah Presenter rendering behavior

Future HTTP shape:

- `GET /api/corpus/search?q=&limit=&sourceKind=&workKind=`
- `GET /api/corpus/items/:id`
- `GET /api/corpus/works/:id`
- `GET /api/corpus/passages/:id`
- `GET /api/corpus/sources`

These routes are not public in Phase 2. The app should first prove the response
shape through pure serializers and contract tests, then bind the same shape to a
real backend only after auth, moderation, rate limiting, and source rights are
settled.

Every corpus lookup should accept an access context, even before auth exists.
Phase 2 may pass a guest/public-only context, but repository contracts should
not assume all content is globally visible. Real users, workspace memberships,
draft visibility, and row-level security can bind to the same context later.

Why: this keeps the presenter fast and focused while preserving a path to a
future public corpus API. A public API must remain gated until source rights,
moderation, schema versioning, rate limits, and privacy rules are documented.

Wilayah Presenter may adapt corpus data into presentation frames inside its own
app/service layer. That rendering adapter is not part of the future public
corpus API.

Manual import review should start with a readable report shape before automatic
jobs. The first future CLI command should be:

```sh
pnpm corpus:review path/to/import.json
```

The report should summarize source, item/work/passage counts, languages,
moderation states, validation errors, and warnings. It must be readable by both
a maintainer and an LLM agent before any imported religious corpus content is
approved or published.

## Backend Layer

Recommended backend platform: Supabase.

Supabase provides:

- Auth
- Postgres
- Row-level security
- Storage for backgrounds/import files
- Edge functions for provider calls and privileged jobs

Application code still owns:

- repository interfaces
- permission decisions
- content model
- sync behavior
- import validation
- provider adapters

Prayer-time lookup is provider-adapted through same-origin functions. The web
app should request normalized prayer-time data from an application service, not
from provider URLs. Provider keys stay server-side, and provider timing fields
must be mapped before they reach operator UI components.

Do not let generated Supabase types become the product domain. Map them through
repositories.

Phase 5.2 introduces the first thin Supabase-backed slice before full workspace
sharing. That slice should use email magic link auth, public read-only corpus
mirrors for Quran/Ziyarat Ashura/Al-Kafi samples, and personal saved
announcements/recitation sets. Signed-out users may still present temporary
content, but new cloud-backed saved records require sign-in. Existing local
development data does not need to migrate.

## Cross-Window Sync

Presenter/output synchronization must live behind an app service and hook. Page
components should dispatch presenter actions and subscribe to a typed sync API;
they should not own `BroadcastChannel` setup, teardown, or message parsing.

BroadcastChannel usage must include:

- a stable channel name
- a per-window id to suppress self-sent messages
- typed and versioned message payloads
- reducer-style state transitions
- cleanup for every listener
- fallback behavior for tests and browsers without BroadcastChannel

Why: live output is high-pressure. A duplicate listener, stale callback, or
self-echo loop can advance the wrong verse or leave the output window behind the
operator window. This deserves unit tests around the service and hook tests
around React subscription behavior before browser smoke tests.

## Presenter Contract

Live presentation uses this flow:

```text
Content source -> content item -> presentation adapter -> render blocks
-> output look -> output channel
```

Output looks include:

- full
- presenter-left
- lower-third
- lower-third-left
- transparent-key
- alert-banner

Live output rules:

- no loading state
- no uncited religious content if source is expected
- bounded auto-resize may be enabled by the operator
- fixed-size text may be used only when overflow is handled visibly
- rendering must be deterministic from a content item plus output look

## Data Model Direction

Core future tables:

- users
- workspaces
- workspace_memberships
- content_items
- content_segments
- content_tags
- corpus_works
- corpus_passages
- corpus_lines
- corpus_sources
- recommendation_rules
- recommendation_dismissals
- workspace_calendar_settings
- programs
- program_sections
- program_section_entries
- playlists
- playlist_entries
- theme_presets
- output_template_families
- output_template_variants
- output_template_defaults
- output_template_tags
- background_assets
- import_jobs
- ai_entitlements
- ai_usage_events
- moderation_reviews
- admin_data_edits
- feedback_reports
- feedback_events
- audit_events

Guest-local mode stores equivalent local drafts in browser storage and later in
desktop filesystem storage.

`programs` represent prepared majlis/service containers such as a named ladies
majlis, Ashura program, Thursday night amaal, or house majlis. Use `Program` as
the domain name even if the UI later says Event or Majlis. Program sections
organize prepared content into named buckets such as Announcements, Nohas,
Marsiyas, Quran, Lecture Notes, and Du'a/Ziyarat. They may contain entries that
look similar to playlist entries, but a Program is preparation structure while a
playlist is the live presentation queue. Program-aware UI should expose the
current Program, section, and item as navigable context, and adding content to a
Program should choose an explicit target Program and section.

`output_template_families` and `output_template_variants` must be real reusable
records, not anonymous JSON embedded inside content rows. They should preserve
Wilayah Presenter 2 behavior where operators could save display templates and
choose custom colors for individual text layers. A family is the user-facing
template choice; variants are layout-specific rendering recipes. A variant
should be able to define layout, safe area, text fit, background treatment, and
layer styles for primary/source text, translation, transliteration, chorus,
instruction, and metadata. Layer styles should include text color, optional
panel/background color, font scale, visibility, line height, alignment, and
camera-safe placement zone. Content, deck sets, and playlist entries may
reference a preferred template family or variant, but live operators must still
be able to override the template for the current session.

Alignment and camera/PiP-safe positioning should not multiply output looks. Keep
`full`, `lower-third`, and keyable output as broad canvas or broadcast modes;
move layer-specific left/right decisions into template layer styles or
session-level display overrides. Compatibility variants can remain renderable
without being promoted as primary operator layout choices.

Layout changes should resolve to a compatible variant in the selected family or
fall back to a known-safe built-in variant. The renderer must not blindly
stretch a full-slide template into lower-third output.

`theme_presets` should hold reusable visual mood kits: palette, background
style or asset reference, accent colors, and occasion tags. Template families
or variants may reference a theme preset but should not duplicate theme data.
The same theme can be used by multiple layouts.

`background_assets` should begin as a small curated manifest of hosted static
asset references before database/admin tooling exists. Prefer
mosque-provided or approved community assets first, generated/owned artwork
second, and permissively licensed or public-domain images third. The repo should
store ids, hosted URLs, tags, source/license metadata, and recommended overlay
treatment; it should not check image binaries into routine PRs. Cloudflare R2
behind a public custom domain such as `assets.wilayahpresenter.com` or
`static.wilayahpresenter.com` is the preferred Phase 4 storage path because it
fits the Cloudflare Pages deploy path without coupling template assets to
Supabase auth/database decisions. Until that asset home exists, generated local
examples may use `local-example` storage under
`apps/web/public/backgrounds/examples`, with clear source metadata and a direct
path to replace them. User upload should wait until backend storage,
moderation, and asset review are designed.

`output_template_defaults` should be data-driven rules rather than hard-coded
renderer conditionals. Rules can target a content kind, source kind, work id,
tag id, user, workspace, or global fallback. Resolution should prefer
live/session override, playlist override, content/deck preference,
passage/slide preference, work default, source default, content-kind default,
workspace/user default, then built-in fallback. Tags should help template
discovery and can participate in explicit rules, but they should not silently
override more specific defaults.

Platform super admins eventually need a safe UI for defining template families,
variants, background images, font colors, tags, and default-template rules. In
early phases these can be constants or seed data; backend/admin editing should
come after the persistence and admin foundations exist.

Feedback intake should be provider-adapted. The presenter UI should call an
application service that accepts a typed bug report or product feedback payload,
then sends it to the configured destination, such as Notion, Supabase, email, or
another webhook. Provider-specific API code must stay outside UI components so
the project can start with the cheapest useful intake destination and move to a
database-backed queue later.

Platform super admin tooling should use the same application authorization
layer as user-facing workflows rather than direct database edits. Admin views
need broad read access across corpus records, public libraries, moderation
state, import jobs, tags, source metadata, recommendation rules, and public
content sets, but every mutation should record who changed what, why, and the
before/after values when feasible. Destructive actions should default to
archive, unpublish, or supersede so bad corpus/public data can be corrected
without losing history.

Future contextual suggestions should be data-driven, not hardcoded in UI
components. A recommendation rule should connect a reviewed content item, tag,
or corpus work to a condition such as day of week, Hijri date range, Gregorian
date range, workspace pin, or recurring local program. Rule evaluation must
accept an access context and calendar context so private workspace content does
not leak into guest/public suggestion surfaces.

## Desktop Strategy

Build the web app first. Add Tauri only after the web presenter contract is
stable.

Tauri needs:

- controller window
- output window
- presenter/stage view window
- local cache directory
- update channel
- platform-specific packaging for macOS and Windows

The app must not depend on Tauri APIs for core product behavior. Desktop wraps
the web presenter and adds local OS capabilities.
