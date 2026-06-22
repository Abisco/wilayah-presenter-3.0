# Phase 5: Deck Builder For Marshiya, Noha, Matam

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-21

## Goal

Reduce the slow manual slide-making workflow for marshiya, noha, matam, and
qasida content while keeping Wilayah Presenter focused on live textual context.

By the end of Phase 5, an operator or content preparer should be able to paste
or type poetic/service text, mark choruses, break it into slides, tag it,
choose a reusable display template/theme, save it locally, search it, and
present it with the same predictable Browse/Playlist behavior used by Quran,
hadith, dua, ziyarat, and custom text.

## Product Boundary

Phase 5 should not become PowerPoint, OBS, a general design tool, or a public
content publishing system.

Phase 5 ships:

- manual structured input, not PDF upload
- local saved content sets, not cloud workspaces
- reusable choruses
- slide break editing
- title, type, languages, transliteration, translation, and notes where useful
- tags for person, event, emotion, occasion, language, ritual, and topic
- display-template/theme selection using the Phase 4 presentation system
- search and presentation of saved sets and individual slides
- a mock run proving a realistic noha/marshiya workflow

Phase 5 does not ship:

- Supabase auth, workspaces, sharing, invites, or RLS
- public publishing or moderation queues
- AI slide breaking, translation, import cleanup, or moderation
- live remote Thaqalayn/duas.org import UI
- PDF/image upload
- a public corpus API
- full desktop/Tauri distribution

## Current Context

Phase 1 restored the current Wilayah Presenter parity surface: Browse Mode,
Playlist Mode, output layouts, keyboard navigation, local persistence, and
preview/output safety.

Phase 2 added an API-shaped local corpus layer for Quran, Ziyarat Ashura, and
Al-Kafi fixture content.

Phase 3 added local custom content, announcement templates, feedback intake,
mixed-source playlists, clear search filters, and weighted search. The Phase 3
validation gate passed:

- `pnpm verify`
- `pnpm mock-run:phase1`
- `pnpm mock-run:phase3`
- source/type search labels
- Quran, dua/ziyarat, hadith, and created-content search filters

Phase 4 added presentation templates, themes, default-template resolution, and
custom text-layer colors. Phase 5 should use that rendering system instead of
creating deck-specific style logic.

## Core User Stories

1. As a content preparer, I can paste a noha/marshiya text and quickly split it
   into slides.
2. As a content preparer, I can mark a chorus once and reuse it in multiple
   slide positions without copy/paste.
3. As a content preparer, I can enter source text, transliteration, and
   translation where available.
4. As a content preparer, I can tag a saved set with people, events, emotions,
   occasions, language, ritual, and topic.
5. As a booth operator, I can search a saved set by title, lyric, chorus, or tag.
6. As a booth operator, I can present a whole saved set sequentially without
   building a playlist first.
7. As a booth operator, I can add a whole set or selected slides to a playlist.
8. As a booth operator, I can trust next/previous preview cards to show what
   will happen before I press an arrow key.
9. As a mosque volunteer, I can use a tasteful built-in theme without needing
   design skill.

## Domain Direction

Do not invent a separate presentation-only slide format that cannot later move
into the corpus/backend layer.

Use a local deck/content-set model that compiles into the existing presenter
contracts:

- `ContentItem.kind`: `noha`, `matam`, `marshiya`, `qasida`, or `saved_deck`
- `TextSegment.role`: `primary`, `translation`, `transliteration`, `chorus`,
  `response`, `instruction`, and `metadata`
- `TextSegment.style`: current line-level emphasis and color hooks
- `ContentTag`: existing tag categories
- `ContentSequencePointer`: deck/set sequence for Browse Mode
- `PlaylistEntry`: individual slides or whole-set entry expansion
- `CorpusWork` and `CorpusPassage`: long-term shape for cloud/public storage
- `OutputLook`: layout/safety contract that can be extended by display
  templates without changing content text

Recommended local model:

