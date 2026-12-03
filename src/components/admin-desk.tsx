'use client'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { type AdminBooking, type BookingStatus, type GalleryItem, borrowerLabels, statusText } from '@/lib/booking'
import { useRemote, requestJson } from '@/lib/client-data'
import { getLabTimeSlotLabel } from '@/lib/lab-time-slots'
import { NotificationSettings } from './notification-settings'
import { Workstation } from './workstation'
import { AdminOverview } from './admin/admin-overview'
import { AdminQueue } from './admin/admin-queue'
import { AdminGallery } from './admin/admin-gallery'
import { AdminDialog } from './admin/admin-dialog'
import { AdminAccounts } from './admin/admin-accounts'
import { useAdminMotion } from './admin/use-admin-motion'
import type { Selection, StatusFilter } from './admin/types'

export function AdminDesk() {
  const bookings = useRemote<AdminBooking[]>('/api/bookings')
  const gallery = useRemote<GalleryItem[]>('/api/admin/gallery')
  const [query, setQuery] = useState('')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [hasOpenedModal, setHasOpenedModal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const modalTriggerRef = useRef<HTMLElement | null>(null)
  const deskRef = useAdminMotion(bookings, gallery, statusFilter)
  const rows = bookings.data?.filter((row) =>
    (statusFilter === 'all' || row.status === statusFilter) && [row.fullName, borrowerLabels[row.borrowerType], row.studentId, row.prodi, row.purpose,
      ...row.timeSlots, ...row.timeSlots.map(getLabTimeSlotLabel), statusText[row.status]]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  function select(value: Selection | null) {
    if (value) {
      if (!selection) modalTriggerRef.current = document.activeElement as HTMLElement
      setHasOpenedModal(true)
    }
    setSelection(value)
    setError('')
  }

  async function update(status?: BookingStatus) {
    if (!selection || busy) return
    setBusy(true)
    setError('')
    try {
      if (selection.type === 'deletePhoto') {
        await requestJson('/api/admin/gallery/' + selection.item.id, { method: 'DELETE' })
        gallery.retry()
        toast.success('Foto galeri dihapus', { className: 'admin-toast' })
      } else {
        const id = selection.booking.id
        await requestJson(
          '/api/bookings/' + id,
          status
            ? {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
              }
            : { method: 'DELETE' },
        )
        bookings.retry()
        toast.success(status ? 'Status pengajuan diperbarui' : 'Pengajuan dihapus', { className: 'admin-toast' })
      }
      select(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="wrap page admin-desk" ref={deskRef}>
      <header className="admin-intro">
        <div className="admin-intro-copy">
          <div className="admin-live"><span /> LAB SISFOR · ADMIN</div>
          <h1>Meja admin<span>.</span></h1>
          <p>Kelola pengajuan dan galeri laboratorium dalam satu tempat.</p>
        </div>
        <div className="admin-intro-mark" aria-hidden="true"><Workstation variant="admin-desk-art" /></div>
      </header>
      <AdminOverview bookings={bookings} statusFilter={statusFilter} onFilterChange={setStatusFilter} />
      <AdminQueue bookings={bookings} rows={rows} query={query} setQuery={setQuery} statusFilter={statusFilter} select={select} />
      <NotificationSettings />
      <AdminAccounts />
      <AdminGallery gallery={gallery} select={select} />
      {hasOpenedModal && <AdminDialog selection={selection} select={select} busy={busy} error={error} update={update} modalTriggerRef={modalTriggerRef} />}
    </div>
  )
}
