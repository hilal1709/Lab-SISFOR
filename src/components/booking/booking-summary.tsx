'use client'
import type { RefObject } from 'react'
import { dateLabel } from '@/lib/lab-date'
import type { LabTimeSlotOption } from '@/lib/lab-time-slots'
import { Icon } from '../ui/icon'
import { Workstation } from '../workstation'

export function BookingSummary({ date, times, selected, summaryRef }: {
  date: string
  times: string[]
  selected: LabTimeSlotOption[]
  summaryRef: RefObject<HTMLDivElement | null>
}) {
  return (
    <div className="booking-side">
      <aside ref={summaryRef} className="summary-ticket" data-aos="booking-reveal">
        <div className="ticket-top">
          <span>RINGKASAN PEMINJAMAN</span>
          <Icon key={date + times.join()} name="calendar" size={26} animate />
        </div>
        <h2>Sesi pilihan</h2>
        <p>{date ? dateLabel(date) : 'Pilih tanggal'}</p>
        <div aria-live="polite" aria-atomic="true">
          {selected.length ? (
            <>
              <ul className="session-list">
                {selected.map(({ value, label }) => <li key={value}>{label}</li>)}
              </ul>
              <small>Waktu Indonesia Barat</small>
            </>
          ) : <strong className="booking-empty">Belum ada sesi dipilih</strong>}
        </div>
        <div className="ticket-footer">
          <span>LAB SISTEM INFORMASI</span>
          <span className="ticket-brand">UISI <Icon name="arrow" size={16} /></span>
        </div>
      </aside>
      <div className="booking-schedule-art" aria-hidden="true"><Workstation variant="booking-ticket" /></div>
    </div>
  )
}
