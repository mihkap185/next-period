import { useEffect, useState, type FormEvent } from 'react'
import { isoDate, shortDate } from '../../lib/dates'
import { classPercent, fmtPct, letter, shownPercent } from '../../lib/grades'
import { uid, usePlanner } from '../../lib/store'
import type { ClassTag, GradeEntry } from '../../lib/types'
import { Dot, Icon, useNow, useToast } from '../../components/ui'
import { Link } from '../router'
import { Empty, PageHeader, Stats, useJumpTarget } from '../kit'

export function Grades() {
  const [state] = usePlanner()
  const [selected, setSelected] = useState<string | null>(() => (location.hash.startsWith('#grade-class-') ? location.hash.slice(13) : null))
  useJumpTarget()
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (id.startsWith('grade-class-')) setSelected(id.slice(12))
    }
    window.addEventListener('np:focus', on)
    return () => window.removeEventListener('np:focus', on)
  }, [])
  useEffect(() => {
    if (!selected && state.classes.length) setSelected(state.classes[0].id)
    if (selected && !state.classes.some((c) => c.id === selected)) setSelected(state.classes[0]?.id ?? null)
  }, [state.classes, selected])

  const shown = state.classes.map((c) => shownPercent(c, state.grades)).filter(Boolean) as { value: number }[]
  const avg = shown.length ? shown.reduce((n, s) => n + s.value, 0) / shown.length : null
  const cls = state.classes.find((c) => c.id === selected)

  if (!state.classes.length) {
    return (
      <div>
        <PageHeader eyebrow="Gradebook" title="Grades" />
        <div className="border-t border-line px-6 py-8 sm:px-8">
          <p className="max-w-[52ch] text-[14px] text-muted">Grades are kept per class. Add your classes first, or connect Canvas and they’ll come in with their current grades.</p>
          <Link to="customize" className="btn btn-primary mt-5">
            Add classes
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader eyebrow="Gradebook" title="Grades" desc="Enter scores as you get them back. Canvas grades show alongside when your school shares them.">
        <Stats items={[['Classes', state.classes.length], ['Average', avg === null ? '—' : `${fmtPct(avg)} · ${letter(avg)}`]]} />
      </PageHeader>

      <div role="tablist" aria-label="Classes" className="grid grid-cols-2 border-t border-line lg:grid-cols-3 xl:grid-cols-4">
        {state.classes.map((c) => (
          <ClassCard key={c.id} cls={c} entries={state.grades} active={c.id === selected} onClick={() => setSelected(c.id)} />
        ))}
      </div>

      {cls && <ClassDetail key={cls.id} cls={cls} />}
    </div>
  )
}

