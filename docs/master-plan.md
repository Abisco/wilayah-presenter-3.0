# Wilayah Presenter 3.0 Master Plan

Status: Phase 5.2/6 backend foundations implemented; Phase 7 workspace/admin foundations merged; Phase 7.1 beta content and background asset intake implemented through automatic background recommendations; Phase 7.2 workspace/account clarity copy implemented; Phase 7.5 remote follow rooms implemented through closeout smoke; Phase 7.6 text annotations implemented through session-local editing controls (workspace persistence and closeout smoke pending)
Owner scope: personal open-source project
Last updated: 2026-06-30

## Product Thesis

Wilayah Presenter helps mosque and house-majlis operators quickly find,
prepare, and present contextual religious and operational text so the audience
can follow along. It is a Shia Ithna Ashari presentation companion for live
majaalis, not a replacement for OBS, PowerPoint, or a full media switcher.

The app must keep the current Wilayah Presenter strengths:

- fast Quran lookup and display
- Quran browsing without requiring a playlist
- lower-third overlays used over livestream video
- full-screen and left-sided presentation layouts
- explicit playlists and keyboard-driven operation
- an output-window experience with operator-page preview/control
- local persistence for a booth computer

It then expands carefully into:

- custom text and announcement templates
- mixed-source playlists across Quran, hadith, dua, ziyarat, noha, matam,
  marshiya, notes, and alerts
- saved mosque and personal libraries
- Shia hadith, dua, and ziyarat source integrations
- reusable background and output templates
- custom display templates with selectable colors per text layer, preserving
  Wilayah Presenter 2 display-template behavior
- future AI-assisted slide breaking, translation assistance, import review,
  layout suggestions, and search expansion
- future context-aware suggestions based on tags, day of week, Islamic date,
  location, and mosque practice
- future audio-based corpus search, like a Shazam-style assistant for Quran,
  duas, ziyarat, hadith, noha, matam, marshiya, and saved local libraries
- future desktop distribution with offline-first behavior

## Current Problems To Solve

- Operators manually convert messages, PDFs, and chat text into slides.
- The existing UI is cluttered and hard to extend.
- Layout behavior exists but is not modeled as a reusable contract.
- The current v3 draft risked making playlist mode the default, but v2 operators
  need direct Quran browsing where next/previous moves through Quran verses.
- Playlists are Quran-only in practice; future content must mix freely.
- Local storage is useful but not enough for mosque sharing.
- Religious source quality must be explicit and reviewable.
- Shia source material is fragmented across sites and APIs; there is no simple
  unified corpus layer for searching Quran, hadith, duas, ziyarat, noha, matam,
  marshiya, and local mosque content together.
- Any AI feature can create theological, cost, and trust risk if added loosely.

## Product Boundaries

Wilayah Presenter should do:

- Prepare and present textual religious context, announcements, and short
  service-support material.
- Make a live operator faster under pressure.
- Provide clean lower thirds, full slides, transparent-key output, and later
  stage / presenter views if needed.
- Cache prepared content so a live service does not show loading states.
- Share approved libraries across mosques later.

Wilayah Presenter should not do:

- Replace OBS, ATEM control, livestream routing, or video switching.
- Become a full PowerPoint clone.
- Become a general CMS for every mosque need.
- Publish user-submitted religious content without human approval.
- Let AI output go directly live or public.

## Personas

- Booth operator: needs fast search, hotkeys, stable output, and no surprises.
- Content preparer: builds playlists, announcements, noha/marshiya decks, dua
  sections, and translations before a program.
- Mosque workspace admin: invites users, manages templates, approves local
  content, and controls AI budget.
- Platform super admin: approves mosques, manages public publishing, sets AI
  limits, reviews reported content, and can inspect or repair platform corpus
  and public-library data when issues are found.
- House majlis user: can use guest-local or individual mode without needing a
  mosque organization.

## Access Model

Supported modes:

- Guest local: no account; local-only content and playlists; no publishing; no
  AI by default.
- Individual account: personal library and prepared playlists; can use public
  approved corpus; cannot publish public items; AI disabled unless explicitly
  approved.
- Approved mosque workspace: shared library, users, roles, templates, and
  workspace-level AI budget if enabled.

Roles:

- `platform_super_admin`: global platform owner/admin. This is you and anyone
  you explicitly add. This role needs a guarded admin console for viewing,
  filtering, editing, archiving, and repairing platform-wide data, including
  corpus works/passages/lines, public libraries, public content sets, import
  jobs, moderation queues, recommendation rules, and source metadata.
- `workspace_admin`: mosque-level admin.
- `workspace_editor`: can create and prepare workspace content.
- `workspace_viewer`: can view/use workspace content where allowed.
- `personal_owner`: owns personal content.

A single user can be a platform super admin, a member of one or more mosque
workspaces, and have their own personal library.

Platform super admin data edits must be treated as maintenance/moderation
actions, not ordinary content editing. They should require audit events, show
before/after values where practical, prefer archive/restore over hard delete,
and never bypass religious source review silently.

## Content Model

Everything presented live should reduce to a `ContentItem` plus an output look.
Playlists hold entries, not just Quran references. A queue can contain:

