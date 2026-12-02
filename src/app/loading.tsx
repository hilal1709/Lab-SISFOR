export default function Loading() {
  return (
    <div className="wrap page-loading" role="status" aria-live="polite">
      <div className="page-loading-art" aria-hidden="true">
        <span /><span /><span />
      </div>
      <h1>Menyiapkan halaman<span aria-hidden="true">.</span></h1>
      <p>Sebentar, konten sedang dimuat.</p>
    </div>
  )
}
