import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@wilayah/ui/components'

import {
  getCloudSyncStatusClassName,
  getCloudSyncStatusLabel,
} from '../../../lib/cloud-sync-status'
import { decideReplacePrompt } from '../services'
import type { ReplacePromptEvent } from '../services'
import type {
  CustomContentDraft,
  CustomContentKind,
  CustomContentTemplate,
} from '../services'

export interface CustomContentStartsProps {
  /** False when the draft holds text the operator typed or edited since loading something. */
  draftPristine: boolean
  loadedSavedContentId: string | null
  loadedTemplateId: string | null
  onApplySavedContent: (draft: CustomContentDraft) => void
  onApplyTemplate: (template: CustomContentTemplate) => void
  savedContent: readonly CustomContentDraft[]
  templates: readonly CustomContentTemplate[]
}

type PendingLoad =
  | { kind: 'template'; template: CustomContentTemplate }
  | { kind: 'saved'; draft: CustomContentDraft }

const chipClass =
  'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron'

/**
 * Quick starts and saved items load into the draft. Loading over text the operator typed or
 * edited asks first, and the question has its own button, so a click on a chip never clears
 * the draft by itself.
 */
export function CustomContentStarts({
  draftPristine,
  loadedSavedContentId,
  loadedTemplateId,
  onApplySavedContent,
  onApplyTemplate,
  savedContent,
  templates,
}: CustomContentStartsProps) {
  const [pending, setPending] = useState<PendingLoad | null>(null)
  const keepButtonRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (pending) {
      keepButtonRef.current?.focus({ preventScroll: true })
    }
  }, [pending])

  function request(load: PendingLoad, opener: HTMLElement): void {
    if (draftPristine) {
      apply(load)
      return
    }

    openerRef.current = opener
    setPending(load)
  }

  function apply(load: PendingLoad): void {
    if (load.kind === 'template') {
      onApplyTemplate(load.template)
    } else {
      onApplySavedContent(load.draft)
    }
  }

  function answer(load: PendingLoad, event: ReplacePromptEvent): void {
    const opener = openerRef.current
    const decision = decideReplacePrompt(event, Boolean(opener?.isConnected))
    const target =
      decision.focus === 'opener'
        ? opener
        : document.getElementById('custom-content-title')

    target?.focus({ preventScroll: true })
    openerRef.current = null
    setPending(null)

    if (decision.applyLoad) {
      apply(load)
    }
  }

  const pendingTitle = pending
    ? pending.kind === 'template'
      ? pending.template.title
      : pending.draft.title
    : ''

  return (
    <>
      {templates.length > 0 ? (
        <section aria-label="Announcement templates" className="grid gap-1">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Quick starts
          </h3>
          <div className="flex flex-wrap gap-1">
            {templates.map((template) => {
              const selected = loadedTemplateId === template.id

              return (
                <button
                  aria-pressed={selected}
                  className={[
                    chipClass,
                    selected
                      ? 'border-ink bg-ink text-surface'
                      : 'border-line bg-soft text-ink hover:border-saffron hover:bg-saffron/10',
                  ].join(' ')}
                  key={template.id}
                  onClick={(event) =>
                    request({ kind: 'template', template }, event.currentTarget)
                  }
                  title={
                    template.builtIn
                      ? `${template.title} is built in. Load it, edit the draft, then save as new.`
                      : `${template.title} is saved locally. Load it to update or save as new.`
                  }
                  type="button"
                >
                  {selected ? <Check aria-hidden="true" size={12} /> : null}
                  <span>{template.title}</span>
                  {template.builtIn ? null : <ChipTag selected={selected}>Saved</ChipTag>}
                </button>
              )
            })}
          </div>
        </section>
      ) : null}

      {savedContent.length > 0 ? (
        <details className="group rounded-panel border border-line bg-surface p-2">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">
            Saved items ({savedContent.length})
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 max-h-28 overflow-y-auto pr-1">
            <div className="flex flex-wrap gap-1 pb-1">
              {savedContent.map((draft) => {
                const selected = loadedSavedContentId === draft.id

                return (
                  <button
                    aria-pressed={selected}
                    className={[
                      chipClass,
                      'max-w-56',
                      selected
                        ? 'border-ink bg-ink text-surface'
                        : 'border-line bg-soft text-ink hover:border-saffron hover:bg-saffron/10',
                    ].join(' ')}
                    key={draft.id}
                    onClick={(event) =>
                      request({ kind: 'saved', draft }, event.currentTarget)
                    }
                    title={`Load ${draft.title}`}
                    type="button"
                  >
                    {selected ? <Check aria-hidden="true" size={12} /> : null}
                    <span className="truncate">{draft.title}</span>
                    <ChipTag selected={selected}>
                      {getCustomContentKindLabel(draft.kind)}
                    </ChipTag>
                    {draft.sync ? (
                      <ChipTag
                        selected={selected}
                        unselectedClassName={getCloudSyncStatusClassName(
                          draft.sync.status,
                        )}
                      >
                        {getCloudSyncStatusLabel(draft.sync.status)}
                      </ChipTag>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        </details>
      ) : null}

      {pending ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-compact border border-saffron/60 bg-saffron/10 px-2 py-1.5"
          data-custom-content-replace="true"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              answer(pending, 'escape')
            }
          }}
          role="alert"
        >
          <p className="min-w-0 text-xs font-bold text-ink">
            Replace what you typed with “{pendingTitle}”?
          </p>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button
              data-custom-content-replace-action="replace"
              onClick={() => answer(pending, 'replace')}
              size="sm"
              type="button"
            >
              Replace draft
            </Button>
            <Button
              data-custom-content-replace-action="keep"
              intent="quiet"
              onClick={() => answer(pending, 'keep')}
              ref={keepButtonRef}
              size="sm"
              type="button"
            >
              Keep draft
            </Button>
          </div>
        </div>
      ) : null}
    </>
  )
}

function ChipTag({
  children,
  selected,
  unselectedClassName = 'bg-surface text-muted',
}: {
  children: string
  selected: boolean
  unselectedClassName?: string
}) {
  return (
    <span
      className={[
        'rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em]',
        selected ? 'bg-surface/15 text-surface/75' : unselectedClassName,
      ].join(' ')}
    >
      {children}
    </span>
  )
}

function getCustomContentKindLabel(kind: CustomContentKind): string {
  if (kind === 'announcement') {
    return 'Alert'
  }

  if (kind === 'lecture_note') {
    return 'Note'
  }

  return 'Text'
}
