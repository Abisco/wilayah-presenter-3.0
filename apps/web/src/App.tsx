import { appConfig } from '@wilayah/config'
import { outputLookKinds } from '@wilayah/domain'
import type { OutputLookKind } from '@wilayah/domain'
import { defaultOutputLooks } from '@wilayah/presenter'
import {
  Badge,
  Button,
  LayoutChoice,
  Panel,
  SectionHeading,
  TextField,
} from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'
import {
  BookOpen,
  ChevronRight,
  Megaphone,
  MonitorPlay,
  Plus,
  Radio,
  Search,
  SquareStack,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const liveLook: OutputLookKind = 'lower-third'

const sourceActions: Array<{
  icon: LucideIcon
  label: string
  meta: string
}> = [
  { icon: BookOpen, label: 'Qur’an', meta: 'Ali Quli Qara’i ready' },
  { icon: BookOpen, label: 'Hadith', meta: 'Thaqalayn later' },
  { icon: SquareStack, label: 'Du’a', meta: 'Curated library' },
  { icon: SquareStack, label: 'Ziyarat', meta: 'Curated library' },
  { icon: Megaphone, label: 'Announcement', meta: 'Manual text' },
]

const queueItems = [
  {
    eyebrow: 'Qur’an',
    title: 'Al-Isra 17:80',
    body: 'And say, My Lord, admit me with a worthy entrance.',
  },
  {
    eyebrow: 'Announcement',
    title: 'Parking overflow',
    body: 'Mercedes CWWX 995 towing now',
  },
  {
    eyebrow: 'Ziyarat',
    title: 'Ziyarat Warith',
    body: 'Peace be on you, O the friends of Allah.',
  },
]

const layoutCopy: Record<OutputLookKind, { title: string; description: string }> = {
  full: {
    title: 'Full',
    description: 'Dedicated slide for duas, ziyarat, and created sets.',
  },
  'presenter-left': {
    title: 'Presenter left',
    description: 'Text beside the speaker feed when the room needs both.',
  },
  'lower-third': {
    title: 'Lower third',
    description: 'Readable overlay for the live camera feed.',
  },
  'lower-third-left': {
    title: 'Lower left',
    description: 'Compact overlay that keeps faces clear.',
  },
  'transparent-key': {
    title: 'Keyable',
    description: 'Transparent output for OBS-style chroma workflows.',
  },
  'alert-banner': {
    title: 'Alert',
    description: 'Short parking and room announcements.',
  },
}

function App() {
  return (
    <main className="min-h-svh bg-paper px-4 py-4 text-ink md:px-6 md:py-6">
      <header className="mx-auto flex max-w-[1440px] flex-col gap-4 pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-muted">{appConfig.domains.beta}</p>
          <h1 className="mt-1 text-3xl font-bold leading-none md:text-4xl">
            {appConfig.productName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2" aria-label="system status">
          <Badge tone="warning">Beta</Badge>
          <Badge>AI off</Badge>
          <Badge tone="success">{appConfig.hosting.beta}</Badge>
          <Button intent="primary">
            <MonitorPlay aria-hidden="true" size={18} />
            Present
          </Button>
          <Button aria-label="Create item" size="icon">
            <Plus aria-hidden="true" size={18} />
          </Button>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1440px] gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
        <div className="grid gap-5">
          <Panel tone="soft" aria-label="library">
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
              <div className="space-y-4">
                <SectionHeading eyebrow="Library" title="Search" />
                <TextField
                  label="Find content"
                  leading={<Search aria-hidden="true" size={18} />}
                  placeholder="Qur’an, hadith, du’a, announcements"
                />
              </div>

              <div className="grid gap-2">
                {sourceActions.map((source) => (
                  <Button className="h-auto justify-between py-3" key={source.label}>
                    <span className="flex min-w-0 items-center gap-2">
                      <source.icon aria-hidden="true" className="shrink-0" size={17} />
                      <span className="min-w-0">
                        <span className="block truncate">{source.label}</span>
                        <span className="block truncate text-xs font-medium text-muted">
                          {source.meta}
                        </span>
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="shrink-0 text-muted"
                      size={16}
                    />
                  </Button>
                ))}
              </div>
            </div>
          </Panel>

          <Panel aria-label="playlist queue">
            <SectionHeading
              action={
                <Button intent="quiet" size="sm">
                  Edit
                </Button>
              }
              eyebrow="Tonight"
              title="Majlis Queue"
            />

            <div className="mt-4 grid gap-3">
              {queueItems.map((item, index) => (
                <article
                  className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 rounded-panel border border-line bg-surface p-3"
                  key={item.title}
                >
                  <span className="text-sm font-bold text-red">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-muted">{item.eyebrow}</p>
                    <h3 className="truncate text-base font-bold">{item.title}</h3>
                    <p className="truncate text-sm text-muted">{item.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </Panel>
        </div>

        <Panel className="min-w-0" aria-label="live output">
          <SectionHeading
            action={
              <Badge tone="success">
                <Radio aria-hidden="true" size={14} />
                Live
              </Badge>
            }
            eyebrow="Output"
            title="Lower Third"
          />

          <div className="mt-4">
            <div className="relative grid aspect-video overflow-hidden rounded-panel border border-ink bg-[linear-gradient(160deg,rgba(13,20,24,0.88),rgba(13,20,24,0.42)),linear-gradient(90deg,#0c1417,#255a76_56%,#215846)]">
              <div
                aria-hidden="true"
                className="absolute bottom-[18%] right-[8%] h-[22%] w-[22%] rounded-t-full border-[10px] border-b-0 border-surface/25"
              />
              <div className="relative mb-[7%] mt-auto border-y border-surface/15 bg-black/85 px-4 py-4 text-center text-surface shadow-2xl md:px-6">
                <p
                  className="font-arabic text-3xl leading-tight md:text-5xl"
                  dir="rtl"
                  lang="ar"
                >
                  وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ
                </p>
                <p className="mt-3 text-lg font-bold leading-snug text-[#f6e7bc] md:text-2xl">
                  And say, My Lord, admit me with a worthy entrance.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {outputLookKinds.map((kind) => (
              <LayoutChoice
                active={kind === liveLook}
                description={layoutCopy[kind].description}
                key={kind}
                meta={
                  defaultOutputLooks[kind].allowTransparentBackground ? 'Keyable' : 'Fill'
                }
                title={layoutCopy[kind].title}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button intent="primary" className={cn('min-w-36')}>
              <MonitorPlay aria-hidden="true" size={18} />
              Full screen
            </Button>
            <Button>Preview window</Button>
          </div>
        </Panel>
      </section>
    </main>
  )
}

export default App