- Quran verse or range
- hadith
- dua passage
- ziyarat passage
- marshiya/noha/matam slide or chorus
- custom announcement
- lecture note
- alert banner
- saved deck section

Recommendation: a marshiya/noha/matam is a reusable content set, not merely a
playlist. It may have verses, choruses, call-response sections, transliteration,
translation, tags, and preferred backgrounds. A playlist can include the entire
set or selected slides from it.

Temporary playlists should exist. Saving should be explicit:

- Unsaved live queue: fast, local-first, good for emergency use.
- Personal playlist: saved to a user library.
- Workspace playlist: shared with a mosque.
- Published content set: public/reusable only after approval.

Future prepared services should use a `Program` model. The UI may later say
Event, Majlis, or Program, but the domain should prefer `Program` because
`Event` is overloaded by analytics, audit logs, and calendar integrations. A
Program can represent a named service such as `Ladies Majlis June 22nd` and hold
named sections such as Announcements, Marsiyas, Nohas, Quran, Lecture Notes, or
Du'a/Ziyarat. Program sections can contain playlist-like entries, but they are
preparation structure; the live playlist remains the active presentation queue.
Program UI should always make the operator's location clear, such as `Ladies
Program June 22nd / Nohas / Yeh Mera Dil`, and should allow adding an item to a
different Program section through an explicit target picker instead of silently
changing the live playlist.

## Source Strategy

Required early:

- Quran Arabic text.
- At least Ali Quli Qara'i English translation support.
- Translation records must include language and translator/source metadata.
- The data model must allow multiple translations per verse, even if v1 ships
  with one.

Future:

- Quran word-by-word data, likely through Quran Foundation/Quran.com APIs or
  reviewed downloadable resources.
- Thaqalayn hadith API integration.
- Shia duas and ziyarats from reviewed sources such as Thaqalayn, duas.org,
  al-islam.org, or licensed/imported local corpus.
- Import scripts for curated datasets.
- AI-assisted import cleanup, but never as the source of truth.

Strategic direction:

- Build Wilayah Presenter as the first customer of a reusable corpus layer.
- Keep the corpus contract API-shaped from the beginning, even when the first
  implementation is local or Supabase-backed.
- Do not pause the presenter to build a standalone public API first.
- Do not expose a public API until source rights, moderation, rate limits,
  schema versioning, and operational expectations are documented.

Religious-source policy:

- This is a Shia Ithna Ashari program.
- Imported religious data must cite a source and be compatible with Shia Ithna
  Ashari usage.
- Generated religious explanations, translations, or slide breaks must be
  reviewable and clearly marked until accepted.

## Design Direction

The old app was useful but visually busy. Version 3 should feel modern, guided,
and low-effort for non-technical mosque volunteers. It should feel closer to a
simple presentation tool than an admin dashboard or control booth:

- search and click-to-present are the fastest path
- Browse Mode should be the default path; it starts with Quran but eventually
  advances through the currently presented source/work, while playlists remain
  explicit
- the operator page should keep search, current context, and preview as stable
  primary surfaces; growing feature work should live in a contained tools area
  rather than more top-level tabs
- full-screen presentation should be easy to start, like a lightweight
  PowerPoint flow
- lower-third mode remains easy for regular mosque livestream use
- live output preview should stay in sight without requiring page-level scroll,
  but should not make the whole app feel like a technical broadcast console
- on mobile, the preview should stay fixed while search, playlist, and settings
  controls share one scrollable area below it so expanded controls never cover
  the live preview
- advanced settings, hotkeys, source filters, and layout controls should move
  into menus, drawers, command palettes, or visual controls when they are not
  needed immediately
- icons, symbols, segmented controls, and visual layout thumbnails should reduce
  text-heavy settings
- newcomers should see a clean primary workflow before they see power-user
  controls
- playlist, layout, and font power controls should use drawers, command
  surfaces, or compact controls instead of overwhelming the first screen
- noha, marshiya, matam, and qasida preparation should be labeled as
  Recitations; quick text, parking alerts, lecture notes, and saved quick starts
  should be labeled as Announcements
- the UI should have form as well as function: calmer hierarchy, better spacing,
  polished typography, and tasteful mosque-appropriate visual identity
- no decorative UI should compete with the content being presented

Design validation is required for each UI phase:

- desktop screenshot at the main booth viewport
- narrow viewport screenshot for emergency laptop/tablet use
- lower-third screenshot over a busy video-like background
- checklist review for hierarchy, clutter, contrast, text fit, and no overlap
- compare against current v2 failure modes before calling the UI ready
- confirm the UI is modern and approachable, not dense, admin-like, or
  intimidating for first-time volunteers

## Analogous Tools

The closest analogous tools are church presentation systems. They validate that
we should care about service schedules, scripture/song libraries, remote or
stage view, and lower thirds. They also show what we should avoid: building a
giant general media platform before solving mosque-specific speed.

Useful references:

- ProPresenter worship pages emphasize multiple outputs and many Bible
  translations: https://www.renewedvision.com/propresenter and
  https://www.renewedvision.com/industries/worship
- EasyWorship emphasizes lyrics, scripture, sermon slides, schedules, media,
  and Mac/Windows: https://easyworship.com/
- OpenLP is open source and highlights songs, Bible verses, remote control, and
  stage view: https://openlp.org/

## Platform Choices

Initial recommendation:

- Monorepo with pnpm workspaces.
- React + Vite web app first.
- TypeScript with strict settings.
- Supabase for auth, Postgres, storage, row-level security, and edge functions
  where needed.
- Cloudflare Pages for beta hosting at `beta.wilayahpresenter.com`.
- Keep current `wilayahpresenter.com` on Netlify until v3 reaches parity.
- PostHog for analytics, no default capture until privacy policy and consent
  are decided.
- Tauri later for desktop app distribution on macOS and Windows.

Why Tauri remains viable:

- The official Tauri v2 page describes cross-platform support across Linux,
  macOS, Windows, Android, and iOS from a single codebase:
  https://v2.tauri.app/
- Tauri lets us reuse the web app and add desktop-specific windowing,
  filesystem cache, and update flow later.

## Cost Expectations

These are planning estimates as of 2026-06-20 and must be rechecked in Phase 0
before signup.

- Cloudflare Pages beta: likely $0 at the start for static web hosting and Git
  deploys; Pages Functions or Workers usage can add costs.
- Supabase: start on free while building; expect Pro once production data,
  backups, and reliability matter. Official pricing currently lists Pro
  starting at $25/month: https://supabase.com/pricing
- PostHog: likely free at current scale. Official pricing lists free monthly
  tiers including 1M analytics events, 5K session recordings, 1M feature flag
  requests, and 1-year retention: https://posthog.com/pricing
- AI: phase-gated and disabled by default. Costs depend on model and usage; add
  platform and workspace budgets before any broad release.
- Domain/email/storage: likely low initially; revisit when public publishing,
  image/background libraries, and imports grow.

Expected early monthly cost: $0-$25 while building and beta testing. Practical
production floor is likely $25-$75/month once Supabase Pro, observability, and
moderate usage are active. AI can exceed this if not capped.

## Phase Roadmap

Phase 1 is complete and merged. It corrected the initial queue-first attempt by
restoring a default Browse flow, explicit Playlist Mode, predictable
next/previous previews, virtual Bismillah handling, and stable output layouts.
Phase 2 generalizes the original Quran Browse behavior so other ordered sources
can advance naturally too.

Phase 2 should start from `main` with the corpus/API-shaped data layer. It must
keep Phase 1 presenter behavior intact while moving content lookup/search
behind source-agnostic corpus contracts.

After Phase 2, Phase 2.5 and Phase 3 added local-first beta feedback, custom
content, templates, mixed-source presentation flows, Phase 3 mock-run
validation, and search polish. Phase 4 now starts from the checked-in deck
builder plan.

### Phase 0: Foundation And Guardrails

Goal: create the repo, docs, contracts, tooling, and provider decisions needed
to avoid a rewrite.

Success criteria:

- phase plan is checked in
- monorepo builds and tests
- domain, presenter, data, AI, import, config, and UI package boundaries exist
- renderer contract is typed and tested
- agent policy, review rubric, testing guide, hosting plan, AI policy, import
  policy, and code style guide are checked in
- beta hosting approach is decided
- no production replacement of current site

### Phase 1: Current Parity

Status: complete and merged in PR 12.

Goal: rebuild the current Quran presenter workflow cleanly.

Must ship:

- Quran lookup and display
- Ali Quli Qara'i translation support, with model ready for more translations
- Browse Mode by default, separate from explicit Playlist Mode
- Quran next/previous navigation across surah boundaries
- virtual Bismillah before every new surah except Surah 1 and Surah 9
- fresh state and direct output route default to `Al-Fatihah 1:1`
- no separate `/presenter` route in Phase 1; the operator page is the
  presenter/control surface
- lower third, lower-third-left, full, presenter-left, transparent-key output
- hotkeys
- mixed-content-ready playlist engine, even if only Quran is live in Phase 1
- operator/output window sync
- local persistence for settings, current queue, and prepared content
- no loading states on live output
- bounded auto-resize option for oversized content
- command/dropdown search with `Present now` and `Add to playlist`
- single-viewport operator shell with internally scrollable panels only
- clear now/previous/next context for the active mode

Success criteria:

- one mosque can run a normal program without v2
- v2 parity checklist passes
- operator can search a verse and use next/previous Quran browsing without
  preparing a playlist
- operator can explicitly enter Playlist Mode and see the active playlist item
- virtual Bismillah navigation is tested at surah boundaries
- output route opened directly shows `Al-Fatihah 1:1`
- browser screenshots cover all output layouts
- browser screenshots prove the operator page avoids page-level scroll at the
  booth viewport
- keyboard workflow is tested
- old localStorage migration is not required; v3 can start fresh

### Phase 2: Corpus API Foundation

Status: complete and merged through PR 31.

Goal: create the reusable Shia corpus abstraction layer that the presenter uses
first and that can later become its own public API.

Must ship:

- canonical corpus model for works, passages, lines, translations, sources,
  tags, and presentation metadata
- repository interfaces for search, item lookup, work lookup, and passage lookup
- Wilayah Presenter app adapter boundary for converting corpus data into
  presentation frames without making that part of the public corpus API
- source adapter boundary for Quran, Thaqalayn hadith, duas/ziyarat, custom
  text, and future noha/matam/marshiya sets
- local/static implementation that preserves Phase 1 offline behavior
- API-shaped contract that can later map to Supabase Edge Functions or a public
  HTTP API without rewriting the presenter
- source provenance, import status, moderation state, and language metadata in
  every religious item
- initial unified search contract across Quran, a dua proof, and at least some
  Thaqalayn hadith coverage
- Ziyarat Ashura as the first dua/ziyarat proof, including all recitable
  passages with duas.org Arabic, English, transliteration, and ordered
  recitation instructions shown by default, while background/context remains
  metadata separate from live recited text
- a full manually scrubbed Al-Kafi chapter through Thaqalayn to prove series,
  volume, book, chapter/section, and hadith hierarchy
- line-by-line addressing plus grouped passages, with line-by-line preferred for
  duas/ziyarat and grouped sections preferred for noha/marshiya/qasida
- documented API versioning and schema compatibility rules
- importer contract for curated datasets and LLM-assisted normalization
- human-readable stable ids where possible
- source navigation primitives that are separate from Wilayah Presenter playlist
  navigation
- Browse Mode / `source-browse` navigation that advances through the current
  source sequence, such as Quran verses, Ziyarat Ashura passages, or a hadith
  chapter, instead of being Quran-only forever
- public corpus API remains pure data and does not expose Wilayah Presenter
  presentation-frame rendering
- configurable search ranking policy, with an initial instinct of Quran,
  dua/ziyarat, hadith, then other sources
- manual cache refresh for third-party/public source data at first
- CLI-first cache refresh that an LLM or maintainer can run and inspect
- auth-aware corpus access context on every lookup/search, using guest/public
  access in this phase and real users/workspaces later
- initial moderation states for `draft`, `private`, `review_pending`,
  `approved_public`, `rejected`, and `archived`

Success criteria:

- presenter UI depends on `CorpusRepository`/service contracts, not direct
  Quran-specific data calls
- Phase 1 Quran behavior still passes after moving behind the corpus boundary
- a hadith, dua, or ziyarat fixture can be searched, converted to a presenter
  frame, and queued without special-case UI code
- schema supports marsiya/noha/matam works with verses, choruses,
  transliteration, translation, tags, and preferred presentation metadata
- translations and transliteration are modeled as first-class parallel text
  layers with language/source metadata
- public-approved content is visible to everyone while private mosque/user
  content, drafts, and unapproved items are hidden by authorization and
  moderation state
- private content can appear in unified search only after access filtering, and
  should be clearly labeled by scope
- saved mosque/user content and community translations can be promoted later,
  but only through moderation
- Phase 2 does not require Supabase auth, but it avoids a future rewrite by
  making visibility scope explicit from day one
- public API launch remains optional and gated; the phase only proves the
  boundary and internal API shape
- docs clearly state what is public, private, source-derived, user-created, and
  publishable

### Phase 2.5: Feedback And Bug Intake

Status: local intake implemented; write-only Supabase submission added in
Phase 6, richer triage UI deferred.

Goal: give beta users a low-friction way to report bugs and send product
feedback from inside the app, so issues are not lost in texts, calls, or mosque
group chats.

This should stay lean. It is an intake loop, not a full support desk.

Must ship:

- in-app `Report bug` action
- in-app `Send feedback` action
- separate report types for bugs and general feedback
- optional screenshot/context attachment if technically cheap and privacy-safe
- optional contact field for follow-up
- app version, route, browser/device basics, selected output layout, and recent
  non-sensitive presentation state where useful
- private destination that the project owner can read
- format that an LLM agent can read and summarize later
- clear user-facing note that reports may be reviewed by the maintainer and AI
  tooling

Provider options to decide during the phase:

- Notion database: strong first candidate because it is private, human-readable,
  easy to triage, and friendly for future LLM/agent review.
- Supabase table: better long-term system of record once auth/workspaces exist.
- GitHub Issues: useful for public technical bugs, but not ideal for mosque
  feedback, screenshots, or potentially private service context.
- Email/webhook: simple fallback if provider setup blocks progress.
- Sentry/PostHog: useful supporting context for errors and product behavior,
  but not the primary human-readable feedback queue.

Must not ship until:

- spam/abuse protection is considered for anonymous reports
- private reports are not posted to public GitHub by default
- screenshots or contextual payloads avoid religious/private content unless the
  user explicitly includes them
- provider secrets are kept server-side
- report submission failure never disrupts presenting

Success criteria:

- a beta user can submit a bug in under 30 seconds
- a beta user can submit a product suggestion separately from a bug
- the maintainer can review reports in one place
- a future agent can read the queue and produce a useful summary or task list
- feedback intake works before full accounts/workspaces are required

### Phase 3: Custom Text, Templates, Hadith, Dua, Ziyarat

Status: local-first custom text/templates, static hadith/dua/ziyarat flows,
search polish, and closeout validation shipped.

Goal: make the app useful beyond Quran verses.

Must ship:

- announcement composer
- mosque and personal announcement templates
- lecture-note library entries
- Thaqalayn hadith search/import UI using the corpus adapter
- initial curated Shia dua and ziyarat source path
- mixed playlist entries across all supported sources
- source citation display and metadata

Success criteria:

- parking/towing style alert can be created in seconds
- hadith/dua/ziyarat items can be searched and queued
- imported religious material cannot become public without review
- offline cache avoids live loading for prepared content

### Phase 4: Presentation Templates, Themes, And Defaults

Goal: make every supported content source look polished by default while
restoring saved display templates and custom per-layer colors from Wilayah
Presenter 2.

Phase plan: `docs/plans/phase-4-presentation-templates.md`.

Must ship:

- built-in theme presets
- curated built-in image/artwork backgrounds for common tags and mosque-style
  slide designs, referenced from hosted assets with no user upload yet
- saved display template families with safe variants for each supported layout
- custom colors for primary/source text, translation, transliteration, chorus,
  instruction, and metadata layers
- line spacing controls for original/source, translation, transliteration,
  chorus, instruction, and metadata layers
- built-in default templates for Quran, specific works such as Surah Yasin and
  Ziyarat Ashura, hadith, dua/ziyarat, noha/matam/marshiya/qasida,
  announcements, and custom text so first-run output is pleasant without setup
- data-driven default-template rules for content kinds, source kinds, works,
  users, and future workspaces
- template tags to help users discover designs for occasions, people, emotions,
  languages, and rituals
- operator preview and output route use the same selected display template

Success criteria:

- Quran, hadith, dua/ziyarat, announcements, and custom text have pleasant
  built-in defaults
- operators can save and reuse a display template locally
- custom text-layer colors survive reload
- curated image-backed templates remain readable
- image assets are referenced from hosted storage with source metadata, not
  checked into ordinary PRs as binaries
- Surah Yasin and Ziyarat Ashura prove work-specific defaults
- changing layout resolves to a safe variant/fallback and does not make the
  content ugly
- built-in/default styles indicate they cannot be edited directly and can be
  saved as a new user-owned copy
- preview and output route match
- default-template rules are ready to move to backend storage

### Phase 4.5: Operator Chrome, Tooltips, And Help

Phase plan: `docs/plans/phase-4-5-operator-chrome.md`.

Goal: clean the operator header and add lightweight guidance before more Phase
5 deck-builder controls increase surface area.

Must ship (the Present and Browse/Playlist parts were superseded by
`docs/plans/console-redesign.md`: the header now has Output and the follow room,
Present is a stage control, and there is no mode toggle):

- reserve the top-right corner for the primary `Present` action and truly
  presentation-critical controls such as Browse/Playlist mode
- remove redundant top-level creation controls as Recitations and Announcements
  move into the contained tools area
- move low-priority controls such as feedback and operator dark mode to the
  top-left or another secondary location
- make feedback and dark mode icon-first buttons with clear tooltips
- audit desktop control density and reduce oversized buttons where the action is
  routine rather than primary
- add tooltips to icon-only or unclear controls across the operator view
- add a small help button that opens a popover/menu explaining Browse vs
  Playlist, Present/output behavior, search filters, next/previous behavior,
  display settings, create/custom content, and feedback

Success criteria:

- the top-right corner keeps `Present` obvious while keeping Browse/Playlist
  close because it controls live navigation mode
- new operators can understand unclear controls through tooltips or help
- desktop and mobile screenshots show reduced header clutter
- no help or tooltip text appears on the live output route

### Phase 4.6: Mobile Operator Controller Pass

Goal: make the operator experience usable on phones and foldables before adding
the Phase 5 deck builder. The mobile app should feel like a deliberate remote
controller, not a squeezed desktop.

Phase plan: `docs/plans/phase-4-6-mobile-operator-controller.md`.

Must ship:

- mobile header action audit and compression
- preview-first mobile layout where open Search/Session sections never cover the
  live preview
- smaller mobile preview proportions with a clear path to expand when needed
- phone portrait controller flow for search, next/previous, Present, Create,
  Display, and Playlist
- foldable/tablet portrait flow with reduced chrome and reachable controls
- foldable/tablet landscape breakpoint that can use a desktop-like layout
- mobile mock run that captures phone portrait, foldable/tablet portrait, and
  foldable/tablet landscape screenshots

Success criteria:

- no mobile screenshot shows Search or Session covering the preview
- `Present` and next/previous are reachable without scrolling past the preview
- secondary controls do not dominate the first viewport
- foldable/tablet landscape can present a desktop-like controller view
- the mobile mock run is added to phase validation before Phase 5 starts

### Phase 5: Deck Builder For Marshiya, Noha, Matam

Goal: reduce manual slide creation for poetic/service content, using the Phase
4 presentation-template system for output styling.

Phase plan: `docs/plans/phase-5-deck-builder.md`.

Operator surface update: `docs/plans/phase-5-1-operator-tools-rework.md`
captures the newer direction for the app shell. Phase 5 deck-builder work
should move noha/marshiya/matam/qasida workflows into a Recitations section,
not continue expanding a broad Create tab.

Must ship:

- structured manual input box
- support for choruses
- slide grouping controls such as max lines per slide, paired original and
  translation lines, and line-count mismatch warnings
- transliteration and translation fields
- per-line emphasis and color highlighting
- display-template/theme selection using Phase 4
- saved reusable content sets
- slide break editor
- tag system for people, events, emotions, occasions, language, and ritual

Success criteria:

- a user can paste a noha/marshiya text and turn it into a reusable deck
- choruses can be reused without copy/paste
- tags improve search discovery
- output can match common mosque slide styles without requiring PowerPoint

### Phase 5.2: Backend Sync Spike

Goal: connect the beta app to Supabase in the smallest useful way before full
workspace sharing, so real users can validate auth, public corpus reads, and
personal saved content across sessions/devices.

Phase plan: `docs/plans/phase-5-2-backend-sync-spike.md`.

Confirmed decisions:

- Supabase browser env uses `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Auth uses email magic link.
- Cloud saves require sign-in.
- Guest users can still present temporary content, but new backend-backed saved
  announcements and recitation sets are disabled until sign-in.
