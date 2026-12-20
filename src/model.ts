import Ajv from 'ajv'
import schema from '../schema/lesson.schema.json'

export const labels = {
  verb: 'Verb',
  noun: 'Nomen',
  adjective: 'Adjektiv',
  adverb: 'Adverb',
  expression: 'Ausdruck',
  'nomen-verb': 'Nomen-Verb-Verbindung',
}
export type Kind = keyof typeof labels
type Form = { form: string; example: string }
type OptionalForm = Form | { form: null; note: string }
type Prep = {
  pattern: string
  preposition: string
  case: string
  question: string
  example: string
}
export type Word = {
  id: string
  lemma: string
  meaningFa: string
  definitionDe: string
  page?: number | null
  prepositions?: Prep[]
} & (
  | {
      type: 'verb'
      verbForms: { praeteritum: Form; perfekt: Form; konjunktivII: Form; passiv: OptionalForm }
      nominalization: OptionalForm
    }
  | {
      type: 'noun'
      article: string
      plural: string | null
      pluralShort?: string
      verbOrigin?: { verb: string; example: string }
      example: string
    }
  | { type: Exclude<Kind, 'verb' | 'noun'>; example: string }
)
export type Lesson = {
  schemaVersion: 1
  lesson: { id: string; number: number; title: string; book: string }
  words: Word[]
}
export type Result = 'gewusst' | 'nicht gewusst'
export type Progress = {
  id: string
  status: Result | 'neu'
  timesSeen: number
  timesWrong: number
  lastResult: Result | null
  lastSeenAt: number | null
}
export type Scores = Map<string, Progress>
export const fresh = (id: string): Progress => ({
  id,
  status: 'neu',
  timesSeen: 0,
  timesWrong: 0,
  lastResult: null,
  lastSeenAt: null,
})

const validate = new Ajv({ strict: false, ownProperties: true }).compile<Lesson>(schema)
export function parseLesson(value: unknown, others: Lesson[] = []): Lesson {
  if (!validate(value)) {
    const error = validate.errors![0]
    const path = error.instancePath.split('/').slice(1)
    let where = 'Lektion'
    if (path[0] === 'words' && path[1]) {
      const index = Number(path[1])
      const lemma = (value as Lesson).words[index]?.lemma
      where = 'Wort ' + (index + 1) + (typeof lemma === 'string' ? ' („' + lemma + '“)' : '')
      path.splice(0, 2)
    }
    if (error.keyword === 'required') path.push(error.params.missingProperty)
    const reason: Record<string, string> = {
      required: 'Pflichtfeld fehlt',
      pattern: 'Text darf nicht leer sein',
      enum: 'Erlaubt sind ' + Object.keys(labels).join(', '),
      const: 'Version 1 erforderlich',
      type:
        'Erwartet wird ' +
        (
          {
            string: 'ein Text',
            number: 'eine Zahl',
            array: 'eine Liste',
            object: 'ein Objekt',
            'number,null': 'eine Zahl oder null',
            'string,null': 'ein Text oder null',
          } as Record<string, string>
        )[error.params.type],
    }
    throw Error(
      where +
        ' · ' +
        (path.join('.') || 'JSON') +
        ': ' +
        (reason[error.keyword] || 'ungültiger Wert'),
    )
  }
  const ids = new Set(
    others.filter((l) => l.lesson.id !== value.lesson.id).flatMap((l) => l.words.map((w) => w.id)),
  )
  value.words.forEach((w, i) => {
    if (ids.has(w.id))
      throw Error(
        'Wort ' + (i + 1) + ' („' + w.lemma + '“) · id: ' + w.id + ' ist bereits vergeben.',
      )
    ids.add(w.id)
  })
  return value
}
export function merge(old: Lesson | undefined, incoming: Lesson, remove: boolean) {
  const ids = new Set(incoming.words.map((w) => w.id))
  const missing = old?.words.filter((w) => !ids.has(w.id)) ?? []
  return {
    lesson: { ...incoming, words: remove ? incoming.words : [...incoming.words, ...missing] },
    missing,
    deleted: remove ? missing.map((w) => w.id) : [],
  }
}
export type Options = { random: boolean; errors: boolean; count: number; hide: boolean }
export const defaults: Options = { random: false, errors: false, count: 0, hide: true }

// The caller supplies one independent random number per word.
export function queue(words: Word[], scores: Scores, options: Options, draws: number[]) {
  const missed = (w: Word) => scores.get(w.id)?.lastResult === 'nicht gewusst'
  const pool = words.filter((w) => !options.errors || missed(w))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(draws[i] * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  if (!options.random)
    pool.sort((a, b) => {
      if (!missed(a) || !missed(b)) return Number(missed(b)) - Number(missed(a))
      const x = scores.get(a.id)!,
        y = scores.get(b.id)!
      return y.timesWrong - x.timesWrong || (y.lastSeenAt ?? 0) - (x.lastSeenAt ?? 0)
    })
  return pool.slice(0, options.count || pool.length)
}
export function advance(cards: Word[], known: boolean, draw: number) {
  const rest = cards.slice(1)
  if (!known) rest.splice(3 + Math.floor(draw * 3), 0, cards[0])
  return rest
}
export function wordName(w: Word) {
  return w.type === 'noun' ? w.article + ' ' + w.lemma : w.lemma
}

export function matches(w: Word, query: string) {
  const fields = [wordName(w), w.meaningFa, w.definitionDe]
  for (const p of w.prepositions ?? [])
    fields.push(p.pattern, p.question, p.preposition, p.case, p.example)
  if (w.type === 'verb') {
    const forms = w.verbForms
    for (const f of [
      forms.praeteritum,
      forms.perfekt,
      forms.konjunktivII,
      forms.passiv,
      w.nominalization,
    ]) {
      if (f.form === null) fields.push(f.note)
      else fields.push(f.form, f.example)
    }
  } else {
    fields.push(w.example)
    if (w.type === 'noun' && w.plural) fields.push(w.plural)
  }
  const q = query.trim().toLowerCase()
  return fields.some((field) => field.toLowerCase().includes(q))
}
