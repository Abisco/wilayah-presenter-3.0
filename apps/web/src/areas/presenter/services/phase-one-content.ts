import {
  createQuranFullDataSet,
  quranFixtureChapters,
  quranFixtureVerses,
  quranVerseToContentItem,
} from '@wilayah/data/browser'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'
import type { QuranChapter } from '@wilayah/data/browser'
import type { PresenterSearchResult } from './presenter-search'

export interface PhaseOneQuranLibrary {
  items: readonly ContentItem[]
  chapters: readonly QuranChapter[]
}

export interface PhaseOneContentResponse {
  ok: boolean
  status: number
  json(): Promise<unknown>
}

export type PhaseOneContentFetcher = (url: string) => Promise<PhaseOneContentResponse>

const phaseOneSearchLimit = 25
const quranVerseIdPattern = /^quran:(\d{1,3}):(\d{1,3})$/
const virtualBismillahIdPattern = /^quran:bismillah:(\d{1,3})$/
const quranVerseSearchPattern = /^(\d{1,3})\s*[:.]\s*(\d{1,3})$/
const quranRangeSearchPattern = /^(\d{1,3})\s*[:.]\s*(\d{1,3})\s*-\s*(\d{1,3})$/
const pureNumberSearchPattern = /^\d{1,3}$/
const bismillahArabic = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
const bismillahTranslation = 'In the Name of Allah, the All-beneficent, the All-merciful.'

export const phaseOneContentDataUrl = '/data/quran-full-data.json'

export const phaseOneFallbackContentItems: readonly ContentItem[] =
  normalizeQuranPresentationItems(
    quranFixtureVerses.map((verse) =>
      quranVerseToContentItem(verse, {
        now: '2026-06-20T00:00:00.000Z',
      }),
    ),
    quranFixtureChapters,
  )

export const phaseOneFallbackQuranLibrary: PhaseOneQuranLibrary = {
  items: phaseOneFallbackContentItems,
  chapters: quranFixtureChapters,
}

export const phaseOneContentItems = phaseOneFallbackContentItems

let cachedQuranLibraryPromise: Promise<PhaseOneQuranLibrary> | null = null

export function createPhaseOneContentItemsFromQuranData(
  input: unknown,
): readonly ContentItem[] {
  return createPhaseOneQuranLibraryFromQuranData(input).items
}

export function createPhaseOneQuranLibraryFromQuranData(
  input: unknown,
): PhaseOneQuranLibrary {
  const dataSet = createQuranFullDataSet(input)

  return {
    chapters: dataSet.chapters,
    items: normalizeQuranPresentationItems(
      dataSet.verses.map((verse) =>
        quranVerseToContentItem(verse, {
          now: '2026-06-20T00:00:00.000Z',
        }),
      ),
      dataSet.chapters,
    ),
  }
}

export function createPhaseOneQuranLibraryFromItems(
  items: readonly ContentItem[],
  chapters: readonly QuranChapter[] = [],
): PhaseOneQuranLibrary {
  return {
    items,
    chapters,
  }
}

export function loadPhaseOneContentItems(
  fetcher: PhaseOneContentFetcher = getDefaultPhaseOneContentFetcher(),
): Promise<readonly ContentItem[]> {
  return loadPhaseOneQuranLibrary(fetcher).then((library) => library.items)
}