- Existing local development data does not need to migrate.
- Corpus mirror covers the current local corpus shape first: Quran, Ziyarat
  Ashura, and Al-Kafi samples.
- First personal cloud-save targets are saved announcements and saved
  recitation sets.
- Playlists and display templates wait until the first backend path is proven.
- Scope is personal cloud only; no workspaces, mosque approvals, public
  publishing, or platform-admin console.

Must ship:

- Supabase client/auth/storage adapters behind application services
- email magic link sign-in/out
- read-only backend corpus mirror with local/static fallback
- personal saved announcements
- personal saved recitation sets
- RLS policies that allow public corpus reads and user-owned personal saves
- visible signed-out save gating

Success criteria:

- Cloudflare Preview and Production builds have Supabase env variables
- signed-in user can save/load announcements and recitation sets after reload
- signed-out user can browse/present but cannot save backend-backed records
- Quran, Ziyarat Ashura, and Al-Kafi sample search can be served from backend
  data when available
- local/static corpus fallback still works
- no secret keys are committed or exposed to browser code
- React UI components do not import Supabase directly

### Phase 6: Backend Persistence And Sync Foundation

Goal: broaden the validated Phase 5.2 backend path into the durable personal
cloud/storage foundation without pulling in the full workspace-sharing scope.

Phase plan: `docs/plans/phase-6-backend-persistence-sync-foundation.md`.

