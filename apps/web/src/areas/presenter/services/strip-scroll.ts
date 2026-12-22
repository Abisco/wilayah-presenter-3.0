export interface StripCenterGeometry {
  readonly containerLeft: number
  readonly containerWidth: number
  readonly itemLeft: number
  readonly itemWidth: number
  readonly scrollLeft: number
}

export function centeredStripScrollLeft(geometry: StripCenterGeometry): number {
  const itemOffset = geometry.itemLeft - geometry.containerLeft + geometry.scrollLeft

  return Math.max(0, itemOffset - (geometry.containerWidth - geometry.itemWidth) / 2)
}

/** Scrolls only the strip. scrollIntoView would also scroll the console and the page. */
export function centerStripItem(strip: HTMLElement, item: HTMLElement): void {
  const stripRect = strip.getBoundingClientRect()
  const itemRect = item.getBoundingClientRect()

  strip.scrollTo({
    behavior: 'smooth',
    left: centeredStripScrollLeft({
      containerLeft: stripRect.left,
      containerWidth: stripRect.width,
      itemLeft: itemRect.left,
      itemWidth: itemRect.width,
      scrollLeft: strip.scrollLeft,
    }),
  })
}
