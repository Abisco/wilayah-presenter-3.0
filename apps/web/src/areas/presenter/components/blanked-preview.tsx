export function BlankedPreview() {
  return (
    <div
      className="grid aspect-video w-full place-items-center rounded-panel bg-ink p-4 text-center text-sm font-bold text-surface"
      data-preview-state="blank"
    >
      Output is blank. Present, Next or B brings it back.
    </div>
  )
}
