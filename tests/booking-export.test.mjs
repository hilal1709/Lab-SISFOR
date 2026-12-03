import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import ExcelJS from 'exceljs'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/booking-export.ts') && specifier.startsWith('./')) {
      return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  },
})

const { makeBookingWorkbook } = await import('../src/lib/booking-export.ts')

test('exports borrower details, multiple sessions and text identifiers to an Excel workbook', async () => {
  const workbook = await makeBookingWorkbook([{
    id: 'abc', fullName: '=Ayu', borrowerType: 'mahasiswa', studentId: '00123', prodi: 'sistem-informasi',
    date: '2026-12-03T00:00:00.000Z', timeSlot: '07:30', timeSlots: ['07:30', '08:30'],
    purpose: 'Praktikum', status: 'approved', createdAt: '2026-12-01T02:00:00.000Z',
    ktmFilename: 'ktm.png', korinFilename: null,
  }])
  const reopened = new ExcelJS.Workbook()
  await reopened.xlsx.load(await workbook.xlsx.writeBuffer())
  const row = reopened.getWorksheet('Peminjaman').getRow(2)
  assert.equal(row.getCell(2).value, '=Ayu')
  assert.equal(row.getCell(4).value, '00123')
  assert.match(row.getCell(7).value, /07\.30.*08\.30.*09\.30/)
  assert.equal(row.getCell(9).value, 'Disetujui')
  assert.equal(row.getCell(11).value, 'ktm.png')
})
