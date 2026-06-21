import type {
  ContentKind,
  ContentTag,
  OutputLookKind,
  SourceKind,
  TextFitMode,
} from './index'

export const presentationTemplateLayerKinds = [
  'source',
  'primary',
  'translation',
  'transliteration',
  'chorus',
  'instruction',
  'metadata',
  'announcement',
] as const

export type PresentationTemplateLayerKind =
  (typeof presentationTemplateLayerKinds)[number]

export type BackgroundAssetKind = 'image' | 'pattern' | 'artwork' | 'texture'

export type BackgroundAssetStorageKind = 'local-example' | 'hosted-static-asset'

export type RecommendedOverlayKind = 'dark' | 'light' | 'gradient' | 'solid-panel'

export type BackgroundStyleKind = 'solid' | 'gradient' | 'image' | 'transparent'

export interface BackgroundAssetSource {
  label: string
  url?: string
  license?: string
}

export interface BackgroundAsset {
  id: string
  title: string
  kind: BackgroundAssetKind
  storage: BackgroundAssetStorageKind
  src: string
  tags: readonly ContentTag[]
  source: BackgroundAssetSource
  recommendedOverlay: RecommendedOverlayKind
}

export interface ThemePalette {
  background: string
  primaryText: string
  translationText: string
  accent: string
  surface?: string
  transliterationText?: string
  instructionText?: string
  metadataText?: string
}

export interface ThemeBackground {
  style: BackgroundStyleKind
  cssValue: string
  assetId?: string
  overlay?: RecommendedOverlayKind
}

export interface ThemePreset {
  id: string
  title: string
  palette: ThemePalette
  background: ThemeBackground
  tags: readonly ContentTag[]
}

export interface TextLayerTemplateStyle {
  color?: string
  backgroundColor?: string
  fontScale?: number
  visible?: boolean
}

export type TemplateCitationMode = 'hidden' | 'compact' | 'full'

export interface DisplayTemplateVariant {
  id: string
  familyId: string
  outputLook: OutputLookKind
  textFitMode: TextFitMode
  safeArea: 'standard' | 'broadcast'
  citationMode: TemplateCitationMode
  layerStyles: Partial<Record<PresentationTemplateLayerKind, TextLayerTemplateStyle>>
}

export type DisplayTemplateTarget =
  | { type: 'content_kind'; kind: ContentKind }
  | { type: 'source_kind'; sourceKind: SourceKind }
  | { type: 'work'; workId: string }
  | { type: 'user'; userId: string }
  | { type: 'workspace'; workspaceId: string }
  | { type: 'global' }

export interface DisplayTemplateFamily {
  id: string
  title: string
  appliesTo: readonly DisplayTemplateTarget[]
  tags: readonly ContentTag[]
  variants: readonly DisplayTemplateVariant[]
  description?: string
  purposeLabel?: string
  themeId?: string
}

export interface DisplayTemplateSelection {
  familyId: string
  variantId?: string
}

export type DisplayTemplateDefaultTarget =
  | Extract<DisplayTemplateTarget, { type: 'content_kind' }>
  | Extract<DisplayTemplateTarget, { type: 'source_kind' }>
  | Extract<DisplayTemplateTarget, { type: 'work' }>
  | Extract<DisplayTemplateTarget, { type: 'user' }>
  | Extract<DisplayTemplateTarget, { type: 'workspace' }>
  | Extract<DisplayTemplateTarget, { type: 'global' }>

export interface DisplayTemplateDefaultRule {
  id: string
  target: DisplayTemplateDefaultTarget
  selection: DisplayTemplateSelection
}

export interface DisplayTemplateResolutionContext {
  contentKind: ContentKind
  sourceKind: SourceKind
  outputLook: OutputLookKind
  workId?: string
  userId?: string
  workspaceId?: string
  sessionOverride?: DisplayTemplateSelection
  playlistOverride?: DisplayTemplateSelection
  contentPreference?: DisplayTemplateSelection
  passagePreference?: DisplayTemplateSelection
}

export type DisplayTemplateResolutionSource =
  | 'session_override'
  | 'playlist_override'
  | 'content_preference'
  | 'passage_preference'
  | 'work_default'
  | 'source_default'
  | 'content_kind_default'
  | 'user_default'
  | 'workspace_default'
  | 'global_fallback'

export interface ResolvedDisplayTemplate {
  family: DisplayTemplateFamily
  variant: DisplayTemplateVariant
  source: DisplayTemplateResolutionSource
}

