import { monitorRoute } from '@/lib/monitoring'
import { logError } from '@/lib/error-log'
import { NextResponse } from 'next/server'
import { galleryFields } from '@/lib/gallery'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

async function handleGET(request: Request) {
  try {
    const denied = await rateLimit(request, 'public')
    if (denied) return denied
    const items = await prisma.labGallery.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      select: galleryFields,
    })
    return NextResponse.json(items)
  } catch (error) {
    logError('gallery.list', error)
    return NextResponse.json({ error: 'Galeri belum bisa dimuat.' }, { status: 503 })
  }
}

export const GET = monitorRoute('gallery.get', handleGET)
