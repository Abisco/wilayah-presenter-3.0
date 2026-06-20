import type { QuranChapter, QuranTranslationResource, QuranVerse } from './quran-types'

export const qaraiTranslationResource: QuranTranslationResource = {
  id: 'en-qarai',
  name: "Ali Quli Qara'i",
  language: 'en',
  languageName: 'English',
  direction: 'ltr',
  translator: "Ali Quli Qara'i",
  sourceLabel: "Ali Quli Qara'i English translation",
  usage: 'non-commercial',
}

export const sampleEnglishTranslationResource: QuranTranslationResource = {
  id: 'en-sample',
  name: 'Sample English',
  language: 'en',
  languageName: 'English',
  direction: 'ltr',
  translator: 'Sample Translator',
  sourceLabel: 'Sample English translation fixture',
  usage: 'non-commercial',
}

const fatihahChapter: QuranChapter = {
  number: 1,
  nameArabic: 'سُورَةُ ٱلْفَاتِحَةِ',
  nameTransliteration: 'Al-Fatihah',
  nameEnglish: 'The Opening',
  totalVerses: 7,
}

const israChapter: QuranChapter = {
  number: 17,
  nameArabic: 'سُورَةُ الإِسْرَاءِ',
  nameTransliteration: 'Al-Isra',
  nameEnglish: 'The Night Journey',
  totalVerses: 111,
}

const ikhlasChapter: QuranChapter = {
  number: 112,
  nameArabic: 'سُورَةُ الإِخْلَاصِ',
  nameTransliteration: 'Al-Ikhlas',
  nameEnglish: 'The Sincerity',
  totalVerses: 4,
}

export const quranFixtureChapters: readonly QuranChapter[] = [
  fatihahChapter,
  israChapter,
  ikhlasChapter,
]

export const quranFixtureTranslations: readonly QuranTranslationResource[] = [
  qaraiTranslationResource,
  sampleEnglishTranslationResource,
]

export const quranFixtureVerses: readonly QuranVerse[] = [
  {
    reference: {
      surahNumber: 1,
      ayahNumber: 1,
      verseKey: '1:1',
      overallVerseNumber: 1,
    },
    chapter: fatihahChapter,
    arabicText: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    arabicSource: 'uthmani',
    translations: [
      {
        resourceId: qaraiTranslationResource.id,
        text: 'In the Name of Allah, the All-beneficent, the All-merciful.',
        language: qaraiTranslationResource.language,
        direction: qaraiTranslationResource.direction,
        translator: qaraiTranslationResource.translator,
        sourceLabel: qaraiTranslationResource.sourceLabel,
      },
    ],
  },
  {
    reference: {
      surahNumber: 17,
      ayahNumber: 80,
      verseKey: '17:80',
      overallVerseNumber: 2109,
    },
    chapter: israChapter,
    arabicText: 'وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ',
    arabicSource: 'uthmani',
    translations: [
      {
        resourceId: qaraiTranslationResource.id,
        text: 'And say, ‘My Lord! ‘Admit me with a worthy entrance, and bring me out with a worthy departure, and render me a favourable authority from Yourself.’',
        language: qaraiTranslationResource.language,
        direction: qaraiTranslationResource.direction,
        translator: qaraiTranslationResource.translator,
        sourceLabel: qaraiTranslationResource.sourceLabel,
      },
      {
        resourceId: sampleEnglishTranslationResource.id,
        text: 'My Lord, let me enter and leave with truth and grant me support.',
        language: sampleEnglishTranslationResource.language,
        direction: sampleEnglishTranslationResource.direction,
        translator: sampleEnglishTranslationResource.translator,
        sourceLabel: sampleEnglishTranslationResource.sourceLabel,
      },
    ],
  },
  {
    reference: {
      surahNumber: 112,
      ayahNumber: 1,
      verseKey: '112:1',
      overallVerseNumber: 6222,
    },
    chapter: ikhlasChapter,
    arabicText: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    arabicSource: 'uthmani',
    translations: [
      {
        resourceId: qaraiTranslationResource.id,
        text: 'Say, ‘He is Allah, the One.',
        language: qaraiTranslationResource.language,
        direction: qaraiTranslationResource.direction,
        translator: qaraiTranslationResource.translator,
        sourceLabel: qaraiTranslationResource.sourceLabel,
      },
    ],
  },
]
