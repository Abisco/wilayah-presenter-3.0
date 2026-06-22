# Phase 4: Presentation Templates, Themes, And Defaults

Status: planned
Owner scope: personal open-source project
Last updated: 2026-06-21

## Goal

Make Wilayah Presenter output feel polished by default while preserving the
operator's ability to customize colors, layouts, and saved display templates.

This phase restores and formalizes an important Wilayah Presenter 2 idea:
operators could choose custom colors for different text layers and save display
templates. Version 3 should support that deliberately before the deck builder
and backend schema are built around the wrong abstraction.

## Why This Comes Before Deck Builder

Decks, nohas, marshiyas, matams, duas, hadith, announcements, and Quran verses
all need rendering choices. If the deck builder owns themes and colors directly,
the same decisions will later be duplicated for Quran, hadith, dua, and custom
text.

Phase 4 therefore builds the presentation system first:

- pleasant built-in defaults for existing Quran, hadith, dua/ziyarat, and
  custom content
- saved display templates
- custom colors per text layer
- reusable theme presets
- curated built-in background images/artwork for common tags and occasions
- default-template resolution rules

Then Phase 5 can use those pieces for noha/marshiya/matam decks without
inventing a second rendering model.

## Definitions

- Theme: visual mood kit. It owns palette, accent colors, background style,
  optional background asset, ornament density, and occasion fit.
- Display template family: user-facing template choice. It groups one or more
  layout-specific variants that share a visual identity.
- Display template variant: rendering recipe for one layout. It owns safe area,
  text fit, layer visibility, typography scale, text-layer colors, panel
  treatment, line spacing, citation/source display, and metadata placement.
- Display template: shorthand for a family when talking about user choices, or
  a variant when talking about renderer input.
- Default template rule: data-driven mapping that says which template family or
  variant should be used first for a content kind, source, work, tag, user, or
  workspace.

Older wording may say "display template" generally, but implementation should
avoid treating a single full-slide design as if it automatically works in every
layout.

## Template Hierarchy And Defaults

Default templates should make first-run output pleasant, but operators must
always be able to see other templates, select another one, edit one, and save
their own local template.

The hierarchy should support general and specific defaults:

- Quran can have a general default.
- A specific surah, such as Yasin, can have a more specific default.
- Duas and ziyarat can have general defaults and work-specific defaults.
- Hadith can have a general citation-forward default.
- Decks/nohas/marshiyas can have defaults by kind, tag, or work.

Recommended default resolution order:

1. Live session override, such as the operator selecting a template now.
2. Playlist entry override.
3. Content item or deck-set preferred template.
4. Passage/slide-specific preferred template, if a curated item needs it.
5. Work-specific default, such as Surah Yasin or Ziyarat Ashura.
6. Source-specific default, such as Quran or Al-Kafi.
7. Content-kind default, such as `quran_verse`, `hadith`, `ziyarat`, or `noha`.
8. Workspace/user default after backend phases.
9. Built-in safe fallback.

Tags should help users discover and filter templates, and they can participate
in recommendation rules later. They should not silently override a more
specific default unless there is an explicit default-template rule with a clear
priority. This avoids surprising results when one item has many tags.

## Layout Variants

Changing the output layout must avoid making content ugly.

A template family should define variants for supported layouts, such as:

- full slide
- lower third
- lower left
- transparent/keyable
- alert

When an operator changes layout:

1. keep the selected template family
2. use the variant for the new layout if it exists
3. otherwise use the family fallback variant if safe
4. otherwise fall back to a built-in safe template for that layout
5. optionally show a subtle operator-only warning that the selected family does
   not have an optimized variant for the chosen layout

Do not stretch a full-slide template into lower-third automatically. Do not
force lower-third typography into a full slide automatically. Template changes
must be deterministic and testable.

## Theme, Template, And Rule Separation

