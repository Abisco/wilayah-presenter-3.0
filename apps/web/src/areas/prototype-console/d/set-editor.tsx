import { useState } from 'react'

import { parseSetText } from './corpus'
import type { ModelD } from './model'
import { Modal } from './ui'

const example = `Ya Hussain, ya Hussain
O Hussain, O Hussain

Karbala ki zameen pe wafaa bolti rahi
On the plains of Karbala, loyalty kept speaking

Ya Hussain, ya Hussain
O Hussain, O Hussain`

export function SetEditor({ model, onClose }: { model: ModelD; onClose: () => void }) {
  const [title, setTitle] = useState('Ya Hussain chorus')
  const [text, setText] = useState(example)
  const slides = parseSetText(text)

  function save(then?: (sequenceId: string, count: number) => void) {
    const created = model.createSet(title, text)

    if (created) {
      model.go({ sequenceId: created.id, index: 0 })
      then?.(created.id, created.slides.length)
      onClose()
    }
  }

  return (
    <Modal title="New set" wide onClose={onClose}>
      <div className="flex flex-col gap-4 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted">Name</span>
          <input
            value={title}
            className="h-8 rounded-compact border border-line bg-paper px-2"
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">
              Write one slide per paragraph. Leave a blank line between slides.
            </span>
            <textarea
              rows={11}
              value={text}
              className="rounded-compact border border-line bg-paper p-2 text-sm"
              onChange={(event) => setText(event.target.value)}
            />
            <button
              type="button"
              className="h-7 self-start rounded-compact px-1 text-xs text-muted hover:text-ink"
              onClick={() => setText(example)}
            >
              Start again from the example
            </button>
          </label>
          <div className="flex min-h-0 flex-col gap-1">
            <span className="text-xs font-semibold text-muted">
              Preview · {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
            </span>
            <ol
              aria-label="Slides preview"
              className="flex max-h-64 flex-col gap-2 overflow-y-auto"
            >
              {slides.map((slide, index) => (
                <li
                  key={index}
                  className="rounded-compact border border-line bg-ink p-2 text-center text-xs text-paper"
                >
                  <span className="mb-1 block text-left text-[10px] uppercase opacity-60">
                    {slide.label}
                  </span>
                  <span className="whitespace-pre-line">{slide.english}</span>
                </li>
              ))}
              {slides.length === 0 ? (
                <li className="text-muted">Type some text to see the slides.</li>
              ) : null}
            </ol>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            className="h-8 rounded-compact border border-line px-3"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={slides.length === 0}
            className="h-8 rounded-compact border border-line px-3 disabled:opacity-40"
            onClick={() => save()}
          >
            Save set
          </button>
          <button
            type="button"
            disabled={slides.length === 0}
            className="h-8 rounded-compact border border-line px-3 disabled:opacity-40"
            onClick={() =>
              save((sequenceId, count) =>
                model.addToQueue({ sequenceId, index: 0 }, count - 1),
              )
            }
          >
            Save and add to queue
          </button>
          <button
            type="button"
            disabled={slides.length === 0}
            className="h-8 rounded-compact bg-green px-3 font-semibold text-surface disabled:opacity-40"
            onClick={() =>
              save((sequenceId) => model.presentCursor({ sequenceId, index: 0 }))
            }
          >
            Save and present
          </button>
        </div>
      </div>
    </Modal>
  )
}
