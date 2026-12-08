import { useState, type FormEvent } from 'react'
import { uid, usePlanner } from '../../lib/store'
import type { Idea, IdeaStatus } from '../../lib/types'
import { Icon, Menu, useToast } from '../../components/ui'
import { PageHeader, Tag, useJumpTarget } from '../kit'

export const IDEA_COLUMNS: { id: IdeaStatus; label: string; hint: string }[] = [
  { id: 'idea', label: 'Ideas', hint: 'Caught, not judged' },
  { id: 'exploring', label: 'Exploring', hint: 'Looking into it' },
  { id: 'building', label: 'Building', hint: 'Actually doing it' },
  { id: 'parked', label: 'Parked', hint: 'Maybe later' },
]

/** "Plant tracker app #app #school" -> title + tags */
function parseQuick(input: string): { title: string; tags: string[] } {
  const tags = [...input.matchAll(/(?:^|\s)#([\w-]{1,24})/g)].map((m) => m[1].toLowerCase())
  const title = input.replace(/(?:^|\s)#[\w-]{1,24}/g, '').trim()
  return { title, tags: [...new Set(tags)] }
}

export function Ideas() {
  const [state, set] = usePlanner()
  const [quick, setQuick] = useState('')
  const [filter, setFilter] = useState<string | null>(null)
  useJumpTarget()

  const add = (e: FormEvent) => {
    e.preventDefault()
    const { title, tags } = parseQuick(quick)
    if (!title) return
    set((s) => ({ ...s, ideas: [{ id: uid(), title, note: '', status: 'idea', tags, createdAt: new Date().toISOString() }, ...s.ideas] }))
    setQuick('')
  }

  const allTags = [...new Set(state.ideas.flatMap((i) => i.tags))].sort()
  const shown = filter ? state.ideas.filter((i) => i.tags.includes(filter)) : state.ideas

  return (
    <div>
      <PageHeader eyebrow="Notebook" title="Ideas" desc="Projects, startups, things to make. Catch them fast, sort them later." />

      <form onSubmit={add} className="flex items-center gap-3 border-y border-line bg-surface px-6 py-3 sm:px-8">
        <Icon name="plus" size={14} className="text-faint" />
        <label htmlFor="add-ideas" className="sr-only">
          New idea
        </label>
        <input
          id="add-ideas"
          value={quick}
          onChange={(e) => setQuick(e.target.value)}
          maxLength={120}
          placeholder="New idea… add #tags to group them"
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
        />
        {quick.trim() && <kbd className="font-mono text-[10px] text-faint">↵</kbd>}
      </form>

      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-6 py-2.5 sm:px-8">
          <span className="label mr-1">Tags</span>
          {allTags.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={filter === t}
              onClick={() => setFilter(filter === t ? null : t)}
              className={`h-[22px] border px-1.5 text-[11.5px] transition-colors ${filter === t ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted hover:text-ink'}`}
            >
              #{t}
            </button>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 sm:divide-x sm:divide-line xl:grid-cols-4">
        {IDEA_COLUMNS.map((c, i) => {
          const items = shown.filter((x) => x.status === c.id)
          return (
            <section
              key={c.id}
              aria-label={c.label}
              className={`flex min-h-[200px] flex-col border-b border-line xl:min-h-[420px] ${i % 2 === 1 ? '' : ''} ${c.id === 'building' ? 'bg-surface' : ''}`}
            >
              <div className="flex items-baseline justify-between px-5 pt-4 pb-2">
                <h2 className="text-[15px] font-medium tracking-[-0.01em]">{c.label}</h2>
                <span className="num text-[11px] text-faint">{items.length || ''}</span>
              </div>
              <p className="px-5 pb-2 text-[11.5px] text-faint">{c.hint}</p>
              <ul className="flex flex-col gap-2 px-3 pb-4">
                {items.map((idea) => (
                  <IdeaCard key={idea.id} idea={idea} set={set} />
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function IdeaCard({ idea, set }: { idea: Idea; set: ReturnType<typeof usePlanner>[1] }) {
  const [open, setOpen] = useState(false)
  const [tag, setTag] = useState('')
  const toast = useToast()
  const update = (patch: Partial<Idea>) => set((s) => ({ ...s, ideas: s.ideas.map((x) => (x.id === idea.id ? { ...x, ...patch } : x)) }))
  const remove = () => {
    set((s) => ({ ...s, ideas: s.ideas.filter((x) => x.id !== idea.id) }))
    toast('Idea deleted', { label: 'Undo', run: () => set((s) => ({ ...s, ideas: [...s.ideas, idea] })) })
  }

  return (
    <li id={`idea-${idea.id}`} className="border border-line bg-bg">
      <div className="flex items-start gap-2 p-3 pb-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-left">
          <span className="block text-[13.5px] leading-[1.4] break-words">{idea.title}</span>
          {!open && idea.note && <span className="mt-1 line-clamp-2 block text-[12px] leading-[1.5] text-muted">{idea.note}</span>}
        </button>
        <Menu
          label={`Options for ${idea.title}`}
          items={[
            ...IDEA_COLUMNS.filter((c) => c.id !== idea.status).map((c) => ({ label: `Move to ${c.label.toLowerCase()}`, onSelect: () => update({ status: c.id }) })),
            'sep' as const,
            { label: 'Delete', danger: true, onSelect: remove },
          ]}
        />
      </div>
      {(idea.tags.length > 0 || open) && (
        <div className="flex flex-wrap items-center gap-1 px-3 pb-3">
          {idea.tags.map((t) => (
            <Tag key={t} onRemove={open ? () => update({ tags: idea.tags.filter((x) => x !== t) }) : undefined}>
              #{t}
            </Tag>
          ))}
          {open && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const t = tag.trim().replace(/^#/, '').toLowerCase().replace(/[^\w-]/g, '')
                if (t && !idea.tags.includes(t)) update({ tags: [...idea.tags, t] })
                setTag('')
              }}
            >
              <input
                aria-label="Add tag"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="+ tag"
                maxLength={24}
                className="h-[22px] w-16 border border-dashed border-line bg-transparent px-1.5 text-[11.5px] outline-none focus:border-accent"
              />
            </form>
          )}
        </div>
      )}
      {open && (
        <div className="border-t border-line p-3">
          <input
            aria-label="Title"
            className="mb-2 w-full bg-transparent text-[13.5px] outline-none"
            value={idea.title}
            maxLength={120}
            onChange={(e) => update({ title: e.target.value })}
            onBlur={(e) => !e.target.value.trim() && update({ title: 'Untitled idea' })}
          />
          <textarea
            aria-label="Notes"
            autoFocus
            value={idea.note}
            onChange={(e) => update({ note: e.target.value })}
            rows={4}
            placeholder="Notes: who it's for, first step, links…"
            className="block w-full resize-y bg-transparent text-[12.5px] leading-[1.6] text-muted outline-none placeholder:text-faint"
          />
          <p className="num mt-2 text-[10.5px] text-faint">added {new Date(idea.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
        </div>
      )}
    </li>
  )
}
