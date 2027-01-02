import { useState } from 'react'

import type { ModelD } from './model'
import { SetEditor } from './set-editor'
import { ScopeAdd } from './ui'

export function DuaPicker({
  model,
  value,
  onPick,
}: {
  model: ModelD
  value: string
  onPick: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const current = model.lookup(value)
  const start = { sequenceId: current.id, index: 0 }
  const unsaved = !model.isSaved(start)

  return (
    <>
      <div className="flex shrink-0 items-center gap-2">
        <select
          aria-label="Dua, ziyarat or set"
          className="h-8 min-w-0 flex-1 rounded-compact border border-line bg-paper px-2 text-sm"
          value={value}
          onChange={(event) => onPick(event.target.value)}
        >
          <optgroup label="Duas and ziyarat">
            {model.corpus.duas.map((dua) => (
              <option key={dua.id} value={dua.id}>
                {dua.title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Sets">
            {model.sets.map((set) => (
              <option key={set.id} value={set.id}>
                {set.title}
              </option>
            ))}
          </optgroup>
        </select>
        <ScopeAdd
          label={current.group === 'set' ? 'Set' : 'Dua'}
          disabled={unsaved}
          title={`Add the whole ${current.group === 'set' ? 'set' : 'dua'} (${current.slides.length} slides) as one Queue entry`}
          onClick={() => model.addToQueue(start, current.slides.length - 1)}
        />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          className="h-8 shrink-0 rounded-compact border border-line bg-surface px-2.5 text-xs font-medium hover:bg-soft"
          onClick={() => setEditing(true)}
        >
          New set
        </button>
        {unsaved ? (
          <p className="flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-compact border border-saffron bg-saffron/10 px-2 py-0.5 text-xs">
            <span className="min-w-0 flex-1">
              Sample set. Save it to your library first.
            </span>
            <button
              type="button"
              data-no-present
              className="h-7 shrink-0 rounded-compact bg-ink px-2.5 font-semibold text-paper"
              onClick={() => model.saveSet(current.id)}
            >
              Save set
            </button>
          </p>
        ) : (
          <span className="min-w-0 flex-1 truncate text-xs text-muted">
            Your own slides, e.g. a noha chorus
          </span>
        )}
      </div>
      {editing ? <SetEditor model={model} onClose={() => setEditing(false)} /> : null}
    </>
  )
}
