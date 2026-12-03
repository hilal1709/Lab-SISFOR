export default function LoginLoading() {
  return (
    <div className="wrap login-loading" role="status" aria-live="polite">
      <div className="login-loading-card">
        <div className="login-loading-art" aria-hidden="true">
          <div className="login-loading-illustration" />
          <span className="login-loading-orbit" />
        </div>
        <div className="login-loading-copy">
          <h1>Menyiapkan<br />ruang admin<span>.</span></h1>
          <p>Sebentar, halaman masuk sedang disiapkan.</p>
          <div className="login-loading-track" aria-hidden="true"><span /></div>
        </div>
      </div>
    </div>
  )
}
