;(() => {
  const stage = document.querySelector('section[aria-label^="Live output"]')
  const viewport = { width: innerWidth, height: innerHeight }
  const page = {
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }
  if (!stage)
    return JSON.stringify({
      viewport,
      page,
      stage: null,
      layout: null,
      title: null,
      blocks: [],
    })

  const toBox = (rect) => ({
    left: Math.round(rect.left),
    top: Math.round(rect.top),
    right: Math.round(rect.right),
    bottom: Math.round(rect.bottom),
  })
  const visibleBoxFor = (element) => {
    const box = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
    for (let node = element; node && stage.contains(node); node = node.parentElement) {
      const style = getComputedStyle(node)
      const rect = node.getBoundingClientRect()
      if (style.overflowX !== 'visible') {
        box.left = Math.max(box.left, rect.left)
        box.right = Math.min(box.right, rect.right)
      }
      if (style.overflowY !== 'visible') {
        box.top = Math.max(box.top, rect.top)
        box.bottom = Math.min(box.bottom, rect.bottom)
      }
    }
    return toBox(box)
  }
  const blockSelector = '[lang], [data-output-work-footer]'
  const blocks = [...stage.querySelectorAll(blockSelector)]
    .filter((element) => element.innerText.trim() !== '')
    .filter((element) => !stage.contains(element.parentElement.closest(blockSelector)))
    .map((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return {
        kind: element.getAttribute('lang') ?? 'footer',
        text: element.innerText.trim().slice(0, 48),
        fontPx: parseFloat(getComputedStyle(element).fontSize),
        box: toBox(range.getBoundingClientRect()),
        visibleBox: visibleBoxFor(element),
      }
    })

  return JSON.stringify({
    viewport,
    page,
    stage: toBox(stage.getBoundingClientRect()),
    layout: stage.dataset.layout ?? null,
    title: stage.getAttribute('aria-label').replace('Live output: ', ''),
    blocks,
  })
})()
