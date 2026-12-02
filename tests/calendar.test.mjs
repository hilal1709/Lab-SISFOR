import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendarDays, dateLabel, shiftMonth } from '../src/lib/lab-date.ts'

test('calendar handles leap years, weekday alignment and year boundaries', () => {
  const february = calendarDays('2024-02-20')
  assert.equal(february.offset, 3)
  assert.equal(february.days.length, 29)
  assert.equal(february.days.at(-1), '2024-02-29')
  assert.equal(calendarDays('2025-02-01').days.length, 28)
  assert.equal(shiftMonth('2026-01-31', -1), '2025-12-01')
  assert.equal(shiftMonth('2026-12-31', 1), '2027-01-01')
  assert.equal(shiftMonth('0001-01-01', -1), '0001-01-01')
  assert.equal(shiftMonth('9999-12-01', 1), '9999-12-01')
})

test('date labels keep Indonesian formatting and WIB after repeated use', () => {
  assert.equal(dateLabel('2026-12-03'), 'Kamis, 3 Desember 2026')
  assert.equal(dateLabel('2026-12-03', { weekday: 'short' }), 'Kam')
  assert.equal(dateLabel('2026-12-04'), 'Jumat, 4 Desember 2026')
})