Confirmed decisions:

- Phase 5.2 has already introduced minimal Supabase auth
- guest presentation remains available; saved cloud records require sign-in
- decide whether guest-local saved drafts return before workspace sharing
- migrate or export local-created user data only if it has become valuable after
  Phase 5.2; current development-only local data does not need migration
- broaden backend support to playlists and display templates after
  announcements and recitations prove the path

Must ship:

- backend persistence for personal cloud saves
- local cache/offline fallback
- local-to-cloud migration/export path if guest-local saved drafts are restored
- sync status and recoverable conflict behavior
- backend-compatible display-template records
- backend-compatible display-template family, variant, tag, and background-asset
  records
- backend-compatible default-template rules for content kinds, sources, works,
  users, and future workspaces
- backend-compatible corpus line semantic metadata, including hadith
  attribution/body segmentation confidence and method
- schema-compatible placeholders for future Programs and Program sections if
  playlist/cloud-save persistence would otherwise block them later

Must not ship:

- full mosque workspace approvals/invites
- public publishing/moderation queues
- AI features
- platform super admin console

### Phase 6.1: Maintainer Corpus Console

Goal: give the project maintainer a narrow in-app way to inspect backend corpus
and feedback state before the full Phase 7 admin/workspace surface exists.

Phase plan: `docs/plans/phase-6-1-maintainer-corpus-console.md`.

