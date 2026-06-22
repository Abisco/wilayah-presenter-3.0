import { describe, expect, it } from 'vitest'

import {
  HADITH_SEGMENTATION_CONFIDENCE_THRESHOLD,
  type HadithTextSegmentationResult,
  segmentHadithText,
} from './hadith-segmentation'
import { thaqalaynHadithSegmentationSamples } from './hadith-segmentation-samples.test-data'

describe('hadith semantic segmentation', () => {
  it('splits representative Al-Kafi English narration chains from matn', () => {
    const cases = [
      {
        label: 'nested Prophet quote',
        text: '1. Muhammad ibn Ya‘qub has narrated from Ali ibn Ibrahim ibn Hashim from his father from al-Hassan ibn abu al-Hassan al-Farisi from ‘Abd al-Rahman ibn Ziyad from his father from abu ‘Abdallah (a.s.) who has said the following. “The Messenger of Allah said, ‘Seeking knowledge is obligatory for every Muslim. Let it be known that Allah loves those who seek knowledge.”',
        bodyStart: 'The Messenger of Allah said',
      },
      {
        label: 'short direct quote',
        text: '2. Muhammad ibn Yahya has narrated from Muhammad ibn al-Hassan from Muhammad ibn ‘Abdallah from ‘Isa ibn ‘Abdallah al-‘Amri from abu ‘Abdallah (a.s.) who has said the following. “Seeking knowledge is obligatory.”',
        bodyStart: 'Seeking knowledge is obligatory',
      },
      {
        label: 'question and answer body',
        text: '3. Ali ibn Ibrahim has narrated from Muhammad ibn ‘Isa from Yunus ibn ‘Abd al-Rahman from certain persons of his people who has said the following. “Abu al-Hassan (a.s.) was asked, “Is it permissible for people not to seek what they need?” The Imam (a.s.) said, “No.”',
        bodyStart: 'Abu al-Hassan',
      },
      {
        label: 'multiple quotes in one hadith body',
        text: '5. A number of our people has narrated from Ahmad ibn Muhammad al-Barqi from Ya’qub ibn Yazid from abu ‘Abdallah, a man of our people narrated in a marfu‘ manner from abu ‘Abdallah (a.s.) from the Holy Prophet (s.a) who has said the following. “Seeking knowledge is obligatory.” In another Hadith Imam abu ‘Abdallah has narrated from the holy Prophet who said, “Seeking knowledge is obligatory for every Muslim.”',
        bodyStart: 'Seeking knowledge is obligatory',
      },
      {
        label: 'dialogue body',
        text: '9. Ali ibn Muhammad has narrated from Sahl ibn Ziyad from Muhammad ibn ‘Isa from one who narrated to him from abu ‘Abdallah (a.s.) the following. “A man said asked, ‘May Allah take my soul in your service, a man believes in this fact, but keeps himself at home.” Abu ‘Abdallah (a.s.) said, “How he achieves good understanding of his religion?”',
        bodyStart: 'A man said asked',
      },
    ]

    for (const testCase of cases) {
      const result = segmentHadithText({
        text: testCase.text,
        language: 'en',
        direction: 'ltr',
      })

      expect(result.status, testCase.label).toBe('segmented')
      expect(result.confidence, testCase.label).toBeGreaterThanOrEqual(0.9)
      expect(result.segments).toHaveLength(2)
      expect(result.segments[0]).toMatchObject({
        semanticRole: 'hadith_attribution',
        method: 'deterministic',
      })
      expect(result.segments[1]).toMatchObject({
        semanticRole: 'hadith_body',
        method: 'deterministic',
      })
      expect(result.segments[0]?.text, testCase.label).toContain('narrated')
      expect(result.segments[1]?.text, testCase.label).toMatch(
        new RegExp(`^${escapeRegExp(testCase.bodyStart)}`),
      )
    }
  })

  it('splits representative Al-Kafi Arabic chains at high-confidence قال boundaries', () => {
    const cases = [
      {
        label: 'nested Messenger quote',
        text: '1ـ أَخْبَرَنَا مُحَمَّدُ بْنُ يَعْقُوبَ عَنْ عَلِيِّ بْنِ إِبْرَاهِيمَ بْنِ هَاشِمٍ عَنْ أَبِيهِ عَنِ الْحَسَنِ بْنِ أَبِي الْحُسَيْنِ الْفَارِسِيِّ عَنْ عَبْدِ الرَّحْمَنِ بْنِ زَيْدٍ عَنْ أَبِيهِ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ قَالَ رَسُولُ الله (صَلَّى اللهُ عَلَيْهِ وَآلِه) طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ.',
        bodyStart: 'قَالَ رَسُولُ',
      },
      {
        label: 'short matn after Imam attribution',
        text: '2ـ مُحَمَّدُ بْنُ يَحْيَى عَنْ مُحَمَّدِ بْنِ الْحُسَيْنِ عَنْ مُحَمَّدِ بْنِ عَبْدِ الله عَنْ عِيسَى بْنِ عَبْدِ الله الْعُمَرِيِّ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ طَلَبُ الْعِلْمِ فَرِيضَةٌ.',
        bodyStart: 'طَلَبُ',
      },
      {
        label: 'heard narration body',
        text: '4ـ عَلِيُّ بْنُ مُحَمَّدٍ وَغَيْرُهُ عَنْ سَهْلِ بْنِ زِيَادٍ وَمُحَمَّدُ بْنُ يَحْيَى عَنْ أَحْمَدَ بْنِ مُحَمَّدِ بْنِ عِيسَى جَمِيعاً عَنِ ابْنِ مَحْبُوبٍ عَنْ هِشَامِ بْنِ سَالِمٍ عَنْ أَبِي حَمْزَةَ عَنْ أَبِي إِسْحَاقَ السَّبِيعِيِّ عَمَّنْ حَدَّثَهُ قَالَ سَمِعْتُ أَمِيرَ الْمُؤْمِنِينَ يَقُولُ أَيُّهَا النَّاسُ اعْلَمُوا أَنَّ كَمَالَ الدِّينِ طَلَبُ الْعِلْمِ.',
        bodyStart: 'سَمِعْتُ',
      },
      {
        label: 'first person Imam statement',
        text: '8ـ مُحَمَّدُ بْنُ إِسْمَاعِيلَ عَنِ الْفَضْلِ بْنِ شَاذَانَ عَنِ ابْنِ أَبِي عُمَيْرٍ عَنْ جَمِيلِ بْنِ دَرَّاجٍ عَنْ أَبَانِ بْنِ تَغْلِبَ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ لَوَدِدْتُ أَنَّ أَصْحَابِي ضُرِبَتْ رُءُوسُهُمْ بِالسِّيَاطِ حَتَّى يَتَفَقَّهُوا.',
        bodyStart: 'لَوَدِدْتُ',
      },
      {
        label: 'dialogue body with later قال tokens',
        text: '9ـ عَلِيُّ بْنُ مُحَمَّدٍ عَنْ سَهْلِ بْنِ زِيَادٍ عَنْ مُحَمَّدِ بْنِ عِيسَى عَمَّنْ رَوَاهُ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ قَالَ لَهُ رَجُلٌ جُعِلْتُ فِدَاكَ رَجُلٌ عَرَفَ هَذَا الامْرَ لَزِمَ بَيْتَهُ وَلَمْ يَتَعَرَّفْ إِلَى أَحَدٍ مِنْ إِخْوَانِهِ قَالَ فَقَالَ كَيْفَ يَتَفَقَّهُ هَذَا فِي دِينِهِ.',
        bodyStart: 'قَالَ لَهُ',
      },
    ]

    for (const testCase of cases) {
      const result = segmentHadithText({
        text: testCase.text,
        language: 'ar',
        direction: 'rtl',
      })

      expect(result.status, testCase.label).toBe('segmented')
      expect(result.confidence, testCase.label).toBeGreaterThanOrEqual(0.9)
      expect(result.segments).toHaveLength(2)
      expect(result.segments[0]?.semanticRole, testCase.label).toBe('hadith_attribution')
      expect(result.segments[1]?.semanticRole, testCase.label).toBe('hadith_body')
      expect(result.segments[1]?.text, testCase.label).toMatch(
        new RegExp(`^${escapeRegExp(testCase.bodyStart)}`),
      )
    }
  })

  it('splits unquoted English narration cues when confidence is still high', () => {
    const result = segmentHadithText({
      text: '1. Muhammad ibn Ya‘qub has narrated from Ali ibn Ibrahim who has said the following. Seeking knowledge is obligatory for every Muslim.',
      language: 'en',
      direction: 'ltr',
    })

    expect(result.status).toBe('segmented')
    expect(result.confidence).toBeGreaterThanOrEqual(0.9)
    expect(result.segments[1]?.text).toBe(
      'Seeking knowledge is obligatory for every Muslim.',
    )
  })

  it('keeps the Arabic قال boundary recoverable across attribution and body segments', () => {
    const text =
      '2ـ مُحَمَّدُ بْنُ يَحْيَى عَنْ مُحَمَّدِ بْنِ الْحُسَيْنِ عَنْ أَبِي عَبْدِ الله (عَلَيْهِ السَّلام) قَالَ طَلَبُ الْعِلْمِ فَرِيضَةٌ.'
    const result = segmentHadithText({
      text,
      language: 'ar',
      direction: 'rtl',
    })

    expect(result.status).toBe('segmented')
    expect(result.segments[0]?.text).toMatch(/قَالَ$/)
    expect(result.segments[1]?.text).toMatch(/^طَلَبُ/)
    expect(`${result.segments[0]?.text} ${result.segments[1]?.text}`).toContain(
      'قَالَ طَلَبُ',
    )
  })

  it('keeps ambiguous text unsegmented instead of guessing below the threshold', () => {
    const english = segmentHadithText({
      text: 'Seeking knowledge is obligatory for every Muslim.',
      language: 'en',
      direction: 'ltr',
    })
    const arabic = segmentHadithText({
      text: 'قَالَ طَلَبُ الْعِلْمِ فَرِيضَةٌ.',
      language: 'ar',
      direction: 'rtl',
    })

    expect(english).toMatchObject({
      status: 'unsegmented',
      confidence: 0,
      segments: [{ text: 'Seeking knowledge is obligatory for every Muslim.' }],
    })
    expect(arabic.status).toBe('unsegmented')
    expect(arabic.confidence).toBeLessThan(0.9)
    expect(arabic.segments[0]?.semanticRole).toBeUndefined()
  })
})

