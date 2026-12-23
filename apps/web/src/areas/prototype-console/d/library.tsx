import { useEffect, useMemo, useRef, useState } from 'react'

import {
  sameCursor,
  searchQuran,
  searchSequences,
  tabs,
  type Cursor,
  type Hit,
  type TabId,
} from './corpus'
import type { ModelD } from './model'
import { NoticesTab } from './notices-tab'
import { Row } from './row'
import { SetEditor } from './set-editor'

export function LibraryD({ model }: { model: ModelD }) {
  const { corpus } = model
  const [tab, setTab] = useState<TabId>(model.sequence.tab)
  const [surahId, setSurahId] = useState(
    model.sequence.group === 'surah' ? model.sequence.id : 'quran:1',
  )
  const [duaId, setDuaId] = useState(
    model.sequence.tab === 'dua' ? model.sequence.id : corpus.duas[0]!.id,
  )
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const [editingSet, setEditingSet] = useState(false)
  const selected = useRef<HTMLLIElement>(null)

  const [followed, setFollowed] = useState(model.sequence.id)

  if (followed !== model.sequence.id) {
    setFollowed(model.sequence.id)
    setTab(model.sequence.tab)

    if (model.sequence.group === 'surah') setSurahId(model.sequence.id)
    if (model.sequence.tab === 'dua') setDuaId(model.sequence.id)
  }

  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'center' })
  }, [model.cursor, tab, surahId, duaId])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        const match = tabs.find((entry) => event.code === `Digit${entry.key}`)

        if (match) {
          event.preventDefault()
          setTab(match.id)
          setQuery('')
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const hits: Hit[] = useMemo(() => {
    if (tab === 'quran') return searchQuran(corpus, query)
    if (tab === 'hadith') return searchSequences([corpus.hadith], query)
    if (tab === 'dua') return searchSequences([...corpus.duas, ...model.sets], query)
    return []
  }, [corpus, model.sets, query, tab])
  const searching = query.trim().length > 0 && tab !== 'notice'
  const browsed =
    tab === 'quran'
      ? model.lookup(surahId)
      : tab === 'hadith'
        ? corpus.hadith
        : model.lookup(duaId)
  const placeholder =
    tab === 'quran'
      ? 'Jump to 2:255, or search verses'
      : tab === 'hadith'
        ? 'Search hadith'
        : 'Search duas, ziyarat and sets'

  function choose(cursor: Cursor) {
    model.go(cursor)
    setQuery('')
  }

  return (
    <section
      data-column="library"
      className="flex min-h-0 flex-col rounded-panel border border-line bg-surface"
    >
      <nav
        aria-label="Library"
        className="grid shrink-0 grid-cols-4 gap-1 border-b border-line p-2"
      >
        {tabs.map((entry) => (
          <button
            key={entry.id}
            type="button"
            data-tab
            aria-pressed={entry.id === tab}
            title={`${entry.label} (Alt+${entry.key})`}
            className={`rounded-compact px-1 py-1.5 text-sm font-medium ${
              entry.id === tab
                ? 'bg-ink text-paper'
                : 'text-muted hover:bg-soft hover:text-ink'
            }`}
            onClick={() => {
              setTab(entry.id)
              setQuery('')
            }}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      {tab === 'notice' ? (
        <NoticesTab model={model} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 p-2">
          <div className="flex shrink-0 gap-1">
            <input
              type="search"
              aria-label={placeholder}
              placeholder={placeholder}
              className="h-8 min-w-0 flex-1 rounded-compact border border-line bg-paper px-2 text-sm"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setHighlight(0)
              }}
              onKeyDown={(event) => {
                const hit = hits[highlight]

                if (event.key === 'Escape') setQuery('')
                else if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setHighlight((value) => Math.min(hits.length - 1, value + 1))
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  setHighlight((value) => Math.max(0, value - 1))
                } else if (event.key === 'Enter' && hit) {
                  event.preventDefault()
                  if (event.shiftKey) model.addToQueue(hit.cursor)
                  else choose(hit.cursor)
                }
              }}
            />
            {tab === 'hadith' ? (
              <button
                type="button"
                data-no-present
                title="Adds the whole chapter as one Queue entry"
                className="h-8 shrink-0 rounded-compact border border-line px-2 text-xs"
                onClick={() =>
                  model.addToQueue({ sequenceId: corpus.hadith.id, index: 0 }, true)
                }
              >
                Add all
              </button>
            ) : null}
          </div>

          {searching ? (
            <ul className="min-h-0 flex-1 overflow-y-auto text-sm" data-list>
              {hits.map((hit, index) => (
                <Row
                  key={`${hit.cursor.sequenceId}:${hit.cursor.index}`}
                  label={
                    tab === 'quran'
                      ? hit.label
                      : `${hit.sequenceTitle.replace(/^(Dua|Ziyarat) /, '')} ${hit.label.replace('Line ', '')}`
                  }
                  text={hit.gist}
                  active={index === highlight}
                  onSelect={() => choose(hit.cursor)}
                  onAdd={() => model.addToQueue(hit.cursor)}
                  wideLabel={tab !== 'quran'}
                />
              ))}
              {hits.length === 0 ? (
                <li className="px-2 py-1.5 text-muted">Nothing found. Esc clears.</li>
              ) : null}
            </ul>
          ) : (
            <>
              {tab === 'quran' ? (
                <select
                  aria-label="Surah"
                  className="h-8 shrink-0 rounded-compact border border-line bg-paper px-2 text-sm"
                  value={surahId}
                  onChange={(event) =>
                    choose({ sequenceId: event.target.value, index: 0 })
                  }
                >
                  {corpus.surahs.map((surah) => (
                    <option key={surah.id} value={surah.id}>
                      {surah.title} ({surah.slides.length})
                    </option>
                  ))}
                </select>
              ) : null}
              {tab === 'dua' ? (
                <DuaPicker
                  model={model}
                  value={duaId}
                  onPick={(id) => choose({ sequenceId: id, index: 0 })}
                  onNewSet={() => setEditingSet(true)}
                />
              ) : null}

              <ol
                key={browsed.id}
                data-list
                className="min-h-0 flex-1 overflow-y-auto text-sm"
              >
                {browsed.slides.map((slide, index) => {
                  const here = { sequenceId: browsed.id, index }

                  return (
                    <Row
                      key={`${browsed.id}:${index}`}
                      label={slide.label.replace('Hadith ', '#').replace('Line ', '')}
                      wideLabel={browsed.group === 'set'}
                      text={slide.gist}
                      muted={slide.instruction}
                      active={sameCursor(model.cursor, here)}
                      onAir={!model.blank && sameCursor(model.live, here)}
                      rowRef={sameCursor(model.cursor, here) ? selected : undefined}
                      onSelect={() => choose(here)}
                      onAdd={() => model.addToQueue(here)}
                      addDisabled={!model.isSaved(here)}
                    />
                  )
                })}
              </ol>
            </>
          )}
        </div>
      )}
      {editingSet ? (
        <SetEditor model={model} onClose={() => setEditingSet(false)} />
      ) : null}
    </section>
  )
}

