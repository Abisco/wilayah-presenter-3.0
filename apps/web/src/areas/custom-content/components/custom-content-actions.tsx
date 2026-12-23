import { MessageSquareText, Plus, RotateCcw } from 'lucide-react'

import { Button } from '@wilayah/ui/components'

/** Clear and Add to Queue, beside the text field's label. Neither changes what is on air. */
export function CustomContentQueueActions({
  onAdd,
  onClear,
}: {
  onAdd: () => void
  onClear: () => void
}) {
  return (
    <div className="flex grow flex-wrap gap-1.5 [&>button]:flex-auto [&>button]:whitespace-nowrap">
      <Button onClick={onClear} size="sm" title="Clear draft" type="button">
        <RotateCcw aria-hidden="true" size={15} />
        Clear
      </Button>
      <Button data-custom-content-action="add" onClick={onAdd} size="sm" type="button">
        <Plus aria-hidden="true" size={17} />
        Add to Queue
      </Button>
    </div>
  )
}

/** The only control that goes on air, below the fields and apart from Add to Queue. */
export function CustomContentPresentAction({ onPresent }: { onPresent: () => void }) {
  return (
    <div className="mt-1 grid gap-1 border-t border-line pt-2">
      <Button
        data-custom-content-action="present"
        intent="success"
        onClick={onPresent}
        title="Put this on air now. Enter in a field does not."
        type="button"
      >
        <MessageSquareText aria-hidden="true" size={17} />
        Present now
      </Button>
    </div>
  )
}
