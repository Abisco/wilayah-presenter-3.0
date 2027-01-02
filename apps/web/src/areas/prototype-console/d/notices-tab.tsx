import { useState } from 'react'

import { starterNotices } from './corpus'
import type { ModelD } from './model'
import { Row } from './row'
import { Segmented } from './ui'
import { useSessionState } from './use-session-state'

type NoticeKind = 'text' | 'alert' | 'note' | 'timer'

const kinds = [
  { value: 'text', label: 'Text' },
  {
    value: 'alert',
    label: 'Alert',
    title: 'Shown with the Alert layout: a taller box with a red border',
  },
  { value: 'note', label: 'Note' },
  { value: 'timer', label: 'Timer' },
] as const

export function NoticesTab({ model }: { model: ModelD }) {
  const [text, setText] = useSessionState('notice-text', '')
  const [more, setMore] = useState(false)
  const [kind, setKind] = useSessionState<NoticeKind>('notice-kind', 'text')
  const [minutes, setMinutes] = useSessionState('notice-minutes', 10)
  const body =
    kind === 'timer' ? `${text.trim() || 'Starting in'} ${minutes}:00` : text.trim()

  function addNow(then: (cursor: ReturnType<ModelD['registerNotice']>) => void) {
    if (body) {
      then(model.registerNotice(body))
      setText('')
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-2">
      <textarea
        aria-label="Notice text"
        placeholder="Type a notice"
        rows={3}
        className="shrink-0 resize-none rounded-compact border border-line bg-paper p-2 text-sm"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            model.presentNotice(body)
            setText('')
          }
        }}
      />
      <div className="flex shrink-0 flex-col gap-2">
        <p aria-live="polite" className="h-5 truncate text-xs text-muted">
          {body ? (
            <>
              <span className="font-semibold text-ink">Goes live:</span> {body}
            </>
          ) : (
            'Present now puts exactly this text on the hall.'
          )}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={!body}
            className="h-9 flex-1 rounded-compact border border-line text-sm font-medium disabled:opacity-40"
            onClick={() => addNow((cursor) => model.addToQueue(cursor))}
          >
            Add to Queue
          </button>
          <button
            type="button"
            disabled={!body}
            className="h-9 flex-1 rounded-compact bg-green text-sm font-semibold text-surface disabled:opacity-40"
            onClick={() => {
              model.presentNotice(body)
              setText('')
            }}
          >
            Present now
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={more}
        className="h-7 shrink-0 self-start rounded-compact px-1.5 text-xs text-muted hover:bg-soft hover:text-ink"
        onClick={() => setMore((value) => !value)}
      >
        {more ? '▾' : '▸'} More
      </button>

      {more ? (
        <div className="flex flex-col gap-4 border-t border-line pt-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-14 text-muted">Type</span>
            <Segmented
              label="Notice type"
              value={kind}
              options={kinds}
              onChange={setKind}
            />
          </div>
          {kind === 'timer' ? (
            <label className="flex items-center gap-2">
              <span className="w-14 text-muted">Timer</span>
              <input
                type="number"
                min={1}
                max={90}
                value={minutes}
                className="h-8 w-16 rounded-compact border border-line bg-paper px-2"
                onChange={(event) => setMinutes(Number(event.target.value) || 1)}
              />
              <span className="text-muted">minutes</span>
              <button
                type="button"
                className="ml-auto h-8 rounded-compact border border-line px-2.5 text-xs"
              >
                Next prayer
              </button>
            </label>
          ) : null}
          <div>
            <p className="mb-2 text-xs font-semibold text-muted">Quick starts</p>
            <div className="flex flex-wrap gap-2">
              {['Parking', 'Move forward', 'Silence', 'Starting', 'Ladies'].map(
                (label, index) => (
                  <button
                    key={label}
                    type="button"
                    className="h-7 rounded-compact border border-line px-2.5 text-xs"
                    onClick={() => setText(starterNotices[index]!)}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-muted">Saved notices</p>
            <ul>
              {model.notices.map((notice) => (
                <Row
                  key={notice.id}
                  label="Notice"
                  text={notice.slides[0]!.gist}
                  selected={model.cursor.sequenceId === notice.id}
                  onSelect={() => model.go({ sequenceId: notice.id, index: 0 })}
                  onAdd={() => model.addToQueue({ sequenceId: notice.id, index: 0 })}
                />
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}
