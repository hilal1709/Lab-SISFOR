'use client'

import Link from 'next/link'
import type { RefObject } from 'react'
import { dateLabel } from '@/lib/lab-date'
import { LAB_TIME_SLOT_OPTIONS, type LabTimeSlotOption } from '@/lib/lab-time-slots'
import { Banner } from '../ui/feedback'

function ScheduleSlot({ slot, index, date, loading, borrower }: {
  slot: LabTimeSlotOption
  index: number
  date: string
  loading: boolean
  borrower: string | undefined
}) {
  const sessionLabel = `SESI ${String(index + 1).padStart(2, '0')}`

  if (loading) {
    return (
      <div className="schedule-slot schedule-slot-loading" aria-hidden="true">
        <div className="schedule-slot-top"><span>{sessionLabel}</span><span className="schedule-loading-line schedule-loading-status" /></div>
        <strong>{slot.label}</strong>
        <span className="schedule-loading-line schedule-loading-detail" />
      </div>
    )
  }

  const taken = borrower !== undefined
  const content = (
    <>
      <div className="schedule-slot-top">
        <span>{sessionLabel}</span>
        <span className={'schedule-slot-status ' + (taken ? 'is-taken' : '')}>{taken ? 'Terisi' : 'Tersedia'}</span>
      </div>
      <strong>{slot.label}</strong>
      <div className="schedule-slot-bottom">
        <span>{taken ? <>Peminjam: <span className="schedule-borrower">{borrower}</span></> : 'Pilih sesi ini'}</span>
      </div>
    </>
  )

  return taken ? (
    <article className="schedule-slot is-taken">{content}</article>
  ) : (
    <Link prefetch={false} className="schedule-slot is-open" href={'/booking?date=' + date + '&time=' + encodeURIComponent(slot.value)} aria-label={'Pinjam sesi ' + slot.label}>
      {content}
    </Link>
  )
}

export function ScheduleSessions({ date, occupied, available, loading, error, retry, board }: {
  date: string
  occupied: Map<string, string>
  available: number
  loading: boolean
  error?: string
  retry: () => void
  board: RefObject<HTMLUListElement | null>
}) {
  return (
    <section aria-labelledby="schedule-sessions-title">
      <div className="schedule-list-head" data-aos="schedule-reveal">
        <div>
          <span className="schedule-date-label">{dateLabel(date)} <b>·</b> WIB</span>
          <h2 id="schedule-sessions-title">Sesi laboratorium<span>.</span></h2>
        </div>
        {!error && (
          <div className="schedule-count">
            {loading ? <span className="schedule-count-placeholder" aria-hidden="true" /> : <><strong>{available}</strong><span>sesi<br />tersedia</span></>}
          </div>
        )}
      </div>
      <div className="schedule-loading-message" role="status">
        {loading && <><span className="schedule-loading-blocks" aria-hidden="true"><i /><i /><i /></span> Memuat ketersediaan sesi...</>}
      </div>
      {error ? (
        <Banner retry={retry}><strong>Jadwal belum bisa dimuat.</strong><small>Periksa koneksi, lalu coba lagi untuk melihat ketersediaan sesi.</small></Banner>
      ) : (
        <ul className="schedule-grid" ref={board} aria-busy={loading}>
          {LAB_TIME_SLOT_OPTIONS.map((slot, index) => (
            <li key={slot.value}>
              <ScheduleSlot slot={slot} index={index} date={date} loading={loading} borrower={occupied.get(slot.value)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
