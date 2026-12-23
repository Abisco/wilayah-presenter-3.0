export interface ListRevealGeometry {
  readonly containerHeight: number
  readonly containerTop: number
  readonly itemHeight: number
  readonly itemTop: number
  readonly scrollTop: number
}

// Null when the item is already visible, so a clicked row stays under the pointer.
export function revealedListScrollTop(geometry: ListRevealGeometry): number | null {
  const itemOffset = geometry.itemTop - geometry.containerTop + geometry.scrollTop
  const visibleTop = geometry.scrollTop
  const visibleBottom = geometry.scrollTop + geometry.containerHeight

  if (itemOffset >= visibleTop && itemOffset + geometry.itemHeight <= visibleBottom) {
    return null
  }

  return Math.max(0, itemOffset - (geometry.containerHeight - geometry.itemHeight) / 2)
}

// scrollIntoView would also scroll the console and the page, moving the stage.
export function revealListItem(list: HTMLElement, item: HTMLElement): void {
  const listRect = list.getBoundingClientRect()
  const itemRect = item.getBoundingClientRect()
  const top = revealedListScrollTop({
    containerHeight: listRect.height,
    containerTop: listRect.top,
    itemHeight: itemRect.height,
    itemTop: itemRect.top,
    scrollTop: list.scrollTop,
  })

  if (top !== null) {
    list.scrollTop = top
  }
}

/** Where the list scrolls so a row stays at the same height on screen after rows were added above it. */
export function scrollTopKeepingRow(input: {
  rowTopAfter: number
  rowTopBefore: number
  scrollTop: number
}): number {
  return Math.max(0, input.scrollTop + input.rowTopAfter - input.rowTopBefore)
}

export interface StripRevealGeometry {
  readonly containerLeft: number
  readonly containerWidth: number
  readonly itemLeft: number
  readonly itemWidth: number
  readonly scrollLeft: number
}

// Null when the tab is already fully visible; otherwise the smallest scroll that shows it.
export function revealedStripScrollLeft(geometry: StripRevealGeometry): number | null {
  const itemOffset = geometry.itemLeft - geometry.containerLeft + geometry.scrollLeft
  const visibleRight = geometry.scrollLeft + geometry.containerWidth

  if (itemOffset < geometry.scrollLeft) {
    return Math.max(0, itemOffset)
  }

  if (itemOffset + geometry.itemWidth > visibleRight) {
    return itemOffset + geometry.itemWidth - geometry.containerWidth
  }

  return null
}

// Sideways only, and on the strip itself: scrollIntoView would also move the page.
export function revealStripItem(strip: HTMLElement, item: HTMLElement): void {
  const stripRect = strip.getBoundingClientRect()
  const itemRect = item.getBoundingClientRect()
  const left = revealedStripScrollLeft({
    containerLeft: stripRect.left,
    containerWidth: stripRect.width,
    itemLeft: itemRect.left,
    itemWidth: itemRect.width,
    scrollLeft: strip.scrollLeft,
  })

  if (left !== null) {
    strip.scrollLeft = left
  }
}
