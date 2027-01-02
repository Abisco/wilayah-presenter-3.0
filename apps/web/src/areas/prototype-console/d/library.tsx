import { useEffect, useMemo, useRef, useState } from 'react'

import {
  sameCursor,
  searchGrouped,
  searchQuran,
  tabs,
  type Cursor,
  type DSequence,
  type Hit,
  type HitGroup,
  type TabId,
} from './corpus'
import { DuaPicker } from './dua-picker'
import type { ModelD } from './model'
import { NoticesTab } from './notices-tab'
import { Row, Snippet } from './row'
import { ScopeAdd } from './ui'

interface Range {
  sequenceId: string
  from: number
  to: number
}

const rowLabel = (hit: Hit, tab: TabId) =>
  tab === 'quran'
    ? hit.label
    : tab === 'hadith'
      ? `Ch 1 · H${hit.cursor.index + 1}`
      : `${hit.sequenceTitle.replace(/^(Dua|Ziyarat) /, '')} ${hit.label.replace('Line ', '')}`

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
  const [range, setRange] = useState<Range | null>(null)
  // Set by the first Enter in the search box; a second Enter on the same, unchanged text presents.
  const [entered, setEntered] = useState<Cursor | null>(null)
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
          setRange(null)
        }
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const groups: HitGroup[] = useMemo(() => {
    if (tab === 'quran') return [{ title: '', hits: searchQuran(corpus, query) }]
    if (tab === 'hadith') return searchGrouped([corpus.hadith], corpus.hadith.id, query)
    if (tab === 'dua') return searchGrouped([...corpus.duas, ...model.sets], duaId, query)
    return []
  }, [corpus, duaId, model.sets, query, tab])
  const flat = groups.flatMap((group) => group.hits)
  const armed = query.trim().length > 0 ? entered : null
  const searching = query.trim().length > 0 && tab !== 'notice' && !armed
  const browsed: DSequence =
    tab === 'quran'
      ? model.lookup(surahId)
      : tab === 'hadith'
        ? corpus.hadith
        : model.lookup(duaId)
  const placeholder =
    tab === 'quran'
      ? 'Jump to 2:255, or search verses'
      : tab === 'hadith'
        ? 'Search hadith, or a number'
        : 'Search duas, ziyarat and sets'

  function choose(cursor: Cursor) {
    model.go(cursor)
    setQuery('')
    setRange(null)
  }

  function clickRow(index: number, shift: boolean) {
    const anchor = model.cursor.sequenceId === browsed.id ? model.cursor.index : index

    if (shift && anchor !== index) {
      setRange({
        sequenceId: browsed.id,
        from: Math.min(anchor, index),
        to: Math.max(anchor, index),
      })
    } else {
      choose({ sequenceId: browsed.id, index })
    }
  }

  const activeRange = range?.sequenceId === browsed.id ? range : null
  const wholeEnd = browsed.slides.length - 1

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
            className={`h-8 rounded-compact px-1 text-sm font-medium ${
              entry.id === tab
                ? 'bg-ink text-paper'
                : 'text-muted hover:bg-soft hover:text-ink'
            }`}
            onClick={() => {
              setTab(entry.id)
              setQuery('')
              setRange(null)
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
          <div className="relative shrink-0">
            <input
              type="search"
              aria-label={placeholder}
              placeholder={placeholder}
              className="h-8 w-full rounded-compact border border-line bg-paper px-2 text-sm"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setEntered(null)
                setHighlight(0)
              }}
              onKeyDown={(event) => {
                const hit = flat[highlight]

                if (event.key === 'Escape') {
                  setQuery('')
                  setEntered(null)
                } else if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setHighlight((value) => Math.min(flat.length - 1, value + 1))
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  setHighlight((value) => Math.max(0, value - 1))
                } else if (event.key === 'Enter' && hit) {
                  event.preventDefault()

                  if (event.shiftKey) {
                    model.addToQueue(hit.cursor)
                  } else if (
                    armed &&
                    sameCursor(armed, hit.cursor) &&
                    sameCursor(model.cursor, hit.cursor)
                  ) {
                    model.present()
                  } else {
                    model.go(hit.cursor)
                    setRange(null)
                    setEntered(hit.cursor)
                  }
                }
              }}
            />
            {armed ? (
              <span
                aria-live="polite"
                className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 rounded-compact bg-saffron/25 px-1.5 text-[11px] font-medium"
              >
                Selected. Enter again presents
              </span>
            ) : null}
          </div>

          {searching ? (
            <SearchResults
              groups={groups}
              tab={tab}
              query={query}
              highlight={highlight}
              model={model}
              onChoose={choose}
            />
          ) : (
            <>
              {tab === 'quran' ? (
                <div className="flex shrink-0 items-center gap-2">
                  <select
                    aria-label="Surah"
                    className="h-8 min-w-0 flex-1 rounded-compact border border-line bg-paper px-2 text-sm"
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
                  <ScopeAdd
                    label="Surah"
                    title={`Add the whole surah (${browsed.slides.length} verses) as one Queue entry`}
                    onClick={() =>
                      model.addToQueue({ sequenceId: browsed.id, index: 0 }, wholeEnd)
                    }
                  />
                </div>
              ) : null}
              {tab === 'hadith' ? (
                <div className="flex shrink-0 items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm text-muted">
                    Book of Knowledge · {browsed.slides.length} hadith
                  </span>
                  <ScopeAdd
                    label="Chapter"
                    title={`Add the whole chapter (${browsed.slides.length} hadith) as one Queue entry`}
                    onClick={() =>
                      model.addToQueue({ sequenceId: browsed.id, index: 0 }, wholeEnd)
                    }
                  />
                </div>
              ) : null}
              {tab === 'dua' ? (
                <DuaPicker
                  model={model}
                  value={duaId}
                  onPick={(id) => choose({ sequenceId: id, index: 0 })}
                />
              ) : null}
              {activeRange ? (
                <RangeBar
                  sequence={browsed}
                  range={activeRange}
                  onAdd={() => {
                    model.addToQueue(
                      { sequenceId: browsed.id, index: activeRange.from },
                      activeRange.to,
                    )
                    setRange(null)
                  }}
                  onClear={() => setRange(null)}
                />
              ) : null}

              <ol
                key={browsed.id}
                data-list
                className="min-h-0 flex-1 overflow-y-auto text-sm"
              >
                {browsed.slides.map((slide, index) => {
                  const here = { sequenceId: browsed.id, index }
                  const isSelected = sameCursor(model.cursor, here)

                  return (
                    <Row
                      key={`${browsed.id}:${index}`}
                      label={
                        browsed.group === 'hadith'
                          ? `Ch 1 · H${index + 1}`
                          : slide.label.replace('Line ', '')
                      }
                      wideLabel={browsed.group === 'set'}
                      stacked={browsed.group === 'hadith'}
                      text={slide.gist}
                      full={slide.english}
                      arabic={browsed.group === 'hadith' ? undefined : slide.arabic}
                      source={{ cursor: here }}
                      muted={slide.instruction}
                      selected={isSelected}
                      inRange={
                        activeRange !== null &&
                        index >= activeRange.from &&
                        index <= activeRange.to
                      }
                      onAir={!model.blank && sameCursor(model.live, here)}
                      rowRef={isSelected ? selected : undefined}
                      onSelect={(event) => clickRow(index, event.shiftKey)}
                      onAdd={() => model.addToQueue(here)}
                      onPresent={() => model.presentAt(here)}
                      addDisabled={!model.isSaved(here)}
                    />
                  )
                })}
              </ol>
            </>
          )}
        </div>
      )}
    </section>
  )
}

