'use client'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { requestJson, useRemote } from '@/lib/client-data'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Icon } from './ui/icon'
import { Banner } from './ui/feedback'
import { AdminDataLoading } from './admin-data-loading'

function SettingsForm({ initialNumber }: { initialNumber: string }) {
  const [number, setNumber] = useState(initialNumber)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const result = await requestJson<{ whatsappNumber: string }>('/api/admin/notification-settings', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ whatsappNumber: number }),
      })
      setNumber(result.whatsappNumber)
      toast.success('Nomor WhatsApp disimpan', { className: 'admin-toast' })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }
  return <form className="paper form-stack" onSubmit={save}>
    <p>Peminjam dapat mengirim pesan melalui WhatsApp setelah pengajuan tersimpan. Nomor ini akan terlihat oleh peminjam.</p>
    <label>Nomor WhatsApp penerima
      <Input type="tel" value={number} onChange={(event) => setNumber(event.target.value)} placeholder="Contoh: 081234567890" maxLength={30} />
      <small>Kosongkan untuk menyembunyikan tombol WhatsApp.</small>
    </label>
    {error && <Banner>{error}</Banner>}
    <Button type="submit" disabled={saving}><Icon name="check" size={17} /> {saving ? 'Menyimpan…' : 'Simpan nomor'}</Button>
  </form>
}

export function NotificationSettings() {
  const settings = useRemote<{ whatsappNumber: string }>('/api/admin/notification-settings')
  return <section className="desk-section" aria-labelledby="admin-whatsapp-heading" data-aos="admin-reveal">
    <div className="section-head"><h2 id="admin-whatsapp-heading">WhatsApp penerima</h2></div>
    {settings.error ? <Banner retry={settings.retry}>{settings.error}</Banner> : settings.loading || !settings.data
      ? <AdminDataLoading variant="settings" label="Memuat pengaturan…" />
      : <SettingsForm initialNumber={settings.data.whatsappNumber} />}
  </section>
}
