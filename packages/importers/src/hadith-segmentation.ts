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
]

const englishNarrationCues = [
  'has narrated from',
  'narrated from',
  'who has said',
  'who said',
  'has said',
  'from',
]

const arabicChainCues = [' عَنْ ', ' حَدَّث', ' أَخْبَر', ' رَوَاهُ ', ' رَفَعَهُ ']

const arabicBodyStarts = [
  'قَالَ رَسُولُ',
  'قَالَ أَبُو',
  'قَالَ أَمِيرُ',
  'طَلَبُ',
  'سُئِلَ',
  'سَمِعْتُ',
  'لَوَدِدْتُ',
  'تَفَقَّهُوا',
  'عَلَيْكُمْ',
  'قَالَ لَهُ',
]

const arabicChainStarts = ['حَدَّث', 'أَخْبَر', 'عَنْ ', 'مُحَمَّدُ بْنُ يَحْيَى']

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

  return null
}

function splitArabicHadith(text: string): SplitCandidate | null {
  const candidates = [...text.matchAll(/\sقَالَ\s+/gu)]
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

  return candidates.toSorted((left, right) => right.confidence - left.confidence)[0] ?? null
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

  if (/^\d+\./.test(attribution)) {
    score += 0.02
  }

  if (body.length > attribution.length * 0.18) {
    score += 0.03
  }

  return clampConfidence(score)
}

function scoreArabicSplit(attribution: string, body: string, fullText: string): number {
  if (!attribution || body.length < 10) {
    return 0.2
  }

  const bodyRatio = body.length / fullText.length
  const hasStrongBodyStart = arabicBodyStarts.some((cue) => body.startsWith(cue))
  let score = 0.72

  if (arabicChainCues.some((cue) => attribution.includes(cue))) {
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

  return clampConfidence(score)
}

function findFirstQuoteIndex(text: string): number {
  const indexes = ['“', '"'].map((quote) => text.indexOf(quote)).filter((index) => index >= 0)
  return indexes.length > 0 ? Math.min(...indexes) : -1
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function trimBoundary(text: string): string {
  return text.trim().replace(/\s+([.,;:!?])/g, '$1').trim()
}

function trimBodyBoundary(text: string): string {
  return trimBoundary(text).replace(/^[.:;\s]+/, '').trim()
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
