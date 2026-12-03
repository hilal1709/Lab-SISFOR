import { Swiper, SwiperSlide } from 'swiper/react'
import { A11y, Keyboard } from 'swiper/modules'
import 'swiper/css'
import { Workstation } from '../workstation'

const steps = [
  { title: 'Siapkan ID', text: 'Temukan ID pada bukti pengajuan peminjaman.' },
  { title: 'Masukkan ID', text: 'Ketik atau tempel ID pada kolom pencarian.' },
  { title: 'Lihat hasil', text: 'Pantau status dan detail sesi pengajuanmu.' },
] as const

export function StatusAside() {
  return (
    <aside className="status-aside status-entrance" aria-label="Panduan cek status">
      <div className="status-aside-top"><span>PANDUAN SINGKAT</span></div>
      <div className="status-art" aria-hidden="true">
        <div className="status-art-illustration"><Workstation variant="status-search" /></div>
      </div>
      <div className="status-aside-copy">
        <h2>Selalu tahu<br />kabar labmu.</h2>
        <p>Satu ID untuk melihat perkembangan pengajuanmu.</p>
      </div>
      <div className="status-aside-bottom"><span>YOUR LAB, YOUR SPACE</span></div>
    </aside>
  )
}

export function StatusGuide() {
  return (
    <section className="status-guide" data-aos="status-reveal" aria-labelledby="status-guide-heading">
      <div className="status-guide-heading">
        <div>
          <h2 id="status-guide-heading">Mudah dalam tiga langkah.</h2>
          <p>Masukkan ID pengajuan untuk melihat status Menunggu, Disetujui, atau Ditolak beserta tanggal dan sesi lab.</p>
        </div>
        <div className="status-guide-side">
          <div className="status-guide-illustration" aria-hidden="true"><Workstation variant="status-progress" /></div>
          <span className="status-guide-hint">GESER UNTUK MELIHAT</span>
        </div>
      </div>
      <Swiper
        modules={[A11y, Keyboard]}
        keyboard={{ enabled: true, onlyInViewport: true }}
        slidesPerView="auto"
        spaceBetween={12}
        grabCursor
        aria-label="Langkah cek status"
      >
        {steps.map((step, index) => (
          <SwiperSlide key={step.title}>
            <article className="status-step" data-aos="status-step-reveal" style={{ animationDelay: `${index * 80}ms` }}>
              <span className="status-step-number">0{index + 1}</span>
              <div><h3>{step.title}</h3><p>{step.text}</p></div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  )
}
