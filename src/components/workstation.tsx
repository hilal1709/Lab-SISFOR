'use client'
import { useEffect, useRef, useState } from 'react'

export function Workstation({ variant = 'workstation' }: { variant?: 'workstation' | 'schedule' | 'booking-form' | 'booking-ticket' | 'status-search' | 'status-progress' | 'login-access' | 'login-key' | 'admin-desk-art' | 'admin-queue-art' | 'admin-gallery-art' }) {
  const holder = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!holder.current) return
    const container = holder.current
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    let alive = true
    let inView = typeof IntersectionObserver === 'undefined'
    let loadTimer: ReturnType<typeof setTimeout> | undefined
    let instance: import('lottie-web').AnimationItem | undefined

    function sync() {
      if (!instance?.isLoaded) return
      if (!inView || document.hidden || query.matches) instance.pause()
      else instance.play()
    }

    function updateReady() {
      if (!alive) return
      setReady(!query.matches && instance?.isLoaded === true)
      sync()
    }

    async function load() {
      if (instance || query.matches || !inView) return
      try {
        const { default: lottie } = await import('lottie-web/build/player/lottie_light')
        if (!alive || instance || query.matches || !inView) return
        instance = lottie.loadAnimation({
          container,
          renderer: 'svg',
          loop: true,
          autoplay: false,
          path: `/art/${variant}.json`,
        })
        // Render at the animation's authored frame rate instead of redrawing duplicate frames.
        instance.setSubframe(false)
        instance.addEventListener('DOMLoaded', updateReady)
        instance.addEventListener('data_failed', () => {
          if (!alive) return
          instance?.destroy()
          instance = undefined
          setReady(false)
        })
      } catch {
        if (alive) setReady(false)
      }
    }

    function scheduleLoad() {
      if (instance || query.matches || !inView || loadTimer) return
      // Keep the static illustration visible while initial rendering settles.
      loadTimer = setTimeout(() => {
        loadTimer = undefined
        void load()
      }, variant === 'login-key' ? 3300 : variant === 'workstation' || variant.startsWith('booking-') || variant.startsWith('status-') || variant.startsWith('admin-') || variant === 'login-access' ? 2500 : 0)
    }

    function changeMotion() {
      updateReady()
      scheduleLoad()
    }
    const observer = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) scheduleLoad()
      sync()
    })
    observer?.observe(container)
    query.addEventListener('change', changeMotion)
    document.addEventListener('visibilitychange', sync)
    scheduleLoad()
    return () => {
      alive = false
      if (loadTimer) clearTimeout(loadTimer)
      observer?.disconnect()
      query.removeEventListener('change', changeMotion)
      document.removeEventListener('visibilitychange', sync)
      instance?.destroy()
    }
  }, [variant])

  return (
      <div
        className={`workstation workstation-${variant}${ready ? ' is-ready' : ''}`}
        role="img"
        aria-label={variant === 'admin-desk-art' ? 'Ilustrasi meja pengelolaan berkas' : variant === 'admin-queue-art' ? 'Ilustrasi baki antrean pengajuan' : variant === 'admin-gallery-art' ? 'Ilustrasi susunan foto galeri' : variant === 'login-access' ? 'Ilustrasi kartu akses admin' : variant === 'login-key' ? 'Ilustrasi kunci akses' : variant === 'status-search' ? 'Ilustrasi pencarian ID peminjaman' : variant === 'status-progress' ? 'Ilustrasi status pengajuan' : variant === 'booking-form' ? 'Ilustrasi formulir peminjaman' : variant === 'booking-ticket' ? 'Ilustrasi tiket sesi' : variant === 'schedule' ? 'Ilustrasi jadwal peminjaman laboratorium' : 'Ilustrasi komputer lab dan lembar jadwal'}
      >
        <div aria-hidden="true" ref={holder} />
      </div>
  )
}
