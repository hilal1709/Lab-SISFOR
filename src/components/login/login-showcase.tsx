'use client'

import { useRef, useState } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { A11y, EffectFade } from 'swiper/modules'
import type { Swiper as Slider } from 'swiper'
import { Workstation } from '@/components/workstation'
import 'swiper/css'
import 'swiper/css/effect-fade'

const slides = [
  { title: 'Ruang kerja untuk pengelola lab.', text: 'Kelola peminjaman dan galeri Lab SISFOR dalam satu tempat.' },
  { title: 'Pantau setiap pengajuan.', text: 'Tinjau dan kelola permintaan peminjaman laboratorium.' },
  { title: 'Cerita lab, dalam satu galeri.', text: 'Kelola foto kegiatan yang ditampilkan di halaman utama.' },
]

export function LoginShowcase() {
  const [activeSlide, setActiveSlide] = useState(0)
  const slider = useRef<Slider | null>(null)

  function handleSlideChange(instance: Slider) {
    setActiveSlide(instance.activeIndex)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const activeIndex = instance.activeIndex
    const target = instance.slides[activeIndex]?.querySelector('.login-slide-copy')
    if (!target) return
    void import('animejs').then(({ default: anime }) => {
      if (!target.isConnected || instance.destroyed || instance.activeIndex !== activeIndex || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      anime.remove(target)
      anime({ targets: target, translateY: [10, 0], opacity: [0.6, 1], duration: 400, easing: 'easeOutExpo' })
    })
  }

  return (
    <section className="login-art" aria-label="Tentang ruang admin">
      <div className="login-art-top"><span>LAB SISFOR / UISI</span><span>RUANG ADMIN</span></div>
      <div className="login-art-stage" aria-hidden="true">
        <div className="login-orbit login-orbit-one" />
        <div className="login-orbit login-orbit-two" />
        <div className="login-workstation">
          <div className="login-float"><Workstation variant="login-access" /></div>
        </div>
        <span className="login-sticker">ADMIN<br />ACCESS</span>
        <span className="login-cross login-cross-one">+</span>
        <span className="login-cross login-cross-two">+</span>
      </div>
      <div className="login-art-bottom" data-aos="login-detail">
        <Swiper
          modules={[A11y, EffectFade]}
          effect="fade"
          fadeEffect={{ crossFade: true }}
          speed={400}
          onSwiper={(instance) => { slider.current = instance }}
          onSlideChange={handleSlideChange}
          aria-label="Fitur ruang admin"
        >
          {slides.map((item) => (
            <SwiperSlide key={item.title}>
              <div className="login-slide-copy"><h2>{item.title}</h2><p>{item.text}</p></div>
            </SwiperSlide>
          ))}
        </Swiper>
        <div className="login-slide-controls" aria-label="Pilih informasi">
          {slides.map((item, index) => (
            <button
              key={item.title}
              type="button"
              className={activeSlide === index ? 'active' : ''}
              onClick={() => slider.current?.slideTo(index)}
              aria-label={`Tampilkan informasi ${index + 1}: ${item.title}`}
              aria-pressed={activeSlide === index}
            />
          ))}
          <span>{String(activeSlide + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
        </div>
      </div>
    </section>
  )
}
