import dynamic from 'next/dynamic'
import type { RefObject } from 'react'
import type { Receipt } from '@/lib/booking'
import { Banner } from '../ui/feedback'

const BookingReceipt = dynamic(() => import('../receipt').then((module) => module.BookingReceipt))

export function StatusResult({ loading, error, data, retry, resultRef }: {
  loading: boolean
  error?: string
  data?: Receipt
  retry: () => void
  resultRef: RefObject<HTMLDivElement | null>
}) {
  return (
    <>
      <div role="status" aria-live="polite" aria-atomic="true">
        {loading && (
          <div className="status-loading">
            <div className="status-loading-visual" aria-hidden="true">
              <span className="status-loading-document"><i /><i /><i /></span>
              <span className="status-loading-scan" />
            </div>
            <div className="status-loading-copy">
              <strong>Sedang mencari pengajuan<span aria-hidden="true">…</span></strong>
              <p>Mohon tunggu, kami sedang memeriksa ID peminjamanmu.</p>
              <div className="status-loading-track" aria-hidden="true"><span /></div>
            </div>
          </div>
        )}
      </div>
      <div className="status-result" ref={resultRef} aria-live="polite" aria-busy={loading}>
        {error && <Banner retry={retry}><strong>Pencarian belum berhasil</strong><small>{error}</small></Banner>}
        {data && <BookingReceipt key={data.id} booking={data} />}
      </div>
    </>
  )
}
