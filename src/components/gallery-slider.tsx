'use client'
import { Swiper, SwiperSlide } from 'swiper/react'
import { A11y, EffectFade, Keyboard } from 'swiper/modules'
import type { Swiper as Slider } from 'swiper'
import type { GalleryItem } from '@/lib/booking'
import 'swiper/css'
import 'swiper/css/effect-fade'

export function GallerySlider({ items, reducedMotion, onSwiper, onIndexChange }: {
  items: GalleryItem[]
  reducedMotion: boolean
  onSwiper: (slider: Slider) => void
  onIndexChange: (index: number) => void
}) {
  return (
    <Swiper
      modules={[A11y, EffectFade, Keyboard]}
      effect="fade"
      fadeEffect={{ crossFade: true }}
      keyboard={{ enabled: items.length > 1, onlyInViewport: true }}
      allowTouchMove={items.length > 1}
      speed={reducedMotion ? 0 : 400}
      onSwiper={onSwiper}
      onSlideChange={(value) => {
        onIndexChange(value.activeIndex)
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const activeIndex = value.activeIndex
        const caption = value.slides[activeIndex]?.querySelector('figcaption')
        if (!caption) return
        void import('animejs').then(({ default: anime }) => {
          if (value.destroyed || value.activeIndex !== activeIndex || !caption.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return
          anime.remove(caption)
          anime({ targets: caption, translateY: [8, 0], opacity: [0.8, 1], duration: 300, easing: 'easeOutQuad' })
        })
      }}
    >
      {items.map((item) => (
        <SwiperSlide key={item.id}>
          <figure className="gallery-print">
            <img src={item.imageUrl} alt={item.title} loading="lazy" />
            <figcaption><h3>{item.title}</h3>{item.description && <p>{item.description}</p>}</figcaption>
          </figure>
        </SwiperSlide>
      ))}
    </Swiper>
  )
}