- Theme: visual mood kit. It owns palette, accent colors, background style,
  optional background asset, ornament density, and occasion fit.
- Display template variant: rendering recipe. It owns layout, safe area, text fit,
  layer visibility, typography scale, text-layer colors, panel treatment,
  citation/source display, and metadata placement.
- Default template rule: data-driven mapping that says which display template
  should be used first for a content kind, source, work, user, or workspace.

Themes and display templates may reference each other, but they should remain
separate records. The same Karbala theme can power a full noha slide, a
lower-third noha slide, or a compact alert. The same lower-third template can
use a neutral, Karbala, or Fatimiyyah theme.

## Product Boundary

Phase 4 ships local-first presentation customization. It does not ship cloud
sync, workspace sharing, public template publishing, a full platform admin
template editor, user image upload, or a full PowerPoint-style design editor.

Platform admins eventually need a way to define template families, attach
background images, set font colors, tag templates, and seed defaults. That can
wait until backend/admin phases. For now, built-in templates and background
assets can be constants or seeded data that are easy to move to a database.

## Must Ship

- built-in theme presets
- curated built-in background/image presets for common tags, occasions, and
  mosque slide styles, referenced from hosted static assets rather than checked
  into the repo
- built-in display template families with variants for common full-slide,
  lower-third, lower-left, transparent/keyable, and alert looks
- custom color controls for primary/source text, translation, transliteration,
  chorus, instruction, and metadata layers where those layers exist
- compact line spacing controls for primary/source text, translation,
  transliteration, chorus, instruction, and metadata layers where those layers
  exist
- custom visible box/panel background color with an opacity percentage control,
  especially for lower-third and keyable overlay workflows
- local saved display templates
- built-in default-template rules for Quran, specific Quran works where needed
  such as Yasin, hadith, dua/ziyarat, noha/matam/marshiya/qasida,
  announcements, and custom text
- template tags for people, events, emotions, occasions, language, ritual, and
  topic where useful
- default resolution order:
  1. live session override
  2. playlist entry override
  3. content item or deck-set preferred template
  4. passage/slide-specific preferred template
  5. work-specific default
  6. source-specific default
  7. content-kind default
  8. user/workspace default after backend phases
  9. built-in safe fallback
- output preview uses the selected display template
- output route renders the same template as operator preview
- layout changes resolve to a safe variant or fallback, not a distorted template

## Data Direction

Use data-driven records, not renderer conditionals.

```ts
interface ThemePresetDraft {
  id: string
  title: string
  palette: {
    background: string
    surface?: string
    primaryText: string
    translationText: string
    accent: string
  }
  backgroundStyle: 'solid' | 'gradient' | 'image' | 'transparent'
  backgroundAssetId?: string
  occasionTags: readonly string[]
}

interface BackgroundAssetDraft {
  id: string
  title: string
  kind: 'image' | 'pattern' | 'artwork' | 'texture'
  storage: 'hosted_static_asset'
  src: string
  tags: readonly ContentTag[]
  source: {
    label: string
    url?: string
    license?: string
  }
  recommendedOverlay: 'dark' | 'light' | 'gradient' | 'solid-panel'
}

interface DisplayTemplateFamilyDraft {
  id: string
  title: string
  themeId?: string
  appliesTo: readonly DisplayTemplateTarget[]
  tags: readonly ContentTag[]
  variants: readonly DisplayTemplateVariantDraft[]
}

interface DisplayTemplateVariantDraft {
  id: string
  familyId: string
  outputLook: OutputLookKind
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
  lineHeight?: number
  visible?: boolean
}

type DisplayTemplateTarget =
  | { type: 'content_kind'; kind: ContentKind }
  | { type: 'source_kind'; sourceKind: SourceKind }
  | { type: 'work'; workId: string }
  | { type: 'tag'; tagId: string }
  | { type: 'global' }
```

## PR Atoms

### Atom 1: Theme, Background, And Template Domain

