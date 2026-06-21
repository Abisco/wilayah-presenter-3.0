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
- default-template resolution rules

Then Phase 5 can use those pieces for noha/marshiya/matam decks without
inventing a second rendering model.

## Definitions

- Theme: visual mood kit. It owns palette, accent colors, background style,
  optional background asset, ornament density, and occasion fit.
- Display template: rendering recipe. It owns layout, safe area, text fit,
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
sync, workspace sharing, public template publishing, image upload, or a full
PowerPoint-style design editor.

## Must Ship

- built-in theme presets
- built-in display templates for common full-slide, lower-third, lower-left,
  transparent/keyable, and alert looks
- custom color controls for primary/source text, translation, transliteration,
  chorus, instruction, and metadata layers where those layers exist
- local saved display templates
- built-in default-template rules for Quran, hadith, dua/ziyarat,
  noha/matam/marshiya/qasida, announcements, and custom text
- default resolution order:
  1. live session override
  2. playlist entry override
  3. content item or deck-set preferred template
  4. work/source default
  5. content kind default
  6. user/workspace default after backend phases
  7. built-in safe fallback
- output preview uses the selected display template
- output route renders the same template as operator preview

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

## PR Atoms

### Atom 1: Theme And Template Domain

Goal: add local domain/services for themes, display templates, and default
resolution.

Tests:

- default resolution order
- display templates preserve custom layer colors
- invalid stored templates fail safely
- templates are reusable records, not copied into content items

### Atom 2: Template Controls UI

Goal: expose compact display-template controls without cluttering the operator
view.

Tests/screenshots:

- desktop display-template controls
- custom color controls
- mobile controls remain below fixed preview

### Atom 3: Renderer Integration

Goal: apply display templates to operator preview and output route.

Tests/screenshots:

- Quran default template
- hadith default template
- dua/ziyarat default template
- announcement default template
- custom color lower-third
- output route matches preview

### Atom 4: Phase 4 Mock Run

Goal: add `pnpm mock-run:phase4` proving presentation customization.

Mock run should cover:

- fresh app starts with pleasant Quran default
- switch to hadith and dua/ziyarat default templates
- save a custom display template
- apply a custom color template to live output
- reload and keep local template
- mobile controls remain reachable without covering preview

## Success Criteria

- Quran, hadith, dua/ziyarat, announcements, and custom text have pleasant
  built-in defaults.
- Operators can save and reuse a display template locally.
- Custom text-layer colors survive reload.
- Preview and output route match.
- Default-template rules are data-driven and ready to move to Phase 6 backend
  storage.
- `pnpm verify` passes.
- `pnpm mock-run:phase1` passes.
- `pnpm mock-run:phase3` passes.
- `pnpm mock-run:phase4` passes.

## Open Questions

1. Should Phase 4 expose full custom color controls to all content immediately,
   or start with a compact advanced panel?
   Recommendation: compact advanced panel.
2. Should image-backed themes ship in Phase 4?
   Recommendation: no upload yet; start with CSS/token themes, then reviewed
   built-in images only if they are small and stable.
3. Should a work/source default be editable in Phase 4, or only built in?
   Recommendation: built in locally; editable work/source defaults wait for
   backend/admin phases.

