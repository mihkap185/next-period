import type { ReactNode } from 'react'

/** A ruled settings row: title and explanation on the left, controls on the right. */
export function Section({ id, title, desc, children }: { id: string; title: string; desc: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-16 gap-5 border-t border-line px-6 py-8 sm:px-8 lg:scroll-mt-0 lg:grid-cols-[260px_1fr] lg:gap-12">
      <div>
        <h2 id={`${id}-h`} className="text-[15px] font-medium tracking-[-0.01em]">{title}</h2>
        <div className="mt-1.5 text-[13px] leading-[1.55] text-muted">{desc}</div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
