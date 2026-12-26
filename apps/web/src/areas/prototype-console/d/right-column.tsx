import { DisplayPanel, MoreOptionsPanel } from './display-panel'
import { HighlightWorkspace } from './highlight-workspace'
import type { ModelD } from './model'
import { QueuePanel } from './queue-panel'
import type { RightPanel } from './use-panel'

// The Queue stays visible. More display options and Highlight replace only the Display part.
export function RightColumn({
  model,
  panel,
  onOpen,
  onBack,
}: {
  model: ModelD
  panel: RightPanel
  onOpen: (next: RightPanel) => void
  onBack: () => void
}) {
  const compact = panel !== 'display'

  return (
    <>
      {panel === 'display' ? (
        <DisplayPanel model={model} onMore={() => onOpen('more')} />
      ) : panel === 'more' ? (
        <MoreOptionsPanel model={model} onBack={onBack} />
      ) : (
        <HighlightWorkspace
          key={`${model.cursor.sequenceId}#${model.cursor.index}`}
          model={model}
          onBack={onBack}
        />
      )}
      <div
        className={
          compact
            ? 'flex h-[32%] min-h-40 shrink-0 flex-col [&>section]:flex-1'
            : 'flex min-h-48 flex-1 flex-col [&>section]:flex-1'
        }
      >
        <QueuePanel model={model} />
      </div>
    </>
  )
}
