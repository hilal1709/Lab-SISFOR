'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { LAB_TIME_SLOT_OPTIONS } from '@/lib/lab-time-slots'
import type { OccupiedSlot } from '@/lib/booking'
import { dateLabel, shiftDate, validDate } from '@/lib/lab-date'
import { useRemote } from '@/lib/client-data'
import { Button } from './ui/button'
import { Banner } from './ui/feedback'
import { Icon } from './ui/icon'

export function ScheduleBoard({
  initialDate,
  compact = false,
}: {
  initialDate: string
  compact?: boolean
}) {
  const [date, setDate] = useState(initialDate)
  const board = useRef<HTMLDivElement>(null)
  const slots = useRemote<OccupiedSlot[]>('/api/bookings?date=' + date)
  useEffect(() => {
    if (!compact || slots.loading || slots.error || !board.current) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    const labels = Array.from(board.current.querySelectorAll<HTMLElement>('.slot-state'))
    let alive = true
    let stop: (() => void) | undefined
    function begin() {
      void import('animejs').then(({ default: anime }) => {
        if (!alive || motion.matches) return
        anime({ targets: labels, translateY: [10, 0], opacity: [0.6, 1], delay: anime.stagger(65), duration: 450, easing: 'easeOutExpo', complete: () => labels.forEach((label) => { label.style.removeProperty('transform'); label.style.removeProperty('opacity') }) })
        stop = () => { anime.remove(labels); labels.forEach((label) => { label.style.removeProperty('transform'); label.style.removeProperty('opacity') }) }
      })
    }
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer?.disconnect(); begin() }
    }, { rootMargin: '100px' })
    if (observer) observer.observe(board.current)
    else begin()
    const reduce = () => { if (motion.matches) stop?.() }
    motion.addEventListener('change', reduce)
    return () => { alive = false; observer?.disconnect(); motion.removeEventListener('change', reduce); stop?.() }
  }, [compact, date, slots.loading, slots.error])
  const occupied = new Map(slots.data?.map((row) => [row.timeSlot, row.fullName]))
  const visible = compact ? LAB_TIME_SLOT_OPTIONS.slice(0, 4) : LAB_TIME_SLOT_OPTIONS
  const Heading = compact ? 'h2' : 'h1'
  return (
    <section aria-label="Jadwal laboratorium" className="board-section">
      <div className="section-head">
        <div>
          <Heading>{compact ? 'Jadwal hari ini' : 'Jadwal lab'}</Heading>
          <p>
            {dateLabel(date)} <span className="mid-dot">·</span> WIB
          </p>
        </div>
        {compact ? (
          <Link className="text-action" href="/schedule">
            Semua sesi <Icon name="arrow" />
          </Link>
        ) : (
          <div className="date-controls">
            <Button
              size="icon"
              variant="outline"
              aria-label="Hari sebelumnya"
              onClick={() => setDate(shiftDate(date, -1))}
            >
              <Icon name="prev" />
            </Button>
            <input
              className="field"
              aria-label="Pilih tanggal jadwal"
              type="date"
              value={date}
              onChange={(e) => {
                if (validDate(e.target.value)) setDate(e.target.value)
              }}
            />
            <Button
              size="icon"
              variant="outline"
              aria-label="Hari berikutnya"
              onClick={() => setDate(shiftDate(date, 1))}
            >
              <Icon name="next" />
            </Button>
          </div>
        )}
      </div>
      {slots.loading && <span className="sr-only" role="status">Memuat jadwal laboratorium</span>}
      {slots.error ? (
        <Banner retry={slots.retry}>Jadwal belum bisa dimuat.</Banner>
      ) : (
        <div ref={board} className={'board ' + (compact ? 'board-compact' : '')} aria-busy={slots.loading}>
          {visible.map((slot) => {
            const taken = occupied.has(slot.value)
            const inner = (
              <>
                <span className="slot-time">{slot.label}</span>
                {slots.loading ? (
                  <span className="slot-placeholder" aria-hidden="true" />
                ) : (
                  <span className="slot-state">
                    <i className={taken ? 'occupied' : ''} />
                    {taken ? 'Terisi' : 'Tersedia'}
                  </span>
                )}
                {!slots.loading && taken && <span className="slot-borrower">Peminjam: {occupied.get(slot.value)}</span>}
                {!slots.loading && !taken && (
                  <span className="slot-arrow">
                    <Icon name="arrow" size={20} />
                  </span>
                )}
              </>
            )
            return slots.loading || taken ? (
              <div key={slot.value} className={'slot ' + (taken ? 'taken' : '')}>
                {inner}
              </div>
            ) : (
              <Link
                key={slot.value}
                className="slot open"
                href={'/booking?date=' + date + '&time=' + encodeURIComponent(slot.value)}
                aria-label={'Pinjam sesi ' + slot.label}
              >
                {inner}
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
