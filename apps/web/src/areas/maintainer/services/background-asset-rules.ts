import type {
  CloudBackgroundAssetRecord,
  CloudBackgroundAssetRuleRecord,
} from '@wilayah/data/browser'
import type {
  BackgroundAssetRecommendationTarget,
  ContentKind,
  SourceKind,
} from '@wilayah/domain'
import {
  builtInTemplateTags,
  contentKinds,
  createAuditEvent,
  outputLookKinds,
  sourceKinds,
} from '@wilayah/domain'

export type BackgroundAssetRuleTargetType = BackgroundAssetRecommendationTarget['type']

export interface BackgroundAssetRuleFormState {
  assetId: string
  priority: string
  reason: string
  targetType: BackgroundAssetRuleTargetType
  targetValue: string
}

export interface BackgroundAssetRuleSuggestion {
  confidence: 'high' | 'medium' | 'fallback'
  description: string
  id: string
  label: string
  priority: string
  reason: string
  targetType: BackgroundAssetRuleTargetType
  targetValue: string
}

export const backgroundAssetRuleTargetTypeOptions = [
  'global',
  'content_kind',
  'source_kind',
  'work',
  'tag',
  'output_look',
] as const satisfies readonly BackgroundAssetRuleTargetType[]

export function createEmptyBackgroundAssetRuleFormState(): BackgroundAssetRuleFormState {
  return {
    assetId: '',
    priority: '0',
    reason: '',
    targetType: 'global',
    targetValue: '',
  }
}

export function isBackgroundAssetRuleFormReady(
  form: BackgroundAssetRuleFormState,
): boolean {
  return Boolean(
    form.assetId.trim() &&
    readRulePriority(form.priority) !== null &&
    (form.targetType === 'global' || form.targetValue.trim()),
  )
}

export function filterApprovedBackgroundAssetsForRuleSearch({
  assets,
  term,
}: {
  assets: readonly CloudBackgroundAssetRecord[]
  term: string
}): readonly CloudBackgroundAssetRecord[] {
  const approvedAssets = assets.filter(
    (asset) => asset.moderationState === 'approved_public',
  )
  const queryParts = normalizeRuleSuggestionText(term).split(' ').filter(Boolean)

  if (queryParts.length === 0) {
    return approvedAssets
  }

  return approvedAssets.filter((asset) => {
    const haystack = createAssetSearchText(asset)

    return queryParts.every((part) => haystack.includes(part))
  })
}

export function getBackgroundAssetRuleSuggestionsForAsset(
  asset: CloudBackgroundAssetRecord | null | undefined,
): readonly BackgroundAssetRuleSuggestion[] {
  if (!asset) {
    return []
  }

  const suggestions: BackgroundAssetRuleSuggestion[] = []
  const text = createAssetSearchText(asset)

  if (textIncludesAny(text, ['ashura', 'karbala', 'hussain', 'husayn'])) {
    suggestions.push(
      createWorkSuggestion({
        label: 'Ziyarat Ashura',
        workId: 'ziyarat:ashura',
        reason: `Recommend ${asset.title} for Ziyarat Ashura programs.`,
      }),
      createTagSuggestion({
        label: builtInTemplateTags.karbalaAshura.label,
        tagId: builtInTemplateTags.karbalaAshura.id,
        reason: `Recommend ${asset.title} for Karbala and Ashura contexts.`,
      }),
      createContentKindSuggestion({
        kind: 'ziyarat',
        reason: `Recommend ${asset.title} for ziyarat content.`,
      }),
    )
  }

  if (textIncludesAny(text, ['yasin', 'ya-sin', 'surah yasin', 'surah ya sin'])) {
    suggestions.push(
      createWorkSuggestion({
        label: 'Surah Yasin',
        workId: 'quran:36',
        reason: `Recommend ${asset.title} for Surah Yasin presentations.`,
      }),
      createTagSuggestion({
        label: builtInTemplateTags.yasin.label,
        tagId: builtInTemplateTags.yasin.id,
        reason: `Recommend ${asset.title} when content is tagged Surah Yasin.`,
      }),
      createSourceKindSuggestion({
        sourceKind: 'quran',
        reason: `Recommend ${asset.title} for Quran-sourced content.`,
      }),
    )
  }

  if (textIncludesAny(text, ['quran', 'surah', 'ayah', 'verse'])) {
    suggestions.push(
      createSourceKindSuggestion({
        sourceKind: 'quran',
        reason: `Recommend ${asset.title} for Quran-sourced content.`,
      }),
      createContentKindSuggestion({
        kind: 'quran_verse',
        reason: `Recommend ${asset.title} for Quran verse content.`,
      }),
      createTagSuggestion({
        label: builtInTemplateTags.quran.label,
        tagId: builtInTemplateTags.quran.id,
        reason: `Recommend ${asset.title} when content is tagged Quran.`,
      }),
    )
  }

  if (textIncludesAny(text, ['dua', 'duas', 'supplication'])) {
    suggestions.push(
      createContentKindSuggestion({
        kind: 'dua',
        reason: `Recommend ${asset.title} for dua content.`,
      }),
      createTagSuggestion({
        label: builtInTemplateTags.duaZiyarat.label,
        tagId: builtInTemplateTags.duaZiyarat.id,
        reason: `Recommend ${asset.title} for dua and ziyarat contexts.`,
      }),
    )
  }

  if (textIncludesAny(text, ['announcement', 'alert', 'notice'])) {
    suggestions.push(
      createContentKindSuggestion({
        kind: 'announcement',
        reason: `Recommend ${asset.title} for announcement content.`,
      }),
      createTagSuggestion({
        label: builtInTemplateTags.alert.label,
        tagId: builtInTemplateTags.alert.id,
        reason: `Recommend ${asset.title} for alert and announcement contexts.`,
      }),
    )
  }

  if (textIncludesAny(text, ['majlis', 'neutral', 'community', 'mosque'])) {
    suggestions.push(
      createTagSuggestion({
        label: builtInTemplateTags.neutralMajlis.label,
        tagId: builtInTemplateTags.neutralMajlis.id,
        reason: `Recommend ${asset.title} for general majlis content.`,
      }),
    )
  }

  for (const tag of asset.tags) {
    suggestions.push(
      createTagSuggestion({
        confidence: tag.id.startsWith('template-tag:') ? 'medium' : 'fallback',
        label: tag.label,
        priority: tag.id.startsWith('template-tag:') ? '14' : '4',
        tagId: tag.id,
        reason: `Recommend ${asset.title} when content uses the ${tag.label} tag.`,
      }),
    )
  }

  suggestions.push({
    confidence: 'fallback',
    description: 'Use only when no more specific background rule matches.',
    id: 'global:fallback',
    label: 'General fallback',
    priority: '0',
    reason: `Use ${asset.title} as a safe fallback background.`,
    targetType: 'global',
    targetValue: '',
  })

  return dedupeRuleSuggestions(suggestions).slice(0, 8)
}

