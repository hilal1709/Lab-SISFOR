'use client'

import { useState } from 'react'
import { LAB_TIME_SLOT_OPTIONS } from '@/lib/lab-time-slots'
import type { OccupiedSlot } from '@/lib/booking'
import { useRemote } from '@/lib/client-data'
import { Workstation } from './workstation'
import { useScheduleMotion } from './schedule/use-schedule-motion'
import { ScheduleDateSelector } from './schedule/schedule-date-selector'
import { ScheduleSessions } from './schedule/schedule-sessions'

export function SchedulePage({ initialDate }: { initialDate: string }) {
  const [date, setDate] = useState(initialDate)
  const slots = useRemote<OccupiedSlot[]>('/api/bookings?date=' + date)
  const occupied = new Map(slots.data?.map((row) => [row.timeSlot, row.fullName]))
  const available = LAB_TIME_SLOT_OPTIONS.length - occupied.size

  const { root, board, daySlider } = useScheduleMotion({
    date, loading: slots.loading, error: slots.error, available,
  })

  return (
    <div className="schedule-page" ref={root}>
      <header className="schedule-intro">
        <div className="schedule-intro-copy">
          <div className="schedule-stamp">LAB SISFOR / UISI</div>
          <h1>Jadwal lab<br /><span>Sistem Informasi UISI.</span></h1>
          <p>Lihat ketersediaan Laboratorium Sistem Informasi UISI, pilih tanggal dan sesi, lalu ajukan peminjaman. Setiap sesi berlangsung satu jam, dari pukul 07.30 hingga 18.30 WIB.</p>
        </div>
        <div className="schedule-intro-art" aria-hidden="true">
          <span>JADWAL<br />LABORATORIUM</span>
          <div className="schedule-intro-illustration"><Workstation variant="schedule" /></div>
          <strong>WIB</strong>
        </div>
      </header>

      <section className="schedule-workspace" aria-label="Jadwal laboratorium">
        <ScheduleDateSelector date={date} today={initialDate} onSelect={setDate} sliderRef={daySlider} />
        <ScheduleSessions
          date={date}
          occupied={occupied}
          available={available}
          loading={slots.loading}
          error={slots.error}
          retry={slots.retry}
          board={board}
        />
        <aside className="schedule-footnote" data-aos="schedule-reveal">
          <div className="schedule-footnote-illustration" aria-hidden="true"><Workstation /></div>
          <div>
            <strong>Siap menggunakan lab?</strong>
            <p>Pilih sesi yang tersedia untuk melanjutkan pengajuan peminjaman. Sesi dengan pengajuan yang menunggu atau disetujui ditandai terisi.</p>
          </div>
          <span>WAKTU INDONESIA BARAT</span>
        </aside>
      </section>
    </div>
  )
}