Must ship:

- hidden maintainer route outside the normal operator flow
- read-only backend corpus counts, filters, search, and payload/source preview
- local feedback fallback visibility and documented backend feedback queue path
- service/repository boundaries for maintainer data access
- no browser service-role secrets
- no public publishing, moderation queue, corpus editing, or workspace admin

Success criteria:

- maintainer can inspect backend corpus coverage without using a database console
- live output route remains clean
- normal users do not see maintainer tooling
- console access and future mutations have a clear path to audit-backed Phase 7
  admin tooling

### Phase 7: Accounts, Workspaces, Sharing

Goal: support real mosque collaboration.

Phase plan: `docs/plans/phase-7-accounts-workspaces-sharing.md`.

Current status: merged foundation. Phase 7 added domain contracts, Supabase
workspace/admin/Program schema, repository boundaries, workspace shell, Program
preparation, guarded platform-admin console foundations, and the Phase 7
closeout gate. It does not enable public publishing or destructive admin
mutations.

Must ship:

- Supabase auth
- personal libraries
- mosque organizations/workspaces
- workspace Programs with named sections for prepared majlis/service flows
- Program switcher and breadcrumbs so operators know the active Program,
  section, and item
- explicit `Add to Program` flow for adding content to another Program section
- workspace invites and roles
- platform super admin approval of mosques
- platform super admin console for viewing and repairing corpus data, public
  libraries, public content sets, import jobs, moderation records, source
  metadata, tags, and recommendation rules
