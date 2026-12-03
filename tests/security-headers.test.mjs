import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import nextConfig from '../next.config.js'
import { contentSecurityPolicy } from '../src/lib/content-security-policy.ts'

test('protects pages from framing and retains the private status referrer policy', async () => {
  const rules = await nextConfig.headers()
  const global = rules.find((rule) => rule.source === '/:path*')
  const headers = Object.fromEntries(global.headers.map(({ key, value }) => [key.toLowerCase(), value]))
  assert.equal(headers['x-frame-options'], 'DENY')
  assert.match(headers['content-security-policy'], /(?:^|;\s*)frame-ancestors 'none'(?:;|$)/)
  assert.match(headers['content-security-policy'], /(?:^|;\s*)object-src 'none'(?:;|$)/)
  assert.equal(headers['x-content-type-options'], 'nosniff')
  if (process.env.NODE_ENV === 'production')
    assert.equal(headers['strict-transport-security'], 'max-age=31536000')
  const status = rules.find((rule) => rule.source === '/status')
  assert.ok(rules.indexOf(status) > rules.indexOf(global))
  assert.ok(status.headers.some(({ key, value }) => key.toLowerCase() === 'referrer-policy' && value === 'no-referrer'))
})

test('allows scripts through a per-request nonce without unsafe inline scripts', () => {
  const policy = contentSecurityPolicy('test-nonce', false)
  assert.match(policy, /script-src 'nonce-test-nonce' 'strict-dynamic'/)
  assert.match(policy, /script-src-attr 'none'/)
  assert.doesNotMatch(policy, /'unsafe-inline'|'unsafe-eval'/)
  assert.notEqual(policy, contentSecurityPolicy('another-nonce', false))
  assert.match(contentSecurityPolicy('test-nonce', true), /'unsafe-eval'/)
})
