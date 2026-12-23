import { useState } from 'react'

import type { ModelD } from './model'
import { Modal } from './ui'

const template = `[Chorus]
Ya Hussain, ya Hussain
Translation: O Hussain, O Hussain
---
[Verse 1]
Karbala ki zameen pe wafaa bolti rahi
Translation: On the plains of Karbala, loyalty kept speaking
---
[Chorus]`

export function SetEditor({ model, onClose }: { model: ModelD; onClose: () => void }) {
  const [title, setTitle] = useState('Ya Hussain chorus')
  const [text, setText] = useState(template)

  function save(then?: (sequenceId: string, count: number) => void) {
    const created = model.createSet(title, text)

    if (created) {
      model.go({ sequenceId: created.id, index: 0 })
      then?.(created.id, created.slides.length)
      onClose()
    }
  }

  return (
    <Modal title="New set" onClose={onClose}>
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted">Name</span>
          <input
            value={title}
            className="h-8 rounded-compact border border-line bg-paper px-2"
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted">
            Slides. [Label] then lines, Translation: after a line, --- between slides
          </span>
          <textarea
            rows={9}
            value={text}
            className="rounded-compact border border-line bg-paper p-2 font-mono text-xs"
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="rounded-compact border border-line px-3 py-1.5"
            onClick={() => save()}
          >
            Save set
          </button>
          <button
            type="button"
            className="rounded-compact border border-line px-3 py-1.5"
            onClick={() =>
              save((sequenceId, count) => {
                for (let index = 0; index < count; index += 1)
                  model.addToQueue({ sequenceId, index })
              })
            }
          >
            Save and add all
          </button>
          <button
            type="button"
            className="rounded-compact bg-green px-3 py-1.5 font-semibold text-surface"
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
