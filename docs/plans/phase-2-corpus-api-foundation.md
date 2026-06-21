# Phase 2: Corpus API Foundation

Status: complete and merged through PR 31
Owner scope: personal open-source project
Date: 2026-06-21
Parent branch: `main` after Phase 1 PR 12 merge

## Goal

Create the reusable Shia corpus abstraction layer that Wilayah Presenter uses
first and that can later become a public API product.

This is a slight strategic pivot, not a product reset. Wilayah Presenter remains
the first customer and validation surface. The corpus/API layer exists so Quran,
hadith, duas, ziyarat, custom text, and future noha/matam/marshiya works can be
searched, queued, rendered, cached, and eventually shared through one coherent
contract.

## Phase Entry Gate

Phase 2 may start because Phase 1 is complete and merged. The implementation
must start from `main`, preserve the Phase 1 mock run, and keep the presenter
usable while internals move behind corpus contracts.

This phase starts with data contracts and adapters. It should not begin with a
new UI surface, Supabase auth, public API deployment, AI, or public publishing.
Those paths are intentionally protected by the corpus shape but remain out of
scope.

Completion note: Phase 2 shipped the static/no-database corpus foundation. It
does not expose a public API, create Supabase tables, run automatic imports, or
enable publishing. See `phase-2-implementation-report.md` for the merged PR
summary and deferrals.

## Product Decision

Build API-shaped internals before building a public API.

The public Shia corpus API is a real long-term product goal, but it is far down
the line. Phase 2 should protect that path without forcing us to support public
developer users, uptime, API keys, or rate limits yet.

Do:

- make the app consume corpus services instead of source-specific repositories
- keep the contract compatible with a future HTTP API
- prove the model with Quran plus at least one non-Quran source fixture
- keep Phase 1 presenter behavior working
- keep local/offline behavior intact

Do not:

- pause the presenter to build a standalone API product first
- expose a public developer API in this phase
- require auth, organizations, or Supabase deployment to prove the contract
- import large unreviewed corpuses without a source policy decision
- let AI become a source of religious truth

## Lean Phase Boundary

The minimum valuable Phase 2 outcome is:

- Quran content is available through a corpus repository instead of direct
  Quran-specific app calls.
- At least one dua/ziyarat proof and one hadith hierarchy proof normalize into
  the same model.
- Unified search can return Quran plus non-Quran results after visibility
  filtering.
- The presenter can queue and render a non-Quran fixture through the same
  presentation adapter boundary without adding source-specific UI branches.

Anything beyond that is deferred unless it is required to avoid a near-term
rewrite.

## Why This Phase Exists

Shia religious content is fragmented. Quran APIs exist, Thaqalayn has API
surface for hadith, and Shia duas/ziyarat material exists across sites and
community projects, but there is not an easy unified presentation/search corpus
for:

- Quran
- hadith
- duas
- ziyarat
- noha
- matam
- marshiya
- choruses
- translations
- transliterations
- mosque/local prepared content

If we keep building source-specific UI directly into the presenter, every new
source will make the app harder to maintain. If we build a clean corpus layer
now, future features become simpler and a public API remains possible.

## Non-Goals

- no public API launch
- no API keys or public rate limiting
- no paid provider setup
- no production Supabase schema requirement
- no full dua/ziyarat import unless explicitly approved during the phase
- no mosque accounts or organizations
- no public publishing
- no moderation queue UI
- no AI search/generation
- no audio matching
- no desktop/Tauri work

## Core Concepts

### Work

A stable source object, such as:

- a Quran surah
- a hadith book/chapter
- Dua Kumayl
- Ziyarat Warith
- a noha/matam/marshiya
- a saved announcement template set

Ziyarat and dua works should be able to hold optional informational material for
future educational surfaces, such as background, etiquette, recommended context,
instructions, or source notes. This information should be separate from the
recited/presented text so a curious user can read it without polluting live
output. Recitation instructions that occur in sequence, such as repeat counts or
prostration prompts, are presentable by default as ordered instruction passages
because operators need them while advancing through a dua or ziyarat.
Background notes, etiquette, and source context remain work metadata.

