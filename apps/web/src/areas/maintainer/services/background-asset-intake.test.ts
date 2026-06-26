import { describe, expect, it } from 'vitest'

import {
  createBackgroundAssetIntakeAuditEvent,
  createBackgroundAssetRecordFromIntakeForm,
  createEmptyBackgroundAssetIntakeFormState,
  isBackgroundAssetIntakeFormReady,
} from './background-asset-intake'

describe('background asset intake', () => {
  it('requires source and review metadata before creating an asset', () => {
    const form = createEmptyBackgroundAssetIntakeFormState()

    expect(isBackgroundAssetIntakeFormReady(form)).toBe(false)

    expect(() =>
      createBackgroundAssetRecordFromIntakeForm({
        actorUserId: 'admin_user',
        form,
        nowIso: '2026-06-26T03:00:00.000Z',
      }),
    ).toThrow('Background asset metadata is incomplete.')
  })

  it('maps form metadata into a review-pending background asset record', () => {
    const form = {
      ...createEmptyBackgroundAssetIntakeFormState(),
      allowedOutputLooks: ['full', 'lower-third'],
      credit: 'Photo by Local Volunteer',
      license: 'Used with permission',
      minContrastRatio: '4.5',
      recommendedOverlay: 'gradient',
      recommendedOverlayOpacity: '0.72',
      reviewNote: 'Check lower-third readability before approval.',
      sourceLabel: 'Community media library',
      sourceUrl: 'https://assets.example.com/source',
      src: 'https://assets.example.com/majlis-pattern.jpg',
      tags: 'Majlis, Calm',
      title: 'Majlis Pattern',
    } as const

    expect(isBackgroundAssetIntakeFormReady(form)).toBe(true)
    expect(
      createBackgroundAssetRecordFromIntakeForm({
        actorUserId: 'admin_user',
        form,
        nowIso: '2026-06-26T03:00:00.000Z',
      }),
    ).toEqual({
      id: 'background:uploaded:majlis-pattern:20260626030000',
      title: 'Majlis Pattern',
      kind: 'image',
      storage: 'hosted-static-asset',
      src: 'https://assets.example.com/majlis-pattern.jpg',
      tags: [
        { id: 'background-tag:majlis', label: 'Majlis', category: 'topic' },
        { id: 'background-tag:calm', label: 'Calm', category: 'topic' },
      ],
      source: {
        label: 'Community media library',
        license: 'Used with permission',
        url: 'https://assets.example.com/source',
        credit: 'Photo by Local Volunteer',
      },
      recommendedOverlay: 'gradient',
      moderationState: 'review_pending',
      allowedOutputLooks: ['full', 'lower-third'],
      readability: {
        minContrastRatio: 4.5,
        recommendedOverlayOpacity: 0.72,
      },
      createdAt: '2026-06-26T03:00:00.000Z',
      updatedAt: '2026-06-26T03:00:00.000Z',
      createdByUserId: 'admin_user',
      reviewNote: 'Check lower-third readability before approval.',
    })
  })

  it('creates a reasoned admin audit event for the asset intake row', () => {
    const asset = createBackgroundAssetRecordFromIntakeForm({
      actorUserId: 'admin_user',
      form: {
        ...createEmptyBackgroundAssetIntakeFormState(),
        license: 'Used with permission',
        sourceLabel: 'Community media library',
        src: 'https://assets.example.com/majlis-pattern.jpg',
        title: 'Majlis Pattern',
      },
      nowIso: '2026-06-26T03:00:00.000Z',
    })

    expect(
      createBackgroundAssetIntakeAuditEvent({
        actorUserId: 'admin_user',
        asset,
        nowIso: '2026-06-26T03:00:01.000Z',
      }),
    ).toMatchObject({
      actorUserId: 'admin_user',
      kind: 'admin_data_edited',
      target: {
        type: 'admin_record',
        id: 'background:uploaded:majlis-pattern:20260626030000',
      },
      reason: 'Submitted background asset metadata for review.',
      after: {
        recordType: 'background_asset',
        id: 'background:uploaded:majlis-pattern:20260626030000',
        moderationState: 'review_pending',
      },
      createdAt: '2026-06-26T03:00:01.000Z',
    })
  })
})
