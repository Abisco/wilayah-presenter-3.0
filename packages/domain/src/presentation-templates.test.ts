import { describe, expect, it } from 'vitest'

import {
  builtInBackgroundAssetCatalog,
  builtInBackgroundAssets,
  builtInDisplayTemplateCatalog,
  builtInTemplateTags,
  filterBackgroundAssetsByTags,
  filterDisplayTemplateFamiliesByTags,
  recommendBackgroundAssets,
  resolveDisplayTemplate,
} from './index'
import type { BackgroundAssetCatalog, DisplayTemplateCatalog } from './index'

describe('presentation templates', () => {
  it('resolves work-specific defaults before general Quran defaults', () => {
    const resolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        workId: 'quran:36',
        outputLook: 'lower-third',
      },
    })

    expect(resolved.source).toBe('work_default')
    expect(resolved.family.id).toBe('template-family:yasin-night')
    expect(resolved.variant.outputLook).toBe('lower-third')
  })

  it('resolves Ziyarat Ashura as its own work default', () => {
    const resolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'ziyarat',
        sourceKind: 'duas_org',
        workId: 'ziyarat:ashura',
        outputLook: 'full',
      },
    })

    expect(resolved.source).toBe('work_default')
    expect(resolved.family.id).toBe('template-family:ziyarat-ashura-karbala')
  })

  it('uses source and content-kind defaults when no work default exists', () => {
    const quranResolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        workId: 'quran:2',
        outputLook: 'full',
      },
    })
    const announcementResolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'announcement',
        sourceKind: 'manual',
        outputLook: 'alert-banner',
      },
    })

    expect(quranResolved.source).toBe('source_default')
    expect(quranResolved.family.id).toBe('template-family:quran-calm')
    expect(announcementResolved.source).toBe('content_kind_default')
    expect(announcementResolved.family.id).toBe('template-family:announcement-alert')
  })

  it('lets explicit operator choices beat built-in defaults', () => {
    const resolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        workId: 'quran:36',
        outputLook: 'lower-third-left',
        sessionOverride: { familyId: 'template-family:neutral-readable' },
      },
    })

    expect(resolved.source).toBe('session_override')
    expect(resolved.family.id).toBe('template-family:neutral-readable')
    expect(resolved.variant.outputLook).toBe('lower-third-left')
  })

  it('chooses a safe variant when a stored variant belongs to another layout', () => {
    const resolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        outputLook: 'lower-third',
        sessionOverride: {
          familyId: 'template-family:quran-calm',
          variantId: 'template-family:quran-calm:full',
        },
      },
    })

    expect(resolved.source).toBe('session_override')
    expect(resolved.variant.id).toBe('template-family:quran-calm:lower-third')
  })

  it('falls through invalid or unsafe selections to the next safe default', () => {
    const catalog: DisplayTemplateCatalog = {
      families: [
        {
          id: 'template-family:full-only',
          title: 'Full Only',
          appliesTo: [{ type: 'global' }],
          tags: [],
          variants: [
            {
              id: 'template-family:full-only:full',
              familyId: 'template-family:full-only',
              outputLook: 'full',
              textFitMode: 'bounded-autofit',
              safeArea: 'broadcast',
              citationMode: 'compact',
              layerStyles: {},
            },
          ],
        },
        ...builtInDisplayTemplateCatalog.families,
      ],
      defaultRules: builtInDisplayTemplateCatalog.defaultRules,
    }

    const resolved = resolveDisplayTemplate({
      catalog,
      context: {
        contentKind: 'announcement',
        sourceKind: 'manual',
        outputLook: 'lower-third',
        sessionOverride: { familyId: 'template-family:missing' },
        playlistOverride: { familyId: 'template-family:full-only' },
      },
    })

    expect(resolved.source).toBe('content_kind_default')
    expect(resolved.family.id).toBe('template-family:announcement-alert')
    expect(resolved.variant.outputLook).toBe('lower-third')
  })

  it('keeps tags as discovery metadata without changing default resolution', () => {
    const tagId = builtInTemplateTags.karbalaAshura.id
    const families = filterDisplayTemplateFamiliesByTags({
      families: builtInDisplayTemplateCatalog.families,
      tagIds: [tagId],
    })
    const assets = filterBackgroundAssetsByTags({
      assets: builtInBackgroundAssets,
      tagIds: [tagId],
    })
    const resolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        outputLook: 'full',
      },
    })

    expect(families.map((family) => family.id)).toContain(
      'template-family:ziyarat-ashura-karbala',
    )
    expect(assets.map((asset) => asset.id)).toContain('background:example:ashura-dome')
    expect(resolved.family.id).toBe('template-family:quran-calm')
  })

  it('keeps operator-facing purpose labels separate from discovery tags', () => {
    const quranFamily = builtInDisplayTemplateCatalog.families.find(
      (family) => family.id === 'template-family:quran-calm',
    )
    const ashuraFamily = builtInDisplayTemplateCatalog.families.find(
      (family) => family.id === 'template-family:ziyarat-ashura-karbala',
    )

    expect(quranFamily?.purposeLabel).toBe('Use for: Quran verses')
    expect(ashuraFamily?.purposeLabel).toBe('Default for: Ziyarat Ashura')
  })

  it('uses theme palettes for visible text-layer styles', () => {
    const quranResolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        outputLook: 'lower-third',
      },
    })
    const ashuraResolved = resolveDisplayTemplate({
      catalog: builtInDisplayTemplateCatalog,
      context: {
        contentKind: 'ziyarat',
        sourceKind: 'duas_org',
        workId: 'ziyarat:ashura',
        outputLook: 'lower-third',
      },
    })

    expect(quranResolved.variant.layerStyles.translation?.color).toBe('#f6e7bc')
    expect(ashuraResolved.variant.layerStyles.translation?.color).toBe('#f7ddb0')
    expect(ashuraResolved.variant.layerStyles.instruction?.backgroundColor).toBe(
      'rgba(179, 58, 45, 0.14)',
    )
  })

  it('allows text layers to carry alignment and camera-safe placement intent', () => {
    const catalog: DisplayTemplateCatalog = {
      families: [
        {
          id: 'template-family:camera-safe',
          title: 'Camera Safe',
          appliesTo: [{ type: 'global' }],
          tags: [],
          variants: [
            {
              id: 'template-family:camera-safe:full',
              familyId: 'template-family:camera-safe',
              outputLook: 'full',
              textFitMode: 'bounded-autofit',
              safeArea: 'broadcast',
              citationMode: 'compact',
              layerStyles: {
                source: { textAlign: 'center' },
                translation: {
                  textAlign: 'left',
                  placementZone: 'camera-safe-lower-right',
                },
              },
            },
          ],
        },
      ],
      defaultRules: [
        {
          id: 'default-template:global',
          target: { type: 'global' },
          selection: { familyId: 'template-family:camera-safe' },
        },
      ],
    }

    const resolved = resolveDisplayTemplate({
      catalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        outputLook: 'full',
      },
    })

    expect(resolved.variant.layerStyles.source?.textAlign).toBe('center')
    expect(resolved.variant.layerStyles.translation).toMatchObject({
      textAlign: 'left',
      placementZone: 'camera-safe-lower-right',
    })
  })

  it('tracks local example assets with source metadata for later hosting swaps', () => {
    const asset = builtInBackgroundAssets.find(
      (candidate) => candidate.id === 'background:example:yasin-night',
    )

    expect(asset).toMatchObject({
      storage: 'local-example',
      src: '/backgrounds/examples/yasin-night.svg',
      source: {
        label: 'Generated placeholder asset',
      },
    })
  })

  it('recommends work-specific backgrounds before general Quran assets', () => {
    const recommendations = recommendBackgroundAssets({
      catalog: builtInBackgroundAssetCatalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        workId: 'quran:36',
        outputLook: 'full',
      },
    })

    expect(recommendations[0]).toMatchObject({
      asset: { id: 'background:example:yasin-night' },
      source: 'work',
    })
    expect(recommendations.map((item) => item.asset.id)).toContain(
      'background:example:quran-geometric',
    )
  })

  it('uses reviewed tag matches before generic content-kind defaults', () => {
    const recommendations = recommendBackgroundAssets({
      catalog: builtInBackgroundAssetCatalog,
      context: {
        contentKind: 'ziyarat',
        sourceKind: 'duas_org',
        outputLook: 'lower-third',
        tagIds: [builtInTemplateTags.karbalaAshura.id],
      },
    })

    expect(recommendations[0]).toMatchObject({
      asset: { id: 'background:example:ashura-dome' },
      source: 'tag',
    })
  })

  it('excludes non-public and output-incompatible background assets', () => {
    const catalog: BackgroundAssetCatalog = {
      assets: [
        ...builtInBackgroundAssets,
        {
          id: 'background:uploaded:draft',
          title: 'Draft Upload',
          kind: 'image',
          storage: 'admin-upload',
          src: 'https://assets.example.com/draft.jpg',
          tags: [builtInTemplateTags.quran],
          source: {
            label: 'Local photographer',
            license: 'Used with permission',
          },
          recommendedOverlay: 'dark',
          moderationState: 'review_pending',
        },
        {
          id: 'background:uploaded:full-only',
          title: 'Full Only Upload',
          kind: 'image',
          storage: 'admin-upload',
          src: 'https://assets.example.com/full-only.jpg',
          tags: [builtInTemplateTags.quran],
          source: {
            label: 'Local photographer',
            license: 'Used with permission',
          },
          recommendedOverlay: 'dark',
          moderationState: 'approved_public',
          allowedOutputLooks: ['full'],
        },
      ],
      recommendationRules: [
        ...builtInBackgroundAssetCatalog.recommendationRules,
        {
          id: 'background-rule:test:draft',
          target: { type: 'source_kind', sourceKind: 'quran' },
          assetId: 'background:uploaded:draft',
          priority: 100,
        },
        {
          id: 'background-rule:test:full-only',
          target: { type: 'source_kind', sourceKind: 'quran' },
          assetId: 'background:uploaded:full-only',
          priority: 90,
        },
      ],
    }

    const recommendations = recommendBackgroundAssets({
      catalog,
      context: {
        contentKind: 'quran_verse',
        sourceKind: 'quran',
        outputLook: 'lower-third',
      },
    })

    expect(recommendations.map((item) => item.asset.id)).not.toContain(
      'background:uploaded:draft',
    )
    expect(recommendations.map((item) => item.asset.id)).not.toContain(
      'background:uploaded:full-only',
    )
  })
})
