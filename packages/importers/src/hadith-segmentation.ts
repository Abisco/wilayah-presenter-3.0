import type {
  CorpusLineSemanticMethod,
  CorpusLineSemanticRole,
  TextDirection,
} from '@wilayah/domain'

export const HADITH_SEGMENTATION_CONFIDENCE_THRESHOLD = 0.9

export type HadithSegmentationStatus = 'segmented' | 'unsegmented'

export interface HadithTextSegment {
  text: string
  semanticRole?: CorpusLineSemanticRole
  confidence?: number
  method?: CorpusLineSemanticMethod
}

export interface HadithTextSegmentationResult {
  status: HadithSegmentationStatus
  language: string
  direction: TextDirection
  confidence: number
  method: CorpusLineSemanticMethod
  reason: string
  segments: readonly HadithTextSegment[]
}

interface SplitCandidate {
  attribution: string
  body: string
  confidence: number
  reason: string
}

const englishFollowingCues = [
  'who has said the following',
  'has said the following',
  'who said the following',
  'has narrated the following',
  'who has said:',
  'who said:',
  'peace be upon him, say:',
  'peace be upon him, said:',
]

const englishNarrationCues = [
  'has narrated from',
  'narrated from',
  'reported to me',
  'reported from',
  'related to us',
  'narrated to us',
  'narrated that',
  'informed us',
  'quoted on the authority',
  'quoted',
  'told',
  'who has said',
  'who said',
  'has said',
  'from',
]

const englishChainStarts = ['abul', 'abu ', 'ahmad', 'al-', 'ali ', 'ibrahim', 'muhammad']

const englishBodyStarts = [
  'a bedouin',
  'all praise',
  'anyone',
  'be it',
  'imam',
  'leave him',
  'neither',
  'no, by god',
  'o ',
  'some of your',
  'that is because',
  'the commander',
  'the holy prophet',
  'the imam',
  'the masters',
  'the messenger',
  'the prophet',
  'when',
]

const englishSpeakerCues = [
  'abu `abd allah',
  'abu ja’far',
  'commander of the faithful',
  'imam ',
  'the holy prophet',
  'the imam',
  'the messenger',
  'the prophet',
]

const arabicChainCues = [
  ' عَنْ ',
  ' عن ',
  ' حَدَّث',
  ' حدث',
  ' أَخْبَر',
  ' أخبر',
  ' رَوَاهُ ',
  ' رواه ',
  ' رَفَعَهُ ',
  ' رفعه ',
  ' الإسناد ',
  ' الإسنَاد ',
]

const arabicBodyStarts = [
  'قَالَ رَسُولُ',
  'قال رسول',
  'قَالَ أَبُو',
  'قال أبو',
  'قَالَ أَمِيرُ',
  'قال أمير',
  'قُلْتُ',
  'قلت',
  'طَلَبُ',
  'طلب',
  'سُئِلَ',
  'سئل',
  'سَمِعْتُ',
  'سمعت',
  'لَوَدِدْتُ',
  'لوددت',
  'تَفَقَّهُوا',
  'تفقهوا',
  'عَلَيْكُمْ',
  'عليكم',
  'قَالَ لَهُ',
  'قال له',
  'سَادَةُ',
  'سادة',
  'إذا',
  'من ',
  'إن ',
  'لا ',
  'ما ',
]

const arabicChainStarts = [
  'حَدَّث',
  'حدث',
  'أَخْبَر',
  'أخبر',
  'عَنْ ',
  'عن ',
  'مُحَمَّدُ بْنُ يَحْيَى',
  'محمد بن',
]

export function segmentHadithText(input: {
  text: string
  language: string
  direction: TextDirection
  confidenceThreshold?: number
}): HadithTextSegmentationResult {
  const text = normalizeWhitespace(input.text)
  const threshold = input.confidenceThreshold ?? HADITH_SEGMENTATION_CONFIDENCE_THRESHOLD
  const candidate =
    input.direction === 'rtl' || input.language.toLowerCase().startsWith('ar')
      ? splitArabicHadith(text)
      : splitEnglishHadith(text)

  if (!candidate || candidate.confidence < threshold) {
    return {
      status: 'unsegmented',
      language: input.language,
      direction: input.direction,
      confidence: candidate?.confidence ?? 0,
      method: 'deterministic',
      reason: candidate?.reason ?? 'no reliable hadith attribution boundary found',
      segments: [{ text }],
    }
  }

  return {
    status: 'segmented',
    language: input.language,
    direction: input.direction,
    confidence: candidate.confidence,
    method: 'deterministic',
    reason: candidate.reason,
    segments: [
      {
        text: candidate.attribution,
        semanticRole: 'hadith_attribution',
        confidence: candidate.confidence,
        method: 'deterministic',
      },
      {
        text: candidate.body,
        semanticRole: 'hadith_body',
        confidence: candidate.confidence,
        method: 'deterministic',
      },
    ],
  }
}

