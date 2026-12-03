import { NextResponse, type NextRequest } from 'next/server'
import { acceptsOrigin } from './lib/request-origin'
import { contentSecurityPolicy } from './lib/content-security-policy'

export function proxy(request: NextRequest) {
  const readMethod = ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
  const publicSubmission = request.method === 'POST' && request.nextUrl.pathname === '/api/bookings'
  if (request.nextUrl.pathname.startsWith('/api/') && !acceptsOrigin(request, !readMethod && !publicSubmission))
    return NextResponse.json({ error: 'Origin permintaan tidak diizinkan.' }, { status: 403 })

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === 'development')
  const headers = new Headers(request.headers)
  headers.set('Content-Security-Policy', policy)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set('Content-Security-Policy', policy)
  return response
}

export const config = { matcher: '/((?!_next/static|_next/image|favicon.ico).*)' }
