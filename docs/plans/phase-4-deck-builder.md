# Phase 4: Deck Builder For Marshiya, Noha, Matam

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-21

## Goal

Reduce the slow manual slide-making workflow for marshiya, noha, matam, and
qasida content while keeping Wilayah Presenter focused on live textual context.

By the end of Phase 4, an operator or content preparer should be able to paste
or type poetic/service text, mark choruses, break it into slides, tag it, choose
a reusable visual theme, save it locally, search it, and present it with the
same predictable Browse/Playlist behavior used by Quran, hadith, dua, ziyarat,
and custom text.

## Product Boundary

Phase 4 should not become PowerPoint, OBS, a general design tool, or a public
content publishing system.

Phase 4 ships:

- manual structured input, not PDF upload
- local saved content sets, not cloud workspaces
- reusable choruses
- slide break editing
- title, type, languages, transliteration, translation, and notes where useful
- tags for person, event, emotion, occasion, language, ritual, and topic
- built-in themes/background presets
- search and presentation of saved sets and individual slides
- a mock run proving a realistic noha/marshiya workflow

Phase 4 does not ship:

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

Phase 4 should build on those surfaces rather than replacing them.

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

This model is allowed to be app-local in Phase 4, but it must compile to
`ContentItem`s for presenter state, output rendering, search, and playlist
behavior. Future Supabase storage can persist the deck model or a close
equivalent without changing presenter output contracts.

## Sequential Mode

The old `Quran browse` idea is now broader: it should be source/work browsing.
For Phase 4, presenting a slide from a saved set should make next/previous move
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

Phase 4 should support a manual input box with simple structural helpers.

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

Deferred behavior:

- call-and-response operator mode
- audio timing
- automatic repeated chorus detection across libraries

## Highlighting And Styling

Phase 4 should introduce practical styling without turning into a design tool.

Minimum behavior:

- line-level emphasis: normal, strong, soft, highlighted
- line-level text color and background color using approved theme tokens
- operator can mark a line as highlighted or chorus
- output renderer respects line-level style

Planned extension:

- inline word/phrase highlighting through a rich text mark model
- markup import such as `**strong**`, `{highlight:word}`, or selected-text
  toolbar

Recommendation: Phase 4 should add the data shape for inline marks only if the
implementation remains small and testable. Otherwise complete Phase 4 with
line-level styling and reserve rich inline editing for Phase 4.5.

## Themes And Backgrounds

Start with built-in reusable themes. Do not require image upload or external
storage in Phase 4.

Theme presets should include:

- neutral dark majlis
- Karbala/Ashura
- Fatimiyyah
- Eid/celebration
- simple light
- transparent/lower-third safe

Each theme should define:

- background style or asset id
- primary text color
- translation text color
- accent color
- recommended layout
- safe area assumptions

If image backgrounds are used, they must be reviewed and not checked in as
routine screenshots. Large reusable assets should wait until storage/asset
policy is explicit.

## UI Direction

Use the existing operator shape:

- top-level `Create` stays the entry point
- add a compact `Deck` path inside Create, beside the existing quick text path
- live preview remains visible
- builder controls should not block preview on desktop
- mobile should keep preview fixed and put builder controls in one scrollable
  area below it

Recommended surfaces:

- `Create -> Text` for existing announcement/custom text
- `Create -> Deck` for noha/marshiya/matam/qasida
- left/session panel for parser, editor, theme, and tags
- preview area shows the currently selected slide
- next/previous context cards show adjacent deck slides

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
- source, usually `LOCAL` in Phase 4
- whether the result is a whole set or a slide

Search actions:

- `Present` on a whole set starts at the first slide in Browse Mode.
- `Add` on a whole set expands slides into the playlist.
- `Present` on a slide starts that deck at that slide.
- `Add` on a slide adds that slide only.

## Storage

Phase 4 remains local-first.

Use local storage through a typed service, following Phase 3 custom content
patterns:

- versioned storage key
- validation on load
- invalid records skipped with safe fallback
- no raw component access to `localStorage`
- no database migration

Future Phase 5 storage should be able to map the local deck model to Supabase
personal/workspace libraries.

## What The User Must Provide

Before Atom 3:

- one representative noha/marshiya sample we are allowed to keep as a local test
  fixture
- preferred default user-facing label: `Noha / Marshiya`, `Set`, or another
  term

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

Branch: `codex/phase-4-deck-builder-plan`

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

Goal: add a compact builder inside `Create`.

Likely files:

- `apps/web/src/areas/deck-builder/components/**`
- `apps/web/src/areas/custom-content/components/custom-content-panel.tsx`
- `apps/web/src/areas/presenter/presenter-app.tsx`

Tests:

- component tests for type/title/tags/parser preview
- browser screenshots for desktop and mobile

Screenshots:

- desktop Create Deck default state
- parsed noha/marshiya review state
- mobile Create Deck with preview fixed

### Atom 4: Theme And Slide Preview

Goal: add built-in deck themes and preview selected slide output accurately.

Likely files:

- `apps/web/src/areas/deck-builder/services/deck-themes.ts`
- `apps/web/src/areas/presenter/components/output-frame.tsx`
- `packages/presenter/src/index.ts`

Tests:

- themes compile to safe output styles
- highlighted/chorus lines render through the presentation frame
- lower-third/full layouts keep stable bounds

Screenshots:

- full slide theme
- lower-third safe theme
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

### Atom 6: Phase 4 Mock Run

Goal: prove the live workflow.

Add `pnpm mock-run:phase4`.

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

Phase 4 is complete when:

- a user can create a noha/marshiya/matam/qasida deck locally
- a chorus can be reused without copy/paste
- a saved deck can be found through search
- a deck can be presented sequentially in Browse Mode
- a deck can be added to a mixed-source playlist
- tags improve discovery
- line-level emphasis/color works in output
- themes/background presets are reusable
- desktop and mobile screenshots show no clipping, overlap, or preview blocking
- `pnpm verify` passes
- `pnpm mock-run:phase1` passes
- `pnpm mock-run:phase3` passes
- `pnpm mock-run:phase4` passes

## Risks

- The builder becomes too much like PowerPoint.
- The parser becomes brittle and surprises users.
- Choruses are modeled as duplicated text instead of reusable references.
- Deck slides do not integrate with Browse Mode, causing more mode confusion.
- Themes make output look busy or reduce readability.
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
   Recommendation: expand immediately for Phase 4 so next/previous behavior is
   obvious.
4. Should inline word highlighting be required before Phase 4 is called done?
   Recommendation: no; ship line-level styling first unless the data model work
   is small.
5. Should themes use image backgrounds in Phase 4?
   Recommendation: start with CSS/token themes and add reviewed image assets
   only after the theme model is stable.
6. Should noha/marshiya text default to `ur`, `en`, or `auto` language?
   Recommendation: default to `auto` in the builder, then infer direction from
   typed language fields when set.
