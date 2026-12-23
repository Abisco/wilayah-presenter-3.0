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

/** What the key was pressed on, described without the DOM so the rule can be tested. */
export interface LibraryTabKeyTarget {
  /** Inside a dialog or popover, which keeps its own keys. */
  inDialog?: boolean
  isContentEditable?: boolean
  /** The Library search box, the one text field where Alt plus a digit switches tabs. */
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

/**
 * The tab Alt plus a digit opens, or null to leave the key alone. Only the console surface
 * handles it, only when a tab has that digit, and never in another text field (the prepared
 * text editor must still type Option+digit symbols) or behind a dialog.
 */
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
