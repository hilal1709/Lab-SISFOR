import { test } from 'node:test'
import assert from 'node:assert/strict'
import { occupiedSlots } from '../src/lib/booking.ts'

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
