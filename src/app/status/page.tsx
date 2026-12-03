import type { Metadata } from 'next'
import { StatusLookup } from '@/components/status-lookup'

const title = 'Cek Status Peminjaman Laboratorium Sistem Informasi UISI | Lab SISFOR'
const description = 'Cek status pengajuan peminjaman Lab Sistem Informasi UISI menggunakan ID pada bukti pengajuan. Lihat status, tanggal, dan sesi peminjaman.'

type StatusProps = { searchParams: Promise<{ id?: string }> }

export async function generateMetadata({ searchParams }: StatusProps): Promise<Metadata> {
  const query = await searchParams
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', locale: 'id_ID' },
    ...(query.id !== undefined ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function Status({ searchParams }: StatusProps) {
  const query = await searchParams
  const id = typeof query.id === 'string' ? query.id.trim() : ''
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    inLanguage: 'id',
    about: { '@type': 'Thing', name: 'Status peminjaman Laboratorium Sistem Informasi UISI' },
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <StatusLookup key={id} initialId={id} />
    </>
  )
}
