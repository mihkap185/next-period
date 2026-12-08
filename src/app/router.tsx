import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'

export type Route = 'today' | 'customize'

function parse(path: string): Route {
  return path.replace(/\/+$/, '').endsWith('/customize') ? 'customize' : 'today'
}

export const href = (r: Route) => (r === 'today' ? '/app/' : '/app/customize')

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.pathname))
  useEffect(() => {
    const on = () => setRoute(parse(location.pathname))
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [])
  return route
}

export function navigate(r: Route) {
  if (location.pathname === href(r)) return
  history.pushState(null, '', href(r))
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo(0, 0)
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