function RangeBar({
  sequence,
  range,
  onAdd,
  onClear,
}: {
  sequence: DSequence
  range: Range
  onAdd: () => void
  onClear: () => void
}) {
  const first = sequence.slides[range.from]?.label
  const last = sequence.slides[range.to]?.label

  return (
    <div className="flex shrink-0 items-center gap-2 rounded-compact border border-saffron bg-saffron/10 px-2 py-1 text-xs">
      <span className="min-w-0 flex-1 truncate font-medium">
        {first} to {last} · {range.to - range.from + 1}
      </span>
      <button
        type="button"
        data-no-present
        title="Adds the range as one Queue entry"
        className="h-7 shrink-0 rounded-compact bg-ink px-2.5 font-semibold text-paper"
        onClick={onAdd}
      >
        + Add as one entry
      </button>
      <button
        type="button"
        className="h-7 shrink-0 rounded-compact px-2 text-muted hover:bg-soft"
        onClick={onClear}
      >
        Clear
      </button>
    </div>
  )
}

function SearchResults({
  groups,
  tab,
  query,
  highlight,
  model,
  onChoose,
}: {
  groups: HitGroup[]
  tab: TabId
  query: string
  highlight: number
  model: ModelD
  onChoose: (cursor: Cursor) => void
}) {
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0)

  return (
    <ul className="min-h-0 flex-1 overflow-y-auto text-sm" data-list>
      <li className="px-1 pb-1 text-xs text-muted">
        {total} found · ↑ ↓ then Enter picks the outlined row
      </li>
      {groups.map((group, groupIndex) =>
        group.hits.length === 0 && group.title === 'Other matches' ? null : (
          <li key={group.title} className="list-none">
            {group.title ? (
              <p className="px-1 pb-0.5 pt-1.5 text-xs font-semibold text-muted">
                {group.title}
              </p>
            ) : null}
            <ul>
              {group.hits.map((hit, hitIndex) => {
                const counter =
                  groups.slice(0, groupIndex).reduce((sum, g) => sum + g.hits.length, 0) +
                  hitIndex

                return (
                  <Row
                    key={`${hit.cursor.sequenceId}:${hit.cursor.index}`}
                    label={rowLabel(hit, tab)}
                    text={<Snippet text={hit.gist} query={query} />}
                    arabic={tab === 'hadith' ? undefined : hit.arabic}
                    full={hit.gist}
                    source={{ cursor: hit.cursor }}
                    keyboard={counter === highlight}
                    selected={sameCursor(model.cursor, hit.cursor)}
                    onSelect={() => onChoose(hit.cursor)}
                    onAdd={() => model.addToQueue(hit.cursor)}
                    onPresent={() => model.presentAt(hit.cursor)}
                    addDisabled={!model.isSaved(hit.cursor)}
                    wideLabel={tab !== 'quran' && tab !== 'hadith'}
                    stacked={tab === 'hadith'}
                  />
                )
              })}
            </ul>
          </li>
        ),
      )}
      {total === 0 ? (
        <li className="px-2 py-1.5 text-muted">Nothing found. Esc clears.</li>
      ) : null}
    </ul>
  )
}
