import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import sample from '../samples/lektion-01-beispiel.json'
import { Details } from '../src/Card'
import { parseLesson } from '../src/model'

const noun = {
  ...sample.words[2],
  lemma: 'Durchführung',
  plural: 'die Durchführungen',
  definitionDe: 'Umsetzung eines Vorhabens',
  example: 'Die Durchführung des Projekts ist geplant.',
}
const origin = {
  verb: 'durchführen',
  example: 'Sie hat mehrere Projekte im Bereich Compliance durchgeführt.',
}
function render(word: unknown) {
  const [w] = parseLesson({ ...sample, words: [word] }).words
  return renderToStaticMarkup(<Details w={w} />)
}

describe('Vom Verb', () => {
  it('zeigt das Verb und das kursive Beispiel zwischen Erklärung und Plural', () => {
    const html = render({ ...noun, verbOrigin: origin })
    expect(html).toContain(
      noun.definitionDe + '</section><section><strong>Vom Verb</strong>' +
        origin.verb + '<em>' + origin.example + '</em></section><section><strong>Plural</strong>',
    )
  })
  it('zeigt ohne verbOrigin direkt nach der Erklärung den Plural', () => {
    const html = render(noun)
    expect(html).not.toContain('Vom Verb')
    expect(html).toContain(noun.definitionDe + '</section><section><strong>Plural</strong>')
  })
  it('ignoriert verbOrigin bei anderen Wortarten', () => {
    expect(render({ ...sample.words[3], verbOrigin: null })).not.toContain('Vom Verb')
  })
  it.each([
    [null, 'verbOrigin'],
    ['durchführen', 'verbOrigin'],
    [{ example: origin.example }, 'verbOrigin.verb'],
    [{ verb: origin.verb }, 'verbOrigin.example'],
    [{ ...origin, verb: '  ' }, 'verbOrigin.verb'],
    [{ ...origin, example: '' }, 'verbOrigin.example'],
    [{ ...origin, verb: 42 }, 'verbOrigin.verb'],
    [{ ...origin, example: null }, 'verbOrigin.example'],
  ] as const)('meldet %j im Feld %s', (verbOrigin, field) => {
    expect(() => render({ ...noun, verbOrigin })).toThrow('Wort 1 („Durchführung“) · ' + field + ':')
  })
})
