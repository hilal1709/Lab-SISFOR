'use client'
import Link from 'next/link'
import Script from 'next/script'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { BOOKING_ATTACHMENT_LIMIT, type BorrowerType, type Receipt } from '@/lib/booking'
import { LAB_TIME_SLOT_OPTIONS } from '@/lib/lab-time-slots'
import { useRemote, requestJson } from '@/lib/client-data'
import { Icon } from './ui/icon'
import { Button } from './ui/button'
import { Banner } from './ui/feedback'
import { BookingReceipt, pulse } from './receipt'
import { Workstation } from './workstation'
import { BookingGuide } from './booking/booking-guide'
import { BorrowerFields, SessionFields, AttachmentFields } from './booking/booking-fields'
import { BookingSummary } from './booking/booking-summary'
import { useBookingMotion } from './booking/use-booking-motion'

type TurnstileWindow = Window & { turnstile?: {
  render: (element: HTMLElement, options: { sitekey: string; action: string; size: 'compact' }) => string
  reset: (widgetId: string) => void
} }

export function BookingForm({
  initialDate,
  initialTime,
  today,
  turnstileSiteKey,
  verificationAvailable,
}: {
  initialDate: string
  initialTime: string
  today: string
  turnstileSiteKey: string
  verificationAvailable: boolean
}) {
  const [date, setDate] = useState(initialDate)
  const [times, setTimes] = useState(initialTime ? [initialTime] : [])
  const [borrowerType, setBorrowerType] = useState<BorrowerType | ''>('')
  const [booking, setBooking] = useState<Receipt>()
  const [borrowerName, setBorrowerName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadVerification, setLoadVerification] = useState(false)
  const selectionChanged = useRef(false)
  const page = useRef<HTMLDivElement>(null)
  const summary = useRef<HTMLDivElement>(null)
  const turnstileElement = useRef<HTMLDivElement>(null)
  const turnstileWidget = useRef<string | null>(null)
  const slots = useRemote<{ timeSlot: string }[]>(
    date && !booking ? '/api/bookings?date=' + date : null,
  )
  useBookingMotion(page, summary, selectionChanged, times, !!booking)
  function goToStep(index: number) {
    const section = page.current?.querySelectorAll('form fieldset')[index]
    section?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' })
  }
  useEffect(() => {
    const element = turnstileElement.current
    if (!element || loadVerification || booking) return
    if (typeof IntersectionObserver === 'undefined') {
      const timer = window.setTimeout(() => setLoadVerification(true), 0)
      return () => window.clearTimeout(timer)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setLoadVerification(true)
        observer.disconnect()
      }
    }, { rootMargin: '300px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [loadVerification, booking, verificationAvailable, turnstileSiteKey])
  const occupied = new Set(slots.data?.map((row) => row.timeSlot))
  const selected = LAB_TIME_SLOT_OPTIONS.filter((slot) => times.includes(slot.value))
  const conflicting = selected.filter((slot) => occupied.has(slot.value))
  function changeDate(nextDate: string) {
    if (nextDate === date) return
    setDate(nextDate)
    selectionChanged.current = true
    setTimes([])
    setError('')
  }

  function changeTime(value: string, checked: boolean, element: HTMLElement | null) {
    selectionChanged.current = true
    setTimes((current) => checked ? [...current, value] : current.filter((slot) => slot !== value))
    setError('')
    void pulse(element)
    void pulse(summary.current)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !verificationAvailable || slots.loading || slots.error || conflicting.length) return
    if (!selected.length) {
      setError('Pilih minimal satu sesi yang tersedia.')
      return
    }
    const data = new FormData(event.currentTarget)
    for (const [field, label] of [['ktm', 'Foto KTM'], ['korin', 'Surat Korin']]) {
      const file = data.get(field)
      if (file instanceof File && file.size > BOOKING_ATTACHMENT_LIMIT) {
        setError(`Ukuran ${label} maksimal 2 MB.`)
        return
      }
    }
    setBusy(true)
    setError('')
    try {
      const receipt = await requestJson<Receipt>('/api/bookings', { method: 'POST', body: data })
      setBorrowerName(String(data.get('fullName') || ''))
      setBooking(receipt)
      toast.success('Pengajuan terkirim', { className: 'booking-toast' })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch (err) {
      setError((err as Error).message)
      if (turnstileWidget.current) (window as TurnstileWindow).turnstile?.reset(turnstileWidget.current)
      slots.retry()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div ref={page} className="wrap page booking-page">
      <div className="booking-intro">
        <div className="booking-intro-copy">
          <h1>Peminjaman lab,<br /><span>untuk ide berikutnya.</span></h1>
          <p>Pinjam Lab Sistem Informasi untuk kegiatanmu. Pilih sesi, lengkapi data, dan kirim pengajuan dalam satu tempat.</p>
        </div>
        <div className="booking-intro-action">
          <div className="booking-intro-art" aria-hidden="true"><Workstation variant="booking-form" /></div>
          <span>LAB SISFOR / UISI</span>
          <Link className="booking-schedule-link" href="/schedule">
            Lihat jadwal <Icon name="arrow" />
          </Link>
        </div>
      </div>
      {booking ? (
        <>
          <BookingReceipt booking={booking} submitted borrowerName={borrowerName} />
          <Link className="text-action after-link" href="/schedule">
            Pilih sesi lain <Icon name="arrow" />
          </Link>
        </>
      ) : (
        <>
          <BookingGuide onGo={goToStep} />
          <div className="form-layout">
            <form className="paper form-stack" onSubmit={submit}>
              <BorrowerFields busy={busy} borrowerType={borrowerType} onBorrowerTypeChange={setBorrowerType} />
              <SessionFields
                busy={busy} date={date} today={today} times={times} occupied={occupied}
                loading={slots.loading} error={slots.error}
                onDateChange={changeDate}
                onTimeChange={changeTime}
              />
              <AttachmentFields busy={busy} borrowerType={borrowerType} />
              {verificationAvailable && turnstileSiteKey && (
                <>
                  <div ref={turnstileElement} className="booking-verification" />
                  {loadVerification && <Script nonce={document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce} src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => {
                    const turnstile = (window as TurnstileWindow).turnstile
                    if (turnstile && turnstileElement.current && !turnstileWidget.current)
                      turnstileWidget.current = turnstile.render(turnstileElement.current, { sitekey: turnstileSiteKey, action: 'booking', size: 'compact' })
                  }} />}
                </>
              )}
              {error && conflicting.length === 0 && <Banner>{error}</Banner>}
              {!verificationAvailable && <Banner>Verifikasi keamanan belum tersedia. Hubungi pengelola laboratorium.</Banner>}
              {slots.error && (
                <Banner retry={slots.retry}>Ketersediaan sesi belum bisa dimuat.</Banner>
              )}
              {conflicting.length > 0 && (
                <Banner>Batalkan pilihan sesi yang sudah terisi untuk melanjutkan.</Banner>
              )}
              <div className="booking-submit-status" role="status" aria-live="polite">{busy && 'Sedang mengirim pengajuan. Mohon tunggu.'}</div>
              <Button
                type="submit"
                disabled={busy || !verificationAvailable || slots.loading || !!slots.error || conflicting.length > 0}
              >
                {busy ? <span className="booking-spinner" aria-hidden="true" /> : <Icon name="send" />}
                {busy ? 'Mengirim pengajuan…' : 'Kirim pengajuan'}
              </Button>
            </form>
            <BookingSummary date={date} times={times} selected={selected} summaryRef={summary} />
          </div>
        </>
      )}
    </div>
  )
}
