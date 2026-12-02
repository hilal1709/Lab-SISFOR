'use client'

import type { RefObject } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { A11y, Keyboard } from 'swiper/modules'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import { dateLabel, shiftDate } from '@/lib/lab-date'
import { ScheduleCalendar } from '../schedule-calendar'
import { Button } from '../ui/button'
import { Icon } from '../ui/icon'

export function ScheduleDateSelector({ date, today, onSelect, sliderRef }: {
  date: string
  today: string
  onSelect: (date: string) => void
  sliderRef: RefObject<SwiperInstance | null>
}) {
  return (
    <>
      <div className="schedule-toolbar" data-aos="schedule-reveal">
        <div>
          <h2>Pilih tanggal.</h2>
          <p>Geser atau pilih tanggal untuk melihat sesi.</p>
        </div>
        <div className="schedule-date-controls">
          <Button variant="outline" size="icon" aria-label="Hari sebelumnya" onClick={() => onSelect(shiftDate(date, -1))}>
            <Icon name="prev" />
          </Button>
          <ScheduleCalendar date={date} today={today} onSelect={onSelect} />
          <Button variant="outline" size="icon" aria-label="Hari berikutnya" onClick={() => onSelect(shiftDate(date, 1))}>
            <Icon name="next" />
          </Button>
        </div>
      </div>
      <Swiper
        className="schedule-days"
        modules={[A11y, Keyboard]}
        keyboard={{ enabled: true, onlyInViewport: true }}
        slidesPerView="auto"
        centeredSlides
        initialSlide={3}
        grabCursor
        onSwiper={(instance) => { sliderRef.current = instance }}
        spaceBetween={8}
        aria-label="Pilihan tanggal sekitar tanggal terpilih"
      >
        {Array.from({ length: 7 }, (_, index) => shiftDate(date, index - 3)).map((day) => (
          <SwiperSlide key={day}>
            <button className="schedule-day" type="button" aria-pressed={day === date} aria-label={dateLabel(day)} onClick={() => onSelect(day)}>
              <span>{dateLabel(day, { weekday: 'short' })}</span>
              <strong>{dateLabel(day, { day: '2-digit' })}</strong>
              <small>{dateLabel(day, { month: 'short' })}</small>
            </button>
          </SwiperSlide>
        ))}
      </Swiper>
    </>
  )
}
