import { appConfig } from '@wilayah/config'
import { outputLookKinds } from '@wilayah/domain'
import { defaultOutputLooks } from '@wilayah/presenter'

import './App.css'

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

function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">{appConfig.domains.beta}</p>
          <h1>{appConfig.productName}</h1>
        </div>
        <div className="status-strip" aria-label="system status">
          <span>Beta</span>
          <span>AI off</span>
          <span>{appConfig.hosting.beta}</span>
        </div>
      </header>

      <section className="workspace-grid">
        <aside className="library-panel" aria-label="library">
          <label className="search-label" htmlFor="global-search">
            Search
          </label>
          <input
            id="global-search"
            placeholder="Qur’an, hadith, du’a, announcements"
            aria-label="Search library"
          />

          <div className="source-list">
            <button type="button">Qur’an</button>
            <button type="button">Hadith</button>
            <button type="button">Du’a</button>
            <button type="button">Ziyarat</button>
            <button type="button">Marshiya</button>
          </div>
        </aside>

        <section className="queue-panel" aria-label="playlist queue">
          <div className="panel-heading">
            <p className="eyebrow">Tonight</p>
            <h2>Majlis Queue</h2>
          </div>

          <div className="queue-list">
            {queueItems.map((item, index) => (
              <article className="queue-item" key={item.title}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <p>{item.eyebrow}</p>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="output-panel" aria-label="live output">
          <div className="panel-heading">
            <p className="eyebrow">Live Output</p>
            <h2>Lower Third</h2>
          </div>

          <div className="stage-preview">
            <div className="imam-arch" aria-hidden="true"></div>
            <div className="lower-third">
              <p lang="ar" dir="rtl">
                وَقُل رَّبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ
              </p>
              <p>And say, My Lord, admit me with a worthy entrance.</p>
            </div>
          </div>

          <div className="layout-list" aria-label="output layouts">
            {outputLookKinds.map((kind) => (
              <span key={kind}>
                {defaultOutputLooks[kind].allowTransparentBackground ? 'Key' : 'Fill'} ·{' '}
                {kind}
              </span>
            ))}
          </div>
        </section>
      </section>
    </main>
  )
}

export default App