- content sharing model
- audit events for publishing/moderation
- audit events for platform super admin data edits

Success criteria:

- individual users can sign up free
- a mosque can request access and invite users after approval
- a mosque can prepare a named Program with sections such as Announcements,
  Nohas, Marsiyas, Quran, and lecture notes
- a user can tell whether they are browsing a Program section, the live
  playlist, or general search
- guest mode still works
- permissions are covered by tests and row-level security checks
- platform super admins can find and correct bad public/corpus data without
  database-console access
- platform super admin changes are attributable and reversible where possible

### Phase 7.1: Beta Content And Background Asset Intake

Goal: make the admin console useful for beta content growth before building the
full remote follow-room experience.

Phase plan: `docs/plans/phase-7-1-beta-content-asset-intake.md`.

Current status: implemented. Content/background intake, review/upload, the
operator background picker, and automatic background recommendation defaults
(automatic/manual/style modes that apply approved recommended backgrounds in
preview and live output) are all merged.

Must ship:

- public content import/review contracts for duas, hadith, ziyarat, noha,
  marsiya, matam, and qasida content
- validation reports with source, provenance, language, translator, duplicate,
  and moderation metadata
- admin-managed background asset metadata with source/license, tags,
  readability guidance, allowed output looks, and review state
- data-driven background recommendation rules for work-specific, content-kind,
  source-kind, tag/occasion, and global defaults
