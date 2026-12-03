'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { useEffect, useRef, useState } from 'react'
import { calendarDays, dateLabel, shiftDate, shiftMonth, validDate } from '@/lib/lab-date'
import { Button } from './ui/button'
import { Icon } from './ui/icon'

const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

export function ScheduleCalendar({ date, today, onSelect, booking = false }: { date: string; today: string; onSelect: (date: string) => void; booking?: boolean }) {
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(date)
  const grid = useRef<HTMLDivElement>(null)
  const focusDay = useRef(false)
  const first = cursor.slice(0, 8) + '01'
  const { offset, days } = calendarDays(cursor)

  useEffect(() => {
    if (!focusDay.current) return
    focusDay.current = false
    grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
  }, [cursor])

  function moveFocus(amount: number) {
    const next = shiftDate(cursor, amount)
    if (!validDate(next) || next.startsWith('0000-')) return
    focusDay.current = true
    setCursor(next)
  }

  function choose(value: string) {
    onSelect(value)
    setOpen(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => {
      if (next) setCursor(date)
      setOpen(next)
    }}>
      <Dialog.Trigger asChild>
        <Button variant="outline" className="schedule-calendar-trigger" aria-label={'Pilih tanggal ' + (booking ? 'peminjaman' : 'jadwal') + ', saat ini ' + dateLabel(date)}>
          <span>{dateLabel(date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <Icon name="calendar" size={20} />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className={`modal schedule-calendar${booking ? ' booking-calendar' : ''}`} onOpenAutoFocus={(event) => {
          event.preventDefault()
          grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
        }}>
          <div className="schedule-calendar-title">
            <div>
              <Dialog.Title>Pilih tanggal.</Dialog.Title>
              <Dialog.Description>{booking ? 'Pilih tanggal untuk melihat sesi yang tersedia.' : 'Temukan sesi laboratorium berdasarkan tanggal.'}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="outline" size="icon" aria-label="Tutup kalender"><Icon name="close" /></Button>
            </Dialog.Close>
          </div>
          <div className="schedule-calendar-navigation">
            <div>
              <Button variant="outline" size="icon" aria-label="Tahun sebelumnya" disabled={cursor.startsWith('0001-')} onClick={() => setCursor(shiftMonth(cursor, -12))}>−1</Button>
              <Button variant="outline" size="icon" aria-label="Bulan sebelumnya" disabled={first === '0001-01-01'} onClick={() => setCursor(shiftMonth(cursor, -1))}><Icon name="prev" /></Button>
            </div>
            <strong aria-live="polite">{dateLabel(first, { month: 'long', year: 'numeric' })}</strong>
            <div>
              <Button variant="outline" size="icon" aria-label="Bulan berikutnya" disabled={first === '9999-12-01'} onClick={() => setCursor(shiftMonth(cursor, 1))}><Icon name="next" /></Button>
              <Button variant="outline" size="icon" aria-label="Tahun berikutnya" disabled={cursor.startsWith('9999-')} onClick={() => setCursor(shiftMonth(cursor, 12))}>+1</Button>
            </div>
          </div>
          <div className="schedule-calendar-weekdays" aria-hidden="true">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
          <div className="schedule-calendar-grid" ref={grid} aria-label="Tanggal dalam bulan ini">
            {Array.from({ length: offset }, (_, index) => <span key={'empty-' + index} />)}
            {days.map((day) => (
              <button
                key={day}
                type="button"
                tabIndex={day === cursor ? 0 : -1}
                aria-label={dateLabel(day)}
                aria-pressed={day === date}
                aria-current={day === today ? 'date' : undefined}
                onFocus={() => setCursor(day)}
                onClick={() => choose(day)}
                onKeyDown={(event) => {
                  const amount = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key]
                  if (amount) {
                    event.preventDefault()
                    event.stopPropagation()
                    moveFocus(amount)
                  }
                }}
              >
                {Number(day.slice(-2))}
              </button>
            ))}
          </div>
          <div className="schedule-calendar-footer">
            <span>Gunakan tombol panah untuk berpindah hari.</span>
            <Button variant="outline" size="sm" onClick={() => choose(today)}>Hari ini</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
