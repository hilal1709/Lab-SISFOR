import ExcelJS from 'exceljs'
import { borrowerLabels, statusText, type AdminBooking } from './booking'
import { dateLabel } from './lab-date'
import { getLabTimeSlotLabel } from './lab-time-slots'

export async function makeBookingWorkbook(rows: AdminBooking[]) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Peminjaman', { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.columns = [
    { header: 'ID pengajuan', key: 'id', width: 27 },
    { header: 'Nama peminjam', key: 'name', width: 28 },
    { header: 'Jenis peminjam', key: 'type', width: 18 },
    { header: 'NIM / NIDN / NIP', key: 'identity', width: 22 },
    { header: 'Program studi', key: 'prodi', width: 24 },
    { header: 'Tanggal peminjaman', key: 'date', width: 22 },
    { header: 'Sesi (WIB)', key: 'sessions', width: 35 },
    { header: 'Keperluan', key: 'purpose', width: 45 },
    { header: 'Status', key: 'status', width: 16 },
    { header: 'Tanggal pengajuan (WIB)', key: 'created', width: 25 },
    { header: 'Nama file KTM', key: 'ktm', width: 24 },
    { header: 'Nama file surat Korin', key: 'korin', width: 24 },
  ]
  sheet.getRow(1).font = { bold: true }
  sheet.autoFilter = { from: 'A1', to: 'L1' }
  for (const row of rows) {
    sheet.addRow({
      id: row.id, name: row.fullName, type: borrowerLabels[row.borrowerType], identity: row.studentId,
      prodi: row.prodi.replace(/-/g, ' '), date: dateLabel(row.date),
      sessions: row.timeSlots.map(getLabTimeSlotLabel).join(', '), purpose: row.purpose,
      status: statusText[row.status],
      created: new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(row.createdAt)),
      ktm: row.ktmFilename ?? '', korin: row.korinFilename ?? '',
    })
  }
  return workbook
}
