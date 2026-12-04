'use client'
import dynamic from 'next/dynamic'
import type { RefObject } from 'react'
import { type BookingStatus, borrowerLabels } from '@/lib/booking'
import { dateLabel } from '@/lib/lab-date'
import { getLabTimeSlotLabel } from '@/lib/lab-time-slots'
import { Button } from '../ui/button'
import { Icon } from '../ui/icon'
import { Badge, Banner } from '../ui/feedback'
import type { Selection } from './types'

const Modal = dynamic(() => import('../ui/modal').then((module) => module.Modal))

export function AdminDialog({ selection, select, busy, error, update, modalTriggerRef }: { selection: Selection | null; select: (value: Selection | null) => void; busy: boolean; error: string; update: (status?: BookingStatus) => Promise<void>; modalTriggerRef: RefObject<HTMLElement | null> }) {
  const detail = selection?.type === 'detail' ? selection.booking : null
  return (
    <Modal
      open={!!selection}
      returnTo={modalTriggerRef}
      fallbackFocusId="desk-heading"
      className={detail ? 'admin-modal admin-modal-detail' : 'admin-modal admin-modal-confirm'}
      close={() => select(null)}
      busy={busy}
      title={
        detail
          ? 'Detail pengajuan'
          : selection?.type === 'deletePhoto'
            ? 'Hapus foto galeri ini?'
            : 'Hapus pengajuan ini?'
      }
      description={
        detail
          ? `${detail.fullName} · ${borrowerLabels[detail.borrowerType]}`
          : selection?.type === 'deletePhoto'
            ? 'Foto “' + selection.item.title + '” akan dihapus dari galeri.'
            : selection?.type === 'deleteBooking'
              ? 'Pengajuan ' +
                selection.booking.fullName +
                ' beserta lampirannya akan dihapus permanen.'
              : ''
      }
    >
      {detail && (
        <>
          <Badge status={detail.status} />
          <dl className="facts">
            <div>
              <dt>{detail.borrowerType === 'dosen' ? 'NIDN atau NIP' : 'NIM'}</dt>
              <dd>{detail.studentId}</dd>
            </div>
            <div>
              <dt>Program studi</dt>
              <dd>{detail.prodi.replace(/-/g, ' ')}</dd>
            </div>
            <div>
              <dt>Sesi</dt>
              <dd>
                {dateLabel(detail.date)}
                <ul className="session-list">
                  {detail.timeSlots.map((slot) => <li key={slot}>{getLabTimeSlotLabel(slot)} WIB</li>)}
                </ul>
              </dd>
            </div>
            <div>
              <dt>Keperluan</dt>
              <dd>{detail.purpose}</dd>
            </div>
            <div>
              <dt>Lampiran</dt>
              <dd>
                {(['ktm', 'korin'] as const)
                  .filter((kind) => detail[kind === 'ktm' ? 'ktmFilename' : 'korinFilename'])
                  .map((kind) => (
                    <a
                      key={kind}
                      className="attachment"
                      href={'/api/admin/bookings/' + detail.id + '/attachment?kind=' + kind}
                    >
                      <Icon name="download" size={17} />
                      Unduh {kind === 'ktm' ? 'KTM' : 'surat Korin'}
                    </a>
                  ))}
                {!detail.ktmFilename && !detail.korinFilename && 'Tidak ada lampiran.'}
              </dd>
            </div>
          </dl>
        </>
      )}
      {error && <Banner>{error}</Banner>}
      <div className="actions modal-actions">
        <Button variant="outline" disabled={busy} onClick={() => select(null)}>
          <Icon name="close" size={17} /> {detail ? 'Tutup' : 'Batal'}
        </Button>
        {detail ? (
          <>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => select({ type: 'deleteBooking', booking: detail })}
            >
              <Icon name="trash" size={17} /> Hapus
            </Button>
            {detail.status !== 'rejected' && (
              <Button variant="outline" disabled={busy} onClick={() => void update('rejected')}>
                <Icon name="close" size={17} /> Tolak
              </Button>
            )}
            {detail.status !== 'approved' && (
              <Button disabled={busy} onClick={() => void update('approved')}>
                <Icon name="check" size={17} /> Setujui
              </Button>
            )}
          </>
        ) : (
          <Button disabled={busy} onClick={() => void update()}>
            <Icon name="trash" size={17} /> {busy ? 'Menghapus…' : 'Ya, hapus'}
          </Button>
        )}
      </div>
    </Modal>
  )
}
