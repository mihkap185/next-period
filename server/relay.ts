/**
 * Stateless relay to Canvas. Canvas does not send CORS headers, so the browser
 * cannot call it directly; this forwards one GET and returns the answer.
 *
 * - Only https://*.instructure.com, only /api/v1/* (with a Bearer token) or /feeds/calendars/*.ics.
 * - Only GET, only same-origin callers (a browser on another site gets 403).
 * - Nothing is logged or stored. The token passes through in the Authorization header.
 */

const HOST = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.instructure\.com$/i

function fail(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}

export async function relay(request: Request): Promise<Response> {
  if (request.method !== 'GET') return fail(405, 'Only GET is allowed.')

  const self = new URL(request.url)
  const origin = request.headers.get('origin')
  if (origin && origin !== self.origin) return fail(403, 'Cross-site use is not allowed.')
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return fail(403, 'Cross-site use is not allowed.')

  let target: URL
  try {
    target = new URL(self.searchParams.get('url') ?? '')
  } catch {
    return fail(400, 'Missing or invalid url.')
  }
  if (target.protocol !== 'https:' || target.username || target.password || target.port) return fail(400, 'Only plain https Canvas addresses are allowed.')
  if (!HOST.test(target.hostname)) return fail(400, 'Only *.instructure.com Canvas addresses are supported.')

  const isApi = target.pathname.startsWith('/api/v1/')
  const isFeed = /^\/feeds\/calendars\/[\w.-]+\.ics$/.test(target.pathname)
  if (!isApi && !isFeed) return fail(400, 'That Canvas path is not allowed.')

  const auth = request.headers.get('authorization') ?? ''
  if (isApi && !/^Bearer [\w~.+/=-]{10,200}$/.test(auth)) return fail(401, 'Missing Canvas token.')

  let upstream: Response
  try {
    upstream = await fetch(target.toString(), {
      // Canvas refuses requests without a User-Agent, and Cloudflare's fetch doesn't send one.
      headers: {
        'user-agent': 'NextPeriod/1.0 (student planner; +https://github.com/mihkap185/next-period)',
        ...(isApi ? { authorization: auth, accept: 'application/json+canvas-string-ids, application/json' } : { accept: 'text/calendar' }),
      },
      redirect: 'manual',
    })
  } catch {
    return fail(502, 'Could not reach Canvas.')
  }
  if (upstream.status >= 300 && upstream.status < 400) return fail(502, 'Canvas redirected; check the address.')

  const headers = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  const type = upstream.headers.get('content-type')
  if (type) headers.set('content-type', type)
  const link = upstream.headers.get('link')
  if (link) headers.set('x-canvas-link', link)
  return new Response(upstream.body, { status: upstream.status, headers })
}