function ClassCard({ cls, entries, active, onClick }: { cls: ClassTag; entries: GradeEntry[]; active: boolean; onClick: () => void }) {
  const s = shownPercent(cls, entries)
  const n = entries.filter((e) => e.classId === cls.id).length
  const below = s && cls.target ? s.value < cls.target : false
  return (
    <button
      type="button"
      role="tab"
      id={`grade-class-${cls.id}`}
      aria-selected={active}
      onClick={onClick}
      className={`relative flex min-w-0 flex-col gap-3 border-r border-b border-line p-4 text-left sm:p-5 transition-colors ${active ? 'bg-surface' : 'hover:bg-surface'}`}
    >
      {active && <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-accent" />}
      <span className="flex items-center gap-2 text-[13.5px]">
        <Dot color={cls.color} size={7} />
        <span className="truncate">{cls.name}</span>
      </span>
      <span className="flex items-baseline gap-2.5">
        <span className="num text-[22px] leading-none tracking-[-0.02em] sm:text-[28px]">{s ? fmtPct(s.value) : '—'}</span>
        {s && <span className="text-[15px] text-muted">{letter(s.value)}</span>}
      </span>
      {/* 0–100 as 25 squares, with the target marked */}
      <span className="relative flex gap-[2px]" aria-hidden>
        {Array.from({ length: 25 }, (_, i) => {
          const on = s ? i < Math.round(s.value / 4) : false
          const t = cls.target ? Math.round(cls.target / 4) - 1 === i : false
          return <span key={i} className={`h-2 flex-1 ${on ? (below ? 'bg-danger/60' : 'bg-accent') : 'bg-line'} ${t ? 'outline outline-1 outline-offset-1 outline-ink/50' : ''}`} />
        })}
      </span>
      <span className="num flex flex-wrap gap-x-3 text-[11px] text-faint">
        <span>{s?.from === 'canvas' ? 'from Canvas' : `${n} ${n === 1 ? 'score' : 'scores'}`}</span>
        {s?.from === 'manual' && typeof cls.canvasScore === 'number' && <span>Canvas {fmtPct(cls.canvasScore)}</span>}
        {cls.target && <span>target {cls.target}%</span>}
      </span>
    </button>
  )
}

function ClassDetail({ cls }: { cls: ClassTag }) {
  const [state, set] = usePlanner()
  const toast = useToast()
  const today = isoDate(useNow())
  const [title, setTitle] = useState('')
  const [earned, setEarned] = useState('')
  const [possible, setPossible] = useState('100')
  const [cat, setCat] = useState(cls.categories?.[0]?.id ?? '')
  const [date, setDate] = useState(today)
  const [err, setErr] = useState('')
  const entries = state.grades.filter((g) => g.classId === cls.id).sort((a, b) => b.date.localeCompare(a.date))
  const cats = cls.categories ?? []
  const pct = classPercent(cls, state.grades)

  const updateClass = (patch: Partial<ClassTag>) => set((s) => ({ ...s, classes: s.classes.map((c) => (c.id === cls.id ? { ...c, ...patch } : c)) }))

  const add = (e: FormEvent) => {
    e.preventDefault()
    const ea = parseFloat(earned)
    const po = parseFloat(possible)
    if (!title.trim()) return setErr('Name the assignment.')
    if (!(po > 0)) return setErr('Points possible must be more than 0.')
    if (!(ea >= 0)) return setErr('Enter the points you earned.')
    setErr('')
    set((s) => ({ ...s, grades: [...s.grades, { id: uid(), classId: cls.id, title: title.trim(), earned: ea, possible: po, categoryId: cats.length ? cat || cats[0].id : undefined, date }] }))
    setTitle('')
    setEarned('')
  }

  const remove = (g: GradeEntry) => {
    set((s) => ({ ...s, grades: s.grades.filter((x) => x.id !== g.id) }))
    toast('Score deleted', { label: 'Undo', run: () => set((s) => ({ ...s, grades: [...s.grades, g] })) })
  }

  const weightSum = cats.reduce((n, c) => n + c.weight, 0)

  return (
    <div className="grid xl:grid-cols-[1fr_360px] xl:divide-x xl:divide-line">
      <section aria-label={`${cls.name} scores`} className="min-w-0 border-b border-line xl:border-b-0">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-6 pt-6 pb-3 sm:px-8">
          <h2 className="flex items-center gap-2.5 text-[18px] tracking-[-0.015em]">
            <Dot color={cls.color} size={8} />
            {cls.name}
          </h2>
          <span className="text-[12.5px] text-muted">
            {pct === null ? 'No scores yet' : `${fmtPct(pct)} · ${letter(pct)} from your scores`}
            {typeof cls.canvasScore === 'number' && (
              <span className="text-faint">
                {' '}
                · Canvas {fmtPct(cls.canvasScore)}
                {cls.canvasGrade ? ` (${cls.canvasGrade})` : ''}
              </span>
            )}
          </span>
        </div>

        <form onSubmit={add} className="flex flex-wrap items-end gap-2 border-y border-line bg-surface px-6 py-3 sm:px-8">
          <label className="flex min-w-[160px] flex-[2] flex-col gap-1">
            <span className="label">Assignment</span>
            <input id="add-grades" className="field" value={title} maxLength={80} placeholder="Chapter 4 test" onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="label">Earned</span>
            <input className="field num w-[80px]" type="number" step="any" min="0" value={earned} onChange={(e) => setEarned(e.target.value)} />
          </label>
          <span className="pb-2 text-faint">/</span>
          <label className="flex flex-col gap-1">
            <span className="label">Out of</span>
            <input className="field num w-[80px]" type="number" step="any" min="0" value={possible} onChange={(e) => setPossible(e.target.value)} />
          </label>
          {cats.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="label">Category</span>
              <select className="field w-[140px]" value={cat || cats[0].id} onChange={(e) => setCat(e.target.value)}>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1">
            <span className="label">Date</span>
            <input className="field num w-[146px]" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary">
            <Icon name="plus" size={14} />
            Add
          </button>
          {err && (
            <p role="alert" className="w-full text-[12.5px] text-danger">
              {err}
            </p>
          )}
        </form>

        {entries.length === 0 ? (
          <Empty>Add a score above. The class grade updates as you go.</Empty>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="label px-6 py-2.5 font-normal sm:px-8">Assignment</th>
                  {cats.length > 0 && <th className="label py-2.5 font-normal">Category</th>}
                  <th className="label py-2.5 text-right font-normal">Score</th>
                  <th className="label py-2.5 text-right font-normal">%</th>
                  <th className="label py-2.5 pr-2 pl-6 font-normal">Date</th>
                  <th className="pr-6 sm:pr-8">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((g) => {
                  const p = (g.earned / g.possible) * 100
                  return (
                    <tr key={g.id} id={`grade-${g.id}`} className="group border-b border-line">
                      <td className="px-6 py-2.5 sm:px-8">{g.title}</td>
                      {cats.length > 0 && <td className="py-2.5 text-muted">{cats.find((c) => c.id === g.categoryId)?.name ?? <span className="text-danger">none</span>}</td>}
                      <td className="num py-2.5 text-right text-muted">
                        {g.earned}/{g.possible}
                      </td>
                      <td className={`num py-2.5 text-right ${p < 70 ? 'text-danger' : ''}`}>{p.toFixed(1)}</td>
                      <td className="num py-2.5 pr-2 pl-6 text-[12px] text-faint">{shortDate(g.date)}</td>
                      <td className="py-2.5 pr-6 text-right sm:pr-8">
                        <button
                          type="button"
                          aria-label={`Delete ${g.title}`}
                          onClick={() => remove(g)}
                          className="inline-grid size-7 place-items-center text-faint opacity-100 hover:bg-raised hover:text-ink md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                        >
                          <Icon name="x" size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <aside aria-label="Class settings" className="px-6 py-6 sm:px-8">
        <h3 className="text-[15px] font-medium tracking-[-0.01em]">Weights</h3>
        <p className="mt-1.5 text-[12.5px] leading-[1.55] text-muted">If the syllabus weights categories (tests 50%, homework 20%…), add them here. Leave empty for plain points.</p>
        <Weights cls={cls} onChange={(categories) => updateClass({ categories })} />
        {cats.length > 0 && weightSum !== 100 && <p className="mt-2 text-[12px] text-accent-text">Weights add up to {weightSum}%. They’ll be scaled, but check the syllabus.</p>}

        <h3 className="mt-8 text-[15px] font-medium tracking-[-0.01em]">Target</h3>
        <label className="mt-2 flex items-center gap-2">
          <span className="sr-only">Target percentage</span>
          <input
            className="field num w-[90px]"
            type="number"
            min="0"
            max="110"
            placeholder="90"
            value={cls.target ?? ''}
            onChange={(e) => updateClass({ target: e.target.value === '' ? undefined : Math.min(110, Math.max(0, Number(e.target.value))) })}
          />
          <span className="text-[13px] text-muted">%</span>
          {cls.target !== undefined && pct !== null && (
            <span className={`text-[12.5px] ${pct >= cls.target ? 'text-accent-text' : 'text-danger'}`}>
              {pct >= cls.target ? 'On track' : `${(cls.target - pct).toFixed(1)} points short`}
            </span>
          )}
        </label>
      </aside>
    </div>
  )
}

function Weights({ cls, onChange }: { cls: ClassTag; onChange: (c: ClassTag['categories']) => void }) {
  const [name, setName] = useState('')
  const [weight, setWeight] = useState('')
  const cats = cls.categories ?? []
  return (
    <div className="mt-3">
      {cats.length > 0 && (
        <ul className="mb-2 border border-line">
          {cats.map((c) => (
            <li key={c.id} className="flex items-center gap-2 border-b border-line px-3 py-1.5 last:border-b-0">
              <input
                aria-label="Category name"
                className="h-7 min-w-0 flex-1 border border-transparent bg-transparent px-1.5 text-[13px] outline-none hover:border-line focus:border-accent"
                value={c.name}
                maxLength={30}
                onChange={(e) => onChange(cats.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))}
              />
              <input
                aria-label={`${c.name} weight`}
                className="num h-7 w-14 border border-transparent bg-transparent px-1.5 text-right text-[13px] outline-none hover:border-line focus:border-accent"
                type="number"
                min="0"
                max="100"
                value={c.weight}
                onChange={(e) => onChange(cats.map((x) => (x.id === c.id ? { ...x, weight: Math.max(0, Number(e.target.value) || 0) } : x)))}
              />
              <span className="text-[12px] text-faint">%</span>
              <button type="button" aria-label={`Remove ${c.name}`} onClick={() => onChange(cats.filter((x) => x.id !== c.id))} className="grid size-7 place-items-center text-faint hover:bg-raised hover:text-ink">
                <Icon name="x" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          onChange([...cats, { id: uid(), name: name.trim(), weight: Math.max(0, Number(weight) || 0) }])
          setName('')
          setWeight('')
        }}
      >
        <input aria-label="New category" className="field min-w-0 flex-1" placeholder="Tests" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
        <input aria-label="New category weight" className="field num w-[70px]" type="number" min="0" max="100" placeholder="%" value={weight} onChange={(e) => setWeight(e.target.value)} />
        <button type="submit" className="btn btn-ghost" disabled={!name.trim()}>
          Add
        </button>
      </form>
    </div>
  )
}
