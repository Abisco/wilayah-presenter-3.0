import type { RawCorpus } from './corpus-data.generated'

export type TabId = 'quran' | 'hadith' | 'dua' | 'notice'
export type Group = 'surah' | 'hadith' | 'dua' | 'set' | 'notice'

export interface DSlide {
  label: string
  gist: string
  arabic: string
  english: string
  footerLeft: string
  footerRight: string
  instruction?: boolean | undefined
}

export interface DSequence {
  id: string
  tab: TabId
  group: Group
  title: string
  arabicTitle: string
  subtitle: string
  slides: DSlide[]
  saved?: boolean
}

export interface Cursor {
  sequenceId: string
  index: number
}

export interface QuranData {
  chapters: {
    number: number
    nameArabic: string
    nameTransliteration: string
    nameEnglish: string
    totalVerses: number
  }[]
  verses: {
    surahNumber: number
    ayahNumber: number
    arabicText: string
    qaraiText: string
  }[]
}

export interface Corpus {
  byId: Map<string, DSequence>
  surahs: DSequence[]
  hadith: DSequence
  duas: DSequence[]
  sets: DSequence[]
  notices: DSequence[]
}

export interface Hit {
  cursor: Cursor
  label: string
  sequenceTitle: string
  gist: string
  arabic: string
}

export interface HitGroup {
  title: string
  hits: Hit[]
}

export const tabs: readonly { id: TabId; label: string; key: string }[] = [
  { id: 'quran', label: 'Quran', key: '1' },
  { id: 'hadith', label: 'Hadith', key: '2' },
  { id: 'dua', label: 'Duas', key: '3' },
  { id: 'notice', label: 'Notices', key: '4' },
]

export const starterNotices = [
  'Maghrib salah begins in 10 minutes.',
  'Please move forward and fill the front rows.',
  'Please maintain silence during the recitation.',
  'The program is about to start. Please take your seats.',
  'The ladies’ section is on the left. Dinner follows the majlis.',
]

const arabicDigits = '٠١٢٣٤٥٦٧٨٩'

export function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, (digit) => arabicDigits[Number(digit)] ?? digit)
}

