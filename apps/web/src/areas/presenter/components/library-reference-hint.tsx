export interface LibraryReferenceHintProps {
  onSearchQuran: () => void
}

/** One line in a tab that cannot answer a verse reference, so a typed 2:255 is not left with an empty list. */
export function LibraryReferenceHint({ onSearchQuran }: LibraryReferenceHintProps) {
  return (
    <p
      className="flex shrink-0 flex-wrap items-center gap-x-1.5 rounded-compact border border-saffron/50 bg-saffron/10 px-2 py-1 text-xs text-ink"
      data-library-hint="quran-reference"
    >
      <span className="font-bold">Looks like a Quran reference.</span>
      <button
        className="cursor-pointer font-bold text-ink underline underline-offset-2 hover:text-saffron focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron"
        onClick={onSearchQuran}
        type="button"
      >
        Search Quran
      </button>
    </p>
  )
}
