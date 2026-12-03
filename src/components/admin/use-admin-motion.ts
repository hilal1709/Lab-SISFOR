'use client'
import { useEffect, useRef } from 'react'
import type { BookingsRemote, GalleryRemote, StatusFilter } from './types'

export function useAdminMotion(bookings: BookingsRemote, gallery: GalleryRemote, statusFilter: StatusFilter) {
  const deskRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let alive = true
    let cleanup: (() => void) | undefined
    void import('gsap').then(({ gsap }) => {
      if (!alive || !deskRef.current) return
      const context = gsap.context(() => {
        const timeline = gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } })
        timeline.from('.admin-intro-copy > *', { y: 12, opacity: 0.7, stagger: 0.06, duration: 0.45 })
          .from('.admin-intro-mark > *', { x: 15, opacity: 0.6, stagger: 0.07, duration: 0.4 }, 0.1)
          .from('.admin-stat', { y: 12, opacity: 0.75, stagger: 0.045, duration: 0.35 }, 0.12)
      }, deskRef.current)
      cleanup = () => context.revert()
    })
    void import('aos').then(({ default: AOS }) => {
      if (alive) AOS.init({ once: true, duration: 400, disable: () => matchMedia('(prefers-reduced-motion: reduce)').matches })
    })
    return () => { alive = false; cleanup?.() }
  }, [])

  useEffect(() => {
    if (!deskRef.current || bookings.loading || bookings.error || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const targets = Array.from(deskRef.current.querySelectorAll<HTMLElement>('.queue-count, .queue tbody tr, .admin-queue-section .empty-line')).slice(0, 9)
    let alive = true
    let remove: (() => void) | undefined
    void import('animejs').then(({ default: anime }) => {
      if (!alive || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      anime({ targets, opacity: [0.65, 1], translateY: [6, 0], delay: anime.stagger(25), duration: 260, easing: 'easeOutQuad', complete: clear })
      function clear() { targets.forEach((target) => { target.style.removeProperty('opacity'); target.style.removeProperty('transform') }) }
      remove = () => { anime.remove(targets); clear() }
    })
    return () => { alive = false; remove?.() }
  }, [statusFilter, bookings.data, bookings.loading, bookings.error])

  useEffect(() => {
    if (!deskRef.current || gallery.loading || gallery.error || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const targets = Array.from(deskRef.current.querySelectorAll<HTMLElement>('.photo-list li')).slice(0, 8)
    let alive = true
    let remove: (() => void) | undefined
    void import('animejs').then(({ default: anime }) => {
      if (!alive || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      anime({ targets, opacity: [0.7, 1], translateX: [-8, 0], delay: anime.stagger(35), duration: 300, easing: 'easeOutQuad', complete: clear })
      function clear() { targets.forEach((target) => { target.style.removeProperty('opacity'); target.style.removeProperty('transform') }) }
      remove = () => { anime.remove(targets); clear() }
    })
    return () => { alive = false; remove?.() }
  }, [gallery.data, gallery.loading, gallery.error])
  return deskRef
}