function splitEnglishHadith(text: string): SplitCandidate | null {
  const quoteIndex = findFirstQuoteIndex(text)

  if (quoteIndex > 0) {
    const attribution = trimBoundary(text.slice(0, quoteIndex))
    const body = trimQuoteBoundary(text.slice(quoteIndex))
    const confidence = scoreEnglishSplit(attribution, body, true)

    return {
      attribution,
      body,
      confidence,
      reason: 'split at first quoted matn after English narration cue',
    }
  }

  for (const cue of englishFollowingCues) {
    const index = text.toLowerCase().indexOf(cue)

    if (index < 0) {
      continue
    }

    const splitIndex = index + cue.length
    const attribution = trimBoundary(text.slice(0, splitIndex))
    const body = trimBodyBoundary(text.slice(splitIndex))
    const confidence = scoreEnglishSplit(attribution, body, false)

    return {
      attribution,
      body,
      confidence,
      reason: `split after English narration cue "${cue}"`,
    }
  }

  const candidates = [...text.matchAll(/\b(?:He|he)\s+said:\s+/g)]
    .map((match) => {
      const markerStart = match.index
      const markerEnd = markerStart + match[0].length

      if (markerStart < 0) {
        return null
      }

      const attribution = trimBoundary(text.slice(0, markerEnd))
      const body = trimBodyBoundary(text.slice(markerEnd))
      const confidence = scoreEnglishSplit(attribution, body, false)

      return {
        attribution,
        body,
        confidence,
        reason: 'split after English "He said" narration boundary',
      }
    })
    .filter((candidate): candidate is SplitCandidate => Boolean(candidate))
    .filter((candidate) => candidate.body.length > 0 && candidate.attribution.length > 0)

  return (
    candidates.toSorted((left, right) => right.confidence - left.confidence)[0] ?? null
  )
}

function splitArabicHadith(text: string): SplitCandidate | null {
  const candidates = [...text.matchAll(/(?:^|\s)(?:قَالَ|قالَ|قال)\s*[:：،]?\s+/gu)]
    .map((match) => {
      const markerStart = match.index
      const markerEnd = markerStart + match[0].length

      if (markerStart < 0) {
        return null
      }

      const attribution = trimBoundary(text.slice(0, markerEnd))
      const body = trimBoundary(text.slice(markerEnd))
      const confidence = scoreArabicSplit(attribution, body, text)

      return {
        attribution,
        body,
        confidence,
        reason: 'split at Arabic قال boundary after narration chain',
      }
    })
    .filter((candidate): candidate is SplitCandidate => Boolean(candidate))
    .filter((candidate) => candidate.body.length > 0 && candidate.attribution.length > 0)

  if (candidates.length === 0) {
    return null
  }

  return (
    candidates.toSorted((left, right) => right.confidence - left.confidence)[0] ?? null
  )
}

function scoreEnglishSplit(attribution: string, body: string, hasQuote: boolean): number {
  if (!attribution || body.length < 12) {
    return 0.2
  }

  let score = hasQuote ? 0.83 : 0.76
  const lowerAttribution = attribution.toLowerCase()

  if (englishFollowingCues.some((cue) => lowerAttribution.includes(cue))) {
    score += 0.1
  }

  if (englishNarrationCues.some((cue) => lowerAttribution.includes(cue))) {
    score += 0.05
  }

  if (englishSpeakerCues.some((cue) => lowerAttribution.includes(cue))) {
    score += 0.05
  }

  if (englishBodyStarts.some((start) => body.toLowerCase().startsWith(start))) {
    score += 0.1
  }

  if (/^\d+\./.test(attribution)) {
    score += 0.02
  }

  if (body.length > attribution.length * 0.18) {
    score += 0.03
  }

  if (
    !hasQuote &&
    englishChainStarts.some((start) => body.toLowerCase().startsWith(start))
  ) {
    score -= 0.12
  }

  return clampConfidence(score)
}

function scoreArabicSplit(attribution: string, body: string, fullText: string): number {
  if (!attribution || body.length < 10) {
    return 0.2
  }

  const bodyRatio = body.length / fullText.length
  const hasStrongBodyStart = arabicBodyStarts.some((cue) => body.startsWith(cue))
  const hasChainCue = arabicChainCues.some((cue) => attribution.includes(cue))
  let score = 0.72

  if (hasChainCue) {
    score += 0.08
  }

  if (hasStrongBodyStart) {
    score += 0.12
  }

  if (!arabicChainStarts.some((cue) => body.startsWith(cue))) {
    score += 0.05
  }

  if (bodyRatio >= 0.25 && bodyRatio <= 0.85) {
    score += 0.06
  }

  if (/^\d+ـ/.test(attribution)) {
    score += 0.02
  }

  if (bodyRatio < 0.18 && !hasStrongBodyStart) {
    score -= 0.16
  }

  if (!hasChainCue) {
    score -= 0.18
  }

  return clampConfidence(score)
}

function findFirstQuoteIndex(text: string): number {
  const indexes = ['“', '"']
    .map((quote) => text.indexOf(quote))
    .filter((index) => index >= 0)
  return indexes.length > 0 ? Math.min(...indexes) : -1
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function trimBoundary(text: string): string {
  return text
    .trim()
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim()
}

function trimBodyBoundary(text: string): string {
  return trimBoundary(text)
    .replace(/^[.:;\s]+/, '')
    .trim()
}

function trimQuoteBoundary(text: string): string {
  return trimBoundary(text)
    .replace(/^[“"]\s*/, '')
    .replace(/\s*[”"]$/, '')
    .trim()
}

function clampConfidence(value: number): number {
  return Math.max(0, Math.min(0.99, Number(value.toFixed(2))))
}
