import { useState } from 'react'
import { merge, parseLesson, type Lesson, type Kind } from './model'
import { erase, saveLesson, type Data } from './store'

export function read(text: string) {
  try {
    return JSON.parse(text)
  } catch {
    throw Error('Ungültiges JSON. Bitte Kommas, Klammern und Anführungszeichen prüfen.')
  }
}
const plurals = {
  verb: 'Verben',
  noun: 'Nomen',
  adjective: 'Adjektive',
  adverb: 'Adverbien',
  expression: 'Ausdrücke',
  'nomen-verb': 'Nomen-Verb-Verbindungen',
}
export function Import({
  data,
  run,
}: {
  data: Data
  run: (task: () => Promise<void>, home?: boolean) => void
}) {
  const [text, set] = useState('')
  const [preview, show] = useState<Lesson>()
  const [remove, toggle] = useState(false)
  const old = data.lessons.find((l) => l.lesson.id === preview?.lesson.id)
  const missing = preview ? merge(old, preview, false).missing : []
  function check(json: string) {
    show(undefined)
    toggle(false)
    show(parseLesson(read(json), data.lessons))
  }
  return (
    <>
      <div className="panel stack">
        <label>
          JSON-Datei auswählen
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file)
                run(async () => {
                  show(undefined)
                  set('')
                  check(await file.text())
                })
            }}
          />
        </label>
        <label>
          Oder JSON einfügen
          <textarea
            rows={5}
            value={text}
            placeholder="JSON-Text hier einfügen …"
            onChange={(e) => {
              set(e.target.value)
              show(undefined)
            }}
          />
        </label>
        {!preview ? (
          <button
            className="primary"
            disabled={!text.trim()}
            onClick={() => run(async () => check(text))}
          >
            Vorschau anzeigen
          </button>
        ) : (
          <>
            <h2>
              {preview.lesson.title} – {preview.words.length} Wörter
            </h2>
            <div>
              {(Object.keys(plurals) as Kind[])
                .map((k) => {
                  const n = preview.words.filter((w) => w.type === k).length
                  return n ? n + ' ' + plurals[k] : ''
                })
                .filter(Boolean)
                .join(', ')}
            </div>
            {old && (
              <div>
                Vorhandene Lektion aktualisieren? Der Lernstand für gleiche Wort-IDs bleibt
                erhalten.
              </div>
            )}
            {!!missing.length && (
              <>
                <details>
                  <summary>Fehlende Wörter ({missing.length})</summary>
                  {missing.map((w) => w.lemma).join(', ')}
                </details>
                <label>
                  <input
                    type="checkbox"
                    checked={remove}
                    onChange={(e) => toggle(e.target.checked)}
                  />{' '}
                  Fehlende Wörter mit Lernstand löschen
                </label>
              </>
            )}
            <button
              className="primary"
              onClick={() => run(() => saveLesson(preview, remove), true)}
            >
              {old ? 'Aktualisieren' : 'Import bestätigen'}
            </button>
          </>
        )}
      </div>
      {!!data.lessons.length && (
        <>
          <h2>Lektionen verwalten</h2>
          {data.lessons.map((l) => (
            <div key={l.lesson.id} className="row panel">
              {l.lesson.title}
              <button
                className="red"
                onClick={() => {
                  if (confirm(l.lesson.title + ' mit allen Lernständen löschen?'))
                    run(() => erase(l), true)
                }}
              >
                Löschen
              </button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