Suggested fields:

```ts
interface CorpusWork {
  id: string
  kind: CorpusWorkKind
  title: string
  subtitle?: string
  source: CorpusSource
  language?: string
  tags: readonly CorpusTag[]
  moderationState: ModerationState
}
```

### Passage

A citeable section of a work, such as a verse, hadith, dua line group, ziyarat
passage, stanza, or chorus.

```ts
interface CorpusPassage {
  id: string
  workId: string
  kind: CorpusPassageKind
  referenceLabel: string
  sortKey: string
  lines: readonly CorpusLine[]
  translations: readonly CorpusTranslation[]
  tags: readonly CorpusTag[]
  presentation?: CorpusPresentationHints
}
```

Passages should support both line-by-line addressing and grouped presentation.
Line-by-line is preferred for duas/ziyarat because it gives operators precise
control, but many workflows still need sensible groups for presentation,
search snippets, instructions, and future audio matching.

### Line

The smallest displayable content unit. This matters for word highlighting,
choruses, transliteration, translation comparison, and future audio matching.

```ts
interface CorpusLine {
  id: string
  role: 'source' | 'translation' | 'transliteration' | 'note' | 'chorus'
  text: string
  language: string
  direction: 'ltr' | 'rtl' | 'auto'
  emphasis?: readonly CorpusTextEmphasis[]
}
```

Noha, marshiya, qasida, and matam content should still use the same
work/passage/line model, but most real use should operate on grouped passages
or deck-like sections rather than single isolated lines. A single line may be
addressable for editing/search, but the presenter should usually queue and show
groupings such as verse, stanza, chorus, or call-response section.

### Source

Every religious item needs source provenance. Source metadata is not merely
legal attribution; it is how operators trust the material.

```ts
interface CorpusSource {
  sourceKind: 'quran' | 'hadith' | 'dua' | 'ziyarat' | 'community' | 'manual'
  name: string
  citationLabel: string
  url?: string
  importedAt?: string
  translator?: string
  usage?: 'approved_local' | 'approved_public' | 'review_required'
}
```

## Repository Contract

The presenter should eventually depend on an app service shaped like this:

```ts
interface CorpusRepository {
  search(
    query: CorpusSearchQuery,
    access: CorpusAccessContext,
  ): Promise<readonly CorpusSearchResult[]>
  getItem(id: string, access: CorpusAccessContext): Promise<CorpusContentItem | null>
  getWork(id: string, access: CorpusAccessContext): Promise<CorpusWork | null>
  getPassage(id: string, access: CorpusAccessContext): Promise<CorpusPassage | null>
  listSources(access: CorpusAccessContext): Promise<readonly CorpusSourceSummary[]>
}
```

Phase 2 should be auth-aware but not auth-dependent. It should define the access
context shape and pass it through every corpus lookup, while using a
guest/public-only context in the app until the later accounts/workspaces phase.

Example Phase 2 access context:

```ts
interface CorpusAccessContext {
  public: true
  workspaceIds: readonly string[]
  personalUserId: string | null
  includeDrafts: boolean
}
```

Phase 2 default:

```ts
const guestCorpusAccess: CorpusAccessContext = {
  public: true,
  workspaceIds: [],
  personalUserId: null,
  includeDrafts: false,
}
```

Why: we must not build corpus search as if every item is visible to everyone.
That would force a rewrite when private mosque libraries, personal libraries,
drafts, and moderation states arrive. But Phase 2 also should not pull Supabase
auth, organizations, RLS, invites, or admin workflows forward.

Presentation conversion should be a separate boundary:

Wilayah Presenter may keep its own application-level presentation adapter, but
that adapter is not part of the future public corpus API. The corpus API should
be pure data so a completely different app can consume the same corpus without
inheriting Wilayah Presenter rendering logic.

