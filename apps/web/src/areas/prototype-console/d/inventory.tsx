import { useMemo, useState } from 'react'

import { inventory, type Tier } from './inventory-data'

const tiers: Tier[] = ['Live', 'In context', 'Setup', 'Cut candidate']
const decisions = [
  '',
  'Agree',
  'Move to Live',
  'Move to In context',
  'Move to Setup',
  'Cut',
] as const
const storageKey = 'console-reset-a.decisions'

function loadDecisions(): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey) ?? '{}') as Record<
      string,
      string
    >
  } catch {
    return {}
  }
}

const tierStyle: Record<Tier, string> = {
  Live: 'bg-green text-surface',
  'In context': 'bg-saffron/20 text-ink',
  Setup: 'bg-soft text-ink',
  'Cut candidate': 'bg-red/15 text-red',
}

export function InventoryView() {
  const [filter, setFilter] = useState<Tier | 'All' | 'Not built'>('All')
  const [chosen, setChosen] = useState(loadDecisions)
  const counts = useMemo(
    () =>
      Object.fromEntries(
        tiers.map((tier) => [tier, inventory.filter((row) => row.tier === tier).length]),
      ),
    [],
  )
  const rows = inventory.filter((row) =>
    filter === 'All'
      ? true
      : filter === 'Not built'
        ? row.built === 'not built'
        : row.tier === filter,
  )

  function choose(key: string, value: string) {
    const next = { ...chosen, [key]: value }
    setChosen(next)

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // Storage can be blocked in private windows; decisions then last for this page only.
    }
  }

  function copy() {
    const lines = inventory
      .filter((row) => chosen[`${row.area}:${row.control}`])
      .map(
        (row) =>
          `- ${row.area}: ${row.control} (proposed ${row.tier}) -> ${chosen[`${row.area}:${row.control}`]}`,
      )

    void navigator.clipboard.writeText(lines.join('\n') || 'No decisions yet.')
  }

  return (
    <div id="console-root" className="min-h-dvh bg-paper px-4 pb-16 pt-4 text-ink">
      <header className="mb-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="text-lg font-semibold">
          Feature inventory: every control the shipped console has
        </h1>
        <p className="text-sm text-muted">
          {inventory.length} rows. Pick Agree, a different tier, or Cut per control.
          Decisions stay in this browser; Copy decisions exports them.
        </p>
      </header>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        {(['All', ...tiers, 'Not built'] as const).map((entry) => (
          <button
            key={entry}
            type="button"
            aria-pressed={filter === entry}
            className={`rounded-compact border px-2.5 py-1 ${filter === entry ? 'border-ink bg-ink text-paper' : 'border-line bg-surface'}`}
            onClick={() => setFilter(entry)}
          >
            {entry}
            {entry !== 'All' && entry !== 'Not built' ? ` (${counts[entry]})` : ''}
          </button>
        ))}
        <button
          type="button"
          className="ml-auto rounded-compact border border-line bg-surface px-2.5 py-1"
          onClick={copy}
        >
          Copy decisions
        </button>
      </div>
      <div className="overflow-x-auto rounded-panel border border-line bg-surface">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead className="bg-soft text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="p-2">Area</th>
              <th className="p-2">Control</th>
              <th className="p-2">Shipped today</th>
              <th className="p-2">Proposed tier</th>
              <th className="p-2">Where in prototype D</th>
              <th className="p-2">Built</th>
              <th className="p-2">Your call</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = `${row.area}:${row.control}`

              return (
                <tr key={key} className="border-t border-line align-top">
                  <td className="p-2 text-muted">{row.area}</td>
                  <td className="p-2 font-medium">
                    {row.control}
                    {row.note ? (
                      <p className="mt-0.5 text-xs font-normal text-muted">{row.note}</p>
                    ) : null}
                  </td>
                  <td className="p-2 text-muted">{row.shipped}</td>
                  <td className="p-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tierStyle[row.tier]}`}
                    >
                      {row.tier}
                    </span>
                  </td>
                  <td className="p-2">{row.where}</td>
                  <td className="p-2 text-muted">{row.built}</td>
                  <td className="p-2">
                    <select
                      aria-label={`Decision for ${row.control}`}
                      className="h-7 rounded-compact border border-line bg-surface px-1 text-xs"
                      value={chosen[key] ?? ''}
                      onChange={(event) => choose(key, event.target.value)}
                    >
                      {decisions.map((decision) => (
                        <option key={decision} value={decision}>
                          {decision || 'Undecided'}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
