import type { ClassTag, GradeEntry } from './types'

/**
 * Percent for one class from hand-entered scores. With categories, each one's
 * average counts by its weight, re-scaled over the categories that have scores
 * so far (how most gradebooks show a grade mid-term). Without categories it's
 * plain points: total earned over total possible.
 */
export function classPercent(cls: ClassTag, entries: GradeEntry[]): number | null {
  const es = entries.filter((e) => e.classId === cls.id && e.possible > 0)
  if (!es.length) return null
  const cats = cls.categories ?? []
  const pts = (list: GradeEntry[]) => list.reduce((n, e) => n + e.earned, 0) / list.reduce((n, e) => n + e.possible, 0)
  if (!cats.length) return pts(es) * 100
  let acc = 0
  let weight = 0
  for (const c of cats) {
    const ce = es.filter((e) => e.categoryId === c.id)
    if (!ce.length || c.weight <= 0) continue
    acc += pts(ce) * c.weight
    weight += c.weight
  }
  return weight ? (acc / weight) * 100 : null
}

const SCALE: [number, string][] = [
  [93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'], [77, 'C+'], [73, 'C'], [70, 'C-'], [67, 'D+'], [63, 'D'], [60, 'D-'],
]

export function letter(p: number): string {
  return SCALE.find(([min]) => p >= min)?.[1] ?? 'F'
}

export const fmtPct = (p: number) => `${(Math.round(p * 10) / 10).toFixed(1)}%`

/** The grade we show first: your own scores if you've entered any, else Canvas. */
export function shownPercent(cls: ClassTag, entries: GradeEntry[]): { value: number; from: 'manual' | 'canvas' } | null {
  const m = classPercent(cls, entries)
  if (m !== null) return { value: m, from: 'manual' }
  if (typeof cls.canvasScore === 'number') return { value: cls.canvasScore, from: 'canvas' }
  return null
}
