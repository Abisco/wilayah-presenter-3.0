import { describe, expect, it } from 'vitest'

import {
  createZiyaratAshuraFixture,
  quranFixtureVerses,
  quranVerseToContentItem,
} from '@wilayah/data'

import { corpusItemToPresenterContentItem } from './corpus-presenter-adapter'
import {
  getPresenterTemplateWorkId,
  resolvePresenterDisplayTemplate,
} from './presenter-display-template'

describe('presenter display template adapter', () => {
  it('derives Quran work ids from verse references', () => {
    const content = quranVerseToContentItem(quranFixtureVerses[0]!, {
      now: '2026-06-21T00:00:00.000Z',
    })

    expect(getPresenterTemplateWorkId(content)).toBe('quran:1')
    expect(
      resolvePresenterDisplayTemplate({
        content,
        outputLook: 'lower-third',
      }).family.id,
    ).toBe('template-family:quran-calm')
  })

  it('uses the Surah Yasin work default when the active content is from Yasin', () => {
    const yasin = quranVerseToContentItem(quranFixtureVerses[0]!, {
      now: '2026-06-21T00:00:00.000Z',
    })
    const content = {
      ...yasin,
      id: 'quran:36:1',
      title: 'Yasin 36:1',
      source: {
        ...yasin.source,
        referenceLabel: '36:1',
        sourceId: 'quran:36:1:qarai',
        workLabel: 'Yasin',
      },
    }

    const resolved = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'full',
    })

    expect(getPresenterTemplateWorkId(content)).toBe('quran:36')
    expect(resolved.source).toBe('work_default')
    expect(resolved.family.id).toBe('template-family:yasin-night')
  })

  it('lets a session template choice override work defaults', () => {
    const yasin = quranVerseToContentItem(quranFixtureVerses[0]!, {
      now: '2026-06-21T00:00:00.000Z',
    })
    const content = {
      ...yasin,
      id: 'quran:36:1',
      title: 'Yasin 36:1',
      source: {
        ...yasin.source,
        referenceLabel: '36:1',
        sourceId: 'quran:36:1:qarai',
        workLabel: 'Yasin',
      },
    }

    const resolved = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'lower-third',
      templateFamilyId: 'template-family:neutral-readable',
    })

    expect(resolved.source).toBe('session_override')
    expect(resolved.family.id).toBe('template-family:neutral-readable')
  })

  it('uses the Surah default for virtual Bismillah before a surah', () => {
    const content = quranVerseToContentItem(quranFixtureVerses[0]!, {
      now: '2026-06-21T00:00:00.000Z',
    })
    const { referenceLabel, ...sourceWithoutReference } = content.source
    const virtualBismillah = {
      ...content,
      id: 'quran:bismillah:36',
      title: 'Surah Yasin',
      source: {
        ...sourceWithoutReference,
        sourceId: 'quran:bismillah:36',
        workLabel: 'Surah Yasin',
      },
    }

    const resolved = resolvePresenterDisplayTemplate({
      content: virtualBismillah,
      outputLook: 'lower-third',
    })

    expect(referenceLabel).toBe('1:1')
    expect(getPresenterTemplateWorkId(virtualBismillah)).toBe('quran:36')
    expect(resolved.source).toBe('work_default')
    expect(resolved.family.id).toBe('template-family:yasin-night')
  })

  it('uses sequence ids for corpus work defaults like Ziyarat Ashura', () => {
    const content = corpusItemToPresenterContentItem(createZiyaratAshuraFixture(), {
      now: '2026-06-21T00:00:00.000Z',
    })
    const resolved = resolvePresenterDisplayTemplate({
      content,
      outputLook: 'full',
    })

    expect(getPresenterTemplateWorkId(content)).toBe('ziyarat:ashura')
    expect(resolved.source).toBe('work_default')
    expect(resolved.family.id).toBe('template-family:ziyarat-ashura-karbala')
  })
})
