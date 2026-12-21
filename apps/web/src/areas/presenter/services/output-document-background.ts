import type { PresenterDisplaySettings } from './presenter-state'

/**
 * The colour the `/output` document paints behind the stage. It never falls back
 * to the operator page colour, so nothing cream shows around or behind the stage.
 */
export function getOutputDocumentBackgroundColor(
  display: Pick<PresenterDisplaySettings, 'outputBackgroundColor'>,
): string {
  return display.outputBackgroundColor ?? 'transparent'
}