```ts
interface DeckSetDraft {
  id: string
  title: string
  kind: 'noha' | 'matam' | 'marshiya' | 'qasida'
  language: string
  transliterationLanguage?: string
  translationLanguage?: string
  themeId: string
  tags: readonly ContentTag[]
  sections: readonly DeckSectionDraft[]
  choruses: readonly DeckChorusDraft[]
}

interface DeckSectionDraft {
  id: string
  label: string
  slides: readonly DeckSlideDraft[]
}

interface DeckSlideDraft {
  id: string
  title?: string
  sourceLines: readonly StyledDeckLine[]
  transliterationLines?: readonly StyledDeckLine[]
  translationLines?: readonly StyledDeckLine[]
  chorusRefId?: string
  notes?: string
}

interface StyledDeckLine {
  id: string
  text: string
  style?: TextStyle
}
```

This model is allowed to be app-local in Phase 5, but it must compile to
`ContentItem`s for presenter state, output rendering, search, and playlist
behavior. Future Supabase storage can persist the deck model or a close
equivalent without changing presenter output contracts.

## Sequential Mode

The old `Quran browse` idea is now broader: it should be source/work browsing.
For Phase 5, presenting a slide from a saved set should make next/previous move
through that set by default.

Rules:

- Presenting a deck slide from search enters Browse Mode for that deck/set.
- Pressing next moves to the next slide in the same set.
- Pressing previous moves to the previous slide in the same set.
- Playlist Mode remains explicit and advances only through playlist entries.
- Adding a whole set to a playlist expands into its slides unless the UI says
  otherwise.
- Adding one slide to a playlist adds only that slide.

## Structured Input

Phase 5 should support a manual input box with simple structural helpers.

Initial parser conventions:

```text
Title: Karbala Is Colored With Blood
Type: noha
Language: ur
Translation language: en
Tags: Karbala, sad, Imam Hussain, Ashura

[Chorus]
Rangeen hai khoon se Karbala dur dur tak
Karbala is colored with blood as far as the eye can see

[Verse]
Line one
Line two
---
Line three
Line four

[Chorus]
```

The parser should be forgiving:

- empty lines separate groups when no explicit markers exist
- `---` creates a slide break
- `[Chorus]` starts or inserts chorus content
- repeated chorus blocks should become reusable chorus references where possible
- common noha shorthand such as `(refrain line) x2` or `(refrain line) x4`
  should be recognized as a likely repeated refrain and offered as a chorus
  candidate before saving
- unknown labels should become notes, not data loss
- the editor must show the parsed structure before saving

Manual editing must remain available after parsing. The parser is a helper, not
an irreversible import.

## Chorus Behavior

Choruses are first-class within a deck set.

Minimum behavior:

- create one or more chorus blocks
- insert a chorus block between slides
- render chorus slides with a clear visual treatment
- search can match chorus text
- playlist expansion includes chorus slides in the chosen sequence
- Context view should offer a quick `Chorus` action from created-set verses and
  a `Back` action when the operator temporarily jumps to the chorus.

Deferred behavior:

- call-and-response operator mode
- audio timing
- automatic repeated chorus detection across larger imported libraries

## Highlighting And Styling

Phase 5 should introduce practical styling without turning into a design tool.

Minimum behavior:

- line-level emphasis: normal, strong, soft, highlighted
- line-level text color and background color using approved theme tokens
- operator can mark a line as highlighted or chorus
- output renderer respects line-level style

Planned extension:

- inline word/phrase highlighting through a rich text mark model
- markup import such as `**strong**`, `{highlight:word}`, or selected-text
  toolbar

Recommendation: Phase 5 should add the data shape for inline marks only if the
implementation remains small and testable. Otherwise complete Phase 5 with
line-level styling and reserve rich inline editing for a later styling-focused
phase.

## Themes, Display Templates, And Defaults

Phase 5 depends on the Phase 4 presentation model.

Definitions:

