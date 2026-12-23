import { useMemo, useState } from 'react'

import type { PhaseOneContentLibrary } from '../hooks'
import {
  buildQuranSurahOptions,
  buildQuranSurahSlides,
  countLoadedQuranVerses,
  getQuranSurahOfContentId,
} from '../services'
import type { LibraryBrowseProps } from './library-browse-types'
import { LibraryQuranLoadNotice } from './library-quran-load-notice'
import { LibrarySlideList } from './library-slide-list'

export interface LibraryQuranBrowseProps extends LibraryBrowseProps {
  library: Pick<PhaseOneContentLibrary, 'quran' | 'reloadQuran' | 'status'>
}

/** The Quran tab's list: every slide of the surah picked in the box. Picking a surah never moves the selection. */
export function LibraryQuranBrowse({
  library,
  onAirContentId,
  onAirMark,
  onSelect,
  selectedContentId,
}: LibraryQuranBrowseProps) {
  const { quran, reloadQuran, status } = library
  const selectedSurah = getQuranSurahOfContentId(selectedContentId)
  const [browsedSurah, setBrowsedSurah] = useState(selectedSurah ?? 1)
  const [seenSelectedId, setSeenSelectedId] = useState(selectedContentId)
  const options = useMemo(() => buildQuranSurahOptions(quran), [quran])
  const slides = useMemo(
    () => buildQuranSurahSlides(quran, browsedSurah),
    [browsedSurah, quran],
  )
  const loadedVerses = useMemo(() => countLoadedQuranVerses(quran), [quran])
  const browsedOption = options.find((option) => option.number === browsedSurah)

  // The list follows a selection that moves from outside it (Next, the Queue, a search
  // result), but a surah the operator chose is left alone until the selection moves again.
  if (seenSelectedId !== selectedContentId) {
    setSeenSelectedId(selectedContentId)

    if (selectedSurah !== null) {
      setBrowsedSurah(selectedSurah)
    }
  }

  return (
    <>
      <select
        aria-label="Surah"
        className="h-8 w-full shrink-0 cursor-pointer rounded-compact border border-line bg-surface px-2 text-sm font-semibold text-ink focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
        onChange={(event) => setBrowsedSurah(Number(event.target.value))}
        value={browsedSurah}
      >
        {options.map((option) => (
          <option key={option.number} value={option.number}>
            {option.label}
          </option>
        ))}
        {browsedOption ? null : (
          <option value={browsedSurah}>Surah {browsedSurah} (not loaded)</option>
        )}
      </select>
      {status === 'error' ? (
        <LibraryQuranLoadNotice loadedVerses={loadedVerses} onRetry={reloadQuran} />
      ) : null}
      {status === 'loading' ? (
        <p
          aria-busy="true"
          className="px-1 py-2 text-sm text-muted"
          data-library-state="loading"
        >
          Loading the Quran…
        </p>
      ) : slides.slides.length === 0 ? (
        <p className="px-1 py-2 text-sm text-muted" data-library-state="empty">
          {status === 'error'
            ? `Surah ${browsedSurah} is not available until the Quran text loads.`
            : `There are no slides for surah ${browsedSurah}.`}
        </p>
      ) : (
        <LibrarySlideList
          ariaLabel={`Slides of ${browsedOption?.label ?? `surah ${browsedSurah}`}`}
          labelFor={quranSlideLabel}
          listKey={`quran:${browsedSurah}`}
          notice={
            slides.missingVerses > 0 && status !== 'error' ? (
              <p
                className="mb-1 rounded-compact border border-red/40 bg-red/10 px-2 py-1.5 text-xs font-bold text-red"
                data-library-missing-verses={slides.missingVerses}
                role="alert"
              >
                Only {slides.expectedVerses - slides.missingVerses} of{' '}
                {slides.expectedVerses} verses are loaded here. Reload the page to load
                the rest.
              </p>
            ) : null
          }
          onAirContentId={onAirContentId}
          onAirMark={onAirMark}
          onSelect={onSelect}
          selectedContentId={selectedContentId}
          slides={slides.slides}
        />
      )}
    </>
  )
}

function quranSlideLabel(slide: { id: string; title: string }): string {
  return slide.id.startsWith('quran:bismillah:')
    ? 'Bismillah'
    : (slide.id.split(':')[2] ?? slide.title)
}
