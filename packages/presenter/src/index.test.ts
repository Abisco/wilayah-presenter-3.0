import { describe, expect, it } from 'vitest'

import {
  activateManualCountdownTimer,
  createManualCountdownTimerSpec,
  createPresentationTextDocument,
  createTextSegment,
} from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  buildPresentationFrame,
  defaultOutputLooks,
  validateFrameForLiveOutput,
} from './index'

describe('presenter frame builder', () => {
  it('turns mixed language content into render blocks with a source citation', () => {
    const content: ContentItem = {
      id: 'content_1',
      kind: 'quran_verse',
      title: 'Al-Isra 17:80',
      segments: [
        createTextSegment({
          id: 'arabic',
          role: 'primary',
          text: 'وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ',
          language: 'ar',
        }),
        createTextSegment({
          id: 'translation',
          role: 'translation',
          text: 'And say, My Lord, admit me with a worthy entrance.',
          language: 'en',
        }),
      ],
      source: {
        sourceKind: 'quran',
        label: "Ali Quli Qara'i translation",
        translator: "Ali Quli Qara'i",
      },
      tags: [],
      moderationState: 'approved_public',
      createdAt: '2026-06-19T00:00:00.000Z',
      updatedAt: '2026-06-19T00:00:00.000Z',
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    expect(frame.blocks.map((block) => block.type)).toEqual([
      'arabicLine',
      'translationLine',
      'sourceCitation',
    ])
    expect(validateFrameForLiveOutput(frame)).toEqual([])
  })

  it('keeps non-RTL primary text as a first-class render line', () => {
    const content: ContentItem = {
      id: 'custom_1',
      kind: 'custom_text',
      title: 'Lecture note',
      segments: [
        createTextSegment({
          id: 'primary',
          role: 'primary',
          text: 'Please move forward to make room.',
          language: 'en',
        }),
      ],
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-19T00:00:00.000Z',
      updatedAt: '2026-06-19T00:00:00.000Z',
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })

    expect(frame.blocks.map((block) => block.type)).toEqual([
      'primaryLine',
      'sourceCitation',
    ])
  })

  it('passes presentation text documents through render blocks', () => {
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
      ],
    }).document
    const content: ContentItem = {
      id: 'announcement:move-forward',
      kind: 'announcement',
      title: 'Move forward',
      segments: [
        createTextSegment({
          id: 'primary',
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
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['alert-banner'],
    })

    expect(frame.blocks[0]).toMatchObject({
      type: 'announcementText',
      id: 'primary',
      text: 'Please move forward.',
      presentationText: {
        plainText: 'Please move forward.',
        spans: [
          {
            id: 'span:highlight',
            start: 7,
            end: 11,
            marks: ['bold', 'highlight'],
            highlightColor: '#ffe08a',
          },
        ],
      },
    })
  })

  it('renders active manual timers as countdown render blocks', () => {
    const content: ContentItem = {
      id: 'announcement:maghrib-timer',
      kind: 'announcement',
      title: 'Maghrib timer',
      segments: [],
      announcementTimer: activateManualCountdownTimer(
        createManualCountdownTimerSpec({
          label: 'Maghrib in:',
          durationSeconds: 1904,
          supportingText: 'Please prepare for salah.',
        }),
        {
          startedAt: '2026-06-26T23:00:00.000Z',
          endsAt: '2026-06-26T23:31:44.000Z',
        },
      ),
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-26T23:00:00.000Z',
      updatedAt: '2026-06-26T23:00:00.000Z',
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['alert-banner'],
    })

    expect(frame.blocks).toContainEqual({
      type: 'countdownTimer',
      id: 'announcement:maghrib-timer:timer',
      label: 'Maghrib in:',
      durationSeconds: 1904,
      startedAt: '2026-06-26T23:00:00.000Z',
      endsAt: '2026-06-26T23:31:44.000Z',
      language: 'en',
      direction: 'ltr',
      supportingText: 'Please prepare for salah.',
    })
    expect(validateFrameForLiveOutput(frame)).toEqual([])
  })

  it('keeps inactive timer specs out of live countdown blocks', () => {
    const content: ContentItem = {
      id: 'announcement:timer-spec',
      kind: 'announcement',
      title: 'Timer draft',
      segments: [],
      announcementTimer: createManualCountdownTimerSpec({
        label: 'Program resumes in:',
        durationSeconds: 600,
      }),
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-26T23:00:00.000Z',
      updatedAt: '2026-06-26T23:00:00.000Z',
    }

    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks['lower-third'],
    })

    expect(frame.blocks.map((block) => block.type)).toEqual(['sourceCitation'])
  })
})

describe('chorus lines', () => {
  it('render as the same lines a verse slide gets, so no line is dropped from the hall', () => {
    const segment = (
      id: string,
      role: 'chorus' | 'primary',
      direction: 'ltr' | 'rtl',
    ) => ({
      ...createTextSegment({ id, role, text: id, language: 'ur' }),
      direction,
    })
    const content: ContentItem = {
      id: 'deck:set:slide:01',
      kind: 'noha',
      title: 'Chorus',
      segments: [
        segment('chorus-rtl', 'chorus', 'rtl'),
        segment('chorus-ltr', 'chorus', 'ltr'),
        segment('verse-rtl', 'primary', 'rtl'),
        segment('verse-ltr', 'primary', 'ltr'),
      ],
      source: { sourceKind: 'manual', label: 'Local deck' },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-19T00:00:00.000Z',
      updatedAt: '2026-06-19T00:00:00.000Z',
    }
    const frame = buildPresentationFrame({
      content,
      look: defaultOutputLooks.full,
    })

    expect(frame.blocks.slice(0, 4).map((block) => [block.id, block.type])).toEqual([
      ['chorus-rtl', 'arabicLine'],
      ['chorus-ltr', 'primaryLine'],
      ['verse-rtl', 'arabicLine'],
      ['verse-ltr', 'primaryLine'],
    ])
  })
})
