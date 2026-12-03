'use client'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { requestJson } from '@/lib/client-data'
import { Button } from '../ui/button'
import { Icon } from '../ui/icon'
import { Input } from '../ui/input'
import { Banner } from '../ui/feedback'
import { Workstation } from '../workstation'
import { AdminDataLoading } from '../admin-data-loading'
import type { GalleryRemote, Selection } from './types'

export function AdminGallery({ gallery, select }: { gallery: GalleryRemote; select: (value: Selection | null) => void }) {
  const [galleryError, setGalleryError] = useState('')
  const [saving, setSaving] = useState(false)
  async function addPhoto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget,
      fields = new FormData(form)
    const file = fields.get('file') as File | null
    let imageUrl = String(fields.get('url') || '').trim()
    if (!file?.size && !imageUrl) {
      setGalleryError('Pilih file foto atau isi URL gambar.')
      return
    }
    setSaving(true)
    setGalleryError('')
    try {
      if (file?.size) {
        const upload = new FormData()
        upload.set('file', file)
        imageUrl = (
          await requestJson<{ url: string }>('/api/admin/gallery/upload', {
            method: 'POST',
            body: upload,
          })
        ).url
      }
      await requestJson('/api/admin/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: fields.get('title'),
          imageUrl,
          description: fields.get('description'),
        }),
      })
      form.reset()
      gallery.retry()
      toast.success('Foto ditambahkan ke galeri', { className: 'admin-toast' })
    } catch (err) {
      setGalleryError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <section className="desk-section admin-gallery" aria-labelledby="admin-gallery-heading" data-aos="admin-reveal">
      <div className="section-head">
        <div><h2 id="admin-gallery-heading">Galeri lab</h2><p>Tambahkan dan kelola foto yang ditampilkan di halaman utama.</p></div>
      </div>
      <form className="paper form-stack" onSubmit={addPhoto}>
        <div className="field-grid">
          <label>
            Judul foto
            <Input name="title" required />
          </label>
          <label>
            Keterangan <small>Opsional</small>
            <Input name="description" />
          </label>
          <label>
            Unggah foto <small>JPG, PNG, atau WebP</small>
            <Input name="file" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
          <label>
            Atau gunakan URL gambar
            <Input name="url" placeholder="https://… atau /uploads/…" />
          </label>
        </div>
        {galleryError && <Banner>{galleryError}</Banner>}
        <Button type="submit" disabled={saving}>
          <Icon name="image" /> {saving ? 'Menyimpan foto…' : 'Tambah foto'}
        </Button>
      </form>
      {gallery.error ? (
        <Banner retry={gallery.retry}>{gallery.error}</Banner>
      ) : gallery.loading ? (
        <AdminDataLoading variant="gallery" label="Memuat foto…" />
      ) : gallery.data?.length ? (
        <ul className="photo-list">
          {gallery.data.map((item) => (
            <li key={item.id}>
              <img src={item.imageUrl} alt="" loading="lazy" decoding="async" />
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => select({ type: 'deletePhoto', item })}
              >
                <Icon name="trash" />
                Hapus
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-line admin-empty"><div className="admin-empty-art" aria-hidden="true"><Workstation variant="admin-gallery-art" /></div><p>Belum ada foto lab. Tambahkan foto melalui formulir di atas.</p></div>
      )}
    </section>
  )
}