- Theme: the visual mood kit. It owns palette, accent colors, background style,
  optional background asset, ornament density, and occasion fit.
- Display template: the rendering recipe. It owns layout, safe area, text fit,
  layer visibility, typography scale, text-layer colors, panel treatment,
  citation/source display, and metadata placement.
- Default template rule: a mapping that says which display template should be
  used first for a content kind, source, work, or workspace preference.

Examples:

- `theme:karbala-dark`: dark Karbala palette, gold accents, subtle background.
- `template:quran-lower-third-classic`: lower-third layout, Arabic and
  translation visible, Quran reference markers enabled, source shown at bottom.
- `template:hadith-readable-full`: full layout, source/citation visible, larger
  translation/body text, no decorative chorus treatment.
- `template:dua-devotional-full`: full layout, source text/transliteration/
  translation layers tuned for recitation.

Themes and display templates may reference each other, but they should remain
separate records. The same Karbala theme can power a full noha slide, a
lower-third noha slide, or a compact alert. The same lower-third template can
use a neutral, Karbala, or Fatimiyyah theme.

Default display templates are allowed and recommended. A Quran surah, hadith,
dua, ziyarat, noha, matam, marshiya, qasida, announcement, or custom text item
can start with a built-in pleasant template chosen by us. That default must be
only a rendering preference; it must never mutate the religious/source text.

Recommended default resolution order:

1. Live session override, such as the operator selecting a template now.
2. Playlist entry override.
3. Content item or deck-set preferred template.
4. Work/source default, such as Quran, Ziyarat Ashura, or Al-Kafi.
5. Content kind default, such as `quran_verse`, `hadith`, `ziyarat`, or `noha`.
6. Workspace/user default after Phase 6/7.
7. Built-in safe fallback.

This lets the app feel polished on first launch while preserving operator
control. For example, Surah Yasin can default to a Quran-friendly lower-third
or full-slide template, while a hadith defaults to a more citation-forward
template, and a dua defaults to a recitation-friendly devotional template.

## Display Templates And Custom Colors

Wilayah Presenter 2 supported custom colors for each displayed text layer and
saved display templates. Phase 4 preserves that direction explicitly because
display templates affect the future backend model.

Do not merge content text, deck themes, and output display templates into one
object. They solve related but different problems:

- content text: what is being presented
- deck theme: the content set's preferred mood/background family
- display template: how a layout renders text layers, colors, font scale, safe
  area, and background treatment

Phase 4 introduced a local display-template model that can later move to
the backend:

```ts
interface DisplayTemplateDraft {
  id: string
  title: string
  outputLook: OutputLookKind
  themeId?: string
  appliesTo: readonly DisplayTemplateTarget[]
  textFitMode: TextFitMode
  safeArea: 'standard' | 'broadcast'
  citationMode: 'hidden' | 'compact' | 'full'
  layerStyles: {
    primary?: TextLayerStyle
    translation?: TextLayerStyle
    transliteration?: TextLayerStyle
    chorus?: TextLayerStyle
    instruction?: TextLayerStyle
    metadata?: TextLayerStyle
  }
}

interface TextLayerStyle {
  color?: string
  backgroundColor?: string
  fontScale?: number
  visible?: boolean
}

type DisplayTemplateTarget =
  | { type: 'content_kind'; kind: ContentKind }
  | { type: 'source_kind'; sourceKind: SourceKind }
  | { type: 'work'; workId: string }
  | { type: 'global' }
```

Phase 5 minimum:

- display-template selection for deck output
- output preview uses the selected display template

Deferred:

- workspace-shared display templates
- public display template library
- image asset upload for templates
- fine-grained per-word style editing

Backend implication: Phase 6 should migrate display templates alongside local
created content, because playlists and decks may reference template ids. The
backend schema should treat display templates as owned records, not as loose
JSON hidden inside each content item.

## Themes And Backgrounds

Use the Phase 4 built-in reusable themes. Do not require image upload or
external storage in Phase 5.

