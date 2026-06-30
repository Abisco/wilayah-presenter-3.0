# Phase 7.6: Text Annotations And Rich Editing

Status: partially implemented — atoms U1-U4 merged (plan/status, domain
contracts and renderer helpers, presenter/`/output` rendering, and
session-local editing controls). Next: U5 local-first persistence of prepared
annotations (tier 2) and U6 closeout. Backend/workspace persistence (tier 3) is
deferred until a real cross-device or sharing signal exists.
Owner scope: personal open-source project
Last updated: 2026-06-30

## Goal

Let operators emphasize parts of presented text with highlighting, bold, italic,
underline, and per-item text overrides while preserving the original religious
source text.

This phase should make slide preparation more expressive for Programs,
announcements, duas, ziyarat, hadith, noha, marsiya, matam, and qasida content
without turning canonical corpus records into a free-form rich text editor.

## Product Shape

- Source/corpus text remains visible as the trusted original.
- Rich styling is presentation metadata on a prepared item, Program entry, or
  personal/workspace copy.
- Operators can apply emphasis to selected text spans before presenting.
- Highlighting is visually obvious in the operator/editor surface and tasteful
  in the output renderer.
- Arabic/source and English/readable text can be edited or styled separately.
- Output remains stable: no contenteditable surface or editing state appears in
  `/output` or follow-room snapshots.

## Scope

### Must Ship

- Domain model for presentation text documents:
  - plain source text
  - ordered annotation spans
  - supported marks: highlight, bold, italic, underline
  - optional presentation-only text override
- Validation helpers for span ranges, overlapping marks, empty ranges, and
  unknown marks.
- Renderer support for annotated Arabic/source and English/readable segments.
- Editor UI for applying/removing marks with toolbar buttons and highlight
  swatches.
- A safe edit flow for custom text, announcements, and Program entries.
- Persistence format that can be stored with personal/workspace content without
  changing public corpus rows.
- Tests for long Arabic text, long translations, BiDi text, overlapping marks,
  persistence parsing, and output rendering.

### Must Not Ship

- No direct edits to canonical Quran, hadith, dua, or ziyarat corpus rows.
- No AI-generated text, automatic markup, or automatic translation changes.
- No service-role browser code.
- No rich text payloads in analytics events.
- No dependence on a provider-specific editor library inside domain packages.
- No editing controls in live output or audience follow views.

## Architecture Decisions

### Annotations Are Presentation Metadata

Decision: emphasis and local wording changes belong to prepared presentation
records, not canonical source records.

- Why: religious text needs a stable source of truth and a reversible
  presentation layer.
- Tradeoff: an operator may need to save a prepared copy before editing corpus
  text styling.
- Consequence: imports and public corpus rows keep plain trusted text, while
  Programs and personal/workspace libraries can carry annotation metadata.
- Revisit trigger: platform-admin reviewed corrections to public corpus text
  need their own audited editorial workflow.

### Store Structured Spans, Not HTML

Decision: store rich text as plain text plus structured spans rather than raw
HTML.

- Why: structured spans are easier to validate, sanitize, render in React,
  export to follow-room snapshots, and test for private-content boundaries.
- Tradeoff: the editor needs conversion logic between browser selections and
  persisted spans.
- Consequence: output renderers own the final HTML/React element generation and
  can enforce allowed marks.
- Revisit trigger: the app needs embedded links, footnotes, ruby annotations, or
  complex poem stanza layout that exceeds simple inline spans.

### Validate By Grapheme-Aware Ranges

Decision: range validation must avoid splitting combined characters and
diacritics.

- Why: Arabic and transliterated text often use combining marks; broken ranges
  can make the output unreadable or visually wrong.
- Tradeoff: helpers need `Intl.Segmenter` or a small fallback for environments
  without full grapheme support.
- Consequence: tests should include Arabic with harakat and mixed English/Arabic
  content before UI work is considered stable.
- Revisit trigger: browser/runtime support makes a simpler native-only path
  reliable across all supported targets.

### Keep Editing Out Of The Live Renderer

Decision: the live renderer receives already-validated annotation data and never
owns editing state.

- Why: the live output is sacred and must not flicker, focus, select text, or
  expose editing controls during presentation.
- Tradeoff: editor previews need to share rendering helpers with output instead
  of reusing output components wholesale.
- Consequence: renderer tests must cover annotated text independently from the
  editor UI tests.

### Persist The Overlay, Not The Content Snapshot

Decision: local persistence (U5) stores only the user-authored annotation
overlay keyed by content/segment, and re-resolves canonical text from the
corpus on restore, rather than persisting whole content snapshots.

