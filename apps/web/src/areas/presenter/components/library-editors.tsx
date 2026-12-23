import { ArrowLeft } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import { CustomContentPanel } from '../../custom-content'
import type { CustomContentPanelProps } from '../../custom-content'
import { DeckBuilderPanel } from '../../deck-builder'
import type { DeckBuilderPanelProps, DeckSetDraft } from '../../deck-builder'
import type { LibraryEditorController } from '../hooks'
import {
  browserOnlySaveLabel,
  browserOnlySetNotice,
  findDeckOfSet,
  getBrowserOnlySaveMessage,
  getLibraryEditorKey,
  getLibraryEditorTitle,
  shouldCloseEditorOnKey,
} from '../services'
import type { LibraryEditorTarget } from '../services'

export interface LibraryEditorsProps {
  /** Ids of the sets the cloud library holds; any other set opened for editing lives only in this browser. */
  cloudDeckIds: ReadonlySet<string>
  controller: LibraryEditorController
  customContent: CustomContentPanelProps
  deck: Omit<DeckBuilderPanelProps, 'initialDeck'>
}

/**
 * The existing custom text and deck builder panels, shown in place of the Library list. Each
 * editor the operator has used stays mounted while hidden, so closing one never drops a draft.
 */
export function LibraryEditors({
  cloudDeckIds,
  controller,
  customContent,
  deck,
}: LibraryEditorsProps) {
  const { active, opened } = controller.state
  const activeKey = active ? getLibraryEditorKey(active) : null

  return (
    <>
      {opened.map((target) => {
        const key = getLibraryEditorKey(target)
        const draft = findDraft(target, deck.savedDecks)

        return (
          <LibraryEditorView
            key={key}
            onClose={controller.closeAndRestoreFocus}
            open={key === activeKey}
            targetKey={key}
            title={getLibraryEditorTitle(target, draft?.title ?? null)}
          >
            {target.kind === 'text' ? (
              <CustomContentPanel {...customContent} />
            ) : (
              <DeckBuilderPanel
                {...deck}
                {...(draft ? { initialDeck: draft } : {})}
                {...(draft && !cloudDeckIds.has(draft.id)
                  ? {
                      notice: browserOnlySetNotice,
                      saveDeckUnavailableMessage: getBrowserOnlySaveMessage(
                        deck.saveDeckUnavailableMessage ?? '',
                      ),
                      saveLabel: browserOnlySaveLabel,
                    }
                  : {})}
              />
            )}
          </LibraryEditorView>
        )
      })}
    </>
  )
}

function findDraft(
  target: LibraryEditorTarget,
  decks: readonly DeckSetDraft[],
): DeckSetDraft | null {
  return target.kind === 'set' && target.deckId
    ? findDeckOfSet(decks, target.deckId)
    : null
}

interface LibraryEditorViewProps {
  children: ReactNode
  onClose: () => void
  open: boolean
  targetKey: string
  title: string
}

// Not modal: the stage, status row and Queue stay usable while an editor is open.
function LibraryEditorView({
  children,
  onClose,
  open,
  targetKey,
  title,
}: LibraryEditorViewProps) {
  const titleId = useId()
  const backRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    if (open && !wasOpen.current) {
      backRef.current?.focus({ preventScroll: true })
    }

    wasOpen.current = open
  }, [open])

  function closeOnEscape(event: KeyboardEvent<HTMLElement>): void {
    if (
      shouldCloseEditorOnKey({
        defaultPrevented: event.defaultPrevented,
        isComposing: event.nativeEvent.isComposing,
        key: event.key,
      })
    ) {
      event.preventDefault()
      onClose()
    }
  }

  return (
    <section
      aria-labelledby={titleId}
      className={cn('min-h-0 flex-1 flex-col gap-2', open ? 'flex' : 'hidden')}
      data-library-editor={targetKey}
      hidden={!open}
      onKeyDown={closeOnEscape}
      role="dialog"
    >
      <div className="flex shrink-0 items-center gap-2">
        <Button
          onClick={onClose}
          ref={backRef}
          size="sm"
          title="Back to the Library (Esc)"
        >
          <ArrowLeft aria-hidden="true" size={14} />
          Library
        </Button>
        <h3 className="min-w-0 truncate text-sm font-bold text-ink" id={titleId}>
          {title}
        </h3>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
        {children}
      </div>
    </section>
  )
}
