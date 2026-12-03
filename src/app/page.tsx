import { Hero } from '@/components/hero'
import { ScheduleBoard } from '@/components/schedule-board'
import { Gallery } from '@/components/gallery'
import { todayWib } from '@/lib/lab-date'
import { HomeGuide } from '@/components/home/guide'
import { HomeFaq } from '@/components/home/faq'
import { homeQuestions } from '@/components/home/content'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Peminjaman Laboratorium Sistem Informasi UISI | Lab SISFOR',
  description: 'Lihat jadwal, pilih sesi, dan ajukan peminjaman Laboratorium Sistem Informasi UISI. Pantau status pengajuan menggunakan ID peminjaman.',
}

export const dynamic = 'force-dynamic'
export default function Home() {
  return (
    <>
      <link rel="preload" as="image" href="/art/workstation.svg" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Lab SISFOR UISI',
          alternateName: 'Lab SISFOR',
          url: 'https://lab-sisfor.vercel.app/',
        }).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: homeQuestions.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
          })),
        }).replace(/</g, '\\u003c') }}
      />
      <Hero />
      <div className="wrap home-sections">
        <ScheduleBoard initialDate={todayWib()} compact />
        <HomeGuide />
        <HomeFaq />
        <Gallery />
      </div>
    </>
  )
}
