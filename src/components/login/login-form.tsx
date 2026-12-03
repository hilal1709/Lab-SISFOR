'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Banner } from '@/components/ui/banner'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Workstation } from '@/components/workstation'
import { animateLoginField } from './use-login-motion'

export function LoginForm() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!error || !errorRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = errorRef.current
    let alive = true
    let remove = () => {}
    void import('animejs').then(({ default: anime }) => {
      if (!alive) return
      anime({ targets: target, translateX: [-8, 6, -3, 0], opacity: [0.6, 1], duration: 420, easing: 'easeOutQuad' })
      remove = () => anime.remove(target)
    })
    return () => { alive = false; remove() }
  }, [error])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const { signIn } = await import('next-auth/react')
      const result = await signIn('credentials', {
        id: fields.get('id'),
        key: fields.get('key'),
        otp: fields.get('otp'),
        redirect: false,
        callbackUrl: '/admin',
      })
      if (result?.status === 429) throw new Error('Terlalu banyak percobaan masuk. Coba lagi nanti.')
      if (result?.status === 503 || result?.error === 'AuthUnavailable')
        throw new Error('Login admin sementara tidak tersedia.')
      if (!result?.ok || result.error) throw new Error('ID, kata sandi, atau kode authenticator salah atau sudah digunakan.')
      window.location.assign('/admin')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <section className="login-panel" data-aos="login-reveal" aria-labelledby="login-heading">
      <div className="login-panel-top"><span><span className="login-status-dot" /> AREA ADMIN</span></div>
      <form onSubmit={handleSubmit} className="login-form" aria-busy={busy}>
        <div className="login-heading">
          <div className="login-key-art" aria-hidden="true"><Workstation variant="login-key" /></div>
          <h1 id="login-heading">Halo, admin<span>.</span></h1>
          <p>Masuk untuk mengelola peminjaman dan galeri Lab SISFOR.</p>
        </div>
        <div className="login-fields">
          <label htmlFor="admin-id">
            ID admin
            <Input id="admin-id" name="id" placeholder="Masukkan ID admin" required autoComplete="username" onFocus={(event) => animateLoginField(event.currentTarget)} />
          </label>
          <div>
            <label htmlFor="admin-key">Kata sandi</label>
            <span className="login-password">
              <Input id="admin-key" type={showPassword ? 'text' : 'password'} name="key" placeholder="Masukkan kata sandi" required autoComplete="current-password" onFocus={(event) => animateLoginField(event.currentTarget)} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword}>
                {showPassword ? 'Sembunyikan' : 'Lihat'}
              </button>
            </span>
          </div>
          <label htmlFor="admin-otp">Kode authenticator
            <Input id="admin-otp" name="otp" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6 digit kode" required autoComplete="one-time-code" />
          </label>
        </div>
        {error && <div ref={errorRef}><Banner>{error}</Banner></div>}
        <Button type="submit" disabled={busy} className="login-submit">
          {busy ? 'Sedang masuk…' : 'Masuk ke dashboard'}
          <span className={busy ? 'login-loading-icon' : undefined}><Icon name={busy ? 'refresh' : 'arrow'} size={20} animate /></span>
        </Button>
        <span className="sr-only" role="status">{busy ? 'Sedang memeriksa data masuk.' : ''}</span>
        <p className="login-help">Halaman ini khusus untuk pengelola laboratorium.</p>
      </form>
      <div className="login-panel-footer" data-aos="login-detail">
        <Link href="/" prefetch={false}><Icon name="prev" size={17} animate /> Kembali ke beranda</Link>
        <span>LAB SISFOR © UISI</span>
      </div>
    </section>
  )
}
