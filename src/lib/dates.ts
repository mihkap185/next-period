import type { Block, DayHours, Override, WeekSchedule } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (never UTC, so late-night tasks stay on the right day). */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return isoDate(d)
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000)
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** 13:05 -> "1:05" (12-hour, no am/pm; school hours read naturally that way). */
export function clock(hhmm: string, withSuffix = false): string {
  const [h, m] = hhmm.split(':').map(Number)
  const h12 = h % 12 === 0 ? 12 : h % 12
  const suffix = withSuffix ? (h < 12 ? ' am' : ' pm') : ''
  return `${h12}:${pad(m)}${suffix}`
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3))

export function longDate(s: string): string {
  const d = parseDate(s)
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`
}

export function shortDate(s: string): string {
  const d = parseDate(s)
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`
}

/** "today", "tomorrow", "Thu", "Dec 18", relative to `today`. */
export function relativeDay(s: string, today: string): string {
  const diff = daysBetween(today, s)
  if (diff === 0) return 'today'
  if (diff === 1) return 'tomorrow'
  if (diff === -1) return 'yesterday'
  if (diff > 1 && diff < 7) return WEEKDAYS_SHORT[parseDate(s).getDay()]
  return shortDate(s)
}

export interface ResolvedDay {
  school: boolean
  start: string
  end: string
  /** set when an override applies */
  label?: string
}

export function resolveDay(date: string, schedule: WeekSchedule, overrides: Override[]): ResolvedDay {
  const o = overrides.find((x) => x.date === date)
  if (o) return { school: o.school, start: o.start, end: o.end, label: o.label || undefined }
  const h: DayHours = schedule[parseDate(date).getDay()]
  return { school: h.school, start: h.start, end: h.end }
}

export interface BlockSpan {
  block: Block
  label: string
  /** minutes since midnight */
  from: number
  to: number
}

const DAY_START = 6 * 60
const DAY_END = 23 * 60

/** The three parts of a day. On days off the middle part is the afternoon. */
export function blocksFor(day: ResolvedDay): BlockSpan[] {
  const start = day.school ? toMinutes(day.start) : 12 * 60
  const end = day.school ? toMinutes(day.end) : 17 * 60
  return [
    { block: 'morning', label: 'Morning', from: DAY_START, to: start },
    { block: 'school', label: day.school ? 'In school' : 'Afternoon', from: start, to: end },
    { block: 'evening', label: 'Evening', from: end, to: DAY_END },
  ]
}

export function currentBlock(spans: BlockSpan[], minutes: number): Block {
  if (minutes < spans[1].from) return 'morning'
  if (minutes < spans[1].to) return 'school'
  return 'evening'
}

export function greeting(minutes: number): string {
  if (minutes < 5 * 60) return 'Up late'
  if (minutes < 12 * 60) return 'Good morning'
  if (minutes < 17 * 60) return 'Good afternoon'
  return 'Good evening'
}

export function fromMinutes(min: number): string {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
}