describe('Thaqalayn API hadith segmentation samples', () => {
  it('keeps a broad frozen Thaqalayn sample set stable without network calls', () => {
    expect(thaqalaynHadithSegmentationSamples).toHaveLength(50)

    const englishSegmentedCount = thaqalaynHadithSegmentationSamples.filter(
      (sample) => sample.expectedEnglishStatus === 'segmented',
    ).length
    const arabicSegmentedCount = thaqalaynHadithSegmentationSamples.filter(
      (sample) => sample.expectedArabicStatus === 'segmented',
    ).length

    expect(englishSegmentedCount).toBeGreaterThanOrEqual(40)
    expect(arabicSegmentedCount).toBeGreaterThanOrEqual(45)

    for (const sample of thaqalaynHadithSegmentationSamples) {
      const label = `${sample.bookId}/${sample.id}`

      assertSnapshotSegmentation({
        label: `${label} English`,
        result: segmentHadithText({
          text: sample.englishText,
          language: 'en',
          direction: 'ltr',
        }),
        expectedStatus: sample.expectedEnglishStatus,
        expectedBodyPrefix: sample.expectedEnglishBodyPrefix,
      })

      assertSnapshotSegmentation({
        label: `${label} Arabic`,
        result: segmentHadithText({
          text: sample.arabicText,
          language: 'ar',
          direction: 'rtl',
        }),
        expectedStatus: sample.expectedArabicStatus,
        expectedBodyPrefix: sample.expectedArabicBodyPrefix,
      })
    }
  })
})