Why: search/source retrieval and live rendering have different stability
requirements. Search can be broad and fuzzy. Live output must be deterministic
and app-specific.

## Future HTTP API Shape

Do not implement this public API in Phase 2, but keep internal contracts close
enough that these endpoints would be natural later:

```http
GET /v1/search?q=worthy%20entrance&sources=quran,hadith,dua,ziyarat,decks
GET /v1/items/{id}
GET /v1/works/{id}
GET /v1/works/{id}/passages
GET /v1/sources
GET /v1/tags
```

Minimum long-term public corpus surface:

- Quran
- hadith
- dua/ziyarat
- marshiya/qasida/noha
- unified search across all public-approved sources

Long-term public API host preference: `api.wilayahpresenter.com`.

Versioning rules:

- never remove fields from a versioned response
- additive fields are okay
- source ids must be stable once public
- stable ids should be human-readable where possible, such as `quran:2:255`,
  `dua:kumayl:line-12`, or `hadith:thaqalayn:al-kafi:1:...`
- ids should include a source/type prefix where possible
- presentation ids must not expose internal database ids directly
- future public responses must distinguish public approved corpus from private
  workspace/personal content

Visibility rules:

- public-approved corpus items are visible to everyone
- private mosque/workspace content is visible only to authorized workspace users
- private personal content is visible only to its owner unless explicitly shared
- draft, unreviewed, rejected, or moderation-pending public submissions are not
  visible in public corpus search
- search must apply visibility before ranking so private titles/snippets cannot
  leak through result counts, highlights, or suggestions
- Phase 2 implements these rules with an explicit `CorpusAccessContext`, not
  with real user accounts
- private content can appear beside public results only after access filtering
  proves the user can see it, and the UI should label private/workspace/personal
  results clearly

Moderation states should start with:

- `draft`
- `private`
- `review_pending`
- `approved_public`
- `rejected`
- `archived`

Saved mosque/user content can later be promoted into the public corpus, but only
through explicit review/moderation. Community-submitted translations are allowed
as a future feature, but they also require moderation before public visibility.

## Source Adapter Direction

Phase 2 should define adapters and import enough real content depth to catch
navigation, grouping, source, and rendering issues. It should still avoid broad
unreviewed corpus imports.

Minimum adapters or fixtures:

- Quran adapter using the Phase 1 corpus
- full Ziyarat Ashura fixture/import from duas.org, including Arabic, English,
  transliteration, and its instructions/context shape
- one full selected Al-Kafi / Thaqalayn chapter fixture/import, not only a
  single hadith, so chapter-level sequencing and hierarchy are tested
- manual/custom text adapter shape

Future adapters:

- Thaqalayn hadith API
- reviewed duas/ziyarat source
- noha/matam/marshiya imported works
- mosque workspace library
- public approved library

All adapters must normalize into the same corpus model before the presenter sees
them.

First hadith proof: use a full selected Al-Kafi chapter from Thaqalayn. Al-Kafi
is a good model stress test because it belongs to a series, has volumes, books,
chapters/sections, and individual hadith. The first fixture should be small
enough to scrub manually while still proving chapter-level sequencing. The
selected chapter should be intentionally hierarchical rather than merely famous
or short.

Search ranking should be implemented as a configurable scoring/ranking policy
rather than hardcoded into repository internals. Initial instinct:

1. Quran
2. dua/ziyarat
3. hadith
4. other corpus sources

This order is not final. It should be easy to tune after real operator testing.

Third-party/public source cache refresh should start as a CLI script that an LLM
or maintainer can execute and inspect. Do not build automatic refresh jobs until
the source and review workflow is proven.

## Import And LLM Boundary

Imports should follow:

```text
raw source -> source adapter -> normalized corpus draft -> validation
-> review state -> searchable corpus item
```

LLMs may help with:

- splitting lines
- detecting choruses
- suggesting tags
- normalizing transliteration
- finding likely source metadata gaps

LLMs must not:

