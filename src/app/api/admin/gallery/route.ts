import { monitorRoute } from '@/lib/monitoring'
import { logError } from '@/lib/error-log'
import { stat } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { galleryDiskPath, galleryFields, galleryUploadPrefix, validGalleryUrl } from '@/lib/gallery'
import { prisma } from '@/lib/prisma'
import { bodyErrorResponse, readJson } from '@/lib/request-body'

const galleryInput = z.strictObject({
  title: z.string().trim().min(1).max(120),
  imageUrl: z.string().trim().max(2048).refine(validGalleryUrl),
  description: z.string().trim().max(1000).nullish(),
})

async function handleGET(request: Request) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const items = await prisma.labGallery.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: galleryFields,
    })
    return NextResponse.json(items)
  } catch (error) {
    logError('gallery.admin.list', error)
    return NextResponse.json({ error: 'Gagal mengambil galeri' }, { status: 503 })
  }
}

async function handlePOST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const parsed = galleryInput.safeParse(await readJson(request))
    if (!parsed.success) {
      return NextResponse.json({ error: 'Judul dan URL gambar wajib diisi' }, { status: 400 })
    }
    const { title, imageUrl, description } = parsed.data
    const filename = imageUrl.startsWith(galleryUploadPrefix) ? imageUrl.slice(galleryUploadPrefix.length) : null
    const item = await prisma.$transaction(async (tx) => {
      const upload = filename ? await tx.galleryUpload.findUnique({
        where: { filename },
        select: { filename: true },
      }) : null
      if (filename && !upload && !await stat(galleryDiskPath(filename)).then((file) => file.isFile(), (error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return false; throw error }))
        return null
      const created = await tx.labGallery.create({
        data: { title, imageUrl, description: description || null, uploadFilename: upload?.filename },
        select: galleryFields,
      })
      await audit(tx, { ...admin, action: 'gallery.create', resourceId: created.id })
      return created
    })

    if (!item) return NextResponse.json({ error: 'File foto tidak ditemukan. Unggah fotonya kembali.' }, { status: 400 })
    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return invalid
    logError('gallery.create', error)
    return NextResponse.json({ error: 'Gagal membuat item galeri' }, { status: 503 })
  }
}

export const GET = monitorRoute('admin.gallery.get', handleGET)

export const POST = monitorRoute('admin.gallery.post', handlePOST)
