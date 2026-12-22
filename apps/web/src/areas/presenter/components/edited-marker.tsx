/** Says the text shown differs from the library: the operator's Prepared text is in use. */
export function EditedMarker({ scope }: { scope: 'on-air' | 'selected' }) {
  return (
    <span
      className="ml-1 rounded-full border border-saffron/50 bg-saffron/15 px-1.5 align-middle text-[9px] font-bold uppercase text-ink"
      data-edited-marker={scope}
      title="Prepared text is in use, so this differs from the library text"
    >
      Edited
    </span>
  )
}
