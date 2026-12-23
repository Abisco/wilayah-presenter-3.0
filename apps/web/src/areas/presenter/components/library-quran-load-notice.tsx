import { quranTotalVerses } from '../services'

export interface LibraryQuranLoadNoticeProps {
  loadedVerses: number
  onRetry: () => void
}

/** Shown in the list and in search results whenever the Quran text failed to load, so a short or blank list is never silent. */
export function LibraryQuranLoadNotice({
  loadedVerses,
  onRetry,
}: LibraryQuranLoadNoticeProps) {
  return (
    <div
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-compact border border-red/40 bg-red/10 px-2 py-1.5 text-xs font-bold text-red"
      data-library-missing-verses={quranTotalVerses - loadedVerses}
      role="alert"
    >
      <span>
        Quran text could not be loaded; {loadedVerses} of {quranTotalVerses} verses are
        available, so a verse that exists may not be found.
      </span>
      <button
        aria-label="Retry loading the Quran"
        className="min-h-7 cursor-pointer rounded-compact border border-red/60 bg-surface px-2 text-red hover:bg-red/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron"
        data-library-retry="true"
        onClick={onRetry}
        type="button"
      >
        Retry
      </button>
    </div>
  )
}
