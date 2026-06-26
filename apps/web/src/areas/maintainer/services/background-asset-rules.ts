import type { CloudBackgroundAssetRuleRecord } from '@wilayah/data/browser'
import type { BackgroundAssetRecommendationTarget } from '@wilayah/domain'
import {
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