Goal: add local domain/services for themes, background assets, display
templates, and default resolution.

Tests:

- default resolution order
- template families select safe layout variants
- display template variants preserve custom layer colors
- background assets can be filtered by tag and recommended overlay
- invalid stored templates fail safely
- templates are reusable records, not copied into content items
- template tags filter/search as metadata without silently overriding defaults

### Atom 2: Curated Background Library

Goal: add a small built-in manifest of image/artwork/design backgrounds that
mimic common mosque slide styles without requiring upload or database storage.
The repo should store typed hosted asset references and metadata, not the image
binaries themselves.

Initial tag coverage:

- Quran/general recitation
- Dua/ziyarat
- Karbala/Ashura
- Fatimiyyah
- Eid/celebration
- neutral majlis
- announcement/alert

Asset rules:

- prefer mosque-provided or approved community assets first, because those best
  match the visual language centres already use
- use generated/owned artwork second when mosque-provided assets do not cover a
  tag or occasion
- use public-domain or permissively licensed images only when the source,
  license, and fit are clear
- store source/credit/license metadata even if attribution is not displayed
- store hosted URLs in the app manifest; do not check image binaries into the
  repo for routine Phase 4 work
- while Cloudflare asset hosting is not ready, generated local examples may live
  under `apps/web/public/backgrounds/examples` with `local-example` storage and
  clear source metadata
- recommended hosting: Cloudflare R2 with a public custom domain such as
  `assets.wilayahpresenter.com` or `static.wilayahpresenter.com`
- optimize assets for web delivery before upload
- keep a plain CSS/token fallback for every image-backed theme
- do not check routine screenshots into the repo
- do not allow user upload in Phase 4

Tests/screenshots:

- each initial tag has at least one candidate asset
- image-backed templates remain readable with default text layers
- asset metadata exists for every hosted image reference
- desktop and output screenshots for at least Quran, Karbala/Ashura, and alert
  backgrounds

Setup needed from Abbas:

- create or approve a static asset home, ideally a Cloudflare R2 bucket with a
  public custom domain such as `assets.wilayahpresenter.com`
- provide or approve the first mosque/community assets for Quran, Ziyarat
  Ashura, neutral majlis, and alert use cases
- confirm whether asset credit should be visible in-app, metadata-only, or both

### Atom 3: Template Controls UI

Goal: expose compact display-template controls without cluttering the operator
view.

Tests/screenshots:

- desktop display-template controls
- custom color controls
- line spacing controls for source/original and translation layers
- background picker filtered by template tags
- mobile controls remain below fixed preview

### Atom 4: Renderer Integration

Goal: apply display templates to operator preview and output route.

Tests/screenshots:

- Quran default template
- Surah-specific default template for Surah Yasin
- hadith default template
- dua/ziyarat default template
- work-specific default template for Ziyarat Ashura
- announcement default template
- image-backed template with readable overlay
- layout switch uses a safe variant/fallback
- custom color lower-third
- custom line spacing in full and lower-third layouts
- auto-resize still keeps text inside the selected layout when line spacing
  increases
- output route matches preview

### Atom 5: Phase 4 Mock Run

Goal: add `pnpm mock-run:phase4` proving presentation customization.

Mock run should cover:

- fresh app starts with pleasant Quran default
- switch to hadith and dua/ziyarat default templates
- show Surah Yasin with its work-specific default
- show Ziyarat Ashura with its work-specific default
- choose an image-backed background tagged for the content
- save a custom display template
- apply a custom color template to live output
- adjust line spacing and confirm text fit remains bounded
- switch layout and confirm the output remains readable
- reload and keep local template
- mobile controls remain reachable without covering preview

## Success Criteria

- Quran, hadith, dua/ziyarat, announcements, and custom text have pleasant
  built-in defaults.
