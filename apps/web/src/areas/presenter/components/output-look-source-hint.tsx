import type { OutputLookSource } from '../services'

/**
 * Shown under the Layout buttons while the live item asks for its own look, so
 * the pressed button never looks like the operator's choice when it is not.
 */
export function OutputLookSourceHint({ source }: { source: OutputLookSource }) {
  if (source === 'operator') {
    return null
  }

  return (
    <p className="mt-2 text-xs text-muted" data-output-look-source={source}>
      This item uses its own layout. Pick a layout to use that one for this item instead.
    </p>
  )
}
