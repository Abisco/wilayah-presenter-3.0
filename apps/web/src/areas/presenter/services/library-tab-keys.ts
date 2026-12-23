export interface LibraryTabKeyDescriptor {
  altKey?: boolean
  code?: string
  ctrlKey?: boolean
  isComposing?: boolean
  keyCode?: number
  metaKey?: boolean
  shiftKey?: boolean
}

const digitCodePattern = /^Digit([1-9])$/

// Reads the physical key: Option+1 on a Mac reports `key` as a symbol and would type it.
export function getLibraryTabKeyDigit(
  descriptor: LibraryTabKeyDescriptor,
): number | null {
  if (
    !descriptor.altKey ||
    descriptor.ctrlKey ||
    descriptor.metaKey ||
    descriptor.shiftKey ||
    descriptor.isComposing ||
    descriptor.keyCode === 229
  ) {
    return null
  }

  const match = digitCodePattern.exec(descriptor.code ?? '')

  return match?.[1] ? Number(match[1]) : null
}
