import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import {
  activateManualCountdownTimer,
  createManualCountdownTimerSpec,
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
      'font-size:calc(81px * var(--presenter-output-font-scale, 1))',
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
