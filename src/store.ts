import Dexie, { type Table } from 'dexie'
import { fresh, merge, parseLesson, type Lesson, type Progress, type Result } from './model'

const db = new Dexie('Wortschatz-C1')
db.version(1).stores({ lessons: 'lesson.id', progress: 'id', positions: 'lesson', settings: 'key' })
const lessons: Table<Lesson, string> = db.table('lessons')
const progress: Table<Progress, string> = db.table('progress')
type Position = { lesson: string; word: string }
const positions: Table<Position, string> = db.table('positions')
const settings: Table<{ key: string; date: number }, string> = db.table('settings')

export const load = () =>
  db.transaction('r', db.tables, async () => ({
    lessons: (await lessons.toArray()).sort((a, b) => a.lesson.number - b.lesson.number),
    scores: new Map((await progress.toArray()).map((p) => [p.id, p])),
    positions: new Map((await positions.toArray()).map((p) => [p.lesson, p.word])),
    backup: (await settings.get('backup'))?.date,
  }))
export type Data = Awaited<ReturnType<typeof load>>
export function saveLesson(incoming: Lesson, remove: boolean) {
  return db.transaction('rw', db.tables, async () => {
    parseLesson(incoming, await lessons.toArray())
    const id = incoming.lesson.id
    const { lesson, deleted } = merge(await lessons.get(id), incoming, remove)
    await progress.bulkDelete(deleted)
    const pos = await positions.get(id)
    if (pos && deleted.includes(pos.word)) await positions.delete(id)
    await lessons.put(lesson)
  })
}
export function erase(l: Lesson) {
  return db.transaction('rw', db.tables, async () => {
    await lessons.delete(l.lesson.id)
    await positions.delete(l.lesson.id)
    await progress.bulkDelete(l.words.map((w) => w.id))
  })
}
export function record(id: string, result?: Result, position?: Position) {
  return db.transaction('rw', progress, positions, async () => {
    if (result) {
      const p = (await progress.get(id)) ?? fresh(id)
      await progress.put({
        ...p,
        status: result,
        lastResult: result,
        lastSeenAt: Date.now(),
        timesSeen: p.timesSeen + 1,
        timesWrong: p.timesWrong + Number(result === 'nicht gewusst'),
      })
    }
    if (position) await positions.put(position)
  })
}
export async function exportAll() {
  const data = await load()
  const date = Date.now()
  const json = JSON.stringify({
    version: 1,
    date,
    lessons: data.lessons,
    progress: [...data.scores.values()],
    positions: Array.from(data.positions, ([lesson, word]) => ({ lesson, word })),
  })
  const file = new File(
    [json],
    'Wortschatz-' + new Date(date).toISOString().slice(0, 10) + '.json',
    { type: 'application/json' },
  )
  let shared = false
  if (navigator.maxTouchPoints && navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      shared = true
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error
    }
  }
  if (!shared) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  await settings.put({ key: 'backup', date })
}
type Backup = {
  version: 1
  date: number
  lessons: Lesson[]
  progress: Progress[]
  positions: Position[]
}
export function checkBackup(b: Backup) {
  const invalid = () => {
    throw Error('Ungültige Sicherung. Bitte Datei prüfen.')
  }
  if (
    b?.version !== 1 ||
    !Number.isSafeInteger(b.date) ||
    !Number.isFinite(new Date(b.date).getTime()) ||
    !Array.isArray(b.lessons) ||
    !Array.isArray(b.progress) ||
    !Array.isArray(b.positions)
  )
    invalid()
  const checked: Lesson[] = []
  const ids = new Map<string, string>()
  for (const l of b.lessons) {
    parseLesson(l, checked)
    if (checked.some((x) => x.lesson.id === l.lesson.id)) invalid()
    checked.push(l)
    l.words.forEach((w) => ids.set(w.id, l.lesson.id))
  }
  for (const p of b.progress) {
    if (
      !p ||
      !ids.has(p.id) ||
      !['gewusst', 'nicht gewusst'].includes(p.status) ||
      p.status !== p.lastResult ||
      !Number.isSafeInteger(p.timesSeen) ||
      !Number.isSafeInteger(p.timesWrong) ||
      p.timesSeen < 1 ||
      p.timesWrong < 0 ||
      p.timesWrong > p.timesSeen ||
      !Number.isSafeInteger(p.lastSeenAt)
    )
      invalid()
  }
  for (const p of b.positions) if (!p || !ids.has(p.word) || ids.get(p.word) !== p.lesson) invalid()
  if (
    new Set(b.progress.map((p) => p.id)).size !== b.progress.length ||
    new Set(b.positions.map((p) => p.lesson)).size !== b.positions.length
  )
    invalid()
  return b
}
export function restore(b: Backup) {
  checkBackup(b)
  return db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
    await lessons.bulkPut(b.lessons)
    await progress.bulkPut(b.progress)
    await positions.bulkPut(b.positions)
    await settings.put({ key: 'backup', date: b.date })
  })
}