- invent Quran, hadith, dua, or ziyarat text
- create source citations
- mark religious content approved
- publish content
- silently alter source text

## Translation And Text Layer Decision

Use first-class text layers, then flatten selected layers into presenter lines.

Why: the app needs to support original source text, multiple translations,
multiple languages, transliteration, notes, and future word/line alignment
without pretending all text is the same thing.

Recommended model direction:

- source text is a text layer with language and direction
- each translation is a separate text layer with language, translator, source,
  and direction metadata
- transliteration is translation-like because it is a parallel aid to the source
  text, but it should keep a distinct `transliteration` layer type rather than
  being treated as a semantic translation
- presenter rendering chooses which layers to show and maps them to line roles
  such as source, translation, transliteration, note, or chorus
- future word-by-word or audio matching can align layers by line ids or token
  ranges instead of relying on display strings

## Navigation Decision

Corpus works should expose a consistent way to ask for previous/next passages
or lines. Quran should not be the only source with navigation primitives.

The presenter mode formerly called Quran Browse Mode should evolve into source
Browse Mode. Recommended naming:

- UI label: `Browse`
- code name: `source-browse`
- paired explicit mode: `playlist`

Reason: operators may present a Quran verse, a line of Ziyarat Ashura, a dua
passage, or a hadith from a chapter without building a playlist first. In
Browse Mode, next/previous should follow the current source sequence:

- Quran: next/previous verse, including virtual Bismillah behavior when entering
  a new surah.
- Dua/ziyarat: next/previous line group or passage in that work.
- Hadith: next/previous hadith within the selected chapter.
- Noha/matam/marshiya/qasida: next/previous stanza, chorus, or configured
  presentation group, not usually a single isolated line.

If a content item has no available source navigation, next/previous should be
disabled or a no-op with clear preview state rather than silently falling back
to Quran navigation.

Implementation direction: presenter `ContentItem`s should carry a source
sequence pointer, such as a sequence id plus sort key, rather than forcing the
operator session to infer order from source-specific ids. Quran may still keep
special handling for virtual Bismillah and surah rollover.

Playlist behavior remains a Wilayah Presenter frontend/session concern:

- corpus navigation answers "what comes next in this source work?"
- playlist navigation answers "what comes next in tonight's prepared order?"
- deck navigation may answer "what is the next slide inside this saved work?"
- the presenter decides which navigation mode is active
- `Present now` from search exits Playlist Mode into Browse Mode and sets the
  Browse cursor/source context to the presented item.
- Selecting a playlist row enters Playlist Mode, where next/previous stays
  within playlist entries only.
- The operator UI should always show what next/previous will follow, such as
  `Browse: Quran`, `Browse: Ziyarat Ashura`, or `Playlist`.

## Phase PR Atoms

Keep each PR reviewable in one sitting. The default target is roughly 10 files
or 500 changed lines. A larger PR needs a clear reason in its PR body and should
usually become a stack.

Every PR must include:

- what changed and why
- the files or package boundaries affected
- tests run
- whether Phase 1 mock-run behavior is affected
- screenshots only when a UI change is included

### PR 1: Phase Plan Finalization

Goal: mark Phase 1 as complete, remove stale duplicate planning artifacts, and
finalize this Phase 2 plan against the master plan.

Likely files:

- `docs/master-plan.md`
- `docs/plans/README.md`
- `docs/plans/phase-1-current-parity.md`
- `docs/plans/phase-1-implementation-report.md`
- `docs/plans/phase-2-corpus-api-foundation.md`

Validation:

- targeted Prettier on edited docs
- review that no stale duplicate plan files remain

### PR 2: Corpus Domain Vocabulary

Goal: add corpus vocabulary to package boundaries without changing the UI.

Likely files:

- `packages/domain/src/index.ts`
- `packages/domain/src/corpus/*`
- `packages/domain/src/corpus/*.test.ts`
- `docs/architecture.md`
- `docs/source-import-policy.md`

