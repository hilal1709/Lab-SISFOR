import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { Workstation } from '@/components/workstation'

const steps = [
  { href: '/schedule', title: 'Pilih sesi', description: 'Temukan waktu yang tersedia.' },
  { href: '/booking', title: 'Ajukan peminjaman', description: 'Isi detail kebutuhan Anda.' },
  { href: '/status', title: 'Pantau pengajuan', description: 'Cek status dengan ID pengajuan.' },
]

export function HomeGuide() {
  return (
    <section className="home-guide" data-home-reveal aria-labelledby="guide-heading">
      <div className="guide-intro">
        <h2 id="guide-heading">Dari rencana jadi kegiatan.</h2>
        <p>Semua yang Anda butuhkan untuk menggunakan lab, dalam satu tempat.</p>
        <figure className="guide-art"><Workstation variant="schedule" /></figure>
      </div>
      <nav className="guide-steps" aria-label="Langkah peminjaman">
        {steps.map(({ href, title, description }) => (
          <Link href={href} key={href}>
            <span><strong>{title}</strong><small>{description}</small></span>
            <Icon name="arrow" size={18} />
          </Link>
        ))}
      </nav>
    </section>
  )
}
