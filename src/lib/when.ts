import { addDays, blocksFor, currentBlock, isoDate, resolveDay, toMinutes } from './dates'
import type { Block, State, Task } from './types'

/** Everything the "when does this task belong" rules need. */
export interface When {
  today: string
  /** minutes since midnight */
  now: number
  schedule: State['schedule']
  overrides: State['overrides']
}

export function whenOf(state: Pick<State, 'schedule' | 'overrides'>, date: Date): When {
  return { today: isoDate(date), now: date.getHours() * 60 + date.getMinutes(), schedule: state.schedule, overrides: state.overrides }
}

const schoolStart = (date: string, w: When) => blocksFor(resolveDay(date, w.schedule, w.overrides))[1].from

/** Past its due date, or due earlier today at a time that has passed. */
export function isLate(t: Task, w: When): boolean {
  if (t.done || !t.due) return false
  if (t.due < w.today) return true
  return t.due === w.today && !!t.dueTime && toMinutes(t.dueTime) <= w.now
}

/** Due tomorrow before school starts: that work happens tonight. */
function dueTomorrowMorning(t: Task, w: When): boolean {
  const tomorrow = addDays(w.today, 1)
  return t.due === tomorrow && !!t.dueTime && toMinutes(t.dueTime) <= schoolStart(tomorrow, w)
}

/**
 * On today's list: undated, due later today, due tomorrow before school,
 * or pulled in with "Do today". Work whose due time has passed goes to Missing.
 */
export function isOnToday(t: Task, w: When): boolean {
  if (t.done) return !!t.doneAt && isoDate(new Date(t.doneAt)) === w.today
  if (t.plannedFor && t.plannedFor <= w.today) return true
  if (isLate(t, w)) return false
  return !t.due || t.due === w.today || dueTomorrowMorning(t, w)
}

export function isMissing(t: Task, w: When): boolean {
  return !t.done && !isOnToday(t, w) && (!!t.missing || isLate(t, w))
}

/**
 * Which part of the day a task shows in. A task with a due time goes where that
 * time falls (before school, during, after); one due tomorrow morning goes in
 * tonight's evening. If you moved it yourself, your choice wins.
 */
export function blockOf(t: Task, w: When): Block {
  if (t.blockEdited || !t.due || !t.dueTime) return t.block
  if (t.due !== w.today) return t.due < w.today ? currentBlock(blocksFor(resolveDay(w.today, w.schedule, w.overrides)), w.now) : 'evening'
  const spans = blocksFor(resolveDay(t.due, w.schedule, w.overrides))
  const m = toMinutes(t.dueTime)
  // Already past its time but pulled into today: it belongs to whatever part of the day it is now.
  if (!t.done && m <= w.now) return currentBlock(spans, w.now)
  return m <= spans[1].from ? 'morning' : m <= spans[1].to ? 'school' : 'evening'
}