- Why: the overlay is the only part that cannot be re-derived; canonical text
  can. Persisting the overlay alone keeps religious source text out of
  localStorage, avoids snapshots going stale when the corpus updates, and is the
  reason `omitActiveContentSnapshot` strips the active snapshot today.
- Tradeoff: restore must re-resolve content and re-apply overlays by stable key,
  which needs a reliable content/segment identity.
- Consequence: the persisted shape is small and bounded; the same overlay map
  later maps cleanly onto a tier-3 backend record without re-storing corpus rows.
- Revisit trigger: a content/segment lacks a stable id across reloads, or
  prepared copies of corpus text become first-class saved records (tier 3).

## Data Model Direction

Initial domain shape:

```ts
type PresentationTextMark = 'bold' | 'italic' | 'underline' | 'highlight'

interface PresentationTextSpan {
  readonly id: string
  readonly start: number
  readonly end: number
  readonly marks: readonly PresentationTextMark[]
  readonly highlightColor?: string
}

interface PresentationTextDocument {
  readonly plainText: string
  readonly spans: readonly PresentationTextSpan[]
}
```

Implementation may refine the names, but the persisted contract should keep the
same boundary: plain text plus validated spans.

Per-item records can carry separate annotation documents for:

- source/Arabic text
- translation/readable text
- optional title/subtitle
- announcement body

## Persistence Approach (Tiered)

Persistence is not one decision. The annotations attach to two very different
kinds of content, and "save it" can mean three different things. Splitting them
avoids bundling a cheap win with the hard, slow part.

What the annotations attach to:

- **User-authored text** (announcements, recitation/noha decks, Program entries):
  the user's own content. Persisting styling here raises no moderation question.
- **Canonical corpus text** (Quran, hadith, dua, ziyarat): cannot be mutated, so
  styling requires a "save as prepared copy" flow. This is where the schema and
  moderation weight lives (see Open Question 1).

The three tiers:

1. **Session-local (shipped in U4).** Edits live on the in-memory active content
   snapshot and are lost on reload. Good enough to validate the interaction, too
   fragile for real prep — an accidental reload mid-preparation loses the work.
2. **Local-first persistence (this plan, U5).** Prepared annotations survive
   reload and relaunch on the same booth machine using the existing
   `presenter-persistence` localStorage layer. No backend, no schema, no RLS, no
   moderation question. Matches the app's "local-first booth computer" value.
3. **Backend/workspace persistence (deferred, tier 3).** Annotations sync across
   devices and users and into Programs through repository/RLS boundaries, plus
   the corpus "save as prepared copy" flow. Carries schema, migration, RLS, and
   moderation cost.

Decision: ship tier 2 next; defer tier 3 until there is a concrete cross-device
or workspace-sharing signal. Regardless of tier, canonical corpus text styling
still routes through a prepared copy and is not part of this slice.

## PR Atoms

### U1. Phase Plan And Status Updates — Done

- **Goal:** Check in this plan and refresh phase status docs.
- **Parent:** `main`.
- **Verification:** docs formatting and review.

### U2. Domain Contracts And Renderer Helpers — Done

- **Goal:** Add structured text annotation contracts, validation, normalization,
  and React rendering helpers without UI editing controls.
- **Verification:** unit tests for range validation, overlapping spans,
  grapheme-safe slicing, long Arabic text, and renderer output.

### U3. Presenter Output Support — Done

- **Goal:** Render annotations in operator preview and `/output` when a prepared
  item supplies validated annotation documents.
- **Verification:** output-frame tests and screenshot smoke with long annotated
  Arabic/English content.

### U4. Editing UI For Prepared Text — Done (session-local)

- **Goal:** Add toolbar controls for bold, italic, underline, and highlight in
  the prepared-item/custom-text editing flow.
- **Verification:** component tests for toolbar state, applying/removing marks,
  keyboard/focus behavior, and no live-output remounts.
- **Note:** shipped as session-local prepared-text controls in Display settings.
  Prepared edits are temporary until U5 adds local-first persistence (tier 2).

### U5. Local-First Persistence Of Prepared Annotations — Pending (tier 2, next)

- **Goal:** Make prepared annotations survive reload and relaunch on the same
  machine via the existing `presenter-persistence` localStorage layer, for both
  the active item (including religious content) and queued items, without
  persisting canonical religious source text or introducing backend schema.

- **Parent:** `main`.