export function applyBackgroundAssetRuleSuggestion(
  form: BackgroundAssetRuleFormState,
  suggestion: BackgroundAssetRuleSuggestion,
): BackgroundAssetRuleFormState {
  return {
    ...form,
    priority: suggestion.priority,
    reason: suggestion.reason,
    targetType: suggestion.targetType,
    targetValue: suggestion.targetValue,
  }
}

export function createBackgroundAssetRuleRecordFromForm(input: {
  existingRules?: readonly CloudBackgroundAssetRuleRecord[]
  form: BackgroundAssetRuleFormState
  nowIso: string
}): CloudBackgroundAssetRuleRecord {
  if (!isBackgroundAssetRuleFormReady(input.form)) {
    throw new Error('Background recommendation rule metadata is incomplete.')
  }

  const target = createRuleTarget(input.form)
  const id = createBackgroundAssetRuleId(input.form.assetId, target)
  const priority = readRulePriority(input.form.priority) ?? 0
  const existingRule = input.existingRules?.find((rule) => rule.id === id)

  return {
    id,
    assetId: input.form.assetId.trim(),
    target,
    priority,
    createdAt: existingRule?.createdAt ?? input.nowIso,
    updatedAt: input.nowIso,
  }
}

export function createBackgroundAssetRuleAuditEvent(input: {
  actorUserId: string
  assetTitle?: string
  nowIso: string
  reason?: string
  rule: CloudBackgroundAssetRuleRecord
}) {
  return createAuditEvent({
    actorUserId: input.actorUserId,
    kind: 'admin_data_edited',
    target: {
      type: 'admin_record',
      id: input.rule.id,
    },
    reason: input.reason?.trim() || 'Saved background recommendation rule.',
    after: {
      recordType: 'background_asset_rule',
      id: input.rule.id,
      assetId: input.rule.assetId,
      assetTitle: input.assetTitle,
      target: input.rule.target,
      priority: input.rule.priority ?? 0,
    },
    createdAt: input.nowIso,
  })
}

export function formatBackgroundAssetRuleTarget(
  target: BackgroundAssetRecommendationTarget,
): string {
  switch (target.type) {
    case 'content_kind':
      return `Content kind: ${formatRuleTargetLabel(target.kind)}`
    case 'global':
      return 'Global fallback'
    case 'output_look':
      return `Output look: ${formatRuleTargetLabel(target.outputLook)}`
    case 'source_kind':
      return `Source kind: ${formatRuleTargetLabel(target.sourceKind)}`
    case 'tag':
      return `Tag ID: ${target.tagId}`
    case 'work':
      return `Work ID: ${target.workId}`
  }
}

