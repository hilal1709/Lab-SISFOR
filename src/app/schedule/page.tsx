import { SchedulePage } from '@/components/schedule-page'
import { todayWib } from '@/lib/lab-date'
import type { Metadata } from 'next'

const description = 'Lihat ketersediaan sesi Laboratorium Sistem Informasi UISI, pilih tanggal dan ajukan peminjaman dalam waktu WIB.'

export const metadata: Metadata = {
  title: 'Jadwal Laboratorium Sistem Informasi UISI | Lab SISFOR',
  description,
  openGraph: {
    title: 'Jadwal Laboratorium Sistem Informasi UISI | Lab SISFOR',
    description,
    locale: 'id_ID',
    type: 'website',
  },
}

export const dynamic = 'force-dynamic'
export default function Schedule() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Jadwal Laboratorium Sistem Informasi UISI',
    description,
    inLanguage: 'id',
    about: { '@type': 'Thing', name: 'Peminjaman Laboratorium Sistem Informasi UISI' },
  }
  return (
    <div className="wrap page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SchedulePage initialDate={todayWib()} />
    </div>
  )
}