Theme presets should include:

- neutral dark majlis
- Karbala/Ashura
- Fatimiyyah
- Eid/celebration
- simple light
- transparent/lower-third safe

Each theme should define:

- background style or asset id
- palette tokens
- primary text color
- translation text color
- accent color
- recommended layout
- safe area assumptions
- tags/occasions it is meant for, such as Ashura or Eid

If image backgrounds are used, they must be reviewed and not checked in as
routine screenshots. Large reusable assets should wait until storage/asset
policy is explicit.

## UI Direction

Use the Phase 5.1 operator tools rework as the current UI source of truth:
`docs/plans/phase-5-1-operator-tools-rework.md`.

The broad `Create` tab is not the long-term organizing concept. It was useful
for the first local custom-content and deck-builder slices, but it groups too
many different mosque jobs together. Phase 5 should move toward this operator
shape:

- Search stays the top-left primary action.
- Previous/live/next context stays directly below search.
- The live preview remains dominant and should never be blocked by tool panels.
- A contained tools panel below context owns Playlist, Display, Recitations, and
  Announcements.
- Recitations owns noha, marshiya, matam, and qasida builder workflows.
- Announcements owns quick text, parking alerts, lecture notes, and saved quick
  starts.
- Mobile keeps the preview stable and places tools in a predictable lower
  control area.

Recommended surfaces:

- `Tools -> Recitations` for noha/marshiya/matam/qasida
- `Tools -> Announcements` for existing announcement/custom text
- tools panel for parser, editor, theme, tags, and saved items
- preview area shows the currently selected slide or output item
- next/previous context cards show adjacent source/deck/playlist items

Avoid:

- modal-only builder flow
- page-level scrolling on desktop operator view
- giant cards for every line
- text-heavy helper copy inside the live app
- hiding title/type/tags in advanced options

## Search Behavior

Search must index:

- deck title
- slide text
- chorus text
- transliteration
- translation
- tags
- type/kind
- theme name only if useful

Search result labels should show:

- kind, such as `NOHA`, `MARSHIYA`, `MATAM`, or `QASIDA`
- source, usually `LOCAL` in Phase 5
- whether the result is a whole set or a slide

Search actions:

- `Present` on a whole set starts at the first slide in Browse Mode.
- `Add` on a whole set expands slides into the playlist.
- `Present` on a slide starts that deck at that slide.
- `Add` on a slide adds that slide only.

## Storage

Phase 5 starts from the local deck model, but Phase 5.2 now pulls forward a thin
Supabase validation slice before the full Phase 6 backend foundation.

Use local storage through a typed service, following Phase 3 custom content
patterns:

- versioned storage key
- validation on load
- invalid records skipped with safe fallback
- no raw component access to `localStorage`
- no database migration

Phase 5.2 should store signed-in personal recitation sets first. It does not
need to migrate existing local development data. Phase 6 can broaden the storage
model after announcements and recitation sets prove the backend path.

## Backend Implication For Phase 5.2 And Phase 6

Phase 5.2 now pulls forward the first Supabase validation slice before the full
Phase 6 persistence foundation. Phase 5.2 should prove personal saved
announcements and recitation sets first; Phase 6 can broaden persistence after
that path works.

Confirmed decisions:

- Login requirement: cloud-backed saves require sign-in.
- Guest users can still present temporary content, but Phase 5.2 does not need
  to preserve new saved records for signed-out users.
- Data moved first: saved announcements and saved recitation sets.
- Existing local development data does not need to migrate.
- Auth scope: email magic link enters in Phase 5.2.

Phase 5.2 should ship:

- Supabase project wiring for authenticated personal cloud saves
- backend tables or typed API contracts for announcements and recitation sets
- read-only backend corpus mirror for Quran, Ziyarat Ashura, and Al-Kafi
  samples
- ownership model for personal records and future workspace data
- sync status and errors that do not block live presenting
- tests for access filtering, save gating, and local corpus fallback

