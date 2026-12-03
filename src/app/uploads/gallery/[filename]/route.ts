import { readFile } from 'node:fs/promises'
import { NextResponse } from 'next/server'
import { galleryDiskPath, galleryFileType } from '@/lib/gallery'
import { prisma } from '@/lib/prisma'

// next start indexes public/ at startup. Serve uploads created after that snapshot.
export const dynamic = 'force-dynamic'
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  const type = galleryFileType(filename)
  if (!type) return new NextResponse(null, { status: 404 })

  try {
    const upload = await prisma.galleryUpload.findUnique({
      where: { filename, entries: { some: {} } },
      select: { content: true, contentType: true },
    })
    if (upload && upload.contentType !== type) return new NextResponse(null, { status: 404 })
    const bytes = upload?.content ?? await readFile(galleryDiskPath(filename))
    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type': type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=300',
      },
    })
  } catch (error) {
    return new NextResponse(null, { status: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 404 : 500 })
  }
}
