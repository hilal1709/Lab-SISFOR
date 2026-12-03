'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { type AdminBooking, borrowerLabels } from '@/lib/booking'
import { dateLabel } from '@/lib/lab-date'
import { getLabTimeSlotLabel } from '@/lib/lab-time-slots'
import { Button } from '../ui/button'
import { Icon } from '../ui/icon'
import { Input } from '../ui/input'
import { Badge, Banner } from '../ui/feedback'
import { Workstation } from '../workstation'
import { AdminDataLoading } from '../admin-data-loading'
import type { BookingsRemote, Selection, StatusFilter } from './types'

export function AdminQueue({ bookings, rows, query, setQuery, statusFilter, select }: { bookings: BookingsRemote; rows: AdminBooking[] | undefined; query: string; setQuery: (query: string) => void; statusFilter: StatusFilter; select: (value: Selection | null) => void }) {
  const [exporting, setExporting] = useState(false)
  async function exportBookings() {
    if (!rows?.length || exporting) return
    setExporting(true)
    try {
      const { makeBookingWorkbook } = await import('@/lib/booking-export')
      const buffer = await (await makeBookingWorkbook(rows)).xlsx.writeBuffer()
      const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'data-peminjaman-lab.xlsx'
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Berkas Excel belum bisa dibuat. Coba lagi.', { className: 'admin-toast' })
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="desk-section admin-queue-section" aria-labelledby="desk-heading" data-aos="admin-reveal">
      <div className="section-head">
        <h2 id="desk-heading" tabIndex={-1}>
          Antrean pengajuan
        </h2>
        <div className="desk-controls">
        <label className="search-control">
          <Icon name="search" />
          <Input
            aria-label="Cari pengajuan"
            placeholder="Peminjam atau sesi"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Button variant="outline" disabled={!rows?.length || bookings.loading || !!bookings.error || exporting} onClick={() => void exportBookings()}>
          <Icon name="download" size={17} /> {exporting ? 'Menyiapkan Excel…' : 'Unduh Excel'}
        </Button>
        </div>
      </div>
      {bookings.error ? (
        <Banner retry={bookings.retry}>{bookings.error}</Banner>
      ) : bookings.loading ? (
        <AdminDataLoading variant="queue" label="Memuat pengajuan…" />
      ) : (
        <>
          <p className="queue-count">
            {bookings.data?.filter((row) => row.status === 'pending').length} menunggu ·{' '}
            {bookings.data?.length} pengajuan
            {(query.trim() || statusFilter !== 'all') && ` · ${rows?.length ?? 0} ditampilkan dan akan diunduh`}
          </p>
          {rows?.length ? (
            <table className="queue">
              <thead>
                <tr>
                  <th scope="col">Peminjam</th>
                  <th scope="col">Tanggal & sesi</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Tindakan</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.fullName}</strong>
                      <small>{borrowerLabels[row.borrowerType]} · {row.studentId}</small>
                    </td>
                    <td>
                      {dateLabel(row.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                      <small>{row.timeSlots.length === 1
                        ? `${getLabTimeSlotLabel(row.timeSlots[0])} WIB`
                        : `${row.timeSlots.length} sesi`}</small>
                    </td>
                    <td>
                      <Badge status={row.status} />
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={'Detail pengajuan ' + row.fullName}
                        onClick={() => select({ type: 'detail', booking: row })}
                      >
                        Detail <Icon name="next" size={17} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-line admin-empty">
              <div className="admin-empty-art" aria-hidden="true"><Workstation variant="admin-queue-art" /></div>
              <p>{query || statusFilter !== 'all' ? 'Tidak ada pengajuan yang cocok dengan filter.' : 'Belum ada pengajuan.'}</p>
            </div>
          )}
        </>
      )}
    </section>
  )
}
