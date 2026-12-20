import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/vazirmatn/400.css'
import './style.css'
import { advance, defaults, matches, queue, wordName, type Lesson, type Word } from './model'
import { checkBackup, exportAll, load, record, restore, type Data } from './store'
import { Import, read } from './Import'
import { Card } from './Card'

navigator.storage?.persist?.().catch(() => {})
const icons = {
  Lektionen: 'M3 8h18v13H3z M5 5h14 M8 2h8',
  Fehlerliste: 'M6 22V3h8l1 2h6l-2 5 2 5h-7l-1-2H6',
  Suche: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',
  Importieren: 'M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6',
  Mehr: 'M4 12h.2M12 12h.2M20 12h.2',
  Mix: 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  Statistik: 'M5 20V10m7 10V4m7 16v-7',
}
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'Mehr' ? 3.5 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={icons[name]} />
    </svg>
  )
}
const nav = ['Lektionen', 'Fehlerliste', 'Suche', 'Importieren', 'Mehr'] as const
type Page =
  | (typeof nav)[number]
  | 'Statistik'
  | 'Sicherung'
  | 'Installieren'
  | 'Wiederholen'
  | 'Lernen'
  | 'Karte'
  | 'Ergebnis'
type Session = {
  cards: Word[]
  index: number
  lesson?: Lesson
  misses: Word[]
  yes: number
  no: number
  hide: boolean
}
const empty: Session = { cards: [], index: 0, misses: [], yes: 0, no: 0, hide: false }

