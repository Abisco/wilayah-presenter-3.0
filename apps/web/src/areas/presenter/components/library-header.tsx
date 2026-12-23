import { ListPlus } from 'lucide-react'
import type { MouseEvent } from 'react'

import { Button } from '@wilayah/ui/components'

import type { LibraryEditorController } from '../hooks'

/** The Library's title and the way to create a recitation set. Notices have their own tab (#233). */
export function LibraryHeader({ editor }: { editor: LibraryEditorController }) {
  const { active } = editor.state
  const setOpen = active !== null && active.deckId === null

  return (
    <div className="flex shrink-0 items-center justify-between gap-2">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
        Library
      </h2>
      <div className="flex items-center gap-1" data-library-editor-buttons="true">
        <Button
          aria-expanded={setOpen}
          data-library-editor-open="set"
          onClick={(event: MouseEvent<HTMLButtonElement>) =>
            editor.toggle({ deckId: null }, event.currentTarget)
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
