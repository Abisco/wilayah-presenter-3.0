export interface RevealGeometry {
  nodeBottom: number
  nodeTop: number
  scrollTop: number
  scrollerBottom: number
  scrollerTop: number
}

/** The smallest scrollTop that shows the node, or null when it is already inside the scroller. */
export function getRevealedScrollTop(geometry: RevealGeometry): number | null {
  const { nodeBottom, nodeTop, scrollTop, scrollerBottom, scrollerTop } = geometry

  if (nodeBottom > scrollerBottom) {
    return scrollTop + Math.min(nodeBottom - scrollerBottom, nodeTop - scrollerTop)
  }

  return nodeTop < scrollerTop ? scrollTop - (scrollerTop - nodeTop) : null
}

/** Scrolls only the nearest scrolling ancestor. scrollIntoView would also scroll the page and move the stage. */
export function revealWithinScroller(node: HTMLElement): void {
  let scroller = node.parentElement

  while (
    scroller &&
    !(
      /auto|scroll/.test(getComputedStyle(scroller).overflowY) &&
      scroller.scrollHeight > scroller.clientHeight
    )
  ) {
    scroller = scroller.parentElement
  }

  if (!scroller) {
    return
  }

  const scrollerRect = scroller.getBoundingClientRect()
  const nodeRect = node.getBoundingClientRect()
  const next = getRevealedScrollTop({
    nodeBottom: nodeRect.bottom,
    nodeTop: nodeRect.top,
    scrollTop: scroller.scrollTop,
    scrollerBottom: scrollerRect.bottom,
    scrollerTop: scrollerRect.top,
  })

  if (next !== null) {
    scroller.scrollTop = next
  }
}
