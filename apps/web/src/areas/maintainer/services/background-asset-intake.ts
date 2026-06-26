import type { CloudBackgroundAssetRecord } from '@wilayah/data/browser'
import type {
  BackgroundAssetStorageKind,
  ContentTag,
  OutputLookKind,
  RecommendedOverlayKind,
} from '@wilayah/domain'
import { createAuditEvent } from '@wilayah/domain'

export interface BackgroundAssetIntakeFormState {
  allowedOutputLooks: readonly OutputLookKind[]
  credit: string
  license: string
  minContrastRatio: string
  recommendedOverlay: RecommendedOverlayKind
  recommendedOverlayOpacity: string
  reviewNote: string
  sourceLabel: string
  sourceUrl: string
  src: string
  storage: BackgroundAssetStorageKind
  tags: string
  title: string
}

export const backgroundAssetIntakeOutputLookOptions = ['full', 'lower-third'] as const

export const backgroundAssetIntakeOverlayOptions = [
  'dark',
  'light',
  'gradient',
  'solid-panel',
] as const

export const backgroundAssetIntakeStorageOptions = [
  'hosted-static-asset',
  'admin-upload',
] as const

export function createEmptyBackgroundAssetIntakeFormState(): BackgroundAssetIntakeFormState {
  return {
    allowedOutputLooks: ['full'],
    credit: '',
    license: '',
    minContrastRatio: '',
    recommendedOverlay: 'dark',
    recommendedOverlayOpacity: '',
    reviewNote: '',
    sourceLabel: '',
    sourceUrl: '',
    src: '',
    storage: 'hosted-static-asset',
    tags: '',
    title: '',
  }
}

export function isBackgroundAssetIntakeFormReady(
  form: BackgroundAssetIntakeFormState,
): boolean {
  return (
    Boolean(form.title.trim()) &&
    Boolean(form.src.trim()) &&
    Boolean(form.sourceLabel.trim()) &&
    Boolean(form.license.trim()) &&
    form.allowedOutputLooks.length > 0
  )
}

export function createBackgroundAssetRecordFromIntakeForm(input: {
  actorUserId: string
  form: BackgroundAssetIntakeFormState
  nowIso: string
}): CloudBackgroundAssetRecord {
  if (!isBackgroundAssetIntakeFormReady(input.form)) {
    throw new Error('Background asset metadata is incomplete.')
  }

  return {
    id: createBackgroundAssetIntakeId(input.form.title, input.nowIso),
    title: input.form.title.trim(),
    kind: 'image',
    storage: input.form.storage,
    src: input.form.src.trim(),
    tags: parseBackgroundAssetTags(input.form.tags),
    source: {
      label: input.form.sourceLabel.trim(),
      license: input.form.license.trim(),
      ...(input.form.sourceUrl.trim() ? { url: input.form.sourceUrl.trim() } : {}),
      ...(input.form.credit.trim() ? { credit: input.form.credit.trim() } : {}),
    },
    recommendedOverlay: input.form.recommendedOverlay,
    moderationState: 'review_pending',
    allowedOutputLooks: input.form.allowedOutputLooks,
    createdAt: input.nowIso,
    updatedAt: input.nowIso,
    createdByUserId: input.actorUserId,
    ...(input.form.reviewNote.trim() ? { reviewNote: input.form.reviewNote.trim() } : {}),
    ...readabilityGuidanceToRecord(input.form),
  }
}

export function createBackgroundAssetIntakeAuditEvent(input: {
  actorUserId: string
  asset: CloudBackgroundAssetRecord
  nowIso: string
  reason?: string
}) {
  return createAuditEvent({
    actorUserId: input.actorUserId,
    kind: 'admin_data_edited',
    target: {
      type: 'admin_record',
      id: input.asset.id,
    },
    reason:
      input.reason?.trim() || 'Submitted background asset metadata for review.',
    after: {
      recordType: 'background_asset',
      id: input.asset.id,
      title: input.asset.title,
      moderationState: input.asset.moderationState,
      storage: input.asset.storage,
      source: input.asset.source,
    },
    createdAt: input.nowIso,
  })
}

function readabilityGuidanceToRecord(
  form: BackgroundAssetIntakeFormState,
): Pick<CloudBackgroundAssetRecord, 'readability'> | Record<string, never> {
  const readability = buildReadabilityGuidance(form)

  return readability ? { readability } : {}
}

function buildReadabilityGuidance(
  form: BackgroundAssetIntakeFormState,
): CloudBackgroundAssetRecord['readability'] | undefined {
  const minContrastRatio = parseOptionalNumber(form.minContrastRatio)
  const recommendedOverlayOpacity = parseOptionalNumber(form.recommendedOverlayOpacity)

  if (minContrastRatio === undefined && recommendedOverlayOpacity === undefined) {
    return undefined
  }

  return {
    ...(minContrastRatio !== undefined ? { minContrastRatio } : {}),
    ...(recommendedOverlayOpacity !== undefined ? { recommendedOverlayOpacity } : {}),
  }
}

function parseOptionalNumber(value: string): number | undefined {
  if (!value.trim()) {
    return undefined
  }

  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : undefined
}

function parseBackgroundAssetTags(value: string): readonly ContentTag[] {
  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((label) => ({
      id: `background-tag:${getBackgroundAssetSlug(label)}`,
      label,
      category: 'topic',
    }))
}

function createBackgroundAssetIntakeId(title: string, nowIso: string): string {
  const timestamp = nowIso.replace(/\D/g, '').slice(0, 14)

  return `background:uploaded:${getBackgroundAssetSlug(title)}:${timestamp}`
}

function getBackgroundAssetSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'asset'
  )
}
