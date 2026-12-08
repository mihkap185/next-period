import { addDays, isoDate } from './dates'
import { defaultState } from './store'
import type { State, Task } from './types'

/** Made-up student data for the landing page and for screenshots. Dates are relative to today. */
export function demoState(now = new Date()): State {
  const today = isoDate(now)
  const d = (n: number) => addDays(today, n)
  const at = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString()
  const base = defaultState()

  const classes = [
    { id: 'phy', name: 'Physics', color: '#6aa8ff' },
    { id: 'eng', name: 'English', color: '#ff7a8a' },
    { id: 'calc', name: 'Calculus', color: '#f5d547' },
    { id: 'hist', name: 'US History', color: '#b18cff' },
    { id: 'span', name: 'Spanish', color: '#5fd4c8' },
  ]

  const canvas = (id: string) => ({ kind: 'canvas' as const, id })
  const dow = now.getDay()
  const t = (id: string, title: string, block: Task['block'], extra: Partial<Task> = {}): Task => ({
    id, title, block, done: false, createdAt: at(-2), ...extra,
  })

  const tasks: Task[] = [
    t('a', 'Review flashcards, unit 6 vocab', 'morning', { classId: 'span', due: d(0) }),
    t('b', 'Print lab report', 'morning', { classId: 'phy', due: d(0), done: true, doneAt: at(0) }),
    t('c', 'Pack calculator and charger', 'morning'),
    t('d', 'Ask about essay extension', 'school', { classId: 'eng', due: d(0) }),
    t('e', 'Quiz: related rates', 'school', { classId: 'calc', due: d(0), dueTime: '10:15', source: canvas('quiz:1') }),
    t('f', 'Turn in permission slip', 'school', { due: d(-1), createdAt: at(-5) }),
    t('g', 'Problem set 4.3, odd numbers', 'evening', { classId: 'calc', due: d(1), dueTime: '23:59', plannedFor: d(0), source: canvas('assignment:2') }),
    t('h', 'Read chapter 12 and annotate', 'evening', { classId: 'hist', due: d(1), plannedFor: d(0) }),
    t('i', 'Outline essay body paragraphs', 'evening', { classId: 'eng', due: d(2), plannedFor: d(0), done: true, doneAt: at(0) }),
    t('j', 'Projectile motion worksheet', 'evening', { classId: 'phy', due: d(2), dueTime: '08:00', source: canvas('assignment:3') }),
    t('o', 'Lab: Newton’s laws write-up', 'evening', { classId: 'phy', due: d(-3), dueTime: '23:59', missing: true, source: canvas('assignment:4'), createdAt: at(-9) }),
    t('k', 'Essay final draft', 'evening', { classId: 'eng', due: d(4) }),
    t('l', 'Spanish oral presentation', 'school', { classId: 'span', due: d(5) }),
    t('m', 'Unit test: forces', 'school', { classId: 'phy', due: d(9) }),
    t('n', 'DBQ practice essay', 'evening', { classId: 'hist', due: d(12) }),
  ]

  return {
    ...base,
    profile: { name: 'Alex' },
    classes,
    tasks,
    schedule: [
      base.schedule[0],
      { school: true, start: '08:00', end: '15:10' },
      { school: true, start: '08:00', end: '15:10' },
      { school: true, start: '09:00', end: '15:10' },
      { school: true, start: '08:00', end: '15:10' },
      { school: true, start: '08:00', end: '13:30' },
      base.schedule[6],
    ],
    events: [
      { id: 'e1', title: 'Soccer practice', freq: 'weekly', days: [dow, (dow + 2) % 7], start: '16:30', end: '18:00', from: d(-30), skips: [], color: '#9bd67f' },
      { id: 'e2', title: 'Piano lesson', freq: 'weekly', days: [dow], start: '19:30', end: '20:15', from: d(-30), skips: [], color: '#b18cff' },
      { id: 'e3', title: 'Study group', freq: 'biweekly', days: [(dow + 3) % 7], start: '07:15', end: '07:45', from: d(3), skips: [], color: '#6aa8ff' },
    ],
    overrides: [
      { id: 'o1', date: d(6), school: false, start: '08:00', end: '15:10', label: 'Teacher work day' },
      { id: 'o2', date: d(10), school: true, start: '10:00', end: '15:10', label: 'Late start' },
    ],
  }
}