- **Approach — persist the overlay, not the snapshot:** today
  `activeContentSnapshot` is deliberately stripped on save by
  `omitActiveContentSnapshot` (`hooks/use-presenter-session.ts`), so active-item
  edits are dropped; non-religious queue `contentSnapshot` already persists but
  its `presentationText` is never re-validated on restore. Instead of persisting
  whole content snapshots (which would store canonical religious text and risk
  going stale against the corpus), add a dedicated session field holding only
  the user-authored overlay, keyed by content id + segment id:

  ```ts
  // presenter-state.ts — PresenterSessionState
  preparedTextAnnotations?: Record<string, PresentationTextDocument>
  // key: `${contentId}:${segmentId}` — segment ids are stable (resolved
  // question 6): `TextSegment.id` is the corpus line id
  // (corpus-presenter-adapter.ts) or `${content.id}:source`, never randomly
  // generated, so the key survives reload and corpus re-resolution.
  ```

  On save, derive this map from the active snapshot and queue snapshots and
  include it in the persisted state. On restore, re-resolve canonical content as
  usual (from `selectedContentId`/`browseContentId`/queue), then re-apply each
  validated overlay onto the matching segment's `presentationText`. The renderer
  already prefers `presentationText.plainText`, so no renderer changes are
  needed.

- **Files likely touched:**
  - `apps/web/src/areas/presenter/services/presenter-state.ts` — add
    `preparedTextAnnotations` to `PresenterSessionState`; init in
    `createPresenterSessionState`.
  - `apps/web/src/areas/presenter/services/presenter-persistence.ts` — bump
    persisted `version` to 5; serialize the field; parse + validate each
    document on restore with `parsePresentationTextDocument` from
    `@wilayah/domain`, dropping invalid entries; also validate
    `segment.presentationText` inside `parseContentItem` for the existing queue
    path.
  - `apps/web/src/areas/presenter/hooks/use-presenter-session.ts` — include the
    field in `omitActiveContentSnapshot`’s output; build the overlay map on
    change; re-apply overlays after restore; clear an entry when an override is
    reset.

- **Bounded retention:** on save, prune overlays not referenced by the active
  item or any queue entry so the map cannot grow unbounded.

- **Verification:** persistence round-trip unit tests (save → restore →
  annotations re-applied); invalid/garbage overlay is dropped not thrown;
  version-4 → version-5 migration leaves old sessions intact; reset removes the
  persisted override; a religious active item keeps its styling across reload
  while canonical text is re-derived (not read) from storage.

### U6. Closeout Smoke And Docs — Pending

- **Goal:** Add a repeatable smoke path using large Arabic/English content,
  prove persisted styling survives a reload in the browser smoke, and update
  operator help/docs.
- **Verification:** `pnpm verify`, focused browser smoke, desktop/narrow
  screenshots, and output route screenshot.

## Validation

Required checks before this phase is considered complete:

- focused domain tests for annotation contracts
- focused renderer tests with long Arabic and English text
- component tests for editing controls
- persistence/repository tests for saved annotations
- browser smoke proving preview/output do not flicker while editing
- desktop, narrow, and output screenshots
- `pnpm verify`

## Open Questions For Review

1. Should corpus items require an explicit "Save as prepared copy" step before
   styling, or can styling create that copy implicitly?
2. Should highlight colors be limited to a small preset palette at first?
3. Should underline be available on Arabic/source text by default, or hidden
   unless beta users ask for it?
4. Should per-word styling be enough for the first slice, or do we need
   line/stanza-level styling for noha/marsiya content immediately?
5. Should editing use a browser selection toolbar, a side panel, or both?
6. (U5) Do `TextSegment`s carry a stable id across reloads/corpus refresh that
   can key the overlay map? **Resolved: yes.** `TextSegment.id` is derived from
   the corpus line id (`corpus-presenter-adapter.ts`) or `${content.id}:source`,
   with no `randomUUID`/`Math.random`/`Date.now` in any segment-id path, so
   `${contentId}:${segmentId}` is a stable key. No segment-index fallback needed.

## Deferred

- **Tier-3 backend/workspace persistence:** persist annotation documents with
  personal/workspace prepared items and Program entries through repository
  boundaries (schema, migration, RLS, mapping tests), plus the corpus
  "save as prepared copy" flow. Deferred until a concrete cross-device or
  workspace-sharing signal exists; the U5 overlay map is designed to map onto a
  backend record without re-storing corpus rows.
- Links, footnotes, tafsir notes, ruby/transliteration alignment, and comments.
- AI-generated emphasis or slide-break suggestions.
- Collaborative rich-text editing.
- Full WYSIWYG HTML import/export.
- Public corpus correction workflow.