Phase 6 can broaden into:

- display templates
- playlists
- local-to-cloud migration/export path if guest-local saved drafts are restored
- backend-compatible built-in/default display-template rule records
- local cache remains available for offline use
- backend-backed search where useful, with local search/cache still available

Phase 6 should not ship:

- mosque workspace approvals
- workspace invites and roles beyond schema-compatible placeholders
- public publishing or moderation queues
- platform super admin UI
- AI features

Conflict policy to decide before implementation:

- latest edit wins
- duplicate on conflict
- explicit user choice

Recommendation: duplicate on conflict for Phase 6. It is safer than silent
overwrite for religious/program content and simpler than a full merge UI.

## What The User Must Provide

Before Atom 3:

- one representative noha/marshiya sample we are allowed to keep as a local test
  fixture
- preferred default user-facing label: `Noha / Marshiya`, `Set`, or another
  term

Fixture policy:

- checked-in noha, marshiya, matam, and qasida samples should use
  mosque-owned, explicitly licensed, public-domain, or synthetic text
- famous reciter/title metadata may be used for workflow validation, but do not
  check in full copyrighted lyrics unless rights are explicit
- personal live-use text can be pasted locally by an operator without becoming a
  repository fixture or public corpus item

Before Atom 4:

- whether initial themes should be simple CSS/token themes only or include a
  small reviewed image-background set
- any mosque-specific visual examples that should influence theme direction

Before Atom 6:

- one realistic mock-run scenario, such as a Thursday program, Ashura program,
  or house majlis flow

## PR Plan

Keep PRs reviewable. Default target is roughly 10 files or 500 changed lines.
If an atom must exceed that, explain why in the PR body.

### Atom 0: Phase Plan

Goal: check in this plan before implementation.

Branch: `codex/phase-5-deck-builder`

Validation:

- docs are updated
- no product code changes

### Atom 1: Deck Domain And Parser

Goal: create typed deck draft models, validation, parser, compiler to
`ContentItem`, and tests.

Likely files:

- `apps/web/src/areas/deck-builder/services/**`
- `apps/web/src/areas/deck-builder/index.ts`
- `packages/domain/src/index.ts` only if existing contracts need small,
  backwards-compatible additions

Tests:

- parser handles explicit section markers
- parser handles slide breaks
- parser detects/reuses choruses
- parser preserves transliteration and translation lines
- compiler produces `ContentItem`s with sequence pointers
- invalid saved deck records fail safely

### Atom 2: Local Deck Library

Goal: save, load, update, delete, and search local deck sets.

Likely files:

- `apps/web/src/areas/deck-builder/services/local-deck-library.ts`
- `apps/web/src/areas/deck-builder/hooks/use-local-deck-library.ts`
- presenter content library integration

Tests:

- save/load round trip
- corrupted storage fallback
- search by title, line, chorus, and tag
- whole-set and slide search result metadata

### Atom 3: Deck Builder UI

Goal: add a compact builder in the Recitations tools section.

Likely files:

- `apps/web/src/areas/deck-builder/components/**`
- `apps/web/src/areas/custom-content/components/custom-content-panel.tsx`
- `apps/web/src/areas/presenter/presenter-app.tsx`

Tests:

- component tests for type/title/tags/parser preview
- browser screenshots for desktop and mobile

Screenshots:

- desktop Recitations default state
- parsed noha/marshiya review state
- mobile Recitations with preview fixed

### Atom 4: Slide Preview With Phase 4 Templates

Goal: apply Phase 4 display templates/themes to deck slides and preview selected
slide output accurately.

Likely files:

- `apps/web/src/areas/presenter/components/output-frame.tsx`
- `packages/presenter/src/index.ts`

Tests:

- deck slides can select Phase 4 display templates
- default template resolution respects operator, playlist, content, work,
  kind, and fallback priority
- highlighted/chorus lines render through the presentation frame
- lower-third/full layouts keep stable bounds

