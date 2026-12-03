import { monitorRoute } from '@/lib/monitoring'
import { logError } from '@/lib/error-log'
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { GALLERY_UPLOAD_LIMIT, galleryUploadPrefix, pruneGalleryUploads, verifiedImageType } from '@/lib/gallery'
import { prisma } from '@/lib/prisma'
import { bodyErrorResponse, JSON_LIMIT, readForm } from '@/lib/request-body'

async function handlePOST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const form = await readForm(request, GALLERY_UPLOAD_LIMIT + JSON_LIMIT)
    const entries = Array.from(form.entries())
    const [key, file] = entries[0] ?? []
    if (entries.length !== 1 || key !== 'file' || !(file instanceof File) || !file.size) {
      return NextResponse.json({ error: 'File wajib diunggah' }, { status: 400 })
    }
    if (file.size > GALLERY_UPLOAD_LIMIT)
      return NextResponse.json({ error: 'Ukuran foto maksimal 2 MB.' }, { status: 413 })

    const extension = file.name.match(/\.[a-z]{2,4}$/i)?.[0].toLowerCase() ?? ''
    const filename = `${Date.now()}-${randomUUID()}${extension}`
    const content = Buffer.from(await file.arrayBuffer())
    const contentType = verifiedImageType(filename, content)
    if (!contentType) return NextResponse.json({ error: 'Isi file harus berupa foto JPG, PNG, atau WebP.' }, { status: 400 })

    await prisma.$transaction(async (tx) => {
      await tx.galleryUpload.create({ data: { filename, content, contentType }, select: { filename: true } })
      await audit(tx, { ...admin, action: 'gallery.upload', resourceId: filename })
    })
    await pruneGalleryUploads()
    return NextResponse.json({ url: galleryUploadPrefix + filename }, { status: 201 })
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return invalid
    logError('gallery.upload', error)
    return NextResponse.json({ error: 'Gagal mengunggah gambar' }, { status: 503 })
  }
}

export const POST = monitorRoute('admin.gallery.upload.post', handlePOST)
