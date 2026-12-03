'use client'

import { useEffect, useRef, type RefObject } from 'react'
import type { Receipt } from '@/lib/booking'

export function useStatusMotion(root: RefObject<HTMLDivElement | null>, data?: Receipt, error?: string) {
  const resultRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let alive = true
    const guide = root.current?.querySelector('.status-guide')
    const loadGuideMotion = () => {
      void import('aos').then(({ default: AOS }) => {
        if (alive) AOS.init({ once: true, duration: 450, disable: () => matchMedia('(prefers-reduced-motion: reduce)').matches })
      })
    }
    const observer = guide && typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { observer?.disconnect(); loadGuideMotion() }
    }, { rootMargin: '150px' }) : undefined
    if (observer && guide) observer.observe(guide)
    else loadGuideMotion()
    return () => { alive = false; observer?.disconnect() }
  }, [root])

  useEffect(() => {
    if ((!data && !error) || !resultRef.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = resultRef.current
    let alive = true
    let remove: (() => void) | undefined
    void import('animejs').then(({ default: anime }) => {
      if (!alive) return
      const details = target.querySelectorAll('.receipt-title, .facts > div, .receipt .actions, .banner > *')
      anime({ targets: target, translateY: [12, 0], opacity: [0.6, 1], duration: 350, easing: 'easeOutExpo', complete: () => { target.style.removeProperty('transform'); target.style.removeProperty('opacity') } })
      anime({ targets: details, translateX: [-10, 0], opacity: [0.6, 1], delay: anime.stagger(55, { start: 80 }), duration: 350, easing: 'easeOutExpo', complete: () => details.forEach((item) => { (item as HTMLElement).style.removeProperty('transform'); (item as HTMLElement).style.removeProperty('opacity') }) })
      remove = () => { anime.remove([target, ...details]); [target, ...Array.from(details)].forEach((item) => { (item as HTMLElement).style.removeProperty('transform'); (item as HTMLElement).style.removeProperty('opacity') }) }
    })
    return () => { alive = false; remove?.() }
  }, [data, error])

  function animateSearchIcon() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = root.current?.querySelector<HTMLElement>('.status-icon svg')
    if (!target) return
    void import('gsap').then(({ gsap }) => {
      if (!target.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.killTweensOf(target)
      gsap.fromTo(target, { scale: 0.88, rotation: -8 }, { scale: 1, rotation: 0, duration: 0.38, ease: 'expo.out', clearProps: 'transform' })
    })
  }

  return { resultRef, animateSearchIcon }
}
