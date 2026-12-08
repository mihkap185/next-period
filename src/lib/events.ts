import { clock, parseDate, toMinutes, WEEKDAYS_SHORT } from './dates'
import type { RecurringEvent } from './types'

/** Monday-start week number, so "every other week" lines up with school weeks. */
function weekIndex(date: string): number {
  const d = parseDate(date)
  const localDays = Math.round((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000)
  return Math.floor((localDays + 3) / 7) // 1970-01-01 was a Thursday
}

export function occursOn(ev: RecurringEvent, date: string): boolean {
  if (date < ev.from || (ev.until && date > ev.until) || ev.skips.includes(date)) return false
  const dow = parseDate(date).getDay()
  switch (ev.freq) {
    case 'daily':
      return true
    case 'weekly':
      return ev.days.includes(dow)
    case 'biweekly':
      return ev.days.includes(dow) && (weekIndex(date) - weekIndex(ev.from)) % 2 === 0
    case 'monthly':
      return parseDate(date).getDate() === parseDate(ev.from).getDate()
  }
}

export function eventsOn(events: RecurringEvent[], date: string): RecurringEvent[] {
  return events.filter((e) => occursOn(e, date)).sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
}

const ORDER = [1, 2, 3, 4, 5, 6, 0]

/** "Mon, Wed, Fri · 6:00–9:00 pm" */
export function describe(ev: RecurringEvent): string {
  const time = `${clock(ev.start)}–${clock(ev.end, true)}`
  const days = ORDER.filter((d) => ev.days.includes(d))
  let when: string
  if (ev.freq === 'daily') when = 'Every day'
  else if (ev.freq === 'monthly') when = `Monthly on the ${ordinal(parseDate(ev.from).getDate())}`
  else {
    const weekdays = days.length === 5 && !days.includes(0) && !days.includes(6)
    const list = weekdays ? 'Weekdays' : days.map((d) => WEEKDAYS_SHORT[d]).join(', ')
    when = ev.freq === 'biweekly' ? `Every other week · ${list}` : list
  }
  return `${when} · ${time}`
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${s}`
}
