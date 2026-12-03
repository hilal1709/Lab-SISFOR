import { test } from 'node:test'
import assert from 'node:assert/strict'
import { requestJson } from '../src/lib/client-data.ts'

test('requests use a timeout and preserve useful server errors', async () => {
  const originalFetch = globalThis.fetch
  try {
    globalThis.fetch = async (_url, options) => {
      assert.ok(options.signal instanceof AbortSignal)
      return new Response(JSON.stringify({ error: 'Sesi sudah terisi.' }), { status: 409 })
    }
    await assert.rejects(requestJson('/api/bookings'), /Sesi sudah terisi/)
  } finally { globalThis.fetch = originalFetch }
})

test('uncertain write results do not encourage blind resubmission', async () => {
  const originalFetch = globalThis.fetch
  try {
    globalThis.fetch = async () => new Response('invalid json', { status: 201 })
    await assert.rejects(requestJson('/api/bookings', { method: 'POST' }), /belum dapat dipastikan/)
    globalThis.fetch = async () => { throw new TypeError('offline') }
    await assert.rejects(requestJson('/api/bookings', { method: 'POST' }), /belum dapat dipastikan/)
  } finally { globalThis.fetch = originalFetch }
})

test('caller cancellation remains distinguishable', async () => {
  const originalFetch = globalThis.fetch
  const controller = new AbortController()
  const cancelled = new Error('cancelled')
  try {
    globalThis.fetch = async () => { controller.abort(); throw cancelled }
    await assert.rejects(requestJson('/api/bookings', { signal: controller.signal }), (error) => error === cancelled)
  } finally { globalThis.fetch = originalFetch }
})
