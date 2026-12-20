import { useRef, useState, type ReactNode } from 'react'
import { labels, wordName, type Lesson, type Word } from './model'

function Section({
  title,
  children,
  example,
}: {
  title: string
  children?: ReactNode
  example?: string
}) {
  return (
    <section>
      <strong>{title}</strong>
      {children}
      {example && <em>{example}</em>}
    </section>
  )
}
export function Details({ w }: { w: Word }) {
  const forms =
    w.type === 'verb'
      ? ([
          ['Präteritum', w.verbForms.praeteritum],
          ['Perfekt', w.verbForms.perfekt],
          ['Konjunktiv II', w.verbForms.konjunktivII],
          ['Passiv', w.verbForms.passiv],
          ['Nominalisierung', w.nominalization],
        ] as const)
      : []
  return (
    <>
      <Section title="Erklärung">{w.definitionDe}</Section>
      {w.type === 'noun' && w.verbOrigin && (
        <Section title="Vom Verb" example={w.verbOrigin.example}>
          {w.verbOrigin.verb}
        </Section>
      )}
      {w.type === 'noun' && <Section title="Plural">{w.plural ?? 'kein Plural'}</Section>}
      {w.prepositions?.map((p, i) => (
        <Section key={i} title="Präposition" example={p.example}>
          {p.pattern}
          <br />
          Kasus: {p.case}
          <br />
          Frage: {p.question}
        </Section>
      ))}
      {forms.map(([title, f]) => (
        <Section key={title} title={title} example={f.form === null ? undefined : f.example}>
          {f.form === null ? f.note : f.form}
        </Section>
      ))}
      {w.type !== 'verb' && <Section title="Beispiel" example={w.example} />}
    </>
  )
}
function speak(w: Word) {
  const u = new SpeechSynthesisUtterance(wordName(w))
  u.lang = 'de-DE'
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-') === 'de-DE')
  u.voice = voices.find((v) => v.localService) ?? voices[0] ?? null
  speechSynthesis.cancel()
  speechSynthesis.speak(u)
}
export function Card({
  w,
  l,
  hide,
  onRate,
}: {
  w: Word
  l: Lesson
  hide: boolean
  onRate?: (ok: boolean) => void
}) {
  const [back, flip] = useState(false)
  const [visible, reveal] = useState(!hide)
  const start = useRef([0, 0])
  const scroller = useRef<HTMLDivElement>(null)
  function turn() {
    reveal(true)
    flip(!back)
    if (scroller.current) scroller.current.scrollTop = 0
  }
  const prep =
    w.type === 'verb' &&
    w.prepositions
      ?.map(
        (p) =>
          p.preposition +
          ' + ' +
          ((
            {
              Dativ: 'Dat.',
              Akkusativ: 'Akk.',
              Genitiv: 'Gen.',
            } as Record<string, string>
          )[p.case] ?? p.case),
      )
      .join(' / ')
  return (
    <>
      <article
        onTouchStart={(e) => {
          const t = e.touches[0]
          start.current = [t.clientX, t.clientY]
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0],
            dx = t.clientX - start.current[0]
          if (Math.abs(dx) > 65 && Math.abs(dx) > 2 * Math.abs(t.clientY - start.current[1]))
            onRate?.(dx > 0)
        }}
      >
        {back && (
          <div className="back-heading" onClick={turn}>
            <div>
              <strong>{wordName(w)}</strong>
              {prep && <span> ({prep})</span>}
            </div>
            <p lang="fa" dir="rtl">
              {w.meaningFa}
            </p>
          </div>
        )}
        <div className="cardbody" ref={scroller} onClick={turn}>
          <div className="row">
            <span className="badge">{labels[w.type]}</span>
            <span>
              Lektion {l.lesson.number}
              {w.page != null && ' · S. ' + w.page}
            </span>
          </div>
          {back ? (
            <Details w={w} />
          ) : (
            <div className="front">
              <h2>
                {wordName(w)}
                {w.type === 'noun' && w.pluralShort ? ', ' + w.pluralShort : ''}
              </h2>
              {prep && <p>({prep})</p>}
              {'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window && (
                <button
                  aria-label="Wort vorlesen"
                  onClick={(e) => {
                    e.stopPropagation()
                    speak(w)
                  }}
                >
                  🔊
                </button>
              )}
              {visible ? (
                <p lang="fa" dir="rtl">
                  {w.meaningFa}
                </p>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    reveal(true)
                  }}
                >
                  Bedeutung zeigen
                </button>
              )}
            </div>
          )}
        </div>
        <button className="plain" onClick={turn}>
          ↻ Karte umdrehen
        </button>
      </article>
      {back && onRate && (
        <div className="pair">
          <button className="red" onClick={() => onRate(false)}>
            ✗ Nicht gewusst
          </button>
          <button className="primary" onClick={() => onRate(true)}>
            ✓ Gewusst
          </button>
        </div>
      )}
    </>
  )
}