Screenshots:

- full slide theme
- lower-third safe theme
- custom color display template
- Quran/hadith/dua default template examples
- chorus slide

### Atom 5: Deck Presentation Flow

Goal: present saved sets and slides through Browse Mode and Playlist Mode.

Likely files:

- `apps/web/src/areas/presenter/hooks/use-presenter-session.ts`
- `apps/web/src/areas/presenter/services/source-browse-navigation.ts`
- `apps/web/src/areas/presenter/services/presenter-content-search.ts`

Tests:

- presenting a deck starts sequential set browsing
- next/previous move inside the deck
- adding a whole deck expands playlist entries
- adding one slide adds only that slide
- playlist mode remains explicit

### Atom 6: Phase 5 Mock Run

Goal: prove the live workflow.

Add `pnpm mock-run:phase5`.

Mock run should cover:

- paste a sample noha/marshiya
- parse into slides and chorus
- save local set
- search by title
- search by tag
- present set in Browse Mode
- next/previous through deck slides
- add set to playlist
- present mixed playlist with Quran + deck slides
- mobile builder reachability with preview fixed

Screenshots:

- deck builder parse view
- saved deck search result
- deck slide output
- chorus output
- mixed playlist
- mobile builder

## Success Criteria

Phase 5 is complete when:

- a user can create a noha/marshiya/matam/qasida deck locally
- a chorus can be reused without copy/paste
- a saved deck can be found through search
- a deck can be presented sequentially in Browse Mode
- a deck can be added to a mixed-source playlist
- tags improve discovery
- line-level emphasis/color works in output
- default templates give Quran, hadith, dua/ziyarat, and deck content a pleasant
  first-run output without manual setup
- desktop and mobile screenshots show no clipping, overlap, or preview blocking
- `pnpm verify` passes
- `pnpm mock-run:phase1` passes
- `pnpm mock-run:phase3` passes
- `pnpm mock-run:phase5` passes

## Risks

- The builder becomes too much like PowerPoint.
- The parser becomes brittle and surprises users.
- Choruses are modeled as duplicated text instead of reusable references.
- Deck slides do not integrate with Browse Mode, causing more mode confusion.
- Deck-specific style logic duplicates Phase 4 display-template behavior.
- Inline highlighting balloons the scope.
- Local-only data shape diverges from future Supabase/corpus shape.

## Review Questions Before Atom 2

1. Should the first builder call the type `Deck`, `Set`, or `Poetry` in the UI?
   Recommendation: use `Deck` only in developer docs, but user-facing UI should
   say `Noha / Marshiya` or `Set` because mosque users may not think in slide
   deck terms.
2. Should a whole set search result `Present` start from the first slide or open
   the set editor first?
   Recommendation: `Present` starts from first slide; use a separate edit icon
   later.
3. Should adding a whole set to a playlist expand immediately or add a collapsed
   deck entry?
   Recommendation: expand immediately for Phase 5 so next/previous behavior is
   obvious.
4. Should inline word highlighting be required before Phase 5 is called done?
   Recommendation: no; ship line-level styling first unless the data model work
   is small.
5. Should decks use image backgrounds in Phase 5?
   Recommendation: use Phase 4 themes first and add reviewed image assets only
   after the theme model is stable.
6. Should noha/marshiya text default to `ur`, `en`, or `auto` language?
   Recommendation: default to `auto` in the builder, then infer direction from
   typed language fields when set.
7. Should display templates apply only to decks, or to all presentable
   content?
   Recommendation: model them for all content now, but only expose the richer UI
   inside deck/custom-content flows first.
8. For sync conflicts after Phase 5.2, should we duplicate, overwrite latest,
   or ask the user?
   Recommendation: duplicate on conflict for the first broader sync pass.
9. Should built-in default templates be global only, or should each work/source
   be able to ship with its own preferred default?
   Recommendation: Phase 4 supports global content-kind defaults and allows
   work/source defaults in the data model before Phase 6.
