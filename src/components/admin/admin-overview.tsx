'use client'
import { useRef, useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { A11y, Keyboard } from 'swiper/modules'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import { Button } from '../ui/button'
import { Icon } from '../ui/icon'
import type { BookingsRemote, StatusFilter } from './types'

export function AdminOverview({ bookings, statusFilter, onFilterChange }: { bookings: BookingsRemote; statusFilter: StatusFilter; onFilterChange: (status: StatusFilter) => void }) {
  const overviewRef = useRef<SwiperInstance | null>(null)
  const [sliderEdges, setSliderEdges] = useState({ beginning: true, end: false })
  return (
    <section aria-labelledby="admin-overview-heading">
      <div className="admin-overview-head"><div><h2 id="admin-overview-heading">Ringkasan pengajuan</h2><span>Pilih status untuk menyaring antrean</span></div><div className="admin-slider-controls" aria-label="Navigasi ringkasan">
        <Button variant="outline" size="icon" aria-label="Ringkasan sebelumnya" disabled={sliderEdges.beginning} onClick={() => overviewRef.current?.slidePrev(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350)}><Icon name="prev" size={18} /></Button>
        <Button variant="outline" size="icon" aria-label="Ringkasan berikutnya" disabled={sliderEdges.end} onClick={() => overviewRef.current?.slideNext(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350)}><Icon name="next" size={18} /></Button>
      </div></div>
      <Swiper className="admin-overview" modules={[A11y, Keyboard]} keyboard={{ enabled: true, onlyInViewport: true }} onSwiper={(slider) => { overviewRef.current = slider; setSliderEdges({ beginning: slider.isBeginning, end: slider.isEnd }) }} onSlideChange={(slider) => setSliderEdges({ beginning: slider.isBeginning, end: slider.isEnd })} onResize={(slider) => setSliderEdges({ beginning: slider.isBeginning, end: slider.isEnd })} spaceBetween={14} slidesPerView={1.25} breakpoints={{ 580: { slidesPerView: 2.2 }, 900: { slidesPerView: 4 } }}>
        {([
          ['all', 'Semua pengajuan'],
          ['pending', 'Menunggu'],
          ['approved', 'Disetujui'],
          ['rejected', 'Ditolak'],
        ] as const).map(([status, label]) => (
          <SwiperSlide key={status}>
            <button className={`admin-stat admin-stat-${status}`} type="button" aria-pressed={statusFilter === status} onClick={() => onFilterChange(status)}>
              <span className="admin-stat-top">{label}</span>
              <strong>{bookings.loading || bookings.error ? '—' : status === 'all' ? bookings.data?.length ?? 0 : bookings.data?.filter((row) => row.status === status).length ?? 0}</strong>
              <span className="admin-stat-bottom">{statusFilter === status ? 'Sedang ditampilkan' : 'Lihat pengajuan'}</span>
            </button>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  )
}
