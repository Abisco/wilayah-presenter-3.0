import { useEffect, useState } from 'react'

import { measureBudget, type Budget } from './budget'

export function BudgetPanel() {
  const [budget, setBudget] = useState<Budget | null>(null)

  useEffect(() => {
    const measure = () =>
      setBudget(
        measureBudget({ root: document.getElementById('console-root') ?? document.body }),
      )
    const timer = window.setInterval(measure, 800)

    Object.assign(window, {
      __budget: () =>
        measureBudget({ root: document.getElementById('console-root') ?? document.body }),
    })
    measure()
    return () => window.clearInterval(timer)
  }, [])

  if (!budget) {
    return null
  }

  const scrolls = budget.columns
    .filter((column) => column.scrolls)
    .map((column) => column.name)

  return (
    <p
      data-proto-chrome
      className="mx-2 min-w-0 truncate rounded-compact bg-black/85 px-3 py-1 font-mono text-[11px] text-white"
    >
      {budget.viewport} · controls {budget.firstScreenControls} ({budget.buttons}b{' '}
      {budget.inputs}i) · tab rows {budget.tabRows} · rows {budget.listRows.visible} ·{' '}
      {scrolls.length > 0 ? `SCROLLS: ${scrolls.join(', ')}` : 'no column scrolls'}
    </p>
  )
}
