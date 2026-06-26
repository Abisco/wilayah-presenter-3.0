import { describe, expect, it } from 'vitest'

import {
  createBackgroundAssetRuleAuditEvent,
  createBackgroundAssetRuleRecordFromForm,
  createEmptyBackgroundAssetRuleFormState,
  formatBackgroundAssetRuleTarget,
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
})