// The words of the hadith itself, after the chain of narrators ("... who has said the following. “...").
export function hadithMatn(english: string): string {
  const text = english.replace(/^\d+\.\s*/, '')
  const at = text.search(/the following\.\s*/)

  if (at < 0) {
    return text
  }

  return text.slice(at).replace(/^the following\.\s*[“"]?/, '')
}

export function noticeSequence(id: string, text: string): DSequence {
  return {
    id,
    tab: 'notice',
    group: 'notice',
    title: text.length > 28 ? `${text.slice(0, 27)}…` : text,
    arabicTitle: '',
    subtitle: 'Notice',
    slides: [
      {
        label: 'Notice',
        gist: text,
        arabic: '',
        english: text,
        footerLeft: 'Announcement',
        footerRight: '',
      },
    ],
  }
}

export function setSequence(
  id: string,
  title: string,
  slides: { label: string; english: string }[],
): DSequence {
  return {
    id,
    tab: 'dua',
    group: 'set',
    title,
    arabicTitle: '',
    subtitle: `Set, ${slides.length} slides`,
    slides: slides.map((slide, index) => ({
      label: slide.label,
      gist: slide.english.replace(/\n/g, ' · '),
      arabic: '',
      english: slide.english,
      footerLeft: title,
      footerRight: `${index + 1} of ${slides.length}`,
    })),
  }
}

export function buildCorpus(quran: QuranData, raw: RawCorpus): Corpus {
  const versesBySurah = new Map<number, QuranData['verses']>()

  for (const verse of quran.verses) {
    const list = versesBySurah.get(verse.surahNumber) ?? []
    list.push(verse)
    versesBySurah.set(verse.surahNumber, list)
  }

  const surahs: DSequence[] = quran.chapters.map((chapter) => ({
    id: `quran:${chapter.number}`,
    tab: 'quran',
    group: 'surah',
    title: `${chapter.number}. ${chapter.nameTransliteration}`,
    arabicTitle: chapter.nameArabic,
    subtitle: `${chapter.nameEnglish}, ${chapter.totalVerses} verses`,
    slides: (versesBySurah.get(chapter.number) ?? []).map((verse) => ({
      label: `${chapter.number}:${verse.ayahNumber}`,
      gist: verse.qaraiText,
      arabic: `${verse.arabicText} (${toArabicDigits(verse.ayahNumber)})`,
      english: `${verse.qaraiText} (${chapter.number}:${verse.ayahNumber})`,
      footerLeft: chapter.nameTransliteration,
      footerRight: `(${chapter.number}) ${chapter.nameEnglish}`,
    })),
  }))

  const hadith: DSequence = {
    id: 'hadith:kafi-knowledge',
    tab: 'hadith',
    group: 'hadith',
    title: 'Al-Kafi, Book of Knowledge',
    arabicTitle: 'الكافي',
    subtitle: `Volume 1, Book 2, Chapter 1, ${raw.hadiths.length} hadith`,
    slides: raw.hadiths.map((item) => ({
      label: `Hadith ${item.n}`,
      gist: hadithMatn(item.english),
      arabic: item.arabic,
      english: item.english,
      footerLeft: 'Al-Kafi, Book of Knowledge',
      footerRight: `Hadith ${item.n}`,
    })),
  }

  const duas: DSequence[] = raw.duas.map((dua) => ({
    id: `dua:${dua.id}`,
    tab: 'dua',
    group: 'dua',
    title: dua.title,
    arabicTitle: dua.arabicTitle,
    subtitle: `${dua.lines.length} passages`,
    slides: dua.lines.map((line, index) => ({
      label: line.instruction ? `Note ${index + 1}` : `Line ${index + 1}`,
      gist: line.english,
      arabic: line.arabic,
      english: line.english,
      footerLeft: dua.title,
      footerRight: `Line ${index + 1} of ${dua.lines.length}`,
      instruction: line.instruction,
    })),
  }))

  const sets = raw.sets.map((set) => ({
    ...setSequence(`set:${set.id}`, set.title, set.slides),
    saved: set.id !== 'matam-response',
  }))
  const notices = starterNotices.map((text, index) =>
    noticeSequence(`notice:seed-${index}`, text),
  )
  const byId = new Map<string, DSequence>()

  for (const sequence of [...surahs, hadith, ...duas, ...sets, ...notices]) {
    byId.set(sequence.id, sequence)
  }

  return { byId, surahs, hadith, duas, sets, notices }
}

export function sameCursor(a: Cursor | null, b: Cursor | null): boolean {
  return a !== null && b !== null && a.sequenceId === b.sequenceId && a.index === b.index
}

const referencePattern = /^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/

export function searchQuran(corpus: Corpus, query: string, limit = 60): Hit[] {
  const text = query.trim().toLowerCase()

  if (!text) {
    return []
  }

  const reference = referencePattern.exec(text) ?? /^(\d{1,3})$/.exec(text)

  if (reference) {
    const surah = corpus.surahs[Number(reference[1]) - 1]
    const verse = Number(reference[2] ?? '1')
    const slide = surah?.slides[verse - 1]

    return surah && slide
      ? [
          {
            cursor: { sequenceId: surah.id, index: verse - 1 },
            label: slide.label,
            sequenceTitle: surah.title,
            gist: slide.gist,
            arabic: slide.arabic,
          },
        ]
      : []
  }

  const hits: Hit[] = []

  for (const surah of corpus.surahs) {
    if (
      surah.title.toLowerCase().includes(text) ||
      surah.subtitle.toLowerCase().includes(text)
    ) {
      hits.push({
        cursor: { sequenceId: surah.id, index: 0 },
        label: surah.title,
        sequenceTitle: surah.subtitle,
        gist: surah.slides[0]?.gist ?? '',
        arabic: surah.slides[0]?.arabic ?? '',
      })
    }
  }

  for (const surah of corpus.surahs) {
    for (const [index, slide] of surah.slides.entries()) {
      if (hits.length >= limit) {
        return hits
      }

      if (slide.gist.toLowerCase().includes(text)) {
        hits.push({
          cursor: { sequenceId: surah.id, index },
          label: slide.label,
          sequenceTitle: surah.title,
          gist: slide.gist,
          arabic: slide.arabic,
        })
      }
    }
  }

  return hits
}

function hitOf(sequence: DSequence, index: number): Hit {
  const slide = sequence.slides[index]!

  return {
    cursor: { sequenceId: sequence.id, index },
    label: slide.label,
    sequenceTitle: sequence.title,
    gist: slide.gist,
    arabic: slide.arabic,
  }
}

// A bare number means "line N of the dua that is open" first; other duas and text matches come under their own header.
export function searchGrouped(
  sequences: readonly DSequence[],
  activeId: string,
  query: string,
  limit = 40,
): HitGroup[] {
  const text = query.trim().toLowerCase()

  if (!text) {
    return []
  }

  const active = sequences.find((sequence) => sequence.id === activeId)
  const number = /^\d{1,4}$/.test(text) ? Number(text) : null
  const exact: Hit[] = []
  const others: Hit[] = []

  if (number !== null && active && active.slides[number - 1]) {
    exact.push(hitOf(active, number - 1))
  }

  const wordPattern = number !== null ? new RegExp(`\\b${number}\\b`) : null

  for (const sequence of sequences) {
    for (const [index, slide] of sequence.slides.entries()) {
      const isExact = exact.some(
        (hit) => hit.cursor.sequenceId === sequence.id && hit.cursor.index === index,
      )
      const inGist = wordPattern
        ? wordPattern.test(slide.gist)
        : slide.gist.toLowerCase().includes(text)
      const inFull = !wordPattern && slide.english.toLowerCase().includes(text)
      const matches = (wordPattern ? index + 1 === number : false) || inGist || inFull

      if (matches && !isExact && others.length < limit) {
        const hit = hitOf(sequence, index)

        others.push(inGist || !inFull ? hit : { ...hit, gist: slide.english })
      }
    }
  }

  if (number === null) {
    return [{ title: `Matches for "${query.trim()}"`, hits: others }]
  }

  return [
    ...(exact.length > 0 && active
      ? [{ title: `Line ${number} of ${active.title}`, hits: exact }]
      : []),
    { title: 'Other matches', hits: others },
  ]
}

// One slide per paragraph (blank line between). Lines inside a paragraph show as written, so a translation is just the next line.
export function parseSetText(raw: string): { label: string; english: string }[] {
  return raw
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .join('\n'),
    )
    .filter(Boolean)
    .map((english, index) => ({ label: `Slide ${index + 1}`, english }))
}
