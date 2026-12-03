'use client'
import { useEffect, type RefObject } from 'react'

export function useBookingMotion(
  page: RefObject<HTMLDivElement | null>,
  summary: RefObject<HTMLDivElement | null>,
  selectionChanged: RefObject<boolean>,
  times: string[],
  booking: boolean,
) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let active = true
    const form = page.current?.querySelector('.form-stack')
    const load = () => {
      void import('aos').then(({ default: AOS }) => {
        if (active) AOS.init({ once: true, duration: 450, offset: 20, disable: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches })
      })
    }
    if (!form || typeof IntersectionObserver === 'undefined') {
      load()
      return () => { active = false }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer.disconnect(); load() }
    }, { rootMargin: '150px' })
    observer.observe(form)
    return () => { active = false; observer.disconnect() }
  }, [page])
  useEffect(() => {
    if (!selectionChanged.current || !summary.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let active = true
    const ticket = summary.current
    void import('animejs').then(({ default: anime }) => {
      if (!active || !ticket.isConnected) return
      const contents = ticket.querySelectorAll('.session-list li, .booking-empty')
      anime.remove(contents)
      anime({ targets: contents, translateX: [12, 0], opacity: [0.6, 1], delay: anime.stagger(35), duration: 280, easing: 'easeOutCubic' })
    })
    return () => { active = false }
  }, [times, selectionChanged, summary])
  useEffect(() => {
    if (!booking || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let active = true
    let context: { revert: () => void } | undefined
    void import('gsap').then(({ gsap }) => {
      if (!active || !page.current) return
      context = gsap.context(() => {
        gsap.fromTo('.receipt', { y: 18, rotation: -1, opacity: 0.7 }, { y: 0, rotation: 0, opacity: 1, duration: 0.5, ease: 'power3.out', clearProps: 'all' })
      }, page.current)
    })
    return () => { active = false; context?.revert() }
  }, [booking, page])
}
