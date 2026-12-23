export interface BudgetOptions {
  root?: Element
  columns?: Record<string, string>
  tabs?: string
  rows?: string
  rowItems?: string
}

export interface Budget {
  viewport: string
  firstScreenControls: number
  buttons: number
  inputs: number
  chromeControls: number
  totalChromeControls: number
  allVisibleControls: number
  columns: {
    name: string
    scrollHeight: number
    clientHeight: number
    scrolls: boolean
  }[]
  anyColumnScrolls: boolean
  tabRows: number
  listRows: { visible: number; total: number }
  stage: string
}

const interactive = 'button, input, select, textarea, summary, a[href], [role="button"]'

const defaultColumns = {
  library: '[data-column="library"]',
  stage: '[data-column="stage"]',
  right: '[data-column="right"]',
}

function isVisible(element: Element): boolean {
  const rect = element.getBoundingClientRect()
  const style = getComputedStyle(element)

  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.visibility !== 'hidden' &&
    Number(style.opacity) > 0 &&
    !element.closest('[aria-hidden="true"], [data-proto-chrome]')
  )
}

function onFirstScreen(element: Element): boolean {
  const rect = element.getBoundingClientRect()

  return (
    rect.bottom > 0 &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth
  )
}

function scrollParent(element: Element): Element | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY

    if (
      (overflow === 'auto' || overflow === 'scroll') &&
      node.scrollHeight > node.clientHeight
    ) {
      return node
    }
  }

  return null
}

export function measureBudget(options: BudgetOptions = {}): Budget {
  const root = options.root ?? document.body
  const controls = [...root.querySelectorAll(interactive)].filter(isVisible)
  const first = controls.filter(onFirstScreen)
  const columns = Object.entries(options.columns ?? defaultColumns).flatMap(
    ([name, selector]) => {
      const element = document.querySelector(selector)

      return element
        ? [
            {
              name,
              scrollHeight: element.scrollHeight,
              clientHeight: element.clientHeight,
              scrolls: element.scrollHeight > element.clientHeight + 1,
            },
          ]
        : []
    },
  )
  const tabs = [...document.querySelectorAll(options.tabs ?? '[data-tab]')]
  const rows = [
    ...document.querySelectorAll(
      options.rows ?? '[data-column="library"] [data-list-row]',
    ),
  ]
  const rowItems = options.rowItems ?? '[data-list-row]'
  const chrome = first.filter((element) => !element.closest(rowItems))
  const stage = document.querySelector('[data-stage]')?.getBoundingClientRect()
  const visibleRows = rows.filter((row) => {
    const rect = row.getBoundingClientRect()
    const box = (scrollParent(row) ?? document.documentElement).getBoundingClientRect()
    const top = Math.max(box.top, 0)
    const bottom = Math.min(box.bottom, window.innerHeight)

    return isVisible(row) && rect.top >= top - 1 && rect.bottom <= bottom + 1
  })

  return {
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    firstScreenControls: first.length,
    buttons: first.filter(
      (element) => element.tagName === 'BUTTON' || element.tagName === 'SUMMARY',
    ).length,
    inputs: first.filter((element) =>
      ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName),
    ).length,
    chromeControls: chrome.length,
    totalChromeControls: controls.filter((element) => !element.closest(rowItems)).length,
    allVisibleControls: controls.length,
    columns,
    anyColumnScrolls: columns.some((column) => column.scrolls),
    tabRows: new Set(
      tabs.map((tab) => Math.round((tab as HTMLElement).getBoundingClientRect().top)),
    ).size,
    listRows: { visible: visibleRows.length, total: rows.length },
    stage: stage
      ? `${Math.round(stage.left)},${Math.round(stage.top)} ${Math.round(stage.width)}x${Math.round(stage.height)}`
      : 'none',
  }
}
