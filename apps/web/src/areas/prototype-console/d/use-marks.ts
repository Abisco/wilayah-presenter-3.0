import { useCallback, useState } from 'react'

import { applyFormat, type Mark, type MarkPatch, type MarkRange } from './marks'

const noMarks: Mark[] = []
const LIMIT = 50

interface Change {
  key: string
  before: Mark[]
}

export interface State {
  marks: Record<string, Mark[]>
  history: Change[]
}

// Display-only marks per slide, with a history so the last change (on a live slide too) can be undone.
export function useMarks(initial?: State) {
  const [state, setState] = useState<State>(initial ?? { marks: {}, history: [] })

  // A null range clears every mark on the slide.
  const format = useCallback(
    (key: string, range: MarkRange | null, patch: MarkPatch) =>
      setState((current) => {
        const before = current.marks[key] ?? noMarks
        const next = range ? applyFormat(before, range, patch) : []

        if (JSON.stringify(next) === JSON.stringify(before)) {
          return current
        }

        return {
          marks: { ...current.marks, [key]: next },
          history: [...current.history.slice(-(LIMIT - 1)), { key, before }],
        }
      }),
    [],
  )

  const undo = useCallback(
    () =>
      setState((current) => {
        const last = current.history[current.history.length - 1]

        return last
          ? {
              marks: { ...current.marks, [last.key]: last.before },
              history: current.history.slice(0, -1),
            }
          : current
      }),
    [],
  )

  return {
    marks: state.marks,
    format,
    undo,
    history: state.history,
    undoKey: state.history[state.history.length - 1]?.key ?? null,
  }
}
