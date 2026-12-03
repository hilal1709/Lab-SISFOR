'use client'

import Link from 'next/link'
import { useRef, useState, type FormEvent } from 'react'
import { useRemote } from '@/lib/client-data'
import type { Receipt } from '@/lib/booking'
import { StatusForm } from './status/status-form'
import { StatusAside, StatusGuide } from './status/status-guide'
import { StatusResult } from './status/status-result'
import { useStatusMotion } from './status/use-status-motion'

export function StatusLookup({ initialId }: { initialId: string }) {
  const [input, setInput] = useState(initialId)
  const [id, setId] = useState(initialId)
  const root = useRef<HTMLDivElement>(null)
  const result = useRemote<Receipt>(id ? '/api/bookings/' + encodeURIComponent(id) : null)
  const { resultRef, animateSearchIcon } = useStatusMotion(root, result.data, result.error)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = input.trim()
    if (!next) return
    animateSearchIcon()
    if (next === id) result.retry()
    else setId(next)
  }

  return (
    <div className="status-page" ref={root}>
      <div className="wrap status-wrap">
        <nav className="status-topline status-entrance" aria-label="Jejak navigasi">
          <Link href="/">Beranda</Link><span aria-hidden="true">/</span><strong aria-current="page">Cek status</strong>
          <span className="status-topline-end">LAB SISFOR · UISI</span>
        </nav>
        <div className="status-layout">
          <section className="status-main" aria-labelledby="status-heading">
            <header className="status-intro status-entrance">
              <h1 id="status-heading">Cek status<span> pengajuan.</span></h1>
              <p>Cek status peminjaman Laboratorium Sistem Informasi UISI dengan memasukkan ID pada bukti pengajuan.</p>
            </header>
            <StatusForm
              input={input}
              loading={result.loading}
              onChange={setInput}
              onFocus={animateSearchIcon}
              onSubmit={submit}
            />
            <StatusResult {...result} resultRef={resultRef} />
          </section>
          <StatusAside />
        </div>
        <StatusGuide />
      </div>
    </div>
  )
}