function DuaPicker({
  model,
  value,
  onPick,
  onNewSet,
}: {
  model: ModelD
  value: string
  onPick: (id: string) => void
  onNewSet: () => void
}) {
  const current = model.lookup(value)
  const unsaved = !model.isSaved({ sequenceId: current.id, index: 0 })

  return (
    <>
      <div className="flex shrink-0 items-center gap-1">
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
        <button
          type="button"
          data-no-present
          disabled={!model.isSaved({ sequenceId: current.id, index: 0 })}
          title={`Adds all ${current.slides.length} slides as one Queue entry`}
          className="h-8 shrink-0 rounded-compact border border-line px-2 text-xs disabled:opacity-40"
          onClick={() => model.addToQueue({ sequenceId: current.id, index: 0 }, true)}
        >
          Add all
        </button>
        <button
          type="button"
          className="h-8 shrink-0 rounded-compact border border-line px-2 text-xs"
          onClick={onNewSet}
        >
          New set
        </button>
      </div>
      {unsaved ? (
        <p className="flex shrink-0 items-center gap-2 rounded-compact border border-saffron bg-saffron/10 px-2 py-1 text-xs">
          <span className="min-w-0 flex-1">
            This set is a sample. Save to your library first.
          </span>
          <button
            type="button"
            data-no-present
            className="shrink-0 rounded-compact bg-ink px-2 py-0.5 font-semibold text-paper"
            onClick={() => model.saveSet(current.id)}
          >
            Save set
          </button>
        </p>
      ) : null}
    </>
  )
}
