export default function BookingLoading() {
  return (
    <div className="wrap booking-loading" role="status" aria-live="polite">
      <div className="booking-loading-card">
        <div className="booking-loading-illustration" aria-hidden="true">
          <div className="booking-loading-paper" />
          <span className="booking-loading-spark booking-loading-spark-one" />
          <span className="booking-loading-spark booking-loading-spark-two" />
        </div>
        <div className="booking-loading-copy">
          <p className="booking-loading-label">LAB SISFOR / PEMINJAMAN</p>
          <h1>Menyiapkan<br /><span>peminjamanmu.</span></h1>
          <p>Sebentar, formulir sedang disiapkan.</p>
          <div className="booking-loading-track" aria-hidden="true"><span /></div>
        </div>
      </div>
    </div>
  )
}
