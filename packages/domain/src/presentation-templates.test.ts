import { describe, expect, it } from 'vitest'

import {
  builtInBackgroundAssets,
  builtInDisplayTemplateCatalog,
  builtInTemplateTags,
  filterBackgroundAssetsByTags,
  filterDisplayTemplateFamiliesByTags,
  resolveDisplayTemplate,
} from './index'
import type { DisplayTemplateCatalog } from './index'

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
})
