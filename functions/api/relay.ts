import { relay } from '../../server/relay'

// Cloudflare Pages Function: GET /api/relay?url=<canvas url>
export const onRequest = ({ request }: { request: Request }) => relay(request)
