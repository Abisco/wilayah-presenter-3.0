import type { DeckSetDraft, DeckSlideDraft } from '../services'

export function ParsedSlidePreview({
  draft,
  index,
  slide,
}: {
  draft: DeckSetDraft
  index: number
  slide: DeckSlideDraft
}) {
  const chorus = slide.chorusRefId
    ? draft.choruses.find((candidate) => candidate.id === slide.chorusRefId)
    : null
  const previewText =
    slide.sourceLines[0]?.text ??
    chorus?.sourceLines[0]?.text ??
    slide.translationLines[0]?.text ??
    chorus?.translationLines[0]?.text ??
    'Empty slide'

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-compact border border-line bg-soft px-2 py-1.5">
      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
        {slide.chorusRefId ? 'Chorus' : `Slide ${index + 1}`}
      </span>
      <p className="truncate text-sm font-semibold text-ink">{previewText}</p>
    </div>
  )
}