function assertSnapshotSegmentation(input: {
  label: string
  result: HadithTextSegmentationResult
  expectedStatus: 'segmented' | 'unsegmented'
  expectedBodyPrefix?: string
}): void {
  expect(input.result.status, input.label).toBe(input.expectedStatus)

  if (input.expectedStatus === 'segmented') {
    expect(input.result.confidence, input.label).toBeGreaterThanOrEqual(
      HADITH_SEGMENTATION_CONFIDENCE_THRESHOLD,
    )
    expect(input.result.segments, input.label).toHaveLength(2)
    expect(input.result.segments[0]?.semanticRole, input.label).toBe('hadith_attribution')
    expect(input.result.segments[1]?.semanticRole, input.label).toBe('hadith_body')
    expect(input.expectedBodyPrefix, input.label).toBeDefined()
    expect(input.result.segments[1]?.text, input.label).toMatch(
      new RegExp(`^${escapeRegExp(input.expectedBodyPrefix ?? '')}`),
    )
    return
  }

  expect(input.result.confidence, input.label).toBeLessThan(
    HADITH_SEGMENTATION_CONFIDENCE_THRESHOLD,
  )
  expect(input.result.segments, input.label).toHaveLength(1)
  expect(input.result.segments[0]?.semanticRole, input.label).toBeUndefined()
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
