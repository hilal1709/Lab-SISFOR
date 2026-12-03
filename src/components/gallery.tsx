'use client'
import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { Swiper as Slider } from 'swiper'
import type { GalleryItem } from '@/lib/booking'
import { useRemote } from '@/lib/client-data'
import { Icon } from './ui/icon'
import { Banner } from './ui/feedback'
import { Button } from './ui/button'

let aosInitialized = false
const GallerySlider = dynamic(() => import('./gallery-slider').then((module) => module.GallerySlider), {
  loading: () => <div className="gallery-loading" role="status" aria-label="Memuat galeri"><div className="gallery-loading-image" aria-hidden="true" /><div className="gallery-loading-caption" aria-hidden="true"><span /><span /></div></div>,
})

export function Gallery() {
  const [reducedMotion, setReducedMotion] = useState(true)
  const gallery = useRemote<GalleryItem[]>('/api/gallery')
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    let alive = true
    let refresh: (() => void) | undefined
    if (reducedMotion) return
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-home-reveal]'))
    function begin() {
      void import('aos').then(({ default: aos }) => {
        if (!alive) return
        elements.forEach((element) => { element.dataset.aos = 'home-reveal' })
        if (!aosInitialized) {
          aos.init({ duration: 450, once: true, offset: 20, disableMutationObserver: true })
          aosInitialized = true
        }
        refresh = () => aos.refreshHard()
        aos.refreshHard()
      })
    }
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer?.disconnect()
        begin()
      }
    }, { rootMargin: '200px' })
    if (observer) elements.forEach((element) => observer.observe(element))
    else begin()
    return () => {
      alive = false
      observer?.disconnect()
      elements.forEach((element) => {
        element.removeAttribute('data-aos')
        element.classList.remove('aos-animate')
      })
      refresh?.()
    }
  }, [reducedMotion])
  return (
    <section className="gallery" data-home-reveal>
      <GalleryContent key={gallery.data?.length ? 'photos' : 'empty'} gallery={gallery} reducedMotion={reducedMotion} />
    </section>
  )
}

function GalleryContent({ gallery, reducedMotion }: {
  gallery: ReturnType<typeof useRemote<GalleryItem[]>>
  reducedMotion: boolean
}) {
  const slider = useRef<Slider | null>(null)
  const [index, setIndex] = useState(0)
  const [sliderReady, setSliderReady] = useState(false)
  const items = gallery.data || []
  return (
    <>
      <div className="section-head">
        <h2>Galeri lab</h2>
        {items.length > 1 && (
          <div className="actions">
            <span className="figure-count">
              {index + 1} / {items.length}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Foto sebelumnya"
              disabled={!sliderReady || index === 0}
              onClick={() => slider.current?.slidePrev()}
            >
              <Icon name="prev" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Foto berikutnya"
              disabled={!sliderReady || index === items.length - 1}
              onClick={() => slider.current?.slideNext()}
            >
              <Icon name="next" />
            </Button>
          </div>
        )}
      </div>
      {gallery.loading ? (
        <div className="gallery-loading" role="status" aria-label="Memuat galeri">
          <div className="gallery-loading-image" aria-hidden="true" />
          <div className="gallery-loading-caption" aria-hidden="true"><span /><span /></div>
        </div>
      ) : gallery.error ? (
        <Banner retry={gallery.retry}>Galeri belum bisa dimuat.</Banner>
      ) : items.length === 0 ? (
        <div className="empty-line">
          <Icon name="image" />
          Belum ada foto lab.
        </div>
      ) : (
        <GallerySlider items={items} reducedMotion={reducedMotion} onSwiper={(value) => { slider.current = value; setSliderReady(true) }} onIndexChange={setIndex} />
      )}
    </>
  )
}
