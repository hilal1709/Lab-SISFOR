import { monitorRoute } from '@/lib/monitoring'
import { logError } from '@/lib/error-log'
import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { validRecordId } from '@/lib/booking-input'
import { pruneGalleryUploads } from '@/lib/gallery'
import { prisma } from '@/lib/prisma'

async function handleDELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const { id } = await params
    if (!validRecordId(id)) return NextResponse.json({ error: 'Foto tidak ditemukan.' }, { status: 404 })
    const deleted = await prisma.$transaction(async (tx) => {
      const { count } = await tx.labGallery.deleteMany({ where: { id } })
      if (count) await audit(tx, { ...admin, action: 'gallery.delete', resourceId: id })
      return count > 0
    })
    if (!deleted) return NextResponse.json({ error: 'Foto tidak ditemukan.' }, { status: 404 })
    await pruneGalleryUploads()
    return NextResponse.json({ ok: true })
  } catch (error) {
    logError('gallery.delete', error)
    return NextResponse.json({ error: 'Gagal menghapus item galeri' }, { status: 503 })
  }
}

export const DELETE = monitorRoute('admin.gallery.[id].delete', handleDELETE)