- Supabase-compatible repository and RLS boundaries for import packages and
  background assets
- admin console inspection before mutation-heavy publishing/upload workflows

Must not ship:

- community public submissions
- unaudited public corpus row editing
- service-role browser code
- normal-user background uploads
- AI-generated religious text or automatic tagging
- full remote follow-room UI/realtime implementation

Success criteria:

- platform admins can review content and assets before they become public
- religious content cannot publish without source metadata and review state
- background suggestions can prefer specific work/occasion matches before
  falling back to general assets
- operator and output routes remain uncluttered by admin tooling

### Phase 7.5: Remote Follow Rooms

Goal: let an operator create a short-lived audience follow room so attendees can
join from phones or another computer, follow the live presentation, optionally
scrub through audience-visible nearby/prepared items when the operator allows
it, and return to live.

Phase plan: `docs/plans/phase-7-5-remote-follow-rooms.md`.

Current status: implemented. Follow-room contracts, Supabase
schema/repositories, operator controls, the `/follow` audience route, realtime
adapters, and the multi-client closeout smoke (now gating the linked Supabase
check behind `WILAYAH_PHASE_7_LINKED_SUPABASE_CHECK=1`) are merged. Remaining
work is audience-view UX hardening, not core room behavior.

Must ship:

- operator `Present` action group with local output and start follow room
- room code and QR/link flow
- `/follow` join page
- mobile-first audience follow view
- operator-controlled audience navigation mode for live-only vs browse-allowed
  rooms
- audience-visible room snapshots rather than raw operator state
- bounded preview/follow strip for source, playlist, and Program contexts
- `Go live` behavior after a follower scrubs away in browse-allowed rooms
- Supabase RLS and realtime adapter boundaries
- multi-client smoke proving operator-to-follower updates

Success criteria:

- local `/output` remains stable and independent
- room-code readers cannot access private workspace/admin data
- followers can track live changes without controlling the operator
- live-only rooms do not expose upcoming items or detach controls
- the follow surface reuses presenter navigation concepts without turning into
  public publishing or a second operator

### Phase 7.6: Text Annotations And Rich Editing

Goal: let operators emphasize prepared presentation text with highlighting,
bold, italic, underline, and per-item text overrides while preserving canonical
religious source text.

Phase plan: `docs/plans/phase-7-6-text-annotations-rich-editing.md`.

Current status: partially implemented. Merged: structured annotation contracts
with grapheme-aware validation (atom U2), `/output` and operator-preview
rendering of bold/italic/underline/highlight without raw HTML (U3), and
session-local prepared-text editing controls in Display settings (U4). Next:
U5 local-first persistence (tier 2) so prepared styling survives reload/relaunch
on the booth machine via the existing localStorage layer — storing only the
user-authored overlay, not canonical source text — plus the U6 closeout smoke
and operator help/docs. Backend/workspace persistence and the corpus "save as
prepared copy" flow (tier 3) are deferred until a cross-device or sharing signal
exists. Styling is session-local only until U5 lands.

Must ship:

- structured annotation contracts for plain text plus validated spans
- renderer support for highlighted/emphasized Arabic/source and
  English/readable text
- editing controls for prepared text, custom text, announcements, and Program
  entries
- persistence through personal/workspace prepared item boundaries, not direct
  edits to public corpus rows
- long Arabic/English, BiDi, and output stability tests

Success criteria:

- operators can style specific words or phrases before presenting
- source text remains auditable and reversible
- live output and follow-room snapshots receive sanitized presentation metadata
  only
- analytics and provider payloads never include rich text bodies or religious
  source text

### Phase 8: Desktop And Offline

Goal: distribute a reliable booth app.

Must ship:

- Tauri app shell
- macOS and Windows builds
- multi-window support for controller, output, and presenter view
- local cache with sync queue
- updater/release process
- offline-ready prepared playlists

Success criteria:

- a mosque can install and run without developer tools
- prepared content survives internet loss
- updates can be published without manual reinstall

### Phase 9: AI Assistance

Goal: add controlled AI where it saves time without risking trust.

Possible features:

- smart search expansion
- slide break suggestions
- translation assistance with required human review
- layout suggestions
- source import cleanup
- moderation assistance

Must not ship until:

- platform-level AI budget exists
- workspace-level budget exists
- AI can be disabled per workspace
- provider adapters allow model switching
- generated religious content remains review-only
- no AI output can go directly live

