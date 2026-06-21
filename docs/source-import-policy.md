# Source Import Policy

## Religious Identity

Wilayah Presenter is a Shia Ithna Ashari program. All religious corpus import,
search, AI assistance, and publishing must respect that.

## Source Requirements

Every imported religious item needs:

- source name
- source kind
- citation label
- source URL or import provenance where possible
- language
- translator where applicable
- import date
- moderation state

This metadata is required for operator trust, review, translation comparison,
and future search quality. It is not automatically a legal attribution
requirement unless the source specifically requires that.

## Import Flow

Recommended flow:

1. Add an importer script or adapter.
2. Normalize source data into corpus works, passages, lines, translations,
   tags, and presentation-ready content items.
3. Validate required citation metadata.
4. Save imported items as private or workspace-only review items.
5. Review a sample manually.
6. Only then allow wider availability.

AI may help normalize, split, tag, or suggest cleanup. AI must not become the
source of truth.

## Hadith Semantic Segmentation

Hadith imports should preserve the difference between narration
chain/attribution and the recited or quoted hadith body when the importer can do
so confidently.

Rules:

- keep the original raw source text recoverable
- split attribution/body at import time, not in presenter rendering code
- require high-confidence deterministic or reviewed segmentation before marking
  `hadith_attribution` and `hadith_body`
- leave ambiguous text unsegmented rather than guessing
- store segmentation confidence and method with the line metadata
- apply this only to hadith unless another source kind gets its own reviewed
  semantic rules

Presenter layouts may later mute, hide, or separately display attribution, but
that visual behavior should consume stored semantic metadata rather than parsing
live text.

First manual review command shape:

```sh
pnpm corpus:review path/to/import.json
```

This command is a planned CLI surface, not a Phase 2 automatic job. Its output
should be a plain review report with source, import timestamp, item/work/passage
counts, moderation counts, language counts, errors, and warnings. Agents should
be able to run it and understand whether an import is ready for human review.

## Corpus API Readiness

The internal corpus layer may later become a public API, so imports must avoid
shortcuts that would make public exposure unsafe.

Every adapter should preserve:

- original source identifiers where available
- stable internal ids that do not expose private database ids
- work/passsage hierarchy
- line order
- language and direction
- translator/source metadata
- review status
- whether the item is public-approved, workspace-private, personal-private, or
  local-only

Do not expose private mosque or personal content through a public-search shape
without explicit permission and access checks.

## Public Publishing

Public publishing is a future feature and starts disabled.

Initial moderation states:

- `draft`
- `private`
- `review_pending`
- `approved_public`
- `rejected`
- `archived`

To publish religious content publicly:

- item must cite a reviewed source
- item must be compatible with Shia Ithna Ashari usage
- item must pass platform moderation
- platform super admin or delegated reviewer must approve
- audit event must be recorded

Saved mosque/user content may later be promoted into the public corpus, but only
through explicit review. Community-submitted translations are allowed as a
future feature, but they require moderation before public visibility.

Platform super admins need a maintenance path for fixing imported or published
corpus issues after approval. That path should allow viewing, filtering,
editing, archiving, unpublishing, or superseding public corpus/library records
without using a database console. Corrections must keep source provenance,
review state, and audit history intact, and major religious text corrections
should move through review again rather than silently changing public content.

## Tags

Tags should support search and discovery for:

- people, such as Bibi Fatemah
- events, such as the event of the door
- emotions, such as happy, sad, mourning, hopeful
- occasions, such as Muharram, Arbaeen, Ramadan, Eid
- rituals, such as dua, ziyarat, majlis, matam
- languages
- topics
- date and calendar contexts, such as Thursday evening, 10 Muharram, Arbaeen,
  Ramadan nights, Eid, wafat/wiladat occasions, and locally configured program
  days

Tags should never imply a theological claim unless reviewed.

Future suggestion features may use tags with Islamic dates, location-specific
calendar settings, and reviewed recommendation rules. Imports should preserve
enough structured metadata to support that later, but import jobs should not
auto-create religious recommendation rules without review.
