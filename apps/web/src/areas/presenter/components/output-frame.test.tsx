import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment, type ContentItem } from '@wilayah/domain'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'

import {
  OutputFrame,
  OutputPreviewFrame,
  getBoundedTextFit,
  getBoundedTextScale,
  getVisibleLines,
} from './index'
import {
  defaultPresenterDisplaySettings,
  resolvePresenterDisplayTemplate,
} from '../services'

const content = quranVerseToContentItem(quranFixtureVerses[1]!, {
  now: '2026-06-20T00:00:00.000Z',
})

describe('OutputFrame', () => {
  it('renders lower-third Quran output from a prepared frame', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        busyBackground
      />,
    )

    expect(html).toContain('data-layout="lower-third"')
    expect(html).toContain('وَقُل رَّبِّ')
    expect(html).toContain('(٨٠)')
    expect(html).toContain('worthy entrance')
    expect(html).toContain('(17:80)')
    expect(html).toContain('Al-Isra')
    expect(html).toContain('(17) The Night Journey')
    expect(html).toContain('data-output-work-footer="true"')
    expect(html).toContain('absolute inset-x-6 bottom-3')
    expect(html).not.toContain('Ali Quli Qara')
  })

  it('supports every Phase 1 output look without loading markup', () => {
    const looks = [
      'full',
      'presenter-left',
      'lower-third',
      'lower-third-left',
      'transparent-key',
      'alert-banner',
    ] as const

    for (const look of looks) {
      const frame = buildPresentationFrame({
        content,
        look: defaultOutputLooks[look],
      })
      const html = renderToStaticMarkup(
        <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
      )

      expect(html).toContain(`data-layout="${look}"`)
      expect(html.toLowerCase()).not.toContain('loading')
    }
  })

  it('applies resolved template backgrounds and layer colors', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        template={template}
      />,
    )

    expect(html).toContain('data-template-family="template-family:quran-calm"')
    expect(html).toContain('data-template-source="source_default"')
    expect(html).toContain('/backgrounds/examples/quran-geometric.svg')
    expect(html).toContain('color:#f6e7bc')
  })

  it('applies operator color overrides over resolved template colors', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })
    const display = {
      ...defaultPresenterDisplaySettings,
      panelBackgroundColor: '#223344',
      panelBackgroundOpacity: 42,
      arabicTextColor: '#fffbf0',
      translationTextColor: '#ffd166',
      metadataTextColor: '#bde0fe',
    }

    const html = renderToStaticMarkup(
      <OutputFrame frame={frame} display={display} template={template} />,
    )

    expect(html).toContain('background-color:rgba(34, 51, 68, 0.42)')
    expect(html).toContain('color:#fffbf0')
    expect(html).toContain('color:#ffd166')
    expect(html).toContain('color:#bde0fe')
  })

  it('applies template layer placement without changing the output look', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'full',
    })
    const cameraSafeTemplate = {
      ...template,
      variant: {
        ...template.variant,
        layerStyles: {
          ...template.variant.layerStyles,
          source: {
            ...template.variant.layerStyles.source,
            textAlign: 'center' as const,
          },
          translation: {
            ...template.variant.layerStyles.translation,
            textAlign: 'left' as const,
            placementZone: 'camera-safe-lower-right' as const,
          },
        },
      },
    }

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        template={cameraSafeTemplate}
      />,
    )

    expect(html).toContain('data-layout="full"')
    expect(html).toContain('data-layer-align="left"')
    expect(html).toContain('data-layer-placement="camera-safe-lower-right"')
    expect(html).toContain('justify-self:start')
    expect(html).toContain('max-width:68%')
    expect(html).toContain('text-align:left')
  })

  it('lets the readable text placement preset move translation without moving Arabic', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={{
          ...defaultPresenterDisplaySettings,
          textPlacementScope: 'translation',
          textPlacementZone: 'camera-safe-lower-right',
        }}
      />,
    )

    expect(html).toContain('وَقُل رَّبِّ')
    expect(html).toContain('worthy entrance')
    expect(html).toContain('data-layer-align="left"')
    expect(html).toContain('data-layer-placement="camera-safe-lower-right"')
    expect(html).toContain(
      'data-layer-align="auto" data-layer-placement="auto"><span>وَقُل',
    )
  })

  it('can apply display text placement to Arabic and translation together', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={{
          ...defaultPresenterDisplaySettings,
          textPlacementScope: 'both',
          textPlacementZone: 'camera-safe-lower-left',
        }}
      />,
    )

    expect(html).toContain('وَقُل رَّبِّ')
    expect(html).toContain('worthy entrance')
    expect(html).toContain(
      'data-layer-align="right" data-layer-placement="camera-safe-lower-left"><span>وَقُل',
    )
    expect(html).toContain(
      'data-layer-align="right" data-layer-placement="camera-safe-lower-left"><span>And say',
    )
  })

  it.each([
    ['small', 'clamp(-6px, -0.4vw, -3px)'],
    ['wide', 'clamp(12px, 1.6vw, 26px)'],
    ['very-wide', 'clamp(24px, 2.6vw, 44px)'],
  ] as const)(
    'adds %s language spacing between Arabic and the first readable line',
    (languageLayerGap, marginBlockStart) => {
      const frame = buildPresentationFrame({
        content,
        look: defaultOutputLooks.full,
      })
      const html = renderToStaticMarkup(
        <OutputFrame
          frame={frame}
          display={{
            ...defaultPresenterDisplaySettings,
            languageLayerGap,
          }}
        />,
      )

      expect(html).toContain(`data-language-layer-gap="${languageLayerGap}"`)
      expect(html).toContain(
        `data-language-layer-gap-size="${languageLayerGap}"`,
      )
      expect(html).toContain('data-language-layer-gap-target="readable"')
      expect(html).toContain(`margin-block-start:${marginBlockStart}`)
    },
  )

  it('does not add language spacing when only translation is visible', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={{
          ...defaultPresenterDisplaySettings,
          languageLayerGap: 'very-wide',
          showArabic: false,
        }}
      />,
    )

    expect(html).toContain('data-language-layer-gap="very-wide"')
    expect(html).not.toContain('data-language-layer-gap-target="readable"')
    expect(html).not.toContain('margin-block-start:')
  })

  it('passes resolved templates through the scaled preview renderer', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })

    const html = renderToStaticMarkup(
      <OutputPreviewFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        template={template}
      />,
    )

    expect(html).toContain('data-output-preview-canvas="scaled"')
    expect(html).toContain('data-template-family="template-family:quran-calm"')
  })

  it('renders manual announcement text inside a stable alert banner', () => {
    const announcement: ContentItem = {
      id: 'announcement:parking',
      kind: 'announcement',
      title: 'Parking notice',
      segments: [
        createTextSegment({
          id: 'announcement:parking:primary',
          role: 'primary',
          text: 'Mercedes CWWX 995 towing now',
          language: 'en',
        }),
      ],
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-20T00:00:00.000Z',
      updatedAt: '2026-06-20T00:00:00.000Z',
    }
    const frame = buildPresentationFrame({
      content: announcement,
      look: defaultOutputLooks['alert-banner'],
    })

    const html = renderToStaticMarkup(
      <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
    )

    expect(html).toContain('data-layout="alert-banner"')
    expect(html).toContain('Mercedes CWWX 995 towing now')
    expect(html).toContain('grid min-h-[112px] w-full max-w-[1160px]')
  })

  it('keeps fixed layout regions for full and lower-third looks', () => {
    const fullFrame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const lowerThirdFrame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    const fullHtml = renderToStaticMarkup(
      <OutputFrame frame={fullFrame} display={defaultPresenterDisplaySettings} />,
    )
    const lowerThirdHtml = renderToStaticMarkup(
      <OutputFrame frame={lowerThirdFrame} display={defaultPresenterDisplaySettings} />,
    )

    expect(fullHtml).toContain('grid h-full w-full max-w-none')
    expect(lowerThirdHtml).toContain('h-[28%] min-h-[112px] w-full')
  })

  it('renders operator preview as a scaled fixed output canvas', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    const previewHtml = renderToStaticMarkup(
      <OutputPreviewFrame frame={frame} display={defaultPresenterDisplaySettings} />,
    )
    const outputHtml = renderToStaticMarkup(
      <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
    )

    expect(previewHtml).toContain('data-output-preview-canvas="scaled"')
    expect(previewHtml).toContain('width:1920px')
    expect(previewHtml).toContain('height:1080px')
    expect(previewHtml).toContain('h-[1080px] min-h-0 w-[1920px]')
    expect(previewHtml).not.toContain('--output-preview-scale')
    expect(outputHtml).toContain('min-h-[320px]')
    expect(outputHtml).not.toContain('--output-preview-scale')
  })

  it('filters Arabic and translation lines from display settings', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })

    expect(
      getVisibleLines(frame.blocks, {
        ...defaultPresenterDisplaySettings,
        showArabic: false,
      }).arabic,
    ).toHaveLength(0)
    expect(
      getVisibleLines(frame.blocks, {
        ...defaultPresenterDisplaySettings,
        showTranslation: false,
      }).translations,
    ).toHaveLength(0)
  })

  it('reduces text scale only when bounded auto-resize is enabled', () => {
    const longContent = {
      ...content,
      segments: content.segments.map((segment) =>
        segment.role === 'translation'
          ? {
              ...segment,
              text: `${segment.text} ${segment.text} ${segment.text} ${segment.text}`,
            }
          : segment,
      ),
    }
    const frame = buildPresentationFrame({
      content: longContent,
      look: defaultOutputLooks['lower-third'],
    })

    expect(getBoundedTextScale(frame, defaultPresenterDisplaySettings)).toBeLessThan(1)
    expect(
      getBoundedTextScale(frame, {
        ...defaultPresenterDisplaySettings,
        autoResize: false,
      }),
    ).toBe(1)
  })

  it('grows short full-screen text while respecting layout caps', () => {
    const shortContent: ContentItem = {
      ...content,
      id: 'quran:short',
      title: 'Short ayah',
      segments: [
        createTextSegment({
          id: 'quran:short:arabic',
          role: 'primary',
          text: 'يس',
          language: 'ar',
        }),
        createTextSegment({
          id: 'quran:short:translation',
          role: 'translation',
          text: 'Ya Seen.',
          language: 'en',
        }),
      ],
    }
    const frame = buildPresentationFrame({
      content: shortContent,
      look: defaultOutputLooks.full,
    })
    const textFit = getBoundedTextFit(frame, defaultPresenterDisplaySettings)
    const html = renderToStaticMarkup(
      <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
    )

    expect(textFit.source).toBeGreaterThan(1)
    expect(textFit.translation).toBeGreaterThan(1)
    expect(
      Math.round(defaultPresenterDisplaySettings.arabicFontSize * textFit.source),
    ).toBeLessThanOrEqual(88)
    expect(
      Math.round(
        defaultPresenterDisplaySettings.translationFontSize * textFit.translation,
      ),
    ).toBeLessThanOrEqual(96)
    expect(html).toContain('font-size:81px')
    expect(html).toContain('font-size:53px')
  })

  it('gives single-language full-screen output more room than dual-language output', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const dualLanguageFit = getBoundedTextFit(frame, defaultPresenterDisplaySettings)
    const translationOnlyFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      showArabic: false,
    })

    expect(translationOnlyFit.translation).toBeGreaterThan(dualLanguageFit.translation)
  })

  it('keeps lower-third text from growing even when content is short', () => {
    const shortContent: ContentItem = {
      ...content,
      id: 'quran:short-lower-third',
      title: 'Short lower third',
      segments: [
        createTextSegment({
          id: 'quran:short-lower-third:translation',
          role: 'translation',
          text: 'Peace.',
          language: 'en',
        }),
      ],
    }
    const frame = buildPresentationFrame({
      content: shortContent,
      look: defaultOutputLooks['lower-third'],
    })
    const textFit = getBoundedTextFit(frame, defaultPresenterDisplaySettings)

    expect(textFit.translation).toBe(1)
  })

  it('honors the configured minimum font size for very long output', () => {
    const veryLongContent = {
      ...content,
      segments: content.segments.map((segment) =>
        segment.role === 'translation'
          ? {
              ...segment,
              text: Array.from({ length: 24 }, () => segment.text).join(' '),
            }
          : segment,
      ),
    }
    const frame = buildPresentationFrame({
      content: veryLongContent,
      look: defaultOutputLooks['lower-third'],
    })
    const display = {
      ...defaultPresenterDisplaySettings,
      minimumAutoResizeFontSize: 10,
    }

    expect(getBoundedTextScale(frame, display)).toBeCloseTo(
      10 / display.translationFontSize,
    )
    expect(
      renderToStaticMarkup(<OutputFrame frame={frame} display={display} />),
    ).toContain('font-size:10px')
  })
})
