'use client'

import { useEffect, useRef } from 'react'
import type { Swiper as SwiperInstance } from 'swiper'

function clearMotionStyles(elements: HTMLElement[]) {
  elements.forEach((element) => {
    element.style.removeProperty('transform')
    element.style.removeProperty('opacity')
  })
}

export function useScheduleMotion({ date, loading, error, available }: {
  date: string
  loading: boolean
  error?: string
  available: number
}) {
  const root = useRef<HTMLDivElement>(null)
  const board = useRef<HTMLUListElement>(null)
  const daySlider = useRef<SwiperInstance | null>(null)

  useEffect(() => {
    let alive = true
    let media: ReturnType<(typeof import('gsap'))['default']['matchMedia']> | undefined
    void import('gsap').then(({ gsap }) => {
      if (!alive || !root.current) return
      media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const timeline = gsap.timeline({ defaults: { ease: 'expo.out' } })
        timeline.from(root.current!.querySelectorAll('.schedule-intro > *'), {
          y: 18, opacity: 0.7, stagger: 0.08, duration: 0.6, ease: 'expo.out', clearProps: 'transform,opacity',
        })
      })
    })
    return () => { alive = false; media?.revert() }
  }, [])

  useEffect(() => {
    const slider = daySlider.current
    if (slider && !slider.destroyed) {
      slider.slideTo(3, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !root.current) return
    const selected = root.current.querySelector<HTMLElement>('.schedule-day[aria-pressed="true"] strong')
    const label = root.current.querySelector<HTMLElement>('.schedule-date-label')
    let alive = true
    let remove: (() => void) | undefined
    void import('animejs').then(({ default: anime }) => {
      if (!alive || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const targets = [selected, label].filter((target): target is HTMLElement => target !== null)
      anime({
        targets, translateY: [8, 0], opacity: [0.6, 1], delay: anime.stagger(60),
        duration: 350, easing: 'easeOutExpo', complete: () => clearMotionStyles(targets),
      })
      remove = () => { anime.remove(targets); clearMotionStyles(targets) }
    })
    return () => { alive = false; remove?.() }
  }, [date])

  useEffect(() => {
    if (loading || error || !board.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cards = Array.from(board.current.querySelectorAll<HTMLElement>('.schedule-slot'))
    let alive = true
    let remove: (() => void) | undefined
    void import('animejs').then(({ default: anime }) => {
      if (!alive || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      anime({
        targets: cards, translateY: [12, 0], opacity: [0.7, 1], delay: anime.stagger(30),
        duration: 350, easing: 'easeOutQuad', complete: () => clearMotionStyles(cards),
      })
      const statuses = cards.flatMap((card) => Array.from(card.querySelectorAll<HTMLElement>('.schedule-slot-status')))
      anime({
        targets: statuses, scale: [0.85, 1], opacity: [0.6, 1], delay: anime.stagger(30, { start: 100 }),
        duration: 300, easing: 'easeOutBack', complete: () => clearMotionStyles(statuses),
      })
      remove = () => { anime.remove([...cards, ...statuses]); clearMotionStyles([...cards, ...statuses]) }
    })
    return () => { alive = false; remove?.() }
  }, [date, loading, error])

  useEffect(() => {
    if (loading || error || !root.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const count = root.current.querySelector('.schedule-count')
    let alive = true
    let tween: { kill: () => void } | undefined
    void import('gsap').then(({ gsap }) => {
      if (!alive || !count || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      tween = gsap.from(count, { scale: 0.85, rotation: -3, opacity: 0.6, duration: 0.45, ease: 'back.out(1.5)', clearProps: 'transform,opacity' })
    })
    return () => { alive = false; tween?.kill() }
  }, [available, loading, error])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let alive = true
    void import('aos').then(({ default: AOS }) => {
      if (alive) AOS.init({ once: true, duration: 450, disable: () => matchMedia('(prefers-reduced-motion: reduce)').matches })
    })
    return () => { alive = false }
  }, [])

  return { root, board, daySlider }
}
