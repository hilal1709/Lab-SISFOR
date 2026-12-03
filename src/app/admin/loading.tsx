export default function AdminLoading() {
  return (
    <div className="wrap admin-page-loading" role="status" aria-live="polite">
      <div className="admin-page-loading-card">
        <div className="admin-page-loading-copy">
          <h1>Menyiapkan<br /><span>meja admin.</span></h1>
          <p>Sebentar, ruang kerja sedang dimuat.</p>
          <div className="admin-page-loading-track" aria-hidden="true"><span /></div>
        </div>
        <div className="admin-page-loading-art" aria-hidden="true"><div /></div>
      </div>
    </div>
  )
}
