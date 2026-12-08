import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'

export const ROUTES = ['today', 'grades', 'diary', 'activity', 'ideas', 'opportunities', 'goals', 'profile', 'customize'] as const
export type Route = (typeof ROUTES)[number]

export const TITLES: Record<Route, string> = {
  today: 'Today',
  grades: 'Grades',
  diary: 'Diary',
  activity: 'Activity',
  ideas: 'Ideas',
  opportunities: 'Opportunities',
  goals: 'Goals',
  profile: 'Profile',
  customize: 'Customize',
}

function parse(path: string): Route {
  const seg = path.replace(/\/+$/, '').split('/').pop() ?? ''
  return (ROUTES as readonly string[]).includes(seg) ? (seg as Route) : 'today'
}

export const href = (r: Route, hash = '') => (r === 'today' ? '/app/' : `/app/${r}`) + (hash ? `#${hash}` : '')

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.pathname))
  useEffect(() => {
    const on = () => setRoute(parse(location.pathname))
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [])
  return route
}

/** Go to a page; `hash` scrolls to and highlights an element with that id once it renders. */
export function navigate(r: Route, hash = '') {
  const to = href(r, hash)
  if (location.pathname + location.hash !== to) history.pushState(null, '', to)
  window.dispatchEvent(new PopStateEvent('popstate'))
  if (!hash) window.scrollTo(0, 0)
  else window.dispatchEvent(new CustomEvent('np:focus', { detail: hash }))
}

export function Link({ to, onClick, ...rest }: { to: Route } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      href={href(to)}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e)
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        navigate(to)
      }}
    />
  )
}
