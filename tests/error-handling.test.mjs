import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CircuitBreaker, CircuitOpenError } from '../src/lib/circuit-breaker.ts'
import { logError } from '../src/lib/error-log.ts'

test('circuit stops repeated failures and allows one recovery probe', async () => {
  const circuit = new CircuitBreaker()
  const now = Date.now
  let clock = 1000
  Date.now = () => clock
  try {
    for (let i = 0; i < 3; i++) await assert.rejects(circuit.run(async () => { throw new Error('failed') }))
    let called = false
    await assert.rejects(circuit.run(async () => { called = true }), CircuitOpenError)
    assert.equal(called, false)
    clock += 30_000
    let release
    const probe = circuit.run(() => new Promise((resolve) => { release = resolve }))
    await assert.rejects(circuit.run(async () => {}), CircuitOpenError)
    release('ok')
    assert.equal(await probe, 'ok')
    assert.equal(await circuit.run(async () => 'healthy'), 'healthy')
  } finally { Date.now = now }
})

test('error logs omit sensitive messages and hash resource IDs', () => {
  const old = console.error
  let output = ''
  console.error = (value) => { output = value }
  try {
    logError('booking.create', new Error('secret token'), 'booking-123')
    assert.doesNotMatch(output, /secret token|booking-123/)
    assert.equal(JSON.parse(output).operation, 'booking.create')
    assert.equal(JSON.parse(output).resource.length, 64)
  } finally { console.error = old }
})

test('a late success cannot close an already tripped circuit', async () => {
  const circuit = new CircuitBreaker()
  let release
  const pending = circuit.run(() => new Promise((resolve) => { release = resolve }))
  for (let i = 0; i < 3; i++) await assert.rejects(circuit.run(async () => { throw new Error('failed') }))
  release('old success')
  await pending
  await assert.rejects(circuit.run(async () => 'must not run'), CircuitOpenError)
})
