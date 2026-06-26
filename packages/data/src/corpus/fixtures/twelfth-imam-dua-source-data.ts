import type { DuasOrgV2Data } from '@wilayah/importers'

// Source: https://www.duas.org/Allahumma.htm
// Fetched for review-backed import on 2026-06-26. Do not edit text by hand.
export const duasOrgTwelfthImamDuaSourceData = {
  id: 'twelfth-imam-dua',
  title: '12th Imam Dua',
  duas: [
    {
      type: 'dua',
      id: 'dua-1',
      title: '12th Imam Dua',
      segments: [
        {
          arabic: 'اللّهُمّ كُنْ لِوَلِيّكَ الحُجّةِ ابْنِ الحَسَنِ',
          transliteration: 'ALLAAHUMMA KUN LE-WALIYYEKAL HUJJATIBNIL HASANE',
          translation:
            'O Allah, be, for Your representative, the Hujjat (proof), son of Al-Hassan,',
        },
        {
          arabic: 'صَلَوَاتُكَ عَلَيْهِ وَعَلَى آبَائِهِ',
          transliteration: "SALAWAATOKA A'LAYHE WA A'LAA AAABAA-EHI",
          translation: 'Your blessings be on him and his forefathers,',
        },
        {
          arabic: 'فِي هذِهِ السَّاعَةِ وَفي كُلّ سَاعَةٍ',
          transliteration: "FEE HAAZEHIS SAA-A'TE WA FEE KULLE SAA-A'TIN",
          translation: 'in this hour and in every hour,',
        },
        {
          arabic: 'وَلِيّاً وَحَافِظاً',
          transliteration: 'WALIYYAWN WA HAAFEZAWN',
          translation: 'a guardian, a protector,',
        },
        {
          arabic: 'وَقَائِداً وَنَاصِراً',
          transliteration: 'WA QAA-EDAWN WA NAASERAWN',
          translation: 'a leader, a helper,',
        },
        {
          arabic: 'وَدَلِيلاً وَعَيْناً',
          transliteration: "WA DALEELAWN WA A'YNAN",
          translation: 'a proof, and an eye.',
        },
        {
          arabic: 'حَتَّى تُسْكِنَهُ أَرْضَكَ طَوْعاً',
          transliteration: "HATTAA TUSKENAHU ARZAKA TAW-A'N",
          translation: 'until You make him live on the earth, in obedience (to You),',
        },
        {
          arabic: 'وَتُمَتّعَهُ فِيهَا طَوِيلاً.',
          transliteration: "WA TOMATTE-A'HU FEEHAA TAWEELAA.",
          translation: 'and cause him to live in it for a long time.',
        },
      ],
    },
  ],
} as const satisfies DuasOrgV2Data
