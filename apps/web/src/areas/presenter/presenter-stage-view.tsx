import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'
import { Badge, Button, Panel, SectionHeading } from '@wilayah/ui/components'
import { ArrowLeft, ArrowRight, MonitorPlay } from 'lucide-react'

import { OutputFrame } from './components'
import {
  usePhaseOneContentLibrary,
  usePresenterHotkeys,
  usePresenterSession,
} from './hooks'

export function PresenterStageView() {
  const contentLibrary = usePhaseOneContentLibrary()
  const presenter = usePresenterSession(contentLibrary.items)
  usePresenterHotkeys(presenter)
  const activeContent = presenter.activeContent
  const frame = activeContent
    ? buildPresentationFrame({
        content: activeContent,
        look: defaultOutputLooks[presenter.state.display.outputLook],
      })
    : null

  return (
    <main className="min-h-svh bg-paper px-4 py-4 text-ink md:px-6 md:py-6">
      <section className="mx-auto grid max-w-[1280px] gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Panel>
          <SectionHeading
            eyebrow="Presenter"
            title={activeContent?.title ?? 'No live content'}
            action={<Badge tone="success">Stage view</Badge>}
          />
          <div className="mt-4">
            {frame ? (
              <OutputFrame
                frame={frame}
                display={presenter.state.display}
                busyBackground
              />
            ) : (
              <div className="grid aspect-video place-items-center rounded-panel bg-ink text-surface">
                No content selected
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => presenter.previous()}>
              <ArrowLeft aria-hidden="true" size={18} />
              Previous
            </Button>
            <Button intent="primary" onClick={() => presenter.next()}>
              Next
              <ArrowRight aria-hidden="true" size={18} />
            </Button>
            <Button onClick={() => presenter.openOutputWindow()}>
              <MonitorPlay aria-hidden="true" size={18} />
              Output
            </Button>
          </div>
        </Panel>

        <Panel tone="soft">
          <SectionHeading
            eyebrow="Up next"
            title={presenter.nextContent?.title ?? 'End'}
          />
          <div className="mt-4 grid gap-3">
            {presenter.state.queue.map((entry, index) => (
              <button
                className="rounded-panel border border-line bg-surface p-3 text-left transition hover:border-saffron"
                key={entry.id}
                onClick={() => presenter.selectEntry(index)}
                type="button"
              >
                <span className="text-sm font-bold text-red">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="ml-3 font-bold">{entry.title}</span>
              </button>
            ))}
          </div>
        </Panel>
      </section>
    </main>
  )
}
