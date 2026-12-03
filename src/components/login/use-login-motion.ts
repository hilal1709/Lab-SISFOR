'use client'

import { useEffect, type RefObject } from 'react'

export function useLoginMotion(page: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    let alive = true
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    void import('aos').then(({ default: AOS }) => {
      if (alive) AOS.init({ once: true, duration: 500, disable: () => reducedMotion.matches })
    })

    let cleanup = () => {}
    void import('gsap').then(({ gsap }) => {
      if (!alive || !page.current) return
      const element = page.current
      const media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const entrance = gsap.timeline()
          .fromTo(element.querySelector('.login-workstation'), { y: 22, rotation: -3, scale: 0.96 }, { y: 0, rotation: 0, scale: 1, duration: 0.8, ease: 'expo.out' })
          .fromTo(element.querySelector('.login-sticker'), { y: -16, rotation: 0, opacity: 0.5 }, { y: 0, rotation: 7, opacity: 1, duration: 0.55, ease: 'back.out(1.5)' }, 0.15)
          .fromTo(element.querySelectorAll('.login-cross'), { scale: 0.5, opacity: 0.4 }, { scale: 1, opacity: 1, stagger: 0.1, duration: 0.45, ease: 'expo.out' }, 0.25)

        let inView = false
        const syncMotion = () => {
          element.classList.toggle('login-motion-active', inView && !document.hidden)
        }
        const observer = new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting
          syncMotion()
        }, { threshold: 0.1 })
        const stage = element.querySelector('.login-art-stage')
        if (stage) observer.observe(stage)
        document.addEventListener('visibilitychange', syncMotion)
        return () => {
          observer.disconnect()
          document.removeEventListener('visibilitychange', syncMotion)
          element.classList.remove('login-motion-active')
          entrance.kill()
        }
      })
      cleanup = () => media.revert()
    })
    return () => { alive = false; cleanup() }
  }, [page])
}

export function animateLoginField(target: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  void import('animejs').then(({ default: anime }) => {
    if (!target.isConnected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    anime.remove(target)
    anime({ targets: target, translateX: [0, 3, 0], duration: 300, easing: 'easeOutQuad' })
  })
}
