import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createPresentationTextDocument, createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import { defaultPresenterDisplaySettings } from '../services'
import { PresentationTextControls } from './presentation-text-controls'

describe('PresentationTextControls', () => {
  it('renders editable source and readable layers as one radio group', () => {
    const html = renderToStaticMarkup(
      <PresentationTextControls
        content={createContent()}
        display={defaultPresenterDisplaySettings}
        onChange={() => undefined}
      />,
    )

    expect(html).toContain('Prepared text')
    expect(html).toContain('role="radiogroup"')
    expect(html).toContain('Arabic / source')
    expect(html).toContain('English / readable')
    expect(html).toContain('type="radio"')
    expect(html.match(/type="radio"/g)).toHaveLength(2)
    expect(html).toContain('Original text')
    expect(html).toContain('Select text')
    expect(html).toContain('aria-disabled="true"')
  })

  it('marks changed and hidden layers clearly', () => {
    const html = renderToStaticMarkup(
      <PresentationTextControls
        content={createContent({ annotatedTranslation: true })}
        display={{
          ...defaultPresenterDisplaySettings,
          showTranslation: false,
        }}
        onChange={() => undefined}
      />,
    )

    expect(html).toContain('Edited')
    expect(html).not.toContain('Original text')
    expect(html).toContain('Hidden')
    expect(html).toContain(
      'Source text stays unchanged; this prepares the presented copy.',
    )
  })
})

function createContent(input: { annotatedTranslation?: boolean } = {}): ContentItem {
  const presentationText = input.annotatedTranslation
    ? createPresentationTextDocument({
        plainText: 'Knowledge gives life',
        spans: [
          {
            id: 'span:bold',
            start: 0,
            end: 9,
            marks: ['bold'],
          },
        ],
      }).document
    : null

  return {
    id: 'content:item',
    kind: 'quran_verse',
    title: 'Test content',
    segments: [
      createTextSegment({
        id: 'content:arabic',
        role: 'primary',
        text: 'بِسْمِ الله',
        language: 'ar',
      }),
      createTextSegment({
        id: 'content:translation',
        role: 'translation',
        text: 'Knowledge gives life',
        language: 'en',
        ...(presentationText ? { presentationText } : {}),
      }),
    ],
    source: {
      label: 'Test source',
      sourceKind: 'manual',
    },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-28T00:00:00.000Z',
    updatedAt: '2026-06-28T00:00:00.000Z',
  }
}
