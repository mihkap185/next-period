import { addDays, isoDate } from './dates'
import { CLASS_COLORS, uid } from './store'
import type { CanvasSettings, ClassTag, State, Task } from './types'

/*
  Canvas runs on the school's own server and doesn't allow browser calls, so
  every request goes through /api/relay (a stateless Cloudflare Pages Function).
*/

export class CanvasError extends Error {}

export function normalizeBase(input: string): string {
  let s = input.trim()
  if (!s) throw new CanvasError('Enter your Canvas address.')
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`
  let u: URL
  try {
    u = new URL(s)
  } catch {
    throw new CanvasError('That doesn’t look like a web address.')
  }
  if (!u.hostname.endsWith('.instructure.com')) {
    throw new CanvasError('Use your school’s instructure.com address, e.g. yourschool.instructure.com. Most schools with their own Canvas domain also have one.')
  }
  return `https://${u.hostname}`
}

async function relayFetch(url: string, token?: string): Promise<Response> {
  let res: Response
  try {
    res = await fetch(`/api/relay?url=${encodeURIComponent(url)}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      cache: 'no-store',
    })
  } catch {
    throw new CanvasError('You look offline. Try again when you’re connected.')
  }
  if (res.ok) return res
  if (res.status === 401) throw new CanvasError('Canvas didn’t accept that token. Make a new one and paste it again.')
  if (res.status === 403) throw new CanvasError('Canvas refused the request. Your school may have turned off access tokens; try the calendar feed instead.')
  if (res.status === 404) throw new CanvasError('Canvas couldn’t find that. Check the address.')
  let msg = ''
  try {
    msg = (await res.json()).error ?? ''
  } catch {
    /* not JSON */
  }
  throw new CanvasError(msg || `Canvas answered with an error (${res.status}). Try again in a minute.`)
}

async function asJson<T>(res: Response): Promise<T> {
  if (!(res.headers.get('content-type') ?? '').includes('json')) {
    throw new CanvasError('That address answered, but not like Canvas does. Check it’s the address you sign in to Canvas with.')
  }
  return (await res.json()) as T
}

/** Follows Canvas's Link-header pagination, up to `maxPages`. */
async function getAll<T>(base: string, token: string, path: string, maxPages = 6): Promise<T[]> {
  let url: string | null = `${base}${path}`
  const out: T[] = []
  for (let i = 0; url && i < maxPages; i++) {
    const res = await relayFetch(url, token)
    out.push(...(await asJson<T[]>(res)))
    const link = res.headers.get('x-canvas-link') ?? ''
    url = /<([^>]+)>;\s*rel="next"/.exec(link)?.[1] ?? null
    if (url && !url.startsWith(base)) url = null
  }
  return out
}

export async function whoAmI(base: string, token: string): Promise<string> {
  const res = await relayFetch(`${base}/api/v1/users/self`, token)
  const me = await asJson<{ name?: string; short_name?: string }>(res)
  return me.short_name || me.name || 'you'
}

// ---------- What we pull in ----------

export interface Item {
  id: string
  title: string
  courseId?: string
  courseName?: string
  /** ISO timestamp or YYYY-MM-DD */
  due?: string
  url?: string
  done?: boolean
  missing?: boolean
}

export interface Pulled {
  courses: { id: string; name: string }[]
  items: Item[]
  /** current course grades, when the school shows them */
  grades?: { courseId: string; score?: number; grade?: string }[]
}

interface PlannerItem {
  plannable_id: string
  plannable_type: string
  plannable_date?: string
  plannable?: { title?: string; due_at?: string; todo_date?: string }
  course_id?: string
  context_name?: string
  html_url?: string
  submissions?: false | { submitted?: boolean; excused?: boolean; graded?: boolean; missing?: boolean }
  planner_override?: { marked_complete?: boolean } | null
}

interface MissingAssignment {
  id: string
  name: string
  due_at?: string
  course_id?: string
  html_url?: string
  quiz_id?: string
  discussion_topic?: { id: string }
}

const TASK_TYPES = new Set(['assignment', 'quiz', 'discussion_topic', 'wiki_page', 'planner_note', 'sub_assignment'])

export async function pullWithToken(base: string, token: string, today: string): Promise<Pulled> {
  const start = addDays(today, -21)
  const end = addDays(today, 60)
  const [courses, planner, missing, enrollments] = await Promise.all([
    getAll<{ id: string; name: string; course_code?: string }>(base, token, '/api/v1/courses?enrollment_state=active&per_page=100', 3),
    getAll<PlannerItem>(base, token, `/api/v1/planner/items?start_date=${start}&end_date=${end}&per_page=100`),
    getAll<MissingAssignment>(base, token, '/api/v1/users/self/missing_submissions?filter[]=submittable&per_page=100', 3),
    // Some schools hide totals; a failure here shouldn't stop the rest of the sync.
    getAll<Enrollment>(base, token, '/api/v1/users/self/enrollments?type[]=StudentEnrollment&state[]=active&per_page=100', 2).catch(() => [] as Enrollment[]),
  ])
  const abs = (u?: string) => (u ? (u.startsWith('http') ? u : `${base}${u}`) : undefined)

  const items: Item[] = planner
    .filter((p) => TASK_TYPES.has(p.plannable_type))
    .map((p) => {
      const s = p.submissions || undefined
      return {
        id: `${p.plannable_type}:${p.plannable_id}`,
        title: p.plannable?.title?.trim() || 'Untitled',
        courseId: p.course_id ?? undefined,
        courseName: p.context_name,
        due: p.plannable?.due_at || p.plannable?.todo_date || p.plannable_date,
        url: abs(p.html_url),
        done: !!(s?.submitted || s?.excused || s?.graded || p.planner_override?.marked_complete),
        missing: !!s?.missing,
      }
    })

  const seen = new Set(items.map((i) => i.id))
  for (const m of missing) {
    const id = m.quiz_id ? `quiz:${m.quiz_id}` : m.discussion_topic ? `discussion_topic:${m.discussion_topic.id}` : `assignment:${m.id}`
    const existing = items.find((i) => i.id === id)
    if (existing) existing.missing = true
    else if (!seen.has(id)) items.push({ id, title: m.name, courseId: m.course_id, due: m.due_at, url: abs(m.html_url), missing: true })
  }

  const grades = enrollments
    .filter((e) => e.course_id && (typeof e.grades?.current_score === 'number' || e.grades?.current_grade))
    .map((e) => ({ courseId: String(e.course_id), score: e.grades?.current_score ?? undefined, grade: e.grades?.current_grade ?? undefined }))

  return { courses: courses.map((c) => ({ id: String(c.id), name: (c.name || c.course_code || 'Course').trim() })), items, grades }
}

interface Enrollment {
  course_id?: string
  grades?: { current_score?: number | null; current_grade?: string | null }
}

// ---------- Calendar feed (.ics), for schools that turn tokens off ----------

export function normalizeFeed(input: string): string {
  const s = input.trim().replace(/^webcal:\/\//i, 'https://')
  let u: URL
  try {
    u = new URL(s)
  } catch {
    throw new CanvasError('Paste the whole calendar feed link from Canvas.')
  }
  if (!u.hostname.endsWith('.instructure.com') || !/^\/feeds\/calendars\/[\w.-]+\.ics$/.test(u.pathname)) {
    throw new CanvasError('That isn’t a Canvas calendar feed. In Canvas, open Calendar and copy the “Calendar feed” link.')
  }
  return `https://${u.hostname}${u.pathname}`
}

function unescape(v: string): string {
  return v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim()
}

function icsDate(v: string): string | undefined {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(v)
  if (!m) return undefined
  if (!m[4]) return `${m[1]}-${m[2]}-${m[3]}`
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${m[7] ? 'Z' : ''}`
  return new Date(iso).toISOString()
}

export function parseIcs(text: string): Pulled {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')
  const items: Item[] = []
  const courses = new Map<string, string>()
  let cur: Record<string, string> | null = null
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') cur = {}
    else if (line === 'END:VEVENT' && cur) {
      const uid = cur.UID ?? ''
      // Canvas only puts assignments in the feed as "event-assignment-<id>"; other calendar events are skipped.
      const m = /assignment-(\d+)/.exec(uid)
      if (m) {
        let title = unescape(cur.SUMMARY ?? 'Untitled')
        let courseName: string | undefined
        const tag = /\s*\[([^\]]+)\]\s*$/.exec(title)
        if (tag) {
          courseName = tag[1]
          title = title.slice(0, tag.index).trim()
          courses.set(courseName, courseName)
        }
        items.push({ id: `assignment:${m[1]}`, title, courseId: courseName ? `ics:${courseName}` : undefined, courseName, due: icsDate(cur.DTSTART ?? ''), url: cur.URL })
      }
      cur = null
    } else if (cur) {
      const i = line.indexOf(':')
      if (i > 0) cur[line.slice(0, i).split(';')[0]] = line.slice(i + 1)
    }
  }
  return { courses: [...courses.keys()].map((n) => ({ id: `ics:${n}`, name: n })), items }
}

export async function pullFeed(feedUrl: string): Promise<Pulled> {
  const res = await relayFetch(feedUrl)
  const text = await res.text()
  if (!text.includes('BEGIN:VCALENDAR')) throw new CanvasError('That link didn’t return a calendar. Copy the “Calendar feed” link again.')
  return parseIcs(text)
}

export async function pull(c: CanvasSettings, today: string): Promise<Pulled> {
  return c.mode === 'token' ? pullWithToken(c.base, c.token, today) : pullFeed(c.feedUrl)
}

// ---------- Merge into the planner ----------

function splitDue(due?: string): { due?: string; dueTime?: string } {
  if (!due) return {}
  if (/^\d{4}-\d{2}-\d{2}$/.test(due)) return { due }
  const d = new Date(due)
  if (isNaN(d.getTime())) return {}
  return { due: isoDate(d), dueTime: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
}

export interface MergeResult {
  state: State
  added: number
  updated: number
}

/**
 * Canvas is the source for titles, due dates and classes; you are the source for
 * which part of the day a task sits in, whether you planned it for today, and
 * anything you ticked off. A submission on Canvas also ticks it off here.
 */
export function merge(s: State, pulled: Pulled, now = new Date()): MergeResult {
  const today = isoDate(now)
  const stamp = now.toISOString()

  // Classes: one per Canvas course, matched by course id. Names are only set once,
  // so a class you renamed keeps your name.
  const classes: ClassTag[] = [...s.classes]
  const byCourse = new Map<string, string>()
  for (const c of classes) if (c.canvasId) byCourse.set(c.canvasId, c.id)
  const used = () => new Set(classes.map((c) => c.color))
  const usedCourses = new Set([...pulled.items.map((i) => i.courseId), ...(pulled.grades ?? []).map((g) => g.courseId)].filter(Boolean))
  for (const course of pulled.courses) {
    if (byCourse.has(course.id) || !usedCourses.has(course.id)) continue
    const taken = used()
    const color = CLASS_COLORS.find((c) => !taken.has(c)) ?? CLASS_COLORS[classes.length % CLASS_COLORS.length]
    const id = uid()
    classes.push({ id, name: course.name, color, canvasId: course.id })
    byCourse.set(course.id, id)
  }

  // Course grades from Canvas sit on the class, next to anything entered by hand.
  if (pulled.grades) {
    for (const g of pulled.grades) {
      const id = byCourse.get(g.courseId)
      const i = classes.findIndex((c) => c.id === id)
      if (i >= 0) classes[i] = { ...classes[i], canvasScore: g.score, canvasGrade: g.grade }
    }
  }

  const hidden = new Set(s.hiddenCanvas)
  const bySource = new Map<string, Task>()
  for (const t of s.tasks) if (t.source) bySource.set(t.source.id, t)

  let added = 0
  let updated = 0
  const next = new Map<string, Task>()
  for (const item of pulled.items) {
    if (hidden.has(item.id)) continue
    const { due, dueTime } = splitDue(item.due)
    const classId = item.courseId ? byCourse.get(item.courseId) : undefined
    const prev = bySource.get(item.id)
    if (prev) {
      const doneNow = prev.done || !!item.done
      const patched: Task = {
        ...prev,
        title: prev.titleEdited ? prev.title : item.title,
        due,
        dueTime,
        classId: classId ?? prev.classId,
        missing: item.done ? false : !!item.missing,
        done: doneNow,
        doneAt: doneNow ? prev.doneAt ?? stamp : undefined,
        source: { kind: 'canvas', id: item.id, url: item.url },
      }
      if (JSON.stringify(patched) !== JSON.stringify(prev)) updated++
      next.set(prev.id, patched)
    } else {
      // Skip old work that's already handed in; it would only be noise.
      if (item.done && (!due || due < today)) continue
      added++
      const t: Task = {
        id: uid(),
        title: item.title,
        block: 'evening',
        classId,
        due,
        dueTime,
        done: !!item.done,
        doneAt: item.done ? stamp : undefined,
        createdAt: stamp,
        missing: !!item.missing && !item.done,
        source: { kind: 'canvas', id: item.id, url: item.url },
      }
      next.set(t.id, t)
    }
  }

  const tasks = s.tasks.map((t) => next.get(t.id) ?? t)
  for (const [id, t] of next) if (!s.tasks.some((x) => x.id === id)) tasks.push(t)
  return { state: { ...s, classes, tasks }, added, updated }
}
