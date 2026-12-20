import { describe, it, expect } from 'vitest'
import sample from '../samples/lektion-01-beispiel.json'
import { advance, defaults, fresh, merge, parseLesson, queue, type Progress } from '../src/model'
const lesson = parseLesson(sample)
const words = lesson.words
const ids = words.map((w) => w.id)
describe('Validierung', () => {
  it('akzeptiert das Beispiel, weitere Felder und Nomen ohne Plural', () => {
    const l = structuredClone(sample)
    Object.assign(l.words[2], { plural: null, extra: 1 })
    expect(parseLesson(l).words).toHaveLength(5)
  })
  it('prüft alle weiteren Wortarten', () => {
    for (const type of ['adverb', 'nomen-verb']) {
      const l = structuredClone(sample)
      l.words[3].type = type
      expect(parseLesson(l).words[3].type).toBe(type)
    }
  })
  it('meldet Wort und verschachteltes Feld', () => {
    const l = structuredClone(sample)
    delete l.words[1].verbForms!.passiv.note
    expect(() => parseLesson(l)).toThrow(/Wort 2.*passiv.note/)
  })
  it('meldet fehlende Beispiele, ungültige Typen und doppelte IDs', () => {
    const l = structuredClone(sample)
    delete l.words[2].example
    expect(() => parseLesson(l)).toThrow(/Wort 3.*example/)
    expect(() => parseLesson({ ...sample, words: [{ ...words[0], type: 'bad' }] })).toThrow(/type/)
    expect(() => parseLesson({ ...lesson, words: [...words, words[0]] })).toThrow(/id/)
    expect(() =>
      parseLesson({ ...lesson, lesson: { ...lesson.lesson, id: 'L02' } }, [lesson]),
    ).toThrow(/id/)
  })
})
describe('Aktualisierung', () => {
  const changed = {
    ...lesson,
    words: [
      { ...words[1], lemma: 'Neu' },
      { ...words[2], id: 'neu' },
    ],
  }
  it('behält Fortschritt für bestehende IDs und hängt fehlende Wörter an', () => {
    const m = merge(lesson, changed, false)
    expect(m.deleted).toEqual([])
    expect(m.lesson.words.map((w) => w.id)).toEqual([ids[1], 'neu', ids[0], ...ids.slice(2)])
    expect(m.lesson.words[0].lemma).toBe('Neu')
  })
  it('löscht nur entfernte IDs nach Bestätigung', () => {
    const m = merge(lesson, changed, true)
    expect(m.deleted).toEqual([ids[0], ...ids.slice(2)])
    expect(m.lesson).toEqual(changed)
  })
})
describe('Wiederholung', () => {
  const scores = new Map<string, Progress>()
  for (const i of [1, 2, 3])
    scores.set(ids[i], {
      ...fresh(ids[i]),
      timesWrong: i === 1 ? 4 : 2,
      lastSeenAt: i,
      status: 'nicht gewusst',
      lastResult: 'nicht gewusst',
    })
  scores.set(ids[0], { ...fresh(ids[0]), timesWrong: 9, lastResult: 'gewusst', status: 'gewusst' })
  const draws = words.map(() => 0)
  it('sortiert nach Fehlerzahl, dann Zeitpunkt und filtert vor dem Begrenzen', () => {
    expect(queue(words, scores, defaults, draws).slice(0, 3)).toEqual([
      words[1],
      words[3],
      words[2],
    ])
    expect(queue(words, scores, { ...defaults, errors: true }, draws)).toHaveLength(3)
    expect(queue(words, scores, { ...defaults, count: 1 }, draws)).toEqual([words[1]])
  })
  it('mischt auch Fehler ohne die Quelle zu ändern', () => {
    expect(queue(words, scores, { ...defaults, random: true }, draws)).toEqual([
      ...words.slice(1),
      words[0],
    ])
    expect(words.map((w) => w.id)).toEqual(ids)
  })
  it('wiederholt nach 3 bis 5 Karten und am Ende bis zur richtigen Antwort', () => {
    for (const i of [3, 4, 5])
      expect(advance([...words, words[2]], false, (i - 3) / 3)[i]).toBe(words[0])
    expect(advance([words[0]], false, 0)).toEqual([words[0]])
    expect(advance([words[0]], true, 0)).toEqual([])
  })
})
