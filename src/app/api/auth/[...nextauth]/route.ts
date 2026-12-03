import NextAuth from 'next-auth'
import { NextRequest } from 'next/server'
import { authConfigured, authOptions } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import { bodyErrorResponse, boundedRequest, JSON_LIMIT, requestMediaType } from '@/lib/request-body'
import { requestOrigin } from '@/lib/request-origin'

const handler = NextAuth(authOptions)
type Context = { params: Promise<{ nextauth: string[] }> }

export async function GET(request: NextRequest, context: Context) {
  if (!authConfigured()) return Response.json({ error: 'Login admin sementara tidak tersedia.' }, { status: 503 })
  return handler(request, context)
}

function loginError(request: NextRequest, status: number, headers?: HeadersInit) {
  const url = new URL('/admin/login', requestOrigin(request) ?? request.url)
  url.searchParams.set('error', status === 429 ? 'RateLimited' : status === 503 ? 'AuthUnavailable' : 'CredentialsSignin')
  return Response.json({ url: url.href }, { status, headers })
}

export async function POST(request: NextRequest, context: Context) {
  if (!authConfigured()) return loginError(request, 503)
  const { nextauth } = await context.params
  if (nextauth[0] === 'callback' && nextauth[1] === 'credentials') {
    const limited = await rateLimit(request, 'login')
    if (limited) return loginError(request, limited.status, limited.headers)
  }
  try {
    const type = requestMediaType(request) === 'application/json' ? 'application/json' : 'application/x-www-form-urlencoded'
    const bounded = await boundedRequest(request, type, JSON_LIMIT)
    return await handler(new NextRequest(bounded), context)
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return loginError(request, invalid.status)
    console.error('Permintaan login gagal diproses.')
    return loginError(request, 503)
  }
}