- Surah Yasin and Ziyarat Ashura prove the work-specific default path.
- Operators can save and reuse a display template locally.
- Curated built-in image/artwork backgrounds exist for key tags and occasions.
- Custom text-layer colors survive reload.
- Custom line spacing survives reload and does not cause silent clipping.
- Template families provide safe variants or fallbacks when layout changes.
- Preview and output route match.
- Template tags can help users find suitable templates without changing source
  content unexpectedly.
- Built-in/default styles clearly indicate that they are not directly editable;
  operators can save their own copy before customizing.
- User-owned saved styles or quick starts clearly expose update vs save-as-new
  behavior when local storage supports it.
- The visual-style picker is relevant-first. It should show only a small number
  of likely styles by default and put unrelated styles behind search or `View
all`.
- Lower-third and keyable layouts must apply the selected style to the visible
  panel and text colors, not only to full-slide backgrounds.
- Operator color overrides must be validated against visual styles: changing the
  visible box color, box opacity, Arabic/source text color, translation text
  color, and metadata color must affect both preview and output rendering.
- Default-template rules are data-driven and ready to move to Phase 6 backend
  storage.
- `pnpm verify` passes.
- `pnpm mock-run:phase1` passes.
- `pnpm mock-run:phase3` passes.
- `pnpm mock-run:phase4` passes.

## Follow-Up: Operator Chrome Polish

After Phase 4, run the Phase 4.5 operator chrome pass before building the Phase
5 deck editor. That pass should simplify the top-right header, keep `Present`
as the obvious primary action, remove redundant top-level creation controls,
move feedback and operator dark-mode controls to a secondary top-left location,
and add tooltips/help for unclear controls. The help entry should be a compact
popover or menu, not a full documentation page.

## Follow-Up: Mobile Operator Controller

After Phase 4 and the header/chrome polish, run
`phase-4-6-mobile-operator-controller.md` before the Phase 5 deck builder. Phone
portrait, foldable/tablet portrait, and foldable/tablet landscape each need
mock-run coverage. The preview must not be covered by open Search, Session,
Display, Recitations, Announcements, or Playlist controls.

## Follow-Up: Full Operator UI/UX Audit

After Phase 4.6, run `phase-4-7-operator-ux-audit.md` before large Phase 5
deck-builder UI work. This pass should reassess the whole operator surface:
information density, button and heading sizing, primary action hierarchy,
preview visibility, mobile/foldable behavior, tooltip/help coverage, display
settings complexity, and whether the app feels manageable for a non-technical
mosque volunteer.

## Open Questions

1. Should Phase 4 expose full custom color controls to all content immediately,
   or start with a compact advanced panel?
   Recommendation: compact advanced panel.
2. Should image-backed themes ship in Phase 4?
   Decision: yes, ship a small curated built-in image/artwork/background set for
   key tags and occasions. Do not allow upload yet. Store hosted asset
   references and metadata in the repo, not image binaries.
3. Should a work/source default be editable in Phase 4, or only built in?
   Recommendation: built in locally; editable work/source defaults wait for
   backend/admin phases.
4. Should we allow tag-based defaults automatically, or should tags only help
   discovery until platform admins can manage priorities?
   Recommendation: tags help discovery now; automatic tag defaults wait for
   explicit priority rules.
5. Should Phase 4 ship a platform-admin template editor?
   Recommendation: no; use constants/seed data now, then platform admin editing
   after backend/admin foundations exist.
6. What sources are acceptable for the initial image-backed backgrounds?
   Decision: mosque-provided or approved community assets first,
   generated/owned artwork second, permissively licensed/public-domain images
   third. Keep metadata even when attribution is not required.
7. Where should Phase 4 image assets live?
   Decision: reference hosted static assets. Prefer Cloudflare R2 behind
   `assets.wilayahpresenter.com` or `static.wilayahpresenter.com`; Supabase
   Storage can be reconsidered after backend/auth work, but Phase 4 should not
   couple templates to the app database.
