import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BOOKING_TEXT_LIMITS, bookingVerificationAvailable, occupiedSlots, validBookingText } from '../src/lib/booking.ts'

test('maps each occupied session to its borrower, including older single-session bookings', () => {
  assert.deepEqual(occupiedSlots([
    { fullName: 'Ayu', timeSlot: '07:30', timeSlots: ['07:30', '08:30'] },
    { fullName: 'Budi', timeSlot: '09:30', timeSlots: [] },
    { fullName: 'Citra', timeSlot: '08:30', timeSlots: [] },
  ]), [
    { timeSlot: '07:30', fullName: 'Ayu' },
    { timeSlot: '08:30', fullName: 'Ayu' },
    { timeSlot: '09:30', fullName: 'Budi' },
  ])
  assert.deepEqual(occupiedSlots([]), [])
})

test('limits booking text and bounds legacy names in the public schedule', () => {
  const limit = BOOKING_TEXT_LIMITS.fullName
  assert.equal(validBookingText('A'.repeat(limit), limit), true)
  assert.equal(validBookingText('A'.repeat(limit + 1), limit), false)
  assert.equal(validBookingText('  ', limit), false)
  const result = occupiedSlots([{ fullName: 'A'.repeat(limit + 100), timeSlot: '07:30', timeSlots: ['07:30', '08:30'] }])
  assert.equal(result.length, 2)
  assert.equal(result[0].fullName.length, limit)
  assert.equal(result[0].fullName, result[1].fullName)
  assert.ok(result[0].fullName.endsWith('…'))
})

test('requires both verification keys in production and rejects partial configuration', () => {
  assert.equal(bookingVerificationAvailable(true), false)
  assert.equal(bookingVerificationAvailable(true, 'site', 'secret'), true)
  assert.equal(bookingVerificationAvailable(false), true)
  assert.equal(bookingVerificationAvailable(false, 'site'), false)
  assert.equal(bookingVerificationAvailable(true, ' ', 'secret'), false)
})
