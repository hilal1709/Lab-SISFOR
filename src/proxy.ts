import { NextResponse, type NextRequest } from 'next/server'
import { acceptsOrigin } from './lib/request-origin'

export function proxy(request: NextRequest) {
  const readMethod = ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
  const publicSubmission = request.method === 'POST' && request.nextUrl.pathname === '/api/bookings'
  if (acceptsOrigin(request, !readMethod && !publicSubmission)) return NextResponse.next()

  return NextResponse.json({ error: 'Origin permintaan tidak diizinkan.' }, { status: 403 })
}

export const config = { matcher: '/api/:path*' }
