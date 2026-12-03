import { BookingForm } from '@/components/booking-form'
import { todayWib, validDate } from '@/lib/lab-date'
import { resolveLabTimeSlotFromQuery } from '@/lib/lab-time-slots'
import { bookingVerificationAvailable } from '@/lib/booking'
import { homeQuestions } from '@/components/home/content'
import Link from 'next/link'
import type { Metadata } from 'next'

const title = 'Formulir Peminjaman Laboratorium Sistem Informasi UISI | Lab SISFOR'
const description = 'Ajukan peminjaman Lab Sistem Informasi UISI, pilih satu atau beberapa sesi pada tanggal yang sama, dan pantau status dengan ID pengajuan.'

export const metadata: Metadata = { title, description, openGraph: { title, description, type: 'website', locale: 'id_ID' } }
export default async function Booking({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; time?: string }>
}) {
  const query = await searchParams
  const today = todayWib()
  const date =
    typeof query.date === 'string' && validDate(query.date)
      ? query.date
      : today
  const time =
    typeof query.time === 'string' ? resolveLabTimeSlotFromQuery(query.time) : ''
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
  const verificationAvailable = bookingVerificationAvailable(
    process.env.NODE_ENV === 'production', turnstileSiteKey, process.env.TURNSTILE_SECRET_KEY,
  )
  const structuredData = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, inLanguage: 'id' }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <BookingForm key={date + time} initialDate={date} initialTime={time} today={today} turnstileSiteKey={turnstileSiteKey} verificationAvailable={verificationAvailable} />
      <section className="wrap booking-answers" aria-labelledby="booking-answers-heading">
        <div className="booking-answers-intro">
          <h2 id="booking-answers-heading">Panduan peminjaman.</h2>
          <p>Jawaban singkat sebelum mengajukan peminjaman Lab Sistem Informasi UISI.</p>
          <nav aria-label="Informasi peminjaman">
            <Link href="/schedule">Lihat jadwal</Link>
            <Link href="/status">Cek status pengajuan</Link>
          </nav>
        </div>
        <div className="booking-answers-list">
          {homeQuestions.map(({ question, answer }) => (
            <div key={question}>
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
