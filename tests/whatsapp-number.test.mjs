import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeWhatsAppNumber } from '../src/lib/whatsapp-number.ts'

test('normalizes WhatsApp numbers and rejects invalid input', () => {
  assert.equal(normalizeWhatsAppNumber('0812-3456-7890'), '6281234567890')
  assert.equal(normalizeWhatsAppNumber('+62 812 3456 7890'), '6281234567890')
  assert.equal(normalizeWhatsAppNumber('0812abc34567890'), null)
  assert.equal(normalizeWhatsAppNumber('123'), null)
  assert.equal(normalizeWhatsAppNumber(''), null)
})
