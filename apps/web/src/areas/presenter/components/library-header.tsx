import { FilePlus2, ListPlus } from 'lucide-react'
import type { MouseEvent } from 'react'

import { Button } from '@wilayah/ui/components'

import type { LibraryEditorController } from '../hooks'

/** The Library's title and the two ways to create content: custom text and a recitation set. */
export function LibraryHeader({ editor }: { editor: LibraryEditorController }) {
  const { active } = editor.state
  const textOpen = active?.kind === 'text'
  const setOpen = active?.kind === 'set' && active.deckId === null

  return (
    <div className="flex shrink-0 items-center justify-between gap-2">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
        Library
      </h2>
      <div className="flex items-center gap-1" data-library-editor-buttons="true">
        <Button
          aria-expanded={textOpen}
          data-library-editor-open="text"
          onClick={(event: MouseEvent<HTMLButtonElement>) =>
            editor.toggle({ kind: 'text' }, event.currentTarget)
          }
          size="sm"
          title="Write custom text, an announcement or a timer"
          type="button"
        >
          <FilePlus2 aria-hidden="true" size={14} />
          New text
        </Button>
        <Button
          aria-expanded={setOpen}
          data-library-editor-open="set"
          onClick={(event: MouseEvent<HTMLButtonElement>) =>
            editor.toggle({ kind: 'set', deckId: null }, event.currentTarget)
          }
          size="sm"
          title="Create a noha, matam, marshiya or qasida set"
          type="button"
        >
          <ListPlus aria-hidden="true" size={14} />
          New set
        </Button>
      </div>
    </div>
  )
}