Tests:

- content kinds cover Quran, hadith, dua, ziyarat, custom text, announcement,
  noha, matam, marshiya, qasida, and saved deck-like content
- source kinds distinguish Quran, Thaqalayn, duas.org, curated Shia library,
  manual, and community/user sources without coupling UI to a provider
- line roles support source, translation, transliteration, note, instruction,
  and chorus
- moderation states match this plan exactly
- stable id helpers reject empty ids and avoid database-id shaped assumptions

### PR 3: Corpus Access And Validation Rules

Goal: make visibility, moderation, and provenance explicit before search or
presenter integration depends on the model.

Likely files:

- `packages/domain/src/corpus/*`
- `packages/data/src/corpus/*`
- `packages/importers/src/*`
- `docs/source-import-policy.md`

Tests:

- public-approved corpus is visible to guest access
- draft, review-pending, rejected, and archived items are hidden from guest
  search
- private workspace/personal items require matching access context
- search filtering happens before ranking or snippets are produced
- religious items without required source metadata fail validation
- non-religious manual announcements can be valid with manual provenance

### PR 4: Local Corpus Repository Over Quran

Goal: wrap the existing Phase 1 Quran source behind the `CorpusRepository`
shape while keeping Phase 1 behavior unchanged.

Likely files:

- `packages/data/src/corpus/*`
- `packages/data/src/quran/*`
- `packages/domain/src/corpus/*`
- `apps/web/src/areas/presenter/services/*`

Tests:

- Quran reference search still handles terms like `17:80`, `36`, and `Yasin`
- Quran text search returns bounded results
- `getItem`, `getWork`, and `getPassage` return stable objects for Quran data
- missing ids return safe nulls
- Ali Quli Qara'i metadata remains available as one translation layer, not the
  only possible translation shape
- Phase 1 Quran navigation and virtual Bismillah tests still pass

### PR 5: Dua/Ziyarat And Hadith Fixture Adapters

Goal: prove that non-Quran sources normalize into the same work/passage/line
model before broader fixture depth is added.

Likely files:

- `packages/data/src/corpus/fixtures/*`
- `packages/data/src/corpus/adapters/*`
- `packages/data/src/corpus/*.test.ts`
- `docs/source-import-policy.md`

Fixtures:

- representative Ziyarat Ashura passage from duas.org, with Arabic, English,
  transliteration, ordered recitation instructions, and background/context
  metadata separate from recited text
- representative manually scrubbed Al-Kafi / Thaqalayn passage that proves
  series, volume, book, chapter/section, individual hadith, and stable
  hierarchy

Tests:

- Ziyarat Ashura lines keep layer roles, language, direction, and order
- Ziyarat Ashura ordered instructions are represented as presentable instruction
  passages while background/context notes remain metadata
- Al-Kafi hierarchy can be addressed at work, passage, and line levels
- hadith source metadata includes Thaqalayn/source provenance
- non-Quran passages can become content items without Quran-only assumptions

### PR 5b: Fixture Depth Pass

Goal: expand the initial proof fixtures from toy samples into enough real source
depth to exercise source Browse navigation and live-presentation grouping.

Likely files:

- `packages/data/src/corpus/fixtures/*`
- `packages/data/src/corpus/*.test.ts`
- `apps/web/src/areas/presenter/services/*`
- `docs/source-import-policy.md`

Tests:

- all recitable Ziyarat Ashura passages from the selected source are represented
  in stable order
- ordered duas.org recitation instructions are represented in the same browse
  sequence and shown by default, while background/context remains work metadata
- the selected Al-Kafi chapter includes every hadith in that chapter with stable
  ids and sort keys
- stable sort keys provide the ordered sequence needed for source navigation in
  Ziyarat Ashura and within the Al-Kafi chapter
- search can find terms from later Ziyarat Ashura passages and later hadith in
  the selected chapter

### PR 6: Unified Search And Ranking Policy

