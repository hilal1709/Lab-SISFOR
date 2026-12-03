'use client'
import { useRef, useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import { Icon } from '../ui/icon'

const steps = [
  { title: 'Isi identitas', description: 'Kenalkan dirimu' },
  { title: 'Pilih sesi', description: 'Sesuaikan jadwalmu' },
  { title: 'Kirim pengajuan', description: 'Pantau statusnya' },
]

export function BookingGuide({ onGo }: { onGo: (index: number) => void }) {
  const [guideIndex, setGuideIndex] = useState(0)
  const guide = useRef<SwiperInstance | null>(null)

  function goToStep(index: number) {
    guide.current?.slideTo(index)
    onGo(index)
  }

  return (
    <nav className="booking-guide" aria-label="Tahapan peminjaman">
      <Swiper
        slidesPerView="auto"
        spaceBetween={12}
        onSwiper={(swiper) => { guide.current = swiper }}
        onSlideChange={(swiper) => setGuideIndex(swiper.activeIndex)}
      >
        {steps.map(({ title, description }, index) => (
          <SwiperSlide key={title}>
            <button type="button" onClick={() => goToStep(index)}>
              <b>{String(index + 1).padStart(2, '0')}</b>
              <span>{title}<small>{description}</small></span>
            </button>
          </SwiperSlide>
        ))}
      </Swiper>
      <div className="booking-guide-nav" aria-label="Navigasi tahapan">
        <button type="button" aria-label="Tahap sebelumnya" disabled={guideIndex === 0} onClick={() => guide.current?.slidePrev()}><Icon name="prev" size={20} /></button>
        <span aria-live="polite">{guideIndex + 1} / {steps.length}</span>
        <button type="button" aria-label="Tahap berikutnya" disabled={guideIndex === steps.length - 1} onClick={() => guide.current?.slideNext()}><Icon name="next" size={20} /></button>
      </div>
    </nav>
  )
}