function formatRuleTargetLabel(value: string): string {
  return value
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function createAssetSearchText(asset: CloudBackgroundAssetRecord): string {
  return normalizeRuleSuggestionText(
    [
      asset.id,
      asset.title,
      asset.kind,
      asset.storage,
      asset.recommendedOverlay,
      asset.source.label,
      asset.source.license,
      asset.source.credit,
      asset.source.url,
      ...asset.tags.flatMap((tag) => [tag.id, tag.label, tag.category]),
    ]
      .filter(Boolean)
      .join(' '),
  )
}

function normalizeRuleSuggestionText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function textIncludesAny(text: string, tokens: readonly string[]): boolean {
  return tokens.some((token) => text.includes(normalizeRuleSuggestionText(token)))
}

function createWorkSuggestion(input: {
  label: string
  reason: string
  workId: string
}): BackgroundAssetRuleSuggestion {
  return {
    confidence: 'high',
    description: `Best when the selected content is ${input.label}.`,
    id: `work:${input.workId}`,
    label: input.label,
    priority: '30',
    reason: input.reason,
    targetType: 'work',
    targetValue: input.workId,
  }
}

function createContentKindSuggestion(input: {
  kind: ContentKind
  reason: string
}): BackgroundAssetRuleSuggestion {
  return {
    confidence: 'medium',
    description: `Use across all ${formatRuleTargetLabel(input.kind)} content.`,
    id: `content_kind:${input.kind}`,
    label: formatRuleTargetLabel(input.kind),
    priority: '10',
    reason: input.reason,
    targetType: 'content_kind',
    targetValue: input.kind,
  }
}

function createSourceKindSuggestion(input: {
  reason: string
  sourceKind: SourceKind
}): BackgroundAssetRuleSuggestion {
  return {
    confidence: 'medium',
    description: `Use when content comes from ${formatRuleTargetLabel(input.sourceKind)}.`,
    id: `source_kind:${input.sourceKind}`,
    label: formatRuleTargetLabel(input.sourceKind),
    priority: '12',
    reason: input.reason,
    targetType: 'source_kind',
    targetValue: input.sourceKind,
  }
}

function createTagSuggestion(input: {
  confidence?: BackgroundAssetRuleSuggestion['confidence']
  label: string
  priority?: string
  reason: string
  tagId: string
}): BackgroundAssetRuleSuggestion {
  return {
    confidence: input.confidence ?? 'medium',
    description: `Use when content carries the ${input.label} tag.`,
    id: `tag:${input.tagId}`,
    label: input.label,
    priority: input.priority ?? '18',
    reason: input.reason,
    targetType: 'tag',
    targetValue: input.tagId,
  }
}

function dedupeRuleSuggestions(
  suggestions: readonly BackgroundAssetRuleSuggestion[],
): readonly BackgroundAssetRuleSuggestion[] {
  const seen = new Set<string>()
  const deduped: BackgroundAssetRuleSuggestion[] = []

  for (const suggestion of suggestions) {
    const key = `${suggestion.targetType}:${suggestion.targetValue}`

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    deduped.push(suggestion)
  }

  return deduped
}

function createRuleTarget(
  form: BackgroundAssetRuleFormState,
): BackgroundAssetRecommendationTarget {
  const targetValue = form.targetValue.trim()

  switch (form.targetType) {
    case 'content_kind':
      if (!isOneOf(contentKinds, targetValue)) {
        throw new Error('Choose a supported content kind.')
      }
      return { type: 'content_kind', kind: targetValue }
    case 'global':
      return { type: 'global' }
    case 'output_look':
      if (!isOneOf(outputLookKinds, targetValue)) {
        throw new Error('Choose a supported output look.')
      }
      return { type: 'output_look', outputLook: targetValue }
    case 'source_kind':
      if (!isOneOf(sourceKinds, targetValue)) {
        throw new Error('Choose a supported source kind.')
      }
      return { type: 'source_kind', sourceKind: targetValue }
    case 'tag':
      return { type: 'tag', tagId: targetValue }
    case 'work':
      return { type: 'work', workId: targetValue }
  }
}

function createBackgroundAssetRuleId(
  assetId: string,
  target: BackgroundAssetRecommendationTarget,
): string {
  return `background-rule:${createTargetIdSegment(target)}:${slugifyRuleIdPart(assetId)}`
}

function createTargetIdSegment(target: BackgroundAssetRecommendationTarget): string {
  switch (target.type) {
    case 'content_kind':
      return `kind:${slugifyRuleIdPart(target.kind)}`
    case 'global':
      return 'global'
    case 'output_look':
      return `look:${slugifyRuleIdPart(target.outputLook)}`
    case 'source_kind':
      return `source:${slugifyRuleIdPart(target.sourceKind)}`
    case 'tag':
      return `tag:${slugifyRuleIdPart(target.tagId)}`
    case 'work':
      return `work:${slugifyRuleIdPart(target.workId)}`
  }
}

function readRulePriority(value: string): number | null {
  if (!value.trim()) {
    return 0
  }

  const priority = Number(value)

  return Number.isInteger(priority) ? priority : null
}

function isOneOf<const TValues extends readonly string[]>(
  values: TValues,
  value: string,
): value is TValues[number] {
  return values.includes(value)
}

function slugifyRuleIdPart(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'rule'
  )
}