function App() {
  const [data, setData] = useState<Data>()
  const [page, setPage] = useState<Page>('Lektionen')
  const [previous, remember] = useState<Page>('Lektionen')
  const [error, warn] = useState('')
  const [query, search] = useState('')
  const [chosen, select] = useState<string[]>([])
  const [options, configure] = useState(defaults)
  const [s, session] = useState(empty)
  const lock = useRef(false)
  function go(p: Page) {
    warn('')
    setPage(p)
    window.scrollTo(0, 0)
  }
  async function run(task: () => Promise<void>, home = false) {
    if (lock.current) return
    lock.current = true
    warn('')
    try {
      await task()
      setData(await load())
      if (home) go('Lektionen')
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return
      warn(
        e instanceof Error && e.name === 'Error'
          ? e.message
          : 'Daten konnten nicht verarbeitet werden. Bitte Datei und Gerätespeicher prüfen.',
      )
      window.scrollTo(0, 0)
    } finally {
      lock.current = false
    }
  }
  useEffect(() => {
    void run(async () => {})
  }, [])
  if (!data) return <main>{error || 'Laden …'}</main>
  const { lessons, scores, positions, backup } = data
  const words = lessons.flatMap((l) => l.words)
  const wrong = (w: Word) => scores.get(w.id)?.status === 'nicht gewusst'
  const errors = words.filter(wrong)
  const current = s.cards[s.index]
  const studying = ['Karte', 'Lernen'].includes(page) || (page === 'Wiederholen' && !!current)
  function setup(list: Lesson[]) {
    select(list.map((l) => l.lesson.id))
    configure(defaults)
    session(empty)
    go('Wiederholen')
  }
  function review(cards: Word[], hide = true) {
    session({ ...empty, cards, hide })
    go('Wiederholen')
  }
  function learn(l: Lesson) {
    const index = Math.max(
      0,
      l.words.findIndex((w) => w.id === positions.get(l.lesson.id)),
    )
    session({ ...empty, cards: l.words, lesson: l, index })
    go('Lernen')
  }
  function move(step: number, known?: boolean) {
    void run(async () => {
      const index = s.index + step
      const next = s.lesson ? s.cards : advance(s.cards, !!known, Math.random())
      const done = s.lesson ? index === next.length : !next.length
      await record(
        current.id,
        known === undefined ? undefined : known ? 'gewusst' : 'nicht gewusst',
        s.lesson ? { lesson: s.lesson.lesson.id, word: next[done ? 0 : index].id } : undefined,
      )
      session({
        ...s,
        cards: next,
        index: s.lesson ? index : 0,
        yes: s.yes + Number(known === true),
        no: s.no + Number(known === false),
        misses:
          known === false && !s.misses.some((w) => w.id === current.id)
            ? [...s.misses, current]
            : s.misses,
      })
      if (done) go('Ergebnis')
    })
  }
  function list(items: Word[], counts = false) {
    return items.map((w) => (
      <button
        key={w.id}
        className="item"
        onClick={() => {
          remember(page)
          session({ ...empty, cards: [w] })
          go('Karte')
        }}
      >
        {wordName(w)}
        <span>{counts ? (scores.get(w.id)?.timesWrong ?? 0) + ' Fehler' : ''} ›</span>
      </button>
    ))
  }
  function lessonBox(l: Lesson, stats = false) {
    const n = l.words.length
    const yes = l.words.filter((w) => scores.get(w.id)?.status === 'gewusst').length
    const no = l.words.filter(wrong).length
    const missed = (w: Word) => scores.get(w.id)?.timesWrong ?? 0
    return (
      <div key={l.lesson.id} className="panel stack">
        <div className="row">
          <h2>{l.lesson.title}</h2>
          {!stats && (
            <button
              aria-label="Statistik"
              onClick={() => {
                select([l.lesson.id])
                go('Statistik')
              }}
            >
              <Icon name="Statistik" />
            </button>
          )}
        </div>
        <div className="bar">
          <i style={{ width: (100 * yes) / (n || 1) + '%' }} />
          <i style={{ width: (100 * no) / (n || 1) + '%' }} />
        </div>
        <div className="numbers">
          {['Gesamt', 'Gewusst', 'Nicht gewusst', 'Neu'].map((label, i) => (
            <div key={label}>
              <b>{[n, yes, no, n - yes - no][i]}</b>
              {label}
            </div>
          ))}
        </div>
        {stats ? (
          <>
            <h3>Häufigste Fehler · Top 10</h3>
            {l.words.some(missed)
              ? list(
                  l.words
                    .filter(missed)
                    .sort((a, b) => missed(b) - missed(a))
                    .slice(0, 10),
                  true,
                )
              : 'Noch keine Fehler.'}
          </>
        ) : (
          <div className="pair">
            <button className="primary" disabled={!n} onClick={() => learn(l)}>
              Lernen
            </button>
            <button disabled={!n} onClick={() => setup([l])}>
              Wiederholen
            </button>
          </div>
        )}
      </div>
    )
  }
  const pool = lessons
    .filter((l) => chosen.includes(l.lesson.id))
    .flatMap((l) => l.words)
    .filter((w) => !options.errors || wrong(w))
  const filtered = page === 'Suche' ? words.filter((w) => matches(w, query)) : []
  const active =
    page === 'Sicherung' || page === 'Installieren' || page === 'Statistik' ? 'Mehr' : page
  return (
    <>
      <header>
        <div className="row">
          <button className="brand" onClick={() => go('Lektionen')}>
            <img src={import.meta.env.BASE_URL + '192.png'} alt="" />
            Wortschatz <b>C1</b>
          </button>
          {studying ? (
            <button onClick={() => go(page === 'Karte' ? previous : 'Lektionen')}>Schließen</button>
          ) : (
            <nav>
              {nav.map((p) => (
                <button
                  key={p}
                  aria-current={active === p ? 'page' : undefined}
                  onClick={() => go(p)}
                >
                  <Icon name={p} />
                  {p}
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>
      <main className={studying ? 'study' : 'stack'}>
        {error && <div role="alert">{error}</div>}
        {studying ? (
          <>
            <div className="row">
              <strong>{page === 'Lernen' ? s.lesson?.lesson.title : page}</strong>
              {s.lesson
                ? s.index + 1 + ' / ' + s.cards.length
                : page === 'Karte'
                  ? ''
                  : 'Noch ' + s.cards.length}
            </div>
            <Card
              key={current.id + '-' + s.no}
              w={current}
              l={lessons.find((l) => l.words.some((w) => w.id === current.id))!}
              hide={s.hide}
              onRate={page === 'Karte' ? undefined : (ok) => move(1, ok)}
            />
            {s.lesson && (
              <div className="pair">
                <button disabled={!s.index} onClick={() => move(-1)}>
                  ← Zurück
                </button>
                <button onClick={() => move(1)}>Weiter →</button>
              </div>
            )}
          </>
        ) : (
          <div className="row title">
            <h1>{page}</h1>
            {page === 'Lektionen' && !!words.length && (
              <button onClick={() => setup(lessons)}>
                <Icon name="Mix" />
                Gemischt wiederholen
              </button>
            )}
          </div>
        )}
        {page === 'Lektionen' && (
          <>
            {backup && Date.now() - backup > 604800000 ? (
              <button onClick={() => go('Sicherung')}>
                Letzte Sicherung vor mehr als 7 Tagen · Jetzt sichern
              </button>
            ) : null}
            {lessons.length ? (
              lessons.map((l) => lessonBox(l))
            ) : (
              <div className="panel welcome">
                <img alt="" src={import.meta.env.BASE_URL + 'karten.svg'} />
                <h2>Deine erste Lektion</h2>
                <p>
                  Importiere eine JSON-Datei oder füge den Text ein, um mit dem Lernen zu beginnen.
                </p>
                <button className="primary" onClick={() => go('Importieren')}>
                  <Icon name="Importieren" />
                  Lektion importieren
                </button>
              </div>
            )}
          </>
        )}
        {page === 'Mehr' && (
          <div className="panel">
            {(['Statistik', 'Sicherung', 'Installieren'] as const).map((p) => (
              <button
                key={p}
                className="item"
                onClick={() => {
                  select(lessons.map((l) => l.lesson.id))
                  go(p)
                }}
              >
                {p} <span>›</span>
              </button>
            ))}
          </div>
        )}
        {page === 'Statistik' &&
          (lessons.length
            ? lessons.filter((l) => chosen.includes(l.lesson.id)).map((l) => lessonBox(l, true))
            : 'Noch keine Lektionen.')}
        {page === 'Importieren' && <Import data={data} run={run} />}
        {page === 'Fehlerliste' &&
          (!errors.length ? (
            'Keine offenen Fehler.'
          ) : (
            <>
              <button
                className="primary"
                onClick={() =>
                  review(
                    queue(
                      errors,
                      scores,
                      defaults,
                      errors.map(() => Math.random()),
                    ),
                  )
                }
              >
                Fehler wiederholen ({errors.length})
              </button>
              {lessons.map(
                (l) =>
                  l.words.some(wrong) && (
                    <div className="panel" key={l.lesson.id}>
                      <h2>{l.lesson.title}</h2>
                      {list(l.words.filter(wrong), true)}
                    </div>
                  ),
              )}
            </>
          ))}
        {page === 'Suche' && (
          <>
            <input
              type="search"
              dir="auto"
              aria-label="Suche"
              placeholder="Deutsch oder Persisch …"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <div className="panel">
              {filtered.length ? list(filtered) : 'Keine Wörter gefunden.'}
            </div>
          </>
        )}
        {page === 'Wiederholen' && !studying && (
          <div className="panel stack setup">
            <h2>Lektionen</h2>
            {lessons.map(({ lesson: l }) => (
              <label key={l.id}>
                <input
                  type="checkbox"
                  checked={chosen.includes(l.id)}
                  onChange={(e) =>
                    select(
                      e.target.checked ? [...chosen, l.id] : chosen.filter((id) => id !== l.id),
                    )
                  }
                />{' '}
                {l.title}
              </label>
            ))}
            <label>
              Reihenfolge
              <select
                value={+options.random}
                onChange={(e) => configure({ ...options, random: !!+e.target.value })}
              >
                <option value="0">Fehler zuerst</option>
                <option value="1">Zufällig</option>
              </select>
            </label>
            <label>
              Auswahl
              <select
                value={+options.errors}
                onChange={(e) => configure({ ...options, errors: !!+e.target.value })}
              >
                <option value="0">Alle Wörter</option>
                <option value="1">Nur nicht gewusste</option>
              </select>
            </label>
            <label>
              Anzahl
              <select
                value={options.count}
                onChange={(e) => configure({ ...options, count: +e.target.value })}
              >
                {[10, 20, 50, 0].map((n) => (
                  <option key={n} value={n}>
                    {n || 'Alle'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.hide}
                onChange={(e) => configure({ ...options, hide: e.target.checked })}
              />{' '}
              Bedeutung verstecken
            </label>
            <button
              className="primary"
              disabled={!pool.length}
              onClick={() =>
                review(
                  queue(
                    pool,
                    scores,
                    options,
                    pool.map(() => Math.random()),
                  ),
                  options.hide,
                )
              }
            >
              {pool.length
                ? 'Starten (' + Math.min(options.count || pool.length, pool.length) + ')'
                : 'Keine passenden Wörter'}
            </button>
          </div>
        )}
        {page === 'Ergebnis' && (
          <div className="panel stack">
            <h2>Runde abgeschlossen</h2>
            <div>
              Gewusst: {s.yes} · Nicht gewusst: {s.no}
            </div>
            {!!s.misses.length && (
              <>
                <h3>Nicht gewusst</h3>
                {s.misses.map((w) => (
                  <div key={w.id}>{wordName(w)}</div>
                ))}
                <button className="primary" onClick={() => review(s.misses, s.hide)}>
                  Diese Wörter nochmal
                </button>
              </>
            )}
            <button onClick={() => go('Lektionen')}>Zu den Lektionen</button>
          </div>
        )}
        {page === 'Sicherung' && (
          <div className="panel stack">
            Letzte Sicherung: {backup ? new Date(backup).toLocaleString('de-DE') : 'noch keine'}
            <button className="primary" onClick={() => run(exportAll)}>
              Sicherung exportieren
            </button>
            <label>
              Sicherung wiederherstellen
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f)
                    run(async () => {
                      const b = checkBackup(read(await f.text()))
                      if (confirm('Alle Lektionen und Lernstände durch die Sicherung ersetzen?'))
                        await restore(b)
                    })
                }}
              />
            </label>
          </div>
        )}
        {page === 'Installieren' && (
          <div className="panel stack">
            <h2>iPhone · Safari</h2>Öffne die Seite in Safari. Tippe auf „Teilen“, dann auf „Zum
            Home-Bildschirm“ und „Hinzufügen“.
            <h2>Android · Chrome</h2>Öffne das Menü ⋮ in Chrome. Wähle „App installieren“ oder „Zum
            Startbildschirm hinzufügen“.
            <strong>
              Öffne die installierte App einmal online, bevor du deine Lektionen importierst.
            </strong>
          </div>
        )}
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