Goal: search across Quran and the non-Quran fixtures through one policy that is
easy to tune after operator testing.

Likely files:

- `packages/data/src/corpus/*`
- `packages/domain/src/corpus/*`
- `packages/test-utils/src/*`

Tests:

- unified search returns Quran, dua/ziyarat, and hadith result types
- visibility filtering runs before ranking and snippets
- ranking starts with Quran, dua/ziyarat, hadith, then other sources, but the
  policy is configurable
- query matches can come from source text, translation, transliteration, title,
  tags, or reference labels
- empty and very broad queries stay bounded for operator use
- result ids remain stable and human-readable

### PR 7: Presenter Source Browse Navigation

Goal: generalize Quran Browse Mode into source Browse Mode without changing the
explicit Playlist Mode contract.

Likely files:

- `apps/web/src/areas/presenter/services/*`
- `apps/web/src/areas/presenter/hooks/*`
- `apps/web/src/areas/presenter/presenter-app.tsx`
- `packages/presenter/src/*`
- `packages/data/src/corpus/*`

Tests:

- Phase 1 mock run still passes
- Browse Mode still uses Quran navigation correctly for Quran content
- Browse Mode can navigate Ziyarat Ashura passages and hadith within the
  selected Al-Kafi chapter
- Browse Mode lands on ordered dua/ziyarat instruction passages, such as repeat
  or sajdah prompts, instead of silently skipping them
- Playlist entries can hold a non-Quran fixture content item
- presentation frames remain deterministic
- search result actions still support `Present now` and `Add to playlist`
- `Present now` exits Playlist Mode into Browse Mode for Quran and non-Quran
  corpus items
- Playlist Mode next/previous remains playlist-only
- output route still defaults to `Al-Fatihah 1:1` when no state exists

### PR 8: API Contract Draft And Import CLI Shape

Goal: document and lightly test the future API/CLI shape without launching a
public API or automatic import jobs.

Likely files:

- `packages/data/src/corpus/*`
- `packages/importers/src/*`
- `docs/architecture.md`
- `docs/source-import-policy.md`
- `docs/plans/phase-2-corpus-api-foundation.md`

Tests:

- response serialization is stable
- ids do not leak storage-specific implementation details
- schema snapshots or contract tests cover search/item/work/passage responses
- importer validation reports source, language, moderation, and provenance gaps
- CLI/report output is readable enough for an LLM or maintainer to inspect

Decision: the first manual review command should be named
`pnpm corpus:review path/to/import.json`. Phase 2 only defines the report shape
and tests it; a later PR can wire it to a real CLI after import files and
storage are decided.

## Success Criteria

Phase 2 is complete only when all of these are true:

- presenter code depends on corpus services for content lookup/search
- Phase 1 Quran behavior and mock run still pass
- at least one non-Quran corpus fixture can be searched and queued
- corpus model supports works, passages, lines, translations, tags, sources,
  moderation state, and presentation hints
- no public API is exposed accidentally
- corpus calls require an access context even if Phase 2 only uses guest/public
  access
- source/import policy is updated for corpus adapters
- future HTTP API shape is documented
- tests cover domain validation, repository behavior, and presenter integration

## Implementation Questions To Answer Before Coding

No user-blocking questions remain before PR 2 can start.

Implementation-owned questions:

1. Is the currently selected Al-Kafi chapter small enough to import fully while
   preserving the series/volume/book/chapter/hadith hierarchy? If not, choose a
   different full chapter rather than falling back to a single-hadith sample.
2. What should the first CLI refresh command be named, and what exact summary
   should it print for LLM/maintainer review?
3. What scoring signals should search ranking expose after the first trial?
4. What source-navigation interface best serves Quran verses, dua/ziyarat line
   groups, hadith chapters, and future stanza/chorus-based works without
   leaking Wilayah Presenter playlist semantics into the corpus API?

Ask the user only if the source choice changes religious meaning, public
positioning, cost, or scope. Do not block implementation merely because several
valid fixture candidates exist.

