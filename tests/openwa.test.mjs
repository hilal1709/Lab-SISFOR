import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/openwa.ts') && specifier.startsWith('./')) return nextResolve(`${specifier}.ts`, context)
    return nextResolve(specifier, context)
  },
})
const { sendOpenWANotification } = await import('../src/lib/openwa.ts')

test('sends booking to the selected recipient and reports gateway errors', async () => {
  const originalFetch = globalThis.fetch
  try {
    let request
    globalThis.fetch = async (url, options) => { request = { url, options }; return { ok: true } }
    const config = { url: 'http://localhost:2785/', apiKey: 'test-key', sessionId: 'session-1' }
    const booking = { id: 'id-1', name: 'Ayu', date: '2026-12-03', timeSlots: ['07:30', '08:30'] }
    await sendOpenWANotification(config, '628123456789', booking)
    assert.equal(request.url, 'http://localhost:2785/api/sessions/session-1/messages/send-text')
    assert.equal(request.options.headers['X-API-Key'], 'test-key')
    const body = JSON.parse(request.options.body)
    assert.equal(body.chatId, '628123456789@c.us')
    assert.match(body.text, /Ayu/)
    assert.match(body.text, /07\.30.*09\.30/)
    globalThis.fetch = async () => ({ ok: false, status: 503 })
    await assert.rejects(sendOpenWANotification(config, '628123456789', booking), /503/)
  } finally {
    globalThis.fetch = originalFetch
  }
})
