import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { acceptsOrigin } from '../src/lib/request-origin.ts'
import { JSON_LIMIT, readJson } from '../src/lib/request-body.ts'

test('checks exact origins and requires them for cookie-authenticated writes', () => {
  const url = 'http://localhost:3000/api/admin/gallery'
  const request = (origin) => new Request(url, { headers: origin ? { Origin: origin } : {} })
  assert.equal(acceptsOrigin(request('http://localhost:3000'), true), true)
  assert.equal(acceptsOrigin(request('http://localhost:3001'), true), false)
  assert.equal(acceptsOrigin(request('https://other.example'), false), false)
  assert.equal(acceptsOrigin(request(), true), false)
  assert.equal(acceptsOrigin(request(), false), true)
  assert.equal(acceptsOrigin(new Request(url, { headers: {
    Host: '127.0.0.1:3000', Origin: 'http://127.0.0.1:3000',
  } }), true), true)
})

test('uses the Vercel host for the origin of a deployed alias', (context) => {
  const previous = process.env.VERCEL
  process.env.VERCEL = '1'
  context.after(() => {
    if (previous === undefined) delete process.env.VERCEL
    else process.env.VERCEL = previous
  })
  const request = new Request('http://localhost/api/bookings', { headers: {
    Host: 'sisfor.example', Origin: 'https://sisfor.example', 'X-Forwarded-Host': 'other.example',
  } })
  assert.equal(acceptsOrigin(request, true), true)
})

test('rejects oversized, malformed, and unsupported bodies before using their values', async () => {
  const request = (body, contentType = 'application/json') => new Request('http://localhost/api/bookings', {
    method: 'POST', body, headers: { 'Content-Type': contentType },
  })
  assert.deepEqual(await readJson(request('{"date":"2026-12-03"}')), { date: '2026-12-03' })
  await assert.rejects(readJson(request('{')), { status: 400 })
  await assert.rejects(readJson(request('{}', 'text/plain')), { status: 415 })

  const chunked = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(JSON_LIMIT))
      controller.enqueue(new Uint8Array(1))
      controller.close()
    },
  })
  await assert.rejects(readJson(new Request('http://localhost/api/bookings', {
    method: 'POST', body: chunked, duplex: 'half', headers: { 'Content-Type': 'application/json' },
  })), { status: 413 })
})
