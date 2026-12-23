export interface SequentialContentId {
  /** Everything up to and including the `:hadith:` or `:passage:` marker. */
  prefix: string
  number: number
  /** Digits to pad to, kept when the source writes `007`. */
  width: number
}

const sequentialContentIdPattern = /^(.*:(?:passage|hadith):)(\d+)$/

export function parseSequentialContentId(contentId: string): SequentialContentId | null {
  const match = sequentialContentIdPattern.exec(contentId)
  const prefix = match?.[1]
  const digits = match?.[2]

  if (!prefix || !digits) {
    return null
  }

  const number = Number(digits)

  return Number.isSafeInteger(number)
    ? { number, prefix, width: digits.startsWith('0') ? digits.length : 1 }
    : null
}

export function formatSequentialContentId(
  sequence: Pick<SequentialContentId, 'prefix' | 'width'>,
  number: number,
): string | null {
  if (!Number.isSafeInteger(number) || number < 1) {
    return null
  }

  return `${sequence.prefix}${String(number).padStart(sequence.width, '0')}`
}

export function getSequentialContentIdAt(
  contentId: string,
  offset: 1 | -1,
): string | null {
  const sequence = parseSequentialContentId(contentId)

  return sequence ? formatSequentialContentId(sequence, sequence.number + offset) : null
}
