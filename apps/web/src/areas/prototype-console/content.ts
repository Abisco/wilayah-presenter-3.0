import { fixture } from './fixture-data'

export type ContentType = 'quran' | 'hadith' | 'dua' | 'announcement'

export const contentTypes: readonly { id: ContentType; label: string; key: string }[] = [
  { id: 'quran', label: 'Quran', key: '1' },
  { id: 'hadith', label: 'Hadith', key: '2' },
  { id: 'dua', label: 'Duas and ziyarat', key: '3' },
  { id: 'announcement', label: 'Announcements', key: '4' },
]

export interface Slide {
  arabic: string
  english: string
  label: string
  footerLeft: string
  footerRight: string
}

export interface Sequence {
  id: string
  type: ContentType
  title: string
  subtitle: string
  arabicTitle: string
  slides: Slide[]
}

export interface Cursor {
  sequenceId: string
  index: number
}

const quranSequences: Sequence[] = fixture.surahs.map((surah) => ({
  id: `quran:${surah.number}`,
  type: 'quran',
  title: `${surah.number}. ${surah.name}`,
  subtitle: `${surah.english}, ${surah.verses.length} verses`,
  arabicTitle: surah.arabicName,
  slides: surah.verses.map((verse) => ({
    arabic: `${verse.arabic} (${toArabicDigits(verse.n)})`,
    english: `${verse.english} (${surah.number}:${verse.n})`,
    label: `${surah.number}:${verse.n}`,
    footerLeft: surah.name,
    footerRight: `(${surah.number}) ${surah.english}`,
  })),
}))

const hadithSequences: Sequence[] = [
  {
    id: 'hadith:kafi-knowledge',
    type: 'hadith',
    title: 'Al-Kafi, Book of knowledge',
    subtitle: 'Obligation of seeking knowledge, 8 hadith',
    arabicTitle: 'الكافي',
    slides: fixture.hadiths.map((hadith) => ({
      arabic: hadith.arabic,
      english: hadith.english,
      label: `Hadith ${hadith.n}`,
      footerLeft: 'Al-Kafi, Book of knowledge',
      footerRight: `Hadith ${hadith.n}`,
    })),
  },
]

const duaSequences: Sequence[] = [
  lineSequence('dua:kumayl', 'Dua Kumayl', 'دعاء كميل', fixture.kumayl),
  lineSequence('dua:ashura', 'Ziyarat Ashura', 'زيارة عاشوراء', fixture.ashura),
]

const announcementSequences: Sequence[] = [
  {
    id: 'announcement:tonight',
    type: 'announcement',
    title: 'Tonight',
    subtitle: '4 announcements',
    arabicTitle: '',
    slides: [
      'Maghrib salah begins in 10 minutes.',
      'Dinner is served downstairs after the majlis. The sisters’ hall is on the left.',
      'Please silence your phones.',
      'Ashura programme donations can be made at the back table.',
    ].map((english, index) => ({
      arabic: '',
      english,
      label: `Announcement ${index + 1}`,
      footerLeft: 'Announcement',
      footerRight: '',
    })),
  },
]

export const sequences: Sequence[] = [
  ...quranSequences,
  ...hadithSequences,
  ...duaSequences,
  ...announcementSequences,
]

export function sequencesOf(type: ContentType): Sequence[] {
  return sequences.filter((sequence) => sequence.type === type)
}

export function getSequence(id: string): Sequence {
  return sequences.find((sequence) => sequence.id === id) ?? quranSequences[0]!
}

export function getSlide(cursor: Cursor): Slide | null {
  return getSequence(cursor.sequenceId).slides[cursor.index] ?? null
}

export function sameCursor(a: Cursor | null, b: Cursor | null): boolean {
  return a !== null && b !== null && a.sequenceId === b.sequenceId && a.index === b.index
}

export function typeLabel(type: ContentType): string {
  return contentTypes.find((entry) => entry.id === type)?.label ?? type
}

export interface SearchHit {
  cursor: Cursor
  type: ContentType
  title: string
  detail: string
}

export function search(query: string, only?: ContentType): SearchHit[] {
  return searchAll(query)
    .filter((hit) => !only || hit.type === only)
    .slice(0, 8)
}

function searchAll(query: string): SearchHit[] {
  const text = query.trim().toLowerCase()

  if (text.length === 0) {
    return []
  }

  const reference = /^(\d{1,3})\s*[:\s.]\s*(\d{1,3})$/.exec(text) ?? /^(\d{1,3})$/.exec(text)

  if (reference) {
    const surah = Number(reference[1])
    const verse = Number(reference[2] ?? '1')
    const sequence = quranSequences.find((entry) => entry.id === `quran:${surah}`)

    if (sequence && sequence.slides[verse - 1]) {
      const slide = sequence.slides[verse - 1]!
      return [
        {
          cursor: { sequenceId: sequence.id, index: verse - 1 },
          type: 'quran',
          title: `${sequence.title.replace(/^\d+\. /, '')} ${slide.label}`,
          detail: slide.english,
        },
      ]
    }

    return []
  }

  const hits: SearchHit[] = []

  for (const sequence of sequences) {
    if (sequence.title.toLowerCase().includes(text)) {
      hits.push({
        cursor: { sequenceId: sequence.id, index: 0 },
        type: sequence.type,
        title: sequence.title,
        detail: sequence.subtitle,
      })
    }
  }

  for (const sequence of sequences) {
    sequence.slides.forEach((slide, index) => {
      if (hits.length < 80 && slide.english.toLowerCase().includes(text)) {
        hits.push({
          cursor: { sequenceId: sequence.id, index },
          type: sequence.type,
          title: `${sequence.title.replace(/^\d+\. /, '')}, ${slide.label}`,
          detail: slide.english,
        })
      }
    })
  }

  return hits
}

function lineSequence(
  id: string,
  title: string,
  arabicTitle: string,
  lines: readonly { arabic: string; english: string }[],
): Sequence {
  return {
    id,
    type: 'dua',
    title,
    subtitle: `${lines.length} lines`,
    arabicTitle,
    slides: lines.map((line, index) => ({
      arabic: line.arabic,
      english: line.english,
      label: `Line ${index + 1}`,
      footerLeft: title,
      footerRight: `Line ${index + 1} of ${lines.length}`,
    })),
  }
}

function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)] ?? digit)
}
