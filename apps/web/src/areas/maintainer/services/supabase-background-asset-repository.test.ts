import { describe, expect, it } from 'vitest'

import {
  backgroundAssetRecordToUpsertRow,
  backgroundAssetRowToRecord,
  backgroundAssetRuleRowToRule,
  backgroundAssetRuleToUpsertRow,
} from './supabase-background-asset-repository'

describe('supabase background asset repository mappers', () => {
  it('maps approved background asset rows into domain records', () => {
    expect(
      backgroundAssetRowToRecord({
        id: 'background:uploaded:ashura-dome',
        title: 'Ashura Dome',
        kind: 'image',
        storage_kind: 'admin-upload',
        src: 'https://assets.example.com/ashura-dome.jpg',
        tags: [
          {
            id: 'template-tag:karbala-ashura',
            label: 'Karbala / Ashura',
            category: 'event',
          },
        ],
        source: {
          label: 'Local photographer',
          license: 'Used with permission',
        },
        recommended_overlay: 'dark',
        allowed_output_looks: ['full', 'lower-third'],
        moderation_state: 'approved_public',
        readability: {
          minContrastRatio: 4.5,
          recommendedOverlayOpacity: 0.72,
        },
        created_by_user_id: 'admin_1',
        reviewed_by_user_id: 'admin_2',
        review_note: '',
        created_at: '2026-06-25T20:00:00.000Z',
        updated_at: '2026-06-25T20:05:00.000Z',
      }),
    ).toMatchObject({
      id: 'background:uploaded:ashura-dome',
      storage: 'admin-upload',
      moderationState: 'approved_public',
      allowedOutputLooks: ['full', 'lower-third'],
      readability: {
        minContrastRatio: 4.5,
      },
      createdByUserId: 'admin_1',
      reviewedByUserId: 'admin_2',
    })
  })

  it('maps asset records into provider-agnostic upsert rows', () => {
    expect(
      backgroundAssetRecordToUpsertRow({
        id: 'background:uploaded:dua-soft',
        title: 'Dua Soft',
        kind: 'image',
        storage: 'admin-upload',
        src: 'https://assets.example.com/dua-soft.jpg',
        tags: [],
        source: {
          label: 'Local photographer',
          license: 'Used with permission',
        },
        recommendedOverlay: 'gradient',
        moderationState: 'review_pending',
        allowedOutputLooks: ['full'],
        readability: {
          preferredTextColor: '#fff7dc',
        },
        createdAt: '2026-06-25T20:00:00.000Z',
        updatedAt: '2026-06-25T20:00:00.000Z',
      }),
    ).toMatchObject({
      id: 'background:uploaded:dua-soft',
      storage_kind: 'admin-upload',
      src: 'https://assets.example.com/dua-soft.jpg',
      allowed_output_looks: ['full'],
      moderation_state: 'review_pending',
      readability: {
        preferredTextColor: '#fff7dc',
      },
    })
  })

  it('maps recommendation rules through JSON target rows', () => {
    expect(
      backgroundAssetRuleRowToRule({
        id: 'background-rule:work:ziyarat-ashura',
        asset_id: 'background:uploaded:ashura-dome',
        target: { type: 'work', workId: 'ziyarat:ashura' },
        priority: 10,
        created_at: '2026-06-25T20:00:00.000Z',
        updated_at: '2026-06-25T20:00:00.000Z',
      }),
    ).toMatchObject({
      assetId: 'background:uploaded:ashura-dome',
      target: { type: 'work', workId: 'ziyarat:ashura' },
      priority: 10,
    })

    expect(
      backgroundAssetRuleToUpsertRow({
        id: 'background-rule:tag:karbala-ashura',
        assetId: 'background:uploaded:ashura-dome',
        target: { type: 'tag', tagId: 'template-tag:karbala-ashura' },
        priority: 0,
        createdAt: '2026-06-25T20:00:00.000Z',
        updatedAt: '2026-06-25T20:00:00.000Z',
      }),
    ).toEqual({
      id: 'background-rule:tag:karbala-ashura',
      asset_id: 'background:uploaded:ashura-dome',
      target: { type: 'tag', tagId: 'template-tag:karbala-ashura' },
      priority: 0,
    })
  })
})
