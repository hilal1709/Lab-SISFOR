import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { validRecordId } from '@/lib/booking-input'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const { id } = await params
    if (!validRecordId(id)) return new NextResponse(null, { status: 404 })
    const kind = request.nextUrl.searchParams.get('kind')
    if (kind !== 'ktm' && kind !== 'korin') return new NextResponse(null, { status: 400 })
    const record = await prisma.booking.findUnique({
      where: { id },
      select: {
        ktmData: kind === 'ktm',
        ktmFilename: kind === 'ktm',
        korinData: kind === 'korin',
        korinFilename: kind === 'korin',
      },
    })
    const data = record?.[kind === 'ktm' ? 'ktmData' : 'korinData']
    const filename = record?.[kind === 'ktm' ? 'ktmFilename' : 'korinFilename'] || kind
    if (!data) return new NextResponse(null, { status: 404 })
    const response = new Response(new Uint8Array(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64')), {
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        'Content-Disposition':
          "attachment; filename*=UTF-8''" + encodeURIComponent(filename).replace(/'/g, '%27'),
      },
    })
    await audit(prisma, { ...admin, action: 'booking.attachment', resourceId: `${id}:${kind}` })
    return response
  } catch {
    return new NextResponse(null, { status: 503 })
  }
}
