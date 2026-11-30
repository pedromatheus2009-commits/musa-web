const API_ORIGIN = 'https://musa-api-pedromatheus2009-1743s-projects.vercel.app'
const ROOTS = new Set(['health', 'auth', 'platform', 'eventos', 'profiles', 'admin', 'feed', 'posts', 'bau', 'partnerships', 'reviews', 'contact'])
const METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'])
const json = (error, status) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } })

// Preview-only bridge: the Vercel access credential never enters the browser bundle.
// Production continues using its configured API URL until the domain migration.
export async function previewGateway(request, { env = process.env, upstreamFetch = fetch } = {}) {
  if (env.VERCEL_ENV !== 'preview' || env.MUSA_PREVIEW_GATEWAY !== 'true' || !env.MUSA_API_BYPASS_SECRET)
    return json('Conexão de prévia indisponível.', 503)
  const incoming = new URL(request.url)
  const route = incoming.searchParams.get('__path') ?? incoming.pathname.replace(/^\/api\//, '')
  if (!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(route) || !ROOTS.has(route.split('/')[0]))
    return json('Rota indisponível nesta prévia.', 404)
  if (!METHODS.has(request.method)) return json('Método não permitido.', 405)
  const target = new URL('/api/' + route, API_ORIGIN)
  for (const [key, value] of incoming.searchParams) if (key !== '__path') target.searchParams.append(key, value)
  const headers = new Headers({ accept: 'application/json', 'x-vercel-protection-bypass': env.MUSA_API_BYPASS_SECRET })
  const authorization = request.headers.get('authorization')
  if (authorization) headers.set('authorization', authorization)
  let body
  if (!['GET', 'HEAD'].includes(request.method)) {
    if (Number(request.headers.get('content-length')) > 1000000) return json('Conteúdo muito grande.', 413)
    body = await request.arrayBuffer()
    if (body.byteLength > 1000000) return json('Conteúdo muito grande.', 413)
    if (body.byteLength) {
      if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) return json('Envie dados JSON.', 415)
      headers.set('content-type', 'application/json')
    } else body = undefined
  }
  try {
    const response = await upstreamFetch(target, { method: request.method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(55000) })
    if (response.status >= 300 && response.status < 400) return json('A conexão com a API precisa ser revisada.', 502)
    const contentType = response.headers.get('content-type') || ''
    if (response.status !== 204 && request.method !== 'HEAD' && !/^(application\/json|text\/csv)(;|$)/i.test(contentType))
      return json('Resposta inesperada da API.', 502)
    const outgoing = new Headers({ 'Cache-Control': 'no-store', 'Content-Type': contentType || 'application/json' })
    if (response.headers.has('content-disposition')) outgoing.set('Content-Disposition', response.headers.get('content-disposition'))
    if (response.headers.has('retry-after')) outgoing.set('Retry-After', response.headers.get('retry-after'))
    return new Response(request.method === 'HEAD' || response.status === 204 ? null : response.body, { status: response.status, headers: outgoing })
  } catch {
    return json('Não foi possível conectar à API. Tente novamente.', 502)
  }
}