export interface DisplayTemplateCatalog {
  families: readonly DisplayTemplateFamily[]
  defaultRules: readonly DisplayTemplateDefaultRule[]
}

export function resolveDisplayTemplate({
  catalog,
  context,
}: {
  catalog: DisplayTemplateCatalog
  context: DisplayTemplateResolutionContext
}): ResolvedDisplayTemplate {
  const explicitSelections = [
    ['session_override', context.sessionOverride],
    ['playlist_override', context.playlistOverride],
    ['content_preference', context.contentPreference],
    ['passage_preference', context.passagePreference],
  ] as const

  for (const [source, selection] of explicitSelections) {
    const resolved = selection
      ? resolveSelection(catalog.families, selection, context.outputLook, source)
      : null

    if (resolved) {
      return resolved
    }
  }

  const defaultTargets = createDefaultTargetResolutionOrder(context)

  for (const [source, target] of defaultTargets) {
    const rule = catalog.defaultRules.find((candidate) =>
      defaultTargetMatches(candidate.target, target),
    )
    const resolved = rule
      ? resolveSelection(catalog.families, rule.selection, context.outputLook, source)
      : null

    if (resolved) {
      return resolved
    }
  }

  throw new Error('No display template fallback is configured')
}

export function getDisplayTemplateVariantForLook(
  family: DisplayTemplateFamily,
  outputLook: OutputLookKind,
): DisplayTemplateVariant | null {
  return family.variants.find((variant) => variant.outputLook === outputLook) ?? null
}

export function filterBackgroundAssetsByTags({
  assets,
  tagIds,
}: {
  assets: readonly BackgroundAsset[]
  tagIds: readonly string[]
}): readonly BackgroundAsset[] {
  const wanted = new Set(tagIds)

  return assets.filter((asset) => asset.tags.some((tag) => wanted.has(tag.id)))
}

export function filterDisplayTemplateFamiliesByTags({
  families,
  tagIds,
}: {
  families: readonly DisplayTemplateFamily[]
  tagIds: readonly string[]
}): readonly DisplayTemplateFamily[] {
  const wanted = new Set(tagIds)

  return families.filter((family) => family.tags.some((tag) => wanted.has(tag.id)))
}

function resolveSelection(
  families: readonly DisplayTemplateFamily[],
  selection: DisplayTemplateSelection,
  outputLook: OutputLookKind,
  source: DisplayTemplateResolutionSource,
): ResolvedDisplayTemplate | null {
  const family = families.find((candidate) => candidate.id === selection.familyId)

  if (!family) {
    return null
  }

  const requestedVariant = selection.variantId
    ? family.variants.find((variant) => variant.id === selection.variantId)
    : null
  const safeVariant =
    requestedVariant?.outputLook === outputLook
      ? requestedVariant
      : getDisplayTemplateVariantForLook(family, outputLook)

  if (!safeVariant) {
    return null
  }

  return {
    family,
    source,
    variant: safeVariant,
  }
}

function createDefaultTargetResolutionOrder(
  context: DisplayTemplateResolutionContext,
): readonly (readonly [DisplayTemplateResolutionSource, DisplayTemplateDefaultTarget])[] {
  return [
    ...(context.workId
      ? [['work_default', { type: 'work', workId: context.workId }] as const]
      : []),
    ['source_default', { type: 'source_kind', sourceKind: context.sourceKind }] as const,
    [
      'content_kind_default',
      { type: 'content_kind', kind: context.contentKind },
    ] as const,
    ...(context.userId
      ? [['user_default', { type: 'user', userId: context.userId }] as const]
      : []),
    ...(context.workspaceId
      ? [
          [
            'workspace_default',
            { type: 'workspace', workspaceId: context.workspaceId },
          ] as const,
        ]
      : []),
    ['global_fallback', { type: 'global' }] as const,
  ]
}

function defaultTargetMatches(
  left: DisplayTemplateDefaultTarget,
  right: DisplayTemplateDefaultTarget,
): boolean {
  if (left.type !== right.type) {
    return false
  }

  switch (left.type) {
    case 'content_kind':
      return right.type === 'content_kind' && left.kind === right.kind
    case 'source_kind':
      return right.type === 'source_kind' && left.sourceKind === right.sourceKind
    case 'work':
      return right.type === 'work' && left.workId === right.workId
    case 'user':
      return right.type === 'user' && left.userId === right.userId
    case 'workspace':
      return right.type === 'workspace' && left.workspaceId === right.workspaceId
    case 'global':
      return true
  }
}
