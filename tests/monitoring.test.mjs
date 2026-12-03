import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sendMetric } from '../src/lib/monitoring-ingest.ts'

test('monitoring sends only operation and status using a server token', async () => {
  const old = globalThis.fetch
  const token = process.env.AXIOM_INGEST_TOKEN
  try {
    process.env.AXIOM_INGEST_TOKEN = 'test-secret'
    let request
    globalThis.fetch = async (url, init) => { request = { url, init }; return { ok: true } }
    await sendMetric('bookings.post', 503)
    assert.match(request.url, /^https:\/\/us-east-1\.aws\.edge\.axiom\.co\//)
    assert.equal(request.init.headers.Authorization, 'Bearer test-secret')
    const [event] = JSON.parse(request.init.body)
    assert.deepEqual(Object.keys(event).sort(), ['_time', 'operation', 'status'])
    assert.equal(event.operation, 'bookings.post')
    assert.equal(event.status, 503)
  } finally {
    globalThis.fetch = old
    if (token === undefined) delete process.env.AXIOM_INGEST_TOKEN
    else process.env.AXIOM_INGEST_TOKEN = token
  }
})

test('a monitoring failure does not fail application work', async () => {
  const old = globalThis.fetch
  const oldError = console.error
  const token = process.env.AXIOM_INGEST_TOKEN
  try {
    process.env.AXIOM_INGEST_TOKEN = 'test-secret'
    globalThis.fetch = async () => { throw new Error('secret') }
    let log
    console.error = (value) => { log = value }
    await assert.doesNotReject(sendMetric('bookings.post', 503))
    assert.doesNotMatch(log, /secret/)
  } finally {
    globalThis.fetch = old
    console.error = oldError
    if (token === undefined) delete process.env.AXIOM_INGEST_TOKEN
    else process.env.AXIOM_INGEST_TOKEN = token
  }
})
