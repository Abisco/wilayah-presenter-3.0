import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import type { BackgroundAsset, BackgroundAssetCatalog } from '@wilayah/domain'

import {
  getPresenterBackgroundAssetOptions,
  getSelectedPresenterBackgroundAsset,
} from './presenter-background-assets'

const baseAsset: BackgroundAsset = {
  id: 'background:uploaded:base',
  title: 'Base',
  kind: 'image',
  storage: 'admin-upload',
  src: '/background-assets/base/desktop.webp',
  tags: [],
  source: {
    label: 'Local photographer',
    license: 'Used with permission',
  },
  recommendedOverlay: 'dark',
  moderationState: 'approved_public',
}

describe('presenter background asset options', () => {
  it('ranks matching recommendations first and keeps non-matching assets after them', () => {
    const content = quranVerseToContentItem(quranFixtureVerses[0]!, {
      now: '2026-06-26T00:00:00.000Z',
    })
    const yasinContent = {
      ...content,
      id: 'quran:36:1',
      source: {
        ...content.source,
        referenceLabel: '36:1',
        sourceId: 'quran:36:1:qarai',
        workLabel: 'Yasin',
      },
    }
    const catalog: BackgroundAssetCatalog = {
      assets: [
        {
          ...baseAsset,
          id: 'background:uploaded:global',
          title: 'Global Pattern',
          src: '/background-assets/global/desktop.webp',
        },
        {
          ...baseAsset,
          id: 'background:uploaded:yasin',
          title: 'Yasin Night',
          src: '/background-assets/yasin/desktop.webp',
        },
        {
          ...baseAsset,
          id: 'background:uploaded:plain',
          title: 'Plain Majlis',
          src: '/background-assets/plain/desktop.webp',
        },
        {
          ...baseAsset,
          id: 'background:uploaded:full-only',
          title: 'Full Only',
          src: '/background-assets/full-only/desktop.webp',
          allowedOutputLooks: ['full'],
        },
        {
          ...baseAsset,
          id: 'background:uploaded:draft',
          title: 'Draft',
          src: '/background-assets/draft/desktop.webp',
          moderationState: 'review_pending',
        },
      ],
      recommendationRules: [
        {
          id: 'background-rule:global',
          assetId: 'background:uploaded:global',
          target: { type: 'global' },
          priority: 0,
        },
        {
          id: 'background-rule:yasin',
          assetId: 'background:uploaded:yasin',
          target: { type: 'work', workId: 'quran:36' },
          priority: 0,
        },
      ],
    }

    const options = getPresenterBackgroundAssetOptions({
      catalog,
      content: yasinContent,
      outputLook: 'lower-third',
    })

    expect(options.map((option) => option.asset.id)).toEqual([
      'background:uploaded:yasin',
      'background:uploaded:global',
      'background:uploaded:plain',
    ])
    expect(options[0]?.recommendation?.source).toBe('work')
    expect(options[1]?.recommendation?.source).toBe('global')
    expect(options[2]?.recommendation).toBeNull()
  })

  it('only resolves selected assets that remain approved', () => {
    const catalog: BackgroundAssetCatalog = {
      assets: [
        {
          ...baseAsset,
          id: 'background:uploaded:approved',
          src: '/background-assets/approved/desktop.webp',
        },
        {
          ...baseAsset,
          id: 'background:uploaded:pending',
          src: '/background-assets/pending/desktop.webp',
          moderationState: 'review_pending',
        },
      ],
      recommendationRules: [],
    }

    expect(
      getSelectedPresenterBackgroundAsset({
        assetId: 'background:uploaded:approved',
        catalog,
        outputLook: 'lower-third',
      })?.src,
    ).toBe('/background-assets/approved/desktop.webp')
    expect(
      getSelectedPresenterBackgroundAsset({
        assetId: 'background:uploaded:pending',
        catalog,
        outputLook: 'lower-third',
      }),
    ).toBeNull()
  })

  it('does not resolve selected assets for layouts they do not allow', () => {
    const catalog: BackgroundAssetCatalog = {
      assets: [
        {
          ...baseAsset,
          id: 'background:uploaded:full-only',
          src: '/background-assets/full-only/desktop.webp',
          allowedOutputLooks: ['full'],
        },
      ],
      recommendationRules: [],
    }

    expect(
      getSelectedPresenterBackgroundAsset({
        assetId: 'background:uploaded:full-only',
        catalog,
        outputLook: 'lower-third',
      }),
    ).toBeNull()
  })
})
