import { useMemo, useState, type FormEvent } from 'react'
import { isoDate } from '../../lib/dates'
import { uid, usePlanner } from '../../lib/store'
import type { Opportunity, OppStatus } from '../../lib/types'
import { Icon, useNow, useToast } from '../../components/ui'
import { Deadline, Empty, InlineSelect, PageHeader, Stats, useJumpTarget } from '../kit'

export const OPP_KINDS = ['Competition', 'Summer program', 'Internship', 'Scholarship', 'Research', 'Volunteering', 'Other']
export const OPP_STATUSES: { id: OppStatus; label: string }[] = [
  { id: 'interested', label: 'Interested' },
  { id: 'applying', label: 'Applying' },
  { id: 'applied', label: 'Applied' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'declined', label: 'Not this time' },
]
type Filter = 'open' | 'all' | OppStatus

export function Opportunities() {
  const [state, set] = usePlanner()
  const toast = useToast()
  const today = isoDate(useNow())
  const [filter, setFilter] = useState<Filter>('open')
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState(OPP_KINDS[0])
  const [deadline, setDeadline] = useState('')
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  useJumpTarget()

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setErr('Name it first.')
    let link: string | undefined
    if (url.trim()) {
      try {
        const u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`)
        link = u.toString()
      } catch {
        return setErr('That link doesn’t look right.')
      }
    }
    setErr('')
    set((s) => ({ ...s, opportunities: [...s.opportunities, { id: uid(), title: title.trim(), kind, deadline: deadline || undefined, status: 'interested', url: link, createdAt: new Date().toISOString() }] }))
    setTitle('')
    setDeadline('')
    setUrl('')
  }

  const update = (id: string, patch: Partial<Opportunity>) => set((s) => ({ ...s, opportunities: s.opportunities.map((o) => (o.id === id ? { ...o, ...patch } : o)) }))
  const remove = (o: Opportunity) => {
    set((s) => ({ ...s, opportunities: s.opportunities.filter((x) => x.id !== o.id) }))
    toast('Removed', { label: 'Undo', run: () => set((s) => ({ ...s, opportunities: [...s.opportunities, o] })) })
  }

  const isOpen = (o: Opportunity) => o.status === 'interested' || o.status === 'applying'
  const rows = useMemo(() => {
    const list = state.opportunities.filter((o) => (filter === 'all' ? true : filter === 'open' ? isOpen(o) : o.status === filter))
    // Soonest deadline first; past and undated deadlines last.
    const key = (o: Opportunity) => (!o.deadline ? '2' : o.deadline < today ? '3' + o.deadline : '1' + o.deadline)
    return list.sort((a, b) => key(a).localeCompare(key(b)))
  }, [state.opportunities, filter, today])

  const open = state.opportunities.filter(isOpen)
  const soon = open.filter((o) => o.deadline && o.deadline >= today && o.deadline <= isoDate(new Date(Date.now() + 14 * 86_400_000))).length

  const filters: { id: Filter; label: string; n: number }[] = [
    { id: 'open', label: 'Open', n: open.length },
    { id: 'applied', label: 'Applied', n: state.opportunities.filter((o) => o.status === 'applied').length },
    { id: 'accepted', label: 'Accepted', n: state.opportunities.filter((o) => o.status === 'accepted').length },
    { id: 'all', label: 'All', n: state.opportunities.length },
  ]

  return (
    <div>
      <PageHeader eyebrow="Tracker" title="Opportunities" desc="Competitions, programs, internships and scholarships, sorted by deadline.">
        <Stats items={[['Open', open.length], ['Due in 2 weeks', soon], ['Accepted', filters[2].n]]} />
      </PageHeader>

      <form onSubmit={add} className="border-t border-line bg-surface px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[220px] flex-[2] flex-col gap-1.5">
            <span className="label">Name</span>
            <input id="add-opportunities" className="field" value={title} maxLength={80} placeholder="State science fair" onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Kind</span>
            <select className="field w-[160px]" value={kind} onChange={(e) => setKind(e.target.value)}>
              {OPP_KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Deadline</span>
            <input className="field num w-[150px]" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </label>
          <label className="flex min-w-[180px] flex-[1.5] flex-col gap-1.5">
            <span className="label">Link (optional)</span>
            <input className="field" value={url} inputMode="url" placeholder="example.org/apply" onChange={(e) => setUrl(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary">
            <Icon name="plus" size={14} />
            Add
          </button>
        </div>
        {err && (
          <p role="alert" className="mt-2 text-[12.5px] text-danger">
            {err}
          </p>
        )}
      </form>

      <div role="tablist" aria-label="Filter" className="flex border-y border-line">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={`relative flex h-10 items-center gap-2 border-r border-line px-5 text-[13px] ${filter === f.id ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {f.label}
            <span className="num text-[11px] text-faint">{f.n}</span>
            {filter === f.id && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <Empty>{state.opportunities.length ? 'Nothing in this view.' : 'Add something you might apply for. Deadlines turn yellow at two weeks and red at three days.'}</Empty>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="label px-6 py-2.5 font-normal sm:px-8">Name</th>
                <th className="label py-2.5 font-normal">Kind</th>
                <th className="label py-2.5 font-normal">Deadline</th>
                <th className="label py-2.5 font-normal">Status</th>
                <th className="py-2.5 pr-6 sm:pr-8">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} id={`opp-${o.id}`} className="group border-b border-line">
                  <td className="px-6 py-2 sm:px-8">
                    <span className={o.status === 'declined' ? 'text-faint' : ''}>{o.title}</span>
                    {o.url && (
                      <a href={o.url} target="_blank" rel="noopener noreferrer" className="ml-2 text-[11.5px] text-faint underline decoration-line-strong underline-offset-2 hover:text-ink">
                        link<span className="sr-only"> for {o.title} (opens in a new tab)</span>
                      </a>
                    )}
                  </td>
                  <td className="py-2 text-muted">{o.kind}</td>
                  <td className="py-2">
                    {editing === o.id ? (
                      <input
                        type="date"
                        autoFocus
                        aria-label={`Deadline for ${o.title}`}
                        defaultValue={o.deadline ?? ''}
                        onBlur={(e) => {
                          update(o.id, { deadline: e.target.value || undefined })
                          setEditing(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                          if (e.key === 'Escape') setEditing(null)
                        }}
                        className="field num h-7 w-[140px] text-[12px]"
                      />
                    ) : (
                      <button type="button" title="Change deadline" onClick={() => setEditing(o.id)} className="-mx-1.5 h-7 px-1.5 hover:bg-raised">
                        <Deadline date={o.deadline} today={today} done={!isOpen(o)} />
                        <span className="sr-only">, change deadline for {o.title}</span>
                      </button>
                    )}
                  </td>
                  <td className="py-2">
                    <InlineSelect label={`Status for ${o.title}`} value={o.status} options={OPP_STATUSES} onChange={(v) => update(o.id, { status: v })} />
                  </td>
                  <td className="py-2 pr-6 text-right sm:pr-8">
                    <button
                      type="button"
                      aria-label={`Remove ${o.title}`}
                      onClick={() => remove(o)}
                      className="inline-grid size-7 place-items-center text-faint opacity-100 hover:bg-raised hover:text-ink md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
                    >
                      <Icon name="x" size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
