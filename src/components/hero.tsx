'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Workstation } from './workstation'
import { Icon } from './ui/icon'

export function Hero() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    let alive = true
    let media: ReturnType<(typeof import('gsap'))['default']['matchMedia']> | undefined
    void import('gsap').then(({ gsap }) => {
      if (!alive) return
      media = gsap.matchMedia()
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const section = root.current
        if (!section) return
        const timeline = gsap.timeline({ defaults: { ease: 'expo.out' } })
        timeline.from(section.querySelectorAll('.hero-copy .hero-entry'), {
          y: 18,
          opacity: 0.75,
          stagger: 0.08,
          duration: 0.65,
          clearProps: 'transform,opacity',
        })
        .from(section.querySelector('.lab-print'), {
          x: 24,
          opacity: 0.8,
          duration: 0.7,
          clearProps: 'transform,opacity',
        }, 0.15)
        .from(section.querySelector('.print-art'), {
          clipPath: 'inset(0 0 100% 0)',
          duration: 0.75,
          clearProps: 'clipPath',
        }, 0.25)
      })
    })
    return () => {
      alive = false
      media?.revert()
    }
  }, [])
  return (
    <section className="hero" ref={root}>
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 className="hero-entry">
            Ruang untuk
            <br />
            <em>ide berikutnya.</em>
          </h1>
          <p className="hero-entry">
            Peminjaman Laboratorium Sistem Informasi UISI dimulai di sini. Temukan sesi yang tersedia dan ajukan dengan mudah.
          </p>
          <div className="actions hero-entry">
            <Link className="btn btn-brick" href="/schedule">
              Lihat jadwal <Icon name="arrow" />
            </Link>
            <Link className="text-action" href="/status">
              Cek status <Icon name="next" size={17} />
            </Link>
          </div>
          <div className="hero-note hero-entry">Jadwal laboratorium dalam waktu WIB</div>
        </div>
        <figure className="lab-print hero-entry">
          <div className="print-art">
            <Workstation />
          </div>
          <figcaption>
            <strong>Laboratorium Sistem Informasi</strong>
            <span>UISI · Gresik</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
