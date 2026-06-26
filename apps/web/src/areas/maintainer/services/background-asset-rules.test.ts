import { describe, expect, it } from 'vitest'

import type { CloudBackgroundAssetRecord } from '@wilayah/data/browser'
import {
  applyBackgroundAssetRuleSuggestion,
  createBackgroundAssetRuleAuditEvent,
  createBackgroundAssetRuleRecordFromForm,
  createEmptyBackgroundAssetRuleFormState,
  filterApprovedBackgroundAssetsForRuleSearch,
  formatBackgroundAssetRuleTarget,
  getBackgroundAssetRuleSuggestionsForAsset,
  isBackgroundAssetRuleFormReady,
} from './background-asset-rules'

describe('background asset recommendation rules', () => {
  it('requires an asset, target metadata, and numeric priority', () => {
    const form = createEmptyBackgroundAssetRuleFormState()

    expect(isBackgroundAssetRuleFormReady(form)).toBe(false)

    expect(() =>
      createBackgroundAssetRuleRecordFromForm({
        form,
        nowIso: '2026-06-26T04:00:00.000Z',
      }),
    ).toThrow('Background recommendation rule metadata is incomplete.')

    expect(
      isBackgroundAssetRuleFormReady({
        ...form,
        assetId: 'background:uploaded:ashura-dome',
        priority: 'highest',
      }),
    ).toBe(false)
  })

  it('maps supported target metadata into stable rule records', () => {
    const rule = createBackgroundAssetRuleRecordFromForm({
      form: {
        ...createEmptyBackgroundAssetRuleFormState(),
        assetId: 'background:uploaded:ashura-dome',
        priority: '12',
        targetType: 'content_kind',
        targetValue: 'ziyarat',
      },
      nowIso: '2026-06-26T04:00:00.000Z',
    })

    expect(rule).toEqual({
      id: 'background-rule:kind:ziyarat:background-uploaded-ashura-dome',
      assetId: 'background:uploaded:ashura-dome',
      target: { type: 'content_kind', kind: 'ziyarat' },
      priority: 12,
      createdAt: '2026-06-26T04:00:00.000Z',
      updatedAt: '2026-06-26T04:00:00.000Z',
    })
    expect(formatBackgroundAssetRuleTarget(rule.target)).toBe('Content kind: Ziyarat')
  })

  it('preserves existing creation timestamps for deterministic rule upserts', () => {
    const form = {
      ...createEmptyBackgroundAssetRuleFormState(),
      assetId: 'background:uploaded:ashura-dome',
      priority: '15',
      targetType: 'content_kind',
      targetValue: 'ziyarat',
    } as const
    const existingRule = createBackgroundAssetRuleRecordFromForm({
      form,
      nowIso: '2026-06-26T04:00:00.000Z',
    })

    expect(
      createBackgroundAssetRuleRecordFromForm({
        existingRules: [existingRule],
        form,
        nowIso: '2026-06-26T04:30:00.000Z',
      }),
    ).toMatchObject({
      id: existingRule.id,
      priority: 15,
      createdAt: '2026-06-26T04:00:00.000Z',
      updatedAt: '2026-06-26T04:30:00.000Z',
    })
  })

  it('rejects unsupported enumerated target values', () => {
    expect(() =>
      createBackgroundAssetRuleRecordFromForm({
        form: {
          ...createEmptyBackgroundAssetRuleFormState(),
          assetId: 'background:uploaded:ashura-dome',
          targetType: 'output_look',
          targetValue: 'giant-wall',
        },
        nowIso: '2026-06-26T04:00:00.000Z',
      }),
    ).toThrow('Choose a supported output look.')
  })

  it('creates audited admin edit events for recommendation rules', () => {
    const rule = createBackgroundAssetRuleRecordFromForm({
      form: {
        ...createEmptyBackgroundAssetRuleFormState(),
        assetId: 'background:uploaded:ashura-dome',
        reason: 'Match Ashura programs with reviewed Karbala artwork.',
        targetType: 'work',
        targetValue: 'ziyarat:ashura',
      },
      nowIso: '2026-06-26T04:00:00.000Z',
    })

    expect(
      createBackgroundAssetRuleAuditEvent({
        actorUserId: 'admin_user',
        assetTitle: 'Ashura Dome',
        nowIso: '2026-06-26T04:00:01.000Z',
        reason: 'Match Ashura programs with reviewed Karbala artwork.',
        rule,
      }),
    ).toMatchObject({
      actorUserId: 'admin_user',
      kind: 'admin_data_edited',
      target: {
        type: 'admin_record',
        id: 'background-rule:work:ziyarat-ashura:background-uploaded-ashura-dome',
      },
      reason: 'Match Ashura programs with reviewed Karbala artwork.',
      after: {
        recordType: 'background_asset_rule',
        assetId: 'background:uploaded:ashura-dome',
        assetTitle: 'Ashura Dome',
        target: { type: 'work', workId: 'ziyarat:ashura' },
      },
      createdAt: '2026-06-26T04:00:01.000Z',
    })
  })

  it('searches only approved assets using title, source, and tag metadata', () => {
    expect(
      filterApprovedBackgroundAssetsForRuleSearch({
        assets: [
          createAsset({
            id: 'background:uploaded:ashura-dome',
            moderationState: 'approved_public',
            sourceLabel: 'Community media library',
            tags: [{ id: 'template-tag:karbala-ashura', label: 'Karbala Ashura' }],
            title: 'Ashura Dome',
          }),
          createAsset({
            id: 'background:uploaded:pending-quran',
            moderationState: 'review_pending',
            tags: [{ id: 'template-tag:quran', label: 'Quran' }],
            title: 'Quran Pattern',
          }),
        ],
        term: 'community ashura',
      }).map((asset) => asset.id),
    ).toEqual(['background:uploaded:ashura-dome'])
  })

  it('suggests high-confidence mappings from recognizable asset metadata', () => {
    const suggestions = getBackgroundAssetRuleSuggestionsForAsset(
      createAsset({
        tags: [{ id: 'template-tag:karbala-ashura', label: 'Karbala Ashura' }],
        title: 'Ashura Dome',
      }),
    )

    expect(suggestions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          confidence: 'high',
          label: 'Ziyarat Ashura',
          priority: '30',
          targetType: 'work',
          targetValue: 'ziyarat:ashura',
        }),
        expect.objectContaining({
          label: 'Karbala / Ashura',
          targetType: 'tag',
          targetValue: 'template-tag:karbala-ashura',
        }),
      ]),
    )
  })

  it('applies a suggested mapping to the rule form', () => {
    const form = {
      ...createEmptyBackgroundAssetRuleFormState(),
      assetId: 'background:uploaded:ashura-dome',
    }
    const suggestion = getBackgroundAssetRuleSuggestionsForAsset(
      createAsset({
        title: 'Ashura Dome',
      }),
    )[0]

    expect(suggestion).toBeDefined()
    if (!suggestion) {
      throw new Error('Expected Ashura asset to produce a rule suggestion.')
    }

    expect(applyBackgroundAssetRuleSuggestion(form, suggestion)).toMatchObject({
      assetId: 'background:uploaded:ashura-dome',
      priority: '30',
      reason: 'Recommend Ashura Dome for Ziyarat Ashura programs.',
      targetType: 'work',
      targetValue: 'ziyarat:ashura',
    })
  })
})

function createAsset(
  input: {
    id?: string
    moderationState?: CloudBackgroundAssetRecord['moderationState']
    sourceLabel?: string
    tags?: readonly { id: string; label: string }[]
    title?: string
  } = {},
): CloudBackgroundAssetRecord {
  return {
    id: input.id ?? 'background:uploaded:ashura-dome',
    title: input.title ?? 'Ashura Dome',
    kind: 'artwork',
    storage: 'hosted-static-asset',
    src: 'https://assets.example.com/ashura-dome.jpg',
    tags:
      input.tags?.map((tag) => ({
        ...tag,
        category: 'topic',
      })) ?? [],
    source: {
      label: input.sourceLabel ?? 'Local photographer',
      license: 'Used with permission',
    },
    recommendedOverlay: 'dark',
    moderationState: input.moderationState ?? 'approved_public',
    createdAt: '2026-06-26T03:00:00.000Z',
    updatedAt: '2026-06-26T03:00:00.000Z',
  }
}