export function loadPhaseOneQuranLibrary(
  fetcher: PhaseOneContentFetcher = getDefaultPhaseOneContentFetcher(),
): Promise<PhaseOneQuranLibrary> {
  cachedQuranLibraryPromise ??= fetcher(phaseOneContentDataUrl).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Unable to load Quran data: ${response.status}`)
    }

    return createPhaseOneQuranLibraryFromQuranData(await response.json())
  })

  return cachedQuranLibraryPromise
}

function getDefaultPhaseOneContentFetcher(): PhaseOneContentFetcher {
  if (typeof window === 'undefined') {
    throw new Error('A fetcher is required outside the browser')
  }

  return window.fetch.bind(window)
}

export function resetPhaseOneContentItemsCache(): void {
  cachedQuranLibraryPromise = null
}

export function getPhaseOneContentItem(
  contentId: string,
  libraryOrItems:
    | PhaseOneQuranLibrary
    | readonly ContentItem[] = phaseOneFallbackQuranLibrary,
): ContentItem | null {
  const library = readLibrary(libraryOrItems)
  const virtualBismillah = parseVirtualBismillahContentId(contentId)

  if (virtualBismillah) {
    const chapter = getChapter(library, virtualBismillah.surahNumber)

    return chapter ? createVirtualBismillahContentItem(chapter) : null
  }

  return createContentMap(library.items).get(contentId) ?? null
}

export function searchPhaseOneContent(
  term: string,
  libraryOrItems:
    | PhaseOneQuranLibrary
    | readonly ContentItem[] = phaseOneFallbackQuranLibrary,
): readonly PresenterSearchResult[] {
  if (quranRangeSearchPattern.test(term.trim())) {
    return []
  }

  const library = readLibrary(libraryOrItems)
  const normalizedTerm = normalizePresenterSearchTerm(term)

  if (!normalizedTerm) {
    return []
  }

  const prioritizedResults = getPrioritizedQuranSearchResults(normalizedTerm, library)
  const prioritizedIds = new Set(prioritizedResults.map((result) => result.item.id))
  const remainingLimit = Math.max(phaseOneSearchLimit - prioritizedResults.length, 0)
  const genericResults = library.items
    .map((item) => ({
      item,
      matchedFields: getMatchedFields(item, normalizedTerm),
    }))
    .filter(
      (result) => result.matchedFields.length > 0 && !prioritizedIds.has(result.item.id),
    )
    .slice(0, remainingLimit)

  return [...prioritizedResults, ...genericResults]
}

export function getContentSummary(item: ContentItem): string {
  return (
    item.segments.find((segment) => segment.role === 'translation')?.text ??
    item.segments[0]?.text ??
    ''
  )
}

export function createVirtualBismillahContentId(surahNumber: number): string {
  return `quran:bismillah:${surahNumber}`
}

export function parseQuranVerseContentId(
  contentId: string,
): { surahNumber: number; ayahNumber: number; verseKey: string } | null {
  const match = quranVerseIdPattern.exec(contentId)

  if (!match) {
    return null
  }

  const surahNumber = Number(match[1])
  const ayahNumber = Number(match[2])

  if (!Number.isInteger(surahNumber) || !Number.isInteger(ayahNumber)) {
    return null
  }

  return {
    surahNumber,
    ayahNumber,
    verseKey: `${surahNumber}:${ayahNumber}`,
  }
}

export function parseVirtualBismillahContentId(
  contentId: string,
): { surahNumber: number } | null {
  const match = virtualBismillahIdPattern.exec(contentId)

  if (!match) {
    return null
  }

  const surahNumber = Number(match[1])

  return Number.isInteger(surahNumber) ? { surahNumber } : null
}

export function createVerseContentId(surahNumber: number, ayahNumber: number): string {
  return `quran:${surahNumber}:${ayahNumber}`
}

function createContentMap(
  contentItems: readonly ContentItem[],
): ReadonlyMap<string, ContentItem> {
  return new Map(contentItems.map((item) => [item.id, item]))
}

function readLibrary(
  libraryOrItems: PhaseOneQuranLibrary | readonly ContentItem[],
): PhaseOneQuranLibrary {
  if (isPhaseOneQuranLibrary(libraryOrItems)) {
    return libraryOrItems
  }

  return createPhaseOneQuranLibraryFromItems(libraryOrItems)
}

function isPhaseOneQuranLibrary(
  value: PhaseOneQuranLibrary | readonly ContentItem[],
): value is PhaseOneQuranLibrary {
  return !Array.isArray(value) && 'items' in value && 'chapters' in value
}

function getPrioritizedQuranSearchResults(
  normalizedTerm: string,
  library: PhaseOneQuranLibrary,
): readonly PresenterSearchResult[] {
  const exactVerseReference = parseQuranVerseSearchTerm(normalizedTerm)

  if (exactVerseReference) {
    const item = getPhaseOneContentItem(
      createVerseContentId(
        exactVerseReference.surahNumber,
        exactVerseReference.ayahNumber,
      ),
      library,
    )

    return item ? [{ item, matchedFields: ['title'] }] : []
  }

  const chapter = getChapterSearchMatch(normalizedTerm, library)

  if (!chapter) {
    return []
  }

  const item = getPhaseOneContentItem(getChapterStartContentId(chapter), library)

  return item ? [{ item, matchedFields: ['title'] }] : []
}

export function parseQuranVerseSearchTerm(
  normalizedTerm: string,
): { surahNumber: number; ayahNumber: number } | null {
  const match = quranVerseSearchPattern.exec(normalizedTerm)

  if (!match) {
    return null
  }

  const surahNumber = Number(match[1])
  const ayahNumber = Number(match[2])

  if (!Number.isInteger(surahNumber) || !Number.isInteger(ayahNumber)) {
    return null
  }

  return { surahNumber, ayahNumber }
}

function getChapterSearchMatch(
  normalizedTerm: string,
  library: PhaseOneQuranLibrary,
): QuranChapter | null {
  if (pureNumberSearchPattern.test(normalizedTerm)) {
    return getChapter(library, Number(normalizedTerm))
  }

  return (
    library.chapters.find((chapter) => isChapterSearchMatch(chapter, normalizedTerm)) ??
    null
  )
}

function isChapterSearchMatch(chapter: QuranChapter, normalizedTerm: string): boolean {
  const presentationName = getChapterPresentationName(chapter)
  const chapterTerms = [
    presentationName,
    chapter.nameTransliteration,
    chapter.nameEnglish,
    chapter.nameArabic,
    `surah ${presentationName}`,
    `surah ${chapter.nameTransliteration}`,
    `surah ${chapter.number}`,
  ]

  return chapterTerms.some((term) => {
    const normalizedChapterTerm = normalizePresenterSearchTerm(term)

    return (
      normalizedChapterTerm === normalizedTerm ||
      compactSearchTerm(normalizedChapterTerm) === compactSearchTerm(normalizedTerm)
    )
  })
}

function getChapterStartContentId(chapter: QuranChapter): string {
  if (chapter.number === 1 || chapter.number === 9) {
    return createVerseContentId(chapter.number, 1)
  }

  return createVirtualBismillahContentId(chapter.number)
}

function getChapter(
  library: PhaseOneQuranLibrary,
  surahNumber: number,
): QuranChapter | null {
  return library.chapters.find((chapter) => chapter.number === surahNumber) ?? null
}

function createVirtualBismillahContentItem(chapter: QuranChapter): ContentItem {
  const id = createVirtualBismillahContentId(chapter.number)
  const chapterName = getChapterPresentationName(chapter)
  const title = `Surah ${chapterName}`

  return {
    id,
    kind: 'quran_verse',
    title,
    segments: [
      createTextSegment({
        id: `${id}:arabic`,
        role: 'primary',
        text: bismillahArabic,
        language: 'ar',
      }),
      createTextSegment({
        id: `${id}:translation`,
        role: 'translation',
        text: bismillahTranslation,
        language: 'en',
      }),
    ],
    source: {
      sourceKind: 'quran',
      label: `${title} (${chapter.number})`,
      workLabel: title,
      workSecondaryLabel: `(${chapter.number}) ${chapter.nameEnglish}`,
      sourceDetailLabel: 'Quran',
      sourceId: id,
    },
    tags: [
      {
        id: `${id}:tag:quran`,
        label: 'Quran',
        category: 'ritual',
      },
      {
        id: `${id}:tag:bismillah`,
        label: 'Bismillah',
        category: 'ritual',
      },
      {
        id: `${id}:tag:surah`,
        label: chapterName,
        category: 'topic',
      },
    ],
    moderationState: 'approved_public',
    createdAt: '2026-06-20T00:00:00.000Z',
    updatedAt: '2026-06-20T00:00:00.000Z',
    sequence: {
      id: 'quran',
      sortKey: `${String(chapter.number).padStart(3, '0')}:000`,
    },
  }
}

function normalizeQuranPresentationItems(
  items: readonly ContentItem[],
  chapters: readonly QuranChapter[],
): readonly ContentItem[] {
  return items.map((item) => {
    const match = quranVerseIdPattern.exec(item.id)

    if (!match) {
      return item
    }

    const chapter = chapters.find((candidate) => candidate.number === Number(match[1]))

    if (!chapter) {
      return item
    }

    const chapterName = getChapterPresentationName(chapter)
    const title = `${chapterName} ${match[1]}:${match[2]}`

    if (item.title === title) {
      return item
    }

    return {
      ...item,
      title,
      source: {
        ...item.source,
        workLabel: chapterName,
        workSecondaryLabel: `(${chapter.number}) ${chapter.nameEnglish}`,
      },
      tags: appendChapterDisplayTag(item, chapterName),
    }
  })
}

function appendChapterDisplayTag(
  item: ContentItem,
  chapterName: string,
): ContentItem['tags'] {
  if (item.tags.some((tag) => tag.label === chapterName)) {
    return item.tags
  }

  return [
    ...item.tags,
    {
      id: `${item.id}:tag:chapter-display`,
      label: chapterName,
      category: 'topic',
    },
  ]
}

function getChapterPresentationName(chapter: QuranChapter): string {
  if (chapter.number === 36) {
    return 'Yasin'
  }

  return chapter.nameTransliteration
}

function getMatchedFields(
  item: ContentItem,
  normalizedTerm: string,
): PresenterSearchResult['matchedFields'] {
  const fields: Array<PresenterSearchResult['matchedFields'][number]> = []

  if (
    matchesPresenterSearchValue(
      `${item.title} ${item.id.replace('quran:', '')}`,
      normalizedTerm,
    )
  ) {
    fields.push('title')
  }

  if (
    item.segments.some((segment) =>
      matchesPresenterSearchValue(segment.text, normalizedTerm),
    )
  ) {
    fields.push('segment')
  }

  if (matchesPresenterSearchValue(item.source.label, normalizedTerm)) {
    fields.push('source')
  }

  if (item.tags.some((tag) => matchesPresenterSearchValue(tag.label, normalizedTerm))) {
    fields.push('tag')
  }

  return fields
}

function matchesPresenterSearchValue(value: string, normalizedTerm: string): boolean {
  const normalizedValue = normalizePresenterSearchTerm(value)

  return (
    normalizedValue.includes(normalizedTerm) ||
    normalizedTerm.split(' ').every((token) => normalizedValue.includes(token))
  )
}

function normalizePresenterSearchTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
}

function compactSearchTerm(term: string): string {
  return term.replace(/[^a-z0-9\u0600-\u06ff]/g, '')
}
