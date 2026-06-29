import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import {
  activateManualCountdownTimer,
  createManualCountdownTimerSpec,
  createPresentationTextDocument,
  createTextSegment,
  type BackgroundAsset,
  type ContentItem,
} from '@wilayah/domain'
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
    expect(html).toContain('pb-10')
    expect(html).toContain('absolute inset-x-6 bottom-3')
    expect(html).not.toContain('Ali Quli Qara')
  })

  it('renders presentation text annotations as safe inline spans', () => {
    const presentationText = createPresentationTextDocument({
      plainText: 'Please move forward.',
      spans: [
        {
          id: 'span:highlight',
          start: 7,
          end: 11,
          marks: ['bold', 'highlight'],
          highlightColor: '#ffe08a',
        },
        {
          id: 'span:underline',
          start: 12,
          end: 19,
          marks: ['underline'],
        },
      ],
    }).document
    const frame = buildPresentationFrame({
      content: {
        id: 'announcement:move-forward',
        kind: 'announcement',
        title: 'Move forward',
        segments: [
          createTextSegment({
            id: 'announcement:move-forward:primary',
            role: 'primary',
            text: 'Please move forward to make room.',
            language: 'en',
            ...(presentationText ? { presentationText } : {}),
          }),
        ],
        source: {
          sourceKind: 'manual',
          label: 'Manual local entry',
        },
        tags: [],
        moderationState: 'private',
        createdAt: '2026-06-28T00:00:00.000Z',
        updatedAt: '2026-06-28T00:00:00.000Z',
      },
      look: defaultOutputLooks['alert-banner'],
    })

    const html = renderToStaticMarkup(
      <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
    )

    expect(html).toContain('Please ')
    expect(html).toContain('data-presentation-text-run="true"')
    expect(html).toContain('data-presentation-text-marks="bold highlight"')
    expect(html).toContain('background-color:#ffe08a')
    expect(html).toContain('color:#101418')
    expect(html).toContain('data-presentation-text-marks="underline"')
    expect(html).not.toContain('to make room')
    expect(html).not.toContain('dangerouslySetInnerHTML')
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

  it('keeps lower-third output panels in a fixed overlay slot', () => {
    const lowerThirdHtml = renderToStaticMarkup(
      <OutputFrame
        frame={buildPresentationFrame({
          content,
          look: defaultOutputLooks['lower-third'],
        })}
        display={defaultPresenterDisplaySettings}
      />,
    )
    const lowerThirdLeftHtml = renderToStaticMarkup(
      <OutputFrame
        frame={buildPresentationFrame({
          content,
          look: defaultOutputLooks['lower-third-left'],
        })}
        display={defaultPresenterDisplaySettings}
      />,
    )

    expect(lowerThirdHtml).toContain('h-[28%]')
    expect(lowerThirdHtml).toContain('overflow-hidden')
    expect(lowerThirdHtml).not.toContain('min-h-[28%]')
    expect(lowerThirdLeftHtml).toContain('h-[28%]')
    expect(lowerThirdLeftHtml).toContain('overflow-hidden')
    expect(lowerThirdLeftHtml).not.toContain('min-h-[28%]')
  })

  it('renders an output overlay above the frame content', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        overlay={<div data-testid="output-overlay">Join AB7KM9</div>}
      />,
    )

    expect(html).toContain('data-testid="output-overlay"')
    expect(html).toContain('Join AB7KM9')
    expect(html).toContain('absolute inset-0 z-20')
  })

  it('can render an output overlay inside the content panel', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        overlay={<div data-testid="panel-overlay">Join AB7KM9</div>}
        overlayPlacement="panel"
      />,
    )

    expect(html).toContain('data-testid="panel-overlay"')
    expect(html).not.toContain('pointer-events-none absolute inset-0 z-20')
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

  it('uses a selected approved background asset over the resolved template image', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })
    const backgroundAsset: BackgroundAsset = {
      id: 'background:uploaded:ashura-dome',
      title: 'Ashura Dome',
      kind: 'image',
      storage: 'admin-upload',
      src: '/background-assets/ashura-dome/desktop.webp',
      tags: [],
      source: {
        label: 'Local photographer',
        license: 'Used with permission',
      },
      recommendedOverlay: 'gradient',
      moderationState: 'approved_public',
      readability: {
        recommendedOverlayOpacity: 0.54,
      },
    }

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        backgroundAsset={backgroundAsset}
        template={template}
      />,
    )

    expect(html).toContain('/background-assets/ashura-dome/desktop.webp')
    expect(html).toContain('rgba(0,0,0,0.54)')
    expect(html).not.toContain('/backgrounds/examples/quran-geometric.svg')
  })

  it('uses an output background color over template and image backgrounds', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })
    const template = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
    })
    const backgroundAsset: BackgroundAsset = {
      id: 'background:uploaded:ashura-dome',
      title: 'Ashura Dome',
      kind: 'image',
      storage: 'admin-upload',
      src: '/background-assets/ashura-dome/desktop.webp',
      tags: [],
      source: {
        label: 'Local photographer',
        license: 'Used with permission',
      },
      recommendedOverlay: 'gradient',
      moderationState: 'approved_public',
    }

    const html = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={{
          ...defaultPresenterDisplaySettings,
          outputBackgroundColor: '#00ff00',
        }}
        backgroundAsset={backgroundAsset}
        busyBackground
        template={template}
      />,
    )

    expect(html).toContain('background-color:#00ff00')
    expect(html).not.toContain('/background-assets/ashura-dome/desktop.webp')
    expect(html).not.toContain('/backgrounds/examples/quran-geometric.svg')
    expect(html).not.toContain('rounded-t-full')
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
      expect(html).toContain(`data-language-layer-gap-size="${languageLayerGap}"`)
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

  it('renders active manual countdown timers and clamps zero to Starting Soon', () => {
    const announcement: ContentItem = {
      id: 'announcement:maghrib-timer',
      kind: 'announcement',
      title: 'Maghrib timer',
      segments: [],
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-26T17:59:00.000Z',
      updatedAt: '2026-06-26T17:59:00.000Z',
      announcementTimer: activateManualCountdownTimer(
        createManualCountdownTimerSpec({
          label: 'Maghrib in:',
          durationSeconds: 31 * 60,
          language: 'en',
          supportingText: 'Please prepare for salah.',
        }),
        {
          startedAt: '2026-06-26T18:00:00.000Z',
          endsAt: '2026-06-26T18:31:00.000Z',
        },
      ),
    }
    const frame = buildPresentationFrame({
      content: announcement,
      look: defaultOutputLooks['alert-banner'],
    })

    const runningHtml = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        now={new Date('2026-06-26T18:00:00.000Z')}
      />,
    )
    const completeHtml = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        now={new Date('2026-06-26T18:31:00.000Z')}
      />,
    )

    expect(runningHtml).toContain('Maghrib in:')
    expect(runningHtml).toContain('31:00')
    expect(runningHtml).toContain('Please prepare for salah.')
    expect(runningHtml).toContain('data-countdown-display="true"')
    expect(completeHtml).toContain('Starting Soon')
  })

  it('keeps full output and lower-third output regions fixed', () => {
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
    expect(lowerThirdHtml).toContain('grid h-[28%] w-full')
    expect(lowerThirdHtml).not.toContain('grid min-h-[28%]')
  })

  it('can opt into mobile scaled scrolling without changing the default renderer', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })

    const defaultHtml = renderToStaticMarkup(
      <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
    )
    const mobileHtml = renderToStaticMarkup(
      <OutputFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        mobileOutputMode="scaled-scroll"
      />,
    )

    expect(defaultHtml).not.toContain('data-mobile-output-mode')
    expect(defaultHtml).not.toContain('--presenter-output-font-scale')
    expect(mobileHtml).toContain('data-mobile-output-mode="scaled-scroll"')
    expect(mobileHtml).toContain('max-lg:[--presenter-output-font-scale:0.72]')
    expect(mobileHtml).toContain('max-lg:overflow-visible')
    expect(mobileHtml).toContain(
      'font-size:calc(72px * var(--presenter-output-font-scale, 1))',
    )
    expect(mobileHtml).toContain('max-lg:static')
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
    expect(previewHtml).toContain('data-output-preview-mode="exact"')
    expect(previewHtml).toContain('width:1920px')
    expect(previewHtml).toContain('height:1080px')
    expect(previewHtml).toContain('left:0px')
    expect(previewHtml).toContain('top:0px')
    expect(previewHtml).toContain('h-[1080px] min-h-0 w-[1920px]')
    expect(previewHtml).not.toContain('--output-preview-scale')
    expect(outputHtml).toContain('min-h-[320px]')
    expect(outputHtml).not.toContain('--output-preview-scale')
  })

  it('can crop operator preview around the active readable area', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    const previewHtml = renderToStaticMarkup(
      <OutputPreviewFrame
        frame={frame}
        display={defaultPresenterDisplaySettings}
        mode="readable"
      />,
    )

    expect(previewHtml).toContain('data-output-preview-canvas="scaled"')
    expect(previewHtml).toContain('data-output-preview-mode="readable"')
    expect(previewHtml).toContain('transform:scale(1.78)')
    expect(previewHtml).toContain('left:-748.8px')
    expect(previewHtml).toContain('top:-815.616px')
    expect(previewHtml).toContain('data-layout="lower-third"')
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

  it('uses text amount as the primary target-region fit control', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const airierFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      textFillPercent: 60,
    })
    const largerFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      textFillPercent: 100,
    })

    expect(largerFit.translation).toBeGreaterThan(airierFit.translation)
    expect(largerFit.source).toBeGreaterThan(airierFit.source)
  })

  it('uses source balance as a soft source versus translation preference', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const arabicFocusedFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      sourceTextSharePercent: 65,
    })
    const translationFocusedFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      sourceTextSharePercent: 25,
    })

    expect(arabicFocusedFit.source).toBeGreaterThan(translationFocusedFit.source)
    expect(translationFocusedFit.translation).toBeGreaterThan(
      arabicFocusedFit.translation,
    )
  })

  it('keeps Arabic at manual size when Arabic auto fit is disabled', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const textFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      autoResizeArabic: false,
      sourceTextSharePercent: 65,
      textFillPercent: 100,
    })

    expect(textFit.source).toBe(1)
    expect(textFit.translation).not.toBe(1)
  })

  it('keeps English at manual size when English auto fit is disabled', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const textFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      autoResizeTranslation: false,
      sourceTextSharePercent: 65,
      textFillPercent: 100,
    })

    expect(textFit.translation).toBe(1)
    expect(textFit.source).not.toBe(1)
  })

  it('keeps announcement text at manual size when English auto fit is disabled', () => {
    const announcement: ContentItem = {
      id: 'announcement:manual-english-fit',
      kind: 'announcement',
      title: 'Manual English fit',
      segments: [
        createTextSegment({
          id: 'announcement:manual-english-fit:primary',
          role: 'primary',
          text: 'Please move your car after the program.',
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
    const autoFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      textFillPercent: 100,
    })
    const manualEnglishFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      autoResizeTranslation: false,
      textFillPercent: 100,
    })

    expect(autoFit.announcement).not.toBe(1)
    expect(manualEnglishFit.announcement).toBe(1)
  })

  it('ignores the balance preference when only one language group is visible', () => {
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })
    const arabicPreferenceFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      showArabic: false,
      sourceTextSharePercent: 80,
    })
    const translationPreferenceFit = getBoundedTextFit(frame, {
      ...defaultPresenterDisplaySettings,
      showArabic: false,
      sourceTextSharePercent: 20,
    })

    expect(arabicPreferenceFit.translation).toBe(translationPreferenceFit.translation)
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
              text: Array.from({ length: 100 }, () => segment.text).join(' '),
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

    const textFit = getBoundedTextFit(frame, display)
    const renderedTranslationFontSize = Math.max(
      display.minimumAutoResizeFontSize,
      Math.round(display.translationFontSize * textFit.translation),
    )

    expect(textFit.translation).toBeGreaterThanOrEqual(10 / display.translationFontSize)
    expect(
      renderToStaticMarkup(<OutputFrame frame={frame} display={display} />),
    ).toContain(`font-size:${renderedTranslationFontSize}px`)
  })

  it('keeps huge dual-language content finite across every output look', () => {
    const arabicText =
      content.segments.find((segment) => segment.language === 'ar')?.text ?? ''
    const translationText =
      content.segments.find((segment) => segment.role === 'translation')?.text ?? ''
    const hugeContent: ContentItem = {
      ...content,
      id: 'quran:huge-dual-language',
      title: 'Huge dual-language verse',
      segments: [
        createTextSegment({
          id: 'quran:huge-dual-language:arabic',
          role: 'primary',
          text: Array.from({ length: 30 }, () => arabicText).join(' '),
          language: 'ar',
        }),
        createTextSegment({
          id: 'quran:huge-dual-language:translation',
          role: 'translation',
          text: Array.from({ length: 30 }, () => translationText).join(' '),
          language: 'en',
        }),
      ],
    }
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
        content: hugeContent,
        look: defaultOutputLooks[look],
      })
      const textFit = getBoundedTextFit(frame, defaultPresenterDisplaySettings)
      const html = renderToStaticMarkup(
        <OutputFrame frame={frame} display={defaultPresenterDisplaySettings} />,
      )

      expect(Object.values(textFit).every((value) => Number.isFinite(value))).toBe(true)
      expect(textFit.source).toBeGreaterThan(0)
      expect(textFit.translation).toBeGreaterThan(0)
      expect(html).toContain(`data-layout="${look}"`)
      expect(html).not.toContain('NaN')
      expect(html).not.toContain('Infinity')
    }
  })
})
