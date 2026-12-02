import Link from 'next/link'
import { homeQuestions } from './content'

export function HomeFaq() {
  return (
    <section className="home-faq" aria-labelledby="faq-heading">
      <div className="home-faq-intro">
        <span className="home-faq-label">PANDUAN PEMINJAMAN</span>
        <h2 id="faq-heading">Pertanyaan yang sering diajukan.</h2>
        <p>Informasi singkat untuk membantu Anda merencanakan kegiatan di lab.</p>
      </div>
      <div className="home-faq-answers">
        {homeQuestions.map(({ question, answer }) => (
          <div className="home-faq-item" key={question}>
            <h3>{question}</h3>
            <p>{answer}</p>
          </div>
        ))}
        <nav className="home-faq-links" aria-label="Tautan peminjaman">
          <Link href="/schedule">Lihat jadwal</Link>
          <Link href="/status">Cek status pengajuan</Link>
        </nav>
      </div>
    </section>
  )
}