## What Is Needed From The User

Nothing is needed before PR 2.

Before PR 5, the user should review the selected Ziyarat Ashura and Al-Kafi
fixture sources if the implementer is unsure about source quality or section
choice. No Supabase secrets, PostHog setup, Sentry setup, AI key, or production
domain change is required for Phase 2.

## User Decisions Captured

- A public Shia corpus API is a real product goal, but much later.
- Phase 2 should prove the model with a dua/ziyarat and at least some
  Thaqalayn hadith coverage.
- The first dua/ziyarat proof should be all of Ziyarat Ashura because it is not
  too long, has instructions, and is well documented.
- Ziyarat Ashura should use duas.org as the Phase 2 source and include Arabic,
  English, and transliteration.
- Ziyarat/dua works should support optional informational/context material for
  users who want to learn more later.
- The first hadith proof should use a full scrubbed Al-Kafi chapter via
  Thaqalayn because it tests series, volume, book, chapter/section, and hadith
  hierarchy.
- The Al-Kafi sample should be intentionally hierarchical rather than chosen
  only for fame or shortness.
- The minimum long-term public corpus surface should cover Quran, hadith,
  dua/ziyarat, marshiya/qasida/noha, and unified search across them.
- Public corpus API responses should be pure data, not Wilayah Presenter
  presentation frames.
- Search ranking should be easy to change. Initial instinct is Quran,
  dua/ziyarat, hadith, then other sources, but this needs trial and error.
- Stable ids should be human-readable where possible.
- Corpus works should support source navigation, but playlist navigation remains
  a Wilayah Presenter frontend/session concern.
- The presenter mode should evolve from Quran Browse Mode into Browse Mode
  backed by `source-browse` semantics, where next/previous follows the current
  source/work sequence unless the operator explicitly enters Playlist Mode.
- Translations need first-class language/source/translator metadata.
- Transliteration should be treated as a translation-like parallel layer, while
  keeping a distinct role/type.
- Caching third-party/public Islamic source data locally is acceptable.
- Cache refresh should be manual at first, not automatic.
- Public-approved items are visible to everyone; private mosque/user content,
  drafts, and unapproved items must be hidden according to authorization and
  moderation state.
- Phase 2 should be auth-aware but not require auth. Use an explicit corpus
  access context now; connect it to real users/workspaces later.
- Duas/ziyarat should support both line-by-line addressing and grouped
  passages, with line-by-line generally preferred.
- Recitation instructions that occur in the source sequence, such as repeat
  counts or sajdah/prostration prompts, are presentable by default. Background,
  etiquette, source notes, and explanatory context remain metadata unless a
  later content model explicitly promotes them to presentable passages.
- Private content can appear in unified search when the access context allows
  it, but it must be clearly scoped and filtered before ranking.
- Initial moderation states should be `draft`, `private`, `review_pending`,
  `approved_public`, `rejected`, and `archived`.
- Stable ids should use source/type prefixes where possible.
- Cache refresh can begin as a CLI command that an LLM or maintainer can run and
  read.
- Future public API host preference is `api.wilayahpresenter.com`.
- Saved mosque/user content may later be promoted into public corpus through
  review.
- Community-submitted translations are allowed later, but require moderation.
- Noha/marshiya/qasida content can use the same work/passage/line model, but
  real presentation should usually operate on grouped lines such as stanzas,
  choruses, or deck sections.
- Non-commercial Islamic public sources do not create a known blocking concern
  for this project at this stage.

## Risks

- Building an API platform before the presenter proves its workflow.
- Over-normalizing religious content and losing source-specific nuance.
- Treating generated AI cleanup as authoritative.
- Locking ids to a bad scheme that becomes painful if the API becomes public.
- Making the corpus schema too Quran-shaped and then struggling with duas,
  ziyarat, choruses, and poetic works.
- Making the schema too abstract and slowing down simple presenter use.
- Accidentally creating public API expectations before moderation and source
  policy are ready.
