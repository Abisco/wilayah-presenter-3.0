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

// Reads the physical key: Option+1 on a Mac reports a symbol as `key`.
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

/** What the key was pressed on, without the DOM. */
export interface LibraryTabKeyTarget {
  inDialog?: boolean
  isContentEditable?: boolean
  isLibrarySearch?: boolean
  tagName?: string
}

function isEditableTarget(target: LibraryTabKeyTarget): boolean {
  const tagName = target.tagName?.toLowerCase()

  return (
    target.isContentEditable === true ||
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select'
  )
}

/** The digit to handle, or null to leave the key alone: not in other text fields or dialogs, nor without a tab. */
export function resolveLibraryTabKey(input: {
  descriptor: LibraryTabKeyDescriptor
  surface: 'console' | 'output'
  tabExists: (digit: number) => boolean
  target: LibraryTabKeyTarget | null
}): number | null {
  const { descriptor, surface, tabExists, target } = input
  const digit = getLibraryTabKeyDigit(descriptor)

  if (digit === null || surface !== 'console' || !tabExists(digit)) {
    return null
  }

  if (
    target &&
    (target.inDialog || (isEditableTarget(target) && !target.isLibrarySearch))
  ) {
    return null
  }

  return digit
}
