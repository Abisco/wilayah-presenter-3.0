# Phase 4.9 Presenter Preview Language Tooltips

## Goal

Improve operator content previews so search results, previous/next navigation,
and strip items show the beginning of the original-language text, while hover
text exposes the full original-language and English/translation content.

## Scope

- Add reusable presenter preview-text helpers derived from `ContentItem`
  segments.
- Extend preview strip item data with original-language excerpts and full
  hover text.
- Update search results to show original-language and translation snippets
  together instead of only the translation summary.
- Update the horizontal preview strip and compact Previous/Next controls to
  show original-language snippets without expanding the live output preview.
- Add focused service coverage for source-browse and playlist preview text.

## Design Decision

- Decision: derive preview text from existing `ContentItem.segments`, preferring
  RTL/original or primary text for the original-language excerpt and
  translation-role text for English/translation.
- Why: the presenter already normalizes Quran and corpus content into this
  contract, so UI components do not need provider-specific Arabic or translation
  handling.
- Tradeoff: playlist queue entries without a matching content item can only
  fall back to existing title/source metadata.
- Consequence: future corpus adapters should keep original text in primary/RTL
  segments and translations in translation-role segments for navigation previews
  to stay useful.
- Revisit trigger: if operators need rich, styled, or pinned preview cards
  beyond hover behavior, introduce a real tooltip/popover primitive outside the
  horizontal scroll clipping context.

## Validation

- Run the focused preview text and preview strip service tests.
- Run the targeted web typecheck if the focused test passes.
- Capture screenshots before PR readiness because this affects visible UI.
