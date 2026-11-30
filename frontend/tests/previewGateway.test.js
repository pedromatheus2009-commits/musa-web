import { test } from 'node:test'
import assert from 'node:assert/strict'
import { previewGateway } from '../server/previewGateway.js'
const env = { VERCEL_ENV: 'preview', MUSA_PREVIEW_GATEWAY: 'true', MUSA_API_BYPASS_SECRET: 'server-only-test-secret' }

test('bridge is unavailable in production, with missing credentials, or for internal jobs and external targets', async () => {
  const upstreamFetch = () => { throw Error('Must not call upstream') }
  for (const options of [{...env, VERCEL_ENV:'production'}, {...env, MUSA_API_BYPASS_SECRET:''}]) {
    assert.equal((await previewGateway(new Request('https://preview.test/api/health'), {env:options,upstreamFetch})).status,503)
  }
  for (const route of ['internal/jobs/whatsapp','https://example.com','../auth/login','auth%2flogin','upload/avatar']) {
    const request = new Request('https://preview.test/api/preview?__path='+encodeURIComponent(route))
    assert.equal((await previewGateway(request,{env,upstreamFetch})).status,404)
  }
})

test('forwards login data and bearer token only to the Musa API, without cookies or client-supplied bypass headers', async () => {
  const request = new Request('https://preview.test/api/preview?__path=auth/login&foo=bar', {method:'POST',headers:{'content-type':'application/json',authorization:'Bearer user-token',cookie:'private-cookie','x-vercel-protection-bypass':'attacker'},body:JSON.stringify({email:'test@example.com',password:'local-test'})})
  const response = await previewGateway(request,{env,upstreamFetch:async(url,options)=>{
    assert.equal(url.href,'https://musa-api-pedromatheus2009-1743s-projects.vercel.app/api/auth/login?foo=bar')
    assert.equal(options.headers.get('authorization'),'Bearer user-token')
    assert.equal(options.headers.get('cookie'),null)
    assert.equal(options.headers.get('x-vercel-protection-bypass'),env.MUSA_API_BYPASS_SECRET)
    assert.equal(options.redirect,'manual')
    assert.equal(JSON.parse(Buffer.from(options.body).toString()).email,'test@example.com')
    return Response.json({token:'user-session'},{headers:{'set-cookie':'must-not-forward','x-vercel-protection-bypass':env.MUSA_API_BYPASS_SECRET}})
  }})
  assert.deepEqual(await response.json(),{token:'user-session'})
  assert.equal(response.headers.get('set-cookie'),null)
  assert.equal(response.headers.get('x-vercel-protection-bypass'),null)
  assert.equal(response.headers.get('cache-control'),'no-store')
})

test('rejects oversized bodies and never follows upstream sign-in redirects', async()=>{
  const big = new Request('https://preview.test/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(1000001)})
  assert.equal((await previewGateway(big,{env})).status,413)
  const response=await previewGateway(new Request('https://preview.test/api/health'),{env,upstreamFetch:async()=>new Response(null,{status:302,headers:{location:'https://example.com'}})})
  assert.equal(response.status,502)
})

test('supports bodyless admin actions and CSV exports, while rejecting non-JSON mutation data', async () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const response = await previewGateway(new Request('https://preview.test/api/admin/profiles/example', { method }), {env, upstreamFetch: async (_url, options) => {
      assert.equal(options.body, undefined)
      return new Response(null, {status: 204})
    }})
    assert.equal(response.status, 204)
  }
  const csv = await previewGateway(new Request('https://preview.test/api/platform/finance/export'), {env, upstreamFetch: async () => new Response('valor\n0', {headers: {'content-type':'text/csv; charset=utf-8', 'content-disposition':'attachment; filename="financeiro.csv"'}})})
  assert.equal(await csv.text(), 'valor\n0')
  assert.equal(csv.headers.get('content-disposition'), 'attachment; filename="financeiro.csv"')
  const invalid = new Request('https://preview.test/api/auth/login', {method:'POST', headers:{'content-type':'text/plain'}, body:'data'})
  assert.equal((await previewGateway(invalid, {env})).status, 415)
})
