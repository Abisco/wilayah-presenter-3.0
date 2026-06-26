# Phase 7.1: Reviewed Dua And Ziyarat Content Pack

Status: in progress
Owner scope: personal open-source project
Started: 2026-06-26
Parent plan: `docs/plans/phase-7-1-beta-content-asset-intake.md`

## Goal

Add the requested dua and ziyarat corpus content through source-backed import
files, validation reports, and tests before any public database publish.

Requested works:

- Dua Kumayl
- Dua Tawassul
- Dua Jawshan al-Kabeer
- Dua al-Nudba
- Ziyarat Jamiah Kabeera
- Dua Mujeer
- 12th Imam Dua
- Ziyarat Ale Yasin
- Dua Ahad

## Guardrails

- Do not generate religious text with an LLM.
- Keep Arabic, transliteration, and translation text sourced from reviewable
  source files.
- Keep imported corpus items `review_pending` and local until a human review
  promotes them.
- Preserve source, provenance, license, language, and translator metadata in the
  import report and corpus source payloads.
- Do not write directly to the dev database without explicit maintainer approval.
- Treat the previous `Dua Faraj` request as resolved to the exact Duas.org
  `Allahumma.htm` text, imported under the corpus title `12th Imam Dua`.
- 2026-06-26 update: after maintainer approval, publish the reviewed pack to the
  resettable development database as `approved_public` corpus rows.

## Source Audit

Initial source: Duas.org.

Duas.org has machine-readable v2 JSON for most requested works and legacy HTML
for Dua Tawassul and 12th Imam Dua. Its current v2 footer says, "No Copyright -
Extend credit if using the content", and the legacy About page says the content
may be freely used without copyright with a site reference appreciated. Treat
this as a source-specific license/provenance notice, not an SPDX license.

| Work                   | Source status                                                                                            | Import action                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Dua Kumayl             | `https://www.duas.org/data_v2/dua-kumayl.json`; 249 complete Arabic/transliteration/translation segments | Imported as `dua:kumayl`             |
| Dua Tawassul           | `https://www.duas.org/tawassul.htm`; 169 reviewed legacy HTML segments                                   | Imported as `dua:tawassul`           |
| Dua Jawshan al-Kabeer  | `https://www.duas.org/data_v2/dua-jawshan-kabeer.json`; 1299 segments, including instruction markers     | Imported as `dua:jawshan-kabeer`     |
| Dua al-Nudba           | `https://www.duas.org/data_v2/dua-nudbah.json`; 363 complete imported segments                           | Imported as `dua:nudba`              |
| Ziyarat Jamiah Kabeera | `https://www.duas.org/data_v2/ziyarat-jamia-kabeera.json`; 412 segments                                  | Imported as `ziyarat:jamiah-kabeera` |
| Dua Mujeer             | `https://www.duas.org/data_v2/dua-mujeer.json`; 274 segments                                             | Imported as `dua:mujeer`             |
| 12th Imam Dua          | `https://www.duas.org/Allahumma.htm`; 8 reviewed legacy HTML segments                                    | Imported as `dua:twelfth-imam`       |
| Ziyarat Ale Yasin      | `https://www.duas.org/data_v2/ziyarat-aal-e-yasin.json`; 77 segments                                     | Imported as `ziyarat:aal-e-yasin`    |
| Dua Ahad               | `https://www.duas.org/data_v2/dua-ahad.json`; 81 segments, including one instruction marker              | Imported as `dua:ahad`               |

## Decisions

### Carry License And Provenance On Corpus Sources

Decision: extend `CorpusSource` and the future API serialization shape with
optional `license` and `provenanceNote` fields.

Why: import drafts already model license/provenance, but corpus rows are the
payload that search, review, and later public APIs will expose. Keeping this
metadata only in an import package would make individual corpus rows less
auditable.

Tradeoff: every source serializer/deserializer must preserve two additional
optional fields.

Consequence: new religious import adapters should fill both fields when the
source provides a usage statement or when provenance is not fully represented by
a URL.

Revisit trigger: if public API clients need richer legal metadata, replace the
string fields with structured license and attribution objects in a new API
version.

### Normalize Duas.org V2 And Legacy Sources Into One Reviewed Shape

Decision: use a Duas.org v2 adapter for JSON-backed works, and convert the
reviewed legacy HTML pages into checked-in source data files with the same
shape before corpus normalization.

Why: v2 JSON has explicit Arabic, transliteration, and translation fields per
segment. The legacy pages are still acceptable only after the parsed output is
checked in and reviewed as source data, avoiding one-off scraping at runtime.

Tradeoff: legacy-source imports require an extra audit step when the source page
uses presentational markup, soft hyphens, or repeated table structures.

Consequence: all nine requested works now enter the corpus through one import
path, with stable IDs, source metadata, search visibility rules, duplicate
detection, and review reports.

Revisit trigger: if Duas.org changes its legacy HTML layout, add a fixture test
for the parser or regenerate the checked-in source file from a pinned snapshot.

### Keep The Expanded Pack Review-Pending

Decision: import all requested works into local fixtures with
`moderationState: review_pending`.

Why: the user approved expanding beyond the first 1-2 work atom only after the
first validation pass worked, but public corpus rows still must not become
`approved_public` until human review.

Tradeoff: guest search will not show the new pack yet.

Consequence: reviewer access and tests can validate IDs, sources, translations,
duplicate detection, and presenter search behavior without publishing to the dev
database.

Revisit trigger: after human review, add the explicit approval/import package
step that promotes selected rows to `approved_public`.

## PR Atom

Goal: add the plan, Duas.org import adapter, checked-in source fixtures for the
nine requested works, import review reports, and focused tests.

Expected files:

- `docs/plans/phase-7-1-dua-ziyarat-content-pack.md`
- `docs/import-reports/dua-kumayl-duas-org-2026-06-26.md`
- `docs/import-reports/reviewed-dua-ziyarat-pack-duas-org-2026-06-26.md`
- `packages/domain/src/corpus/index.ts`
- `packages/data/src/corpus/corpus-api-contract.ts`
- `packages/data/src/cloud/cloud-corpus-rows.ts`
- `packages/importers/src/duas-org-v2.ts`
- `packages/importers/src/duas-org-v2.test.ts`
- `packages/data/src/corpus/fixtures/*-source-data.ts`
- `packages/data/src/corpus/fixtures/duas-org-v2-fixture.ts`
- fixture/search/cloud serialization tests

Validation:

- source segments have Arabic, transliteration, and English translation unless
  the segment is an explicit instruction
- generated corpus IDs are unique and ordered
- source license and provenance metadata survive API and cloud row
  serialization
- guest search cannot see `review_pending` local content
- reviewer access can find the new works by title and translation text
- import review reports remain valid, with zero public publishable rows

## Later Work

1. Human-review the checked-in source files against the cited Duas.org pages.
2. Build a first-class audited publish flow in the maintainer console so future
   imports do not need a seed script.
3. Add any alternate translations only as separately sourced translation layers.
4. If a separate `Dua Faraj` import is still wanted later, open a new plan with
   the exact text/source selected before importing it.