### Phase 10: Contextual Suggestions

Goal: help operators quickly find timely content without replacing search or
requiring them to remember every recommended recitation for a given day,
occasion, or Islamic date.

This should feel like a quiet assistant beside search, not a feed that takes
over the operator surface. Example UI:

- `Suggested:` chips near the search box or title area
- chips for items like Dua Kumayl, Surah Yasin, Ziyarat Ashura, Ziyarat Nahiya,
  relevant noha/matam/marshiya sets, or prepared mosque announcements
- clicking a suggestion should open the same result flow as search, so the
  operator can present now, add to playlist, or inspect details

Inputs this phase may use:

- Gregorian day of week
- Islamic date for the operator or workspace location
- mosque location and calendar settings
- reviewed content tags for people, events, emotions, occasions, rituals,
  languages, and topics
- recurring recommendation rules, such as Thursday evening Dua Kumayl and Surah
  Yasin, Muharram/Ashura Ziyarat Ashura, Arbaeen ziyarat material, Ramadan
  duas, Eid material, or local workspace customs
- workspace-specific pinned suggestions for regular programs

Must ship:

- reviewed tag taxonomy for duas, ziyarat, noha, matam, marshiya, Quran
  references, hadith, and custom content
- location-aware Islamic calendar utility or provider adapter
- recommendation rule model that can explain why an item is suggested
- UI surface that is compact and does not crowd search
- operator controls to hide/dismiss irrelevant suggestions
- workspace override/pinning path for local mosque practice

Must not ship until:

- Islamic date calculation approach is documented, including location,
  sunset/day-boundary behavior, and adjustment/manual override
- suggestions resolve only to approved public, workspace-visible, or local
  content the current user may access
- rules are reviewable and editable without code changes
- suggestions are clearly suggestions, not religious rulings
- no private workspace content leaks through public suggestion labels or counts

Success criteria:

- on a Thursday evening, an operator can quickly pull up Dua Kumayl and Surah
  Yasin without typing
- on Ashura or a configured Muharram program, relevant Ziyarat Ashura and
  noha/matam items are easy to find
- suggestions are explainable, such as "Thursday evening" or "10 Muharram"
- wrong or irrelevant suggestions can be hidden without breaking search
- the same model can support public defaults and mosque-specific customs

### Phase 11: Audio Corpus Search And Follow-Along

Goal: help operators identify what is being recited or read from live audio,
search the approved corpus automatically, and suggest the current or next item
without disrupting the live output.

This should feel like Shazam for the mosque corpus:

- listen to microphone or system audio with explicit permission
- recognize likely Quran verse, dua passage, ziyarat line, hadith excerpt,
  noha/matam/marshiya verse, chorus, or saved deck slide
- search across approved public corpus, mosque workspace corpus, and local
  prepared content
- surface likely matches as suggestions the operator can present, queue, or
  ignore
- optionally suggest next-slide or next-verse timing once confidence is high

Possible technical approaches:

- text-first matching through speech-to-text, then normal corpus search
- audio fingerprinting for known recordings when licensed/available
- embeddings or fuzzy matching for recitation styles, Urdu/Arabic/English
  transliteration drift, and partial lines
- precomputed local indexes for prepared/offline content
- AI-assisted matching where needed, behind the same adapter, entitlement,
  budget, and audit boundaries as other AI features

Possible features:

- audio input permission flow
- live audio-to-corpus search panel
- likely current item suggestions
- verse, line, chorus, or slide boundary suggestions
- optional auto-advance after operator opt-in
- confidence UI with source, match reason, and alternatives
- operator correction flow so wrong matches can improve future matching
- offline matching for prepared playlists/decks where feasible
- confidence UI that suggests rather than surprises

Must not ship until:

- microphone/privacy policy is documented
- no audio is uploaded unless the operator/workspace explicitly enables it
- local-first matching path is evaluated for prepared content
- cloud/AI matching has workspace-level entitlement and budget controls
- audio-derived suggestions cannot go live without operator action by default
- all matching still resolves to approved/imported corpus items, not generated
  source text
- latency and false-positive behavior are tested with real mosque audio

Success criteria:

- false positives do not disrupt live output
- operator remains in control
- a live recitation can produce useful match suggestions quickly enough to help
  the booth operator
- matching works across at least Quran and one non-Quran corpus before being
  considered broadly useful
- confidence thresholds are conservative enough for a live majaalis setting
- privacy and local-processing strategy is documented

## Open Questions

- Which source should be first for Shia duas and ziyarats?
- Full Quran import for Phase 1 is approved from the existing v2 Quran JSON
  files, with adapter boundaries preserved for future source replacement.
- Phase 1 web output should update instantly from operator live changes;
  explicit preview/staging can be added later.
- What exact AI monthly limit feels safe for approved mosques?
- What moderation SLA is realistic if public sharing grows?
- Which mosques should be beta testers after your mosque?
- What visual style should become the default for mosque slides: modern minimal,
  mosque-branded, full-slide first, lower-third first, or curated presets?
- For Islamic date suggestions, should the default follow the workspace
  location, the operator device location, or a manually configured mosque
  calendar?
- How should local moon-sighting adjustments be represented when communities
  differ by one day?
