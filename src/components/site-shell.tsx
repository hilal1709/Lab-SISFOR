'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Icon } from './ui/icon'
import { Button } from './ui/button'

const links = [
  ['/', 'Beranda'],
  ['/schedule', 'Jadwal'],
  ['/booking', 'Peminjaman'],
  ['/status', 'Cek status'],
] as const

export function Header() {
  const path = usePathname()
  const [logoutError, setLogoutError] = useState('')
  const prefetch = path === '/admin' || path === '/admin/login' ? false : undefined
  return (
    <header className="masthead">
      <div className="mast-inner">
        <Link href="/" prefetch={prefetch} className="brand" aria-label="Lab SISFOR UISI, beranda">
          <Image src="/Sitem Informasi (2) (2).png" width={40} height={40} alt="" priority />
          <span>
            Lab SISFOR<small>Sistem Informasi UISI</small>
          </span>
        </Link>
        <nav aria-label="Navigasi utama">
          {links.map(([url, label]) => (
            <Link key={url} href={url} prefetch={prefetch} aria-current={path === url ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        {path === '/admin' ? (
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              setLogoutError('')
              try {
                const { getCsrfToken } = await import('next-auth/react')
                const csrfToken = await getCsrfToken()
                if (!csrfToken) throw new Error('Missing CSRF token')
                const response = await fetch('/api/auth/signout', {
                  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(30_000),
                  body: new URLSearchParams({ csrfToken, callbackUrl: '/admin/login', json: 'true' }),
                })
                if (!response.ok) throw new Error('Sign out failed')
                window.location.assign('/admin/login')
              } catch { setLogoutError('Gagal keluar. Coba lagi.') }
            }}
          >
            <Icon name="exit" size={18} />
            Keluar
          </Button>
        ) : (
          <Link className="btn btn-paper btn-sm" href="/admin/login" prefetch={prefetch}>
            <Icon name="lock" size={18} />
            Admin
          </Link>
        )}
        {logoutError && <span role="alert">{logoutError}</span>}
      </div>
    </header>
  )
}
export function Footer() {
  const path = usePathname()
  const prefetch = path === '/admin' || path === '/admin/login' ? false : undefined
  return (
    <footer className="foot">
      <div className="wrap">
        <strong>Lab SISFOR</strong>
        <span>Program Studi Sistem Informasi · Universitas Internasional Semen Indonesia</span>
        <Link href="/status" prefetch={prefetch}>
          Cek status <Icon name="arrow" size={17} />
        </Link>
      </div>
    </footer>
  )
}
