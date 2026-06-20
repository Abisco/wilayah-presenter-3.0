# Wilayah Presenter 3.0 Master Plan

Status: draft foundation  
Owner scope: personal open-source project  
Last updated: 2026-06-20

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
- future AI-assisted slide breaking, translation assistance, import review,
  layout suggestions, and search expansion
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
  limits, and reviews reported content.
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
  you explicitly add.
- `workspace_admin`: mosque-level admin.
- `workspace_editor`: can create and prepare workspace content.
- `workspace_viewer`: can view/use workspace content where allowed.
- `personal_owner`: owns personal content.

A single user can be a platform super admin, a member of one or more mosque
workspaces, and have their own personal library.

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
- Quran Browse Mode should be the default path; playlists should be explicit
- full-screen presentation should be easy to start, like a lightweight
  PowerPoint flow
- lower-third mode remains easy for regular mosque livestream use
- live output preview should stay in sight without requiring page-level scroll,
  but should not make the whole app feel like a technical broadcast console
- advanced settings, hotkeys, source filters, and layout controls should move
  into menus, drawers, command palettes, or visual controls when they are not
  needed immediately
- icons, symbols, segmented controls, and visual layout thumbnails should reduce
  text-heavy settings
- newcomers should see a clean primary workflow before they see power-user
  controls
- playlist, layout, and font power controls should use drawers, command
  surfaces, or compact controls instead of overwhelming the first screen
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

Phase 1 must be re-reviewed against the corrected interaction model before
moving to Phase 2. A queue-first Quran app is not v2 parity; the mosque workflow
needs default Quran Browse Mode, explicit Playlist Mode, and predictable
next/previous previews.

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

Goal: rebuild the current Quran presenter workflow cleanly.

Must ship:

- Quran lookup and display
- Ali Quli Qara'i translation support, with model ready for more translations
- Quran Browse Mode by default, separate from explicit Playlist Mode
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

### Phase 2: Custom Text, Templates, Hadith, Dua, Ziyarat

Goal: make the app useful beyond Quran verses.

Must ship:

- announcement composer
- mosque and personal announcement templates
- lecture-note library entries
- Thaqalayn hadith search/import adapter
- initial curated Shia dua and ziyarat source path
- mixed playlist entries across all supported sources
- source citation display and metadata

Success criteria:

- parking/towing style alert can be created in seconds
- hadith/dua/ziyarat items can be searched and queued
- imported religious material cannot become public without review
- offline cache avoids live loading for prepared content

### Phase 3: Deck Builder For Marshiya, Noha, Matam

Goal: reduce manual slide creation for poetic/service content.

Must ship:

- structured manual input box
- support for choruses
- transliteration and translation fields
- per-line emphasis and color highlighting
- saved reusable content sets
- background/theme picker
- slide break editor
- tag system for people, events, emotions, occasions, language, and ritual

Success criteria:

- a user can paste a noha/marshiya text and turn it into a reusable deck
- choruses can be reused without copy/paste
- tags improve search discovery
- output can match common mosque slide styles without requiring PowerPoint

### Phase 4: Accounts, Workspaces, Sharing

Goal: support real mosque collaboration.

Must ship:

- Supabase auth
- personal libraries
- mosque organizations/workspaces
- workspace invites and roles
- platform super admin approval of mosques
- content sharing model
- audit events for publishing/moderation

Success criteria:

- individual users can sign up free
- a mosque can request access and invite users after approval
- guest mode still works
- permissions are covered by tests and row-level security checks

### Phase 5: AI Assistance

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

### Phase 6: Desktop And Offline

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

### Phase 7: Audio Follow-Along

Goal: assist operators during recitation.

Possible features:

- audio input permission flow
- verse boundary suggestion
- optional auto-advance after operator opt-in
- confidence UI that suggests rather than surprises

Success criteria:

- false positives do not disrupt live output
- operator remains in control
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
