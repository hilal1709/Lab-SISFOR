import { monitorRoute } from '@/lib/monitoring'
import NextAuth from 'next-auth'
import { getToken } from 'next-auth/jwt'
import { createHash, timingSafeEqual } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { NextRequest } from 'next/server'
import { authConfigured, authOptions, sessionCookieName } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import { bodyErrorResponse, boundedRequest, JSON_LIMIT, requestMediaType } from '@/lib/request-body'
import { requestOrigin } from '@/lib/request-origin'
import { prisma } from '@/lib/prisma'
import { audit, auditActor } from '@/lib/audit'

const handler = NextAuth(authOptions)
type Context = { params: Promise<{ nextauth: string[] }> }

async function handleGET(request: NextRequest, context: Context) {
  if (!authConfigured()) return Response.json({ error: 'Login admin sementara tidak tersedia.' }, { status: 503 })
  return handler(request, context)
}

function loginError(request: NextRequest, status: number, headers?: HeadersInit) {
  const url = new URL('/admin/login', requestOrigin(request) ?? request.url)
  url.searchParams.set('error', status === 429 ? 'RateLimited' : status === 503 ? 'AuthUnavailable' : 'CredentialsSignin')
  return Response.json({ url: url.href }, { status, headers })
}

async function handlePOST(request: NextRequest, context: Context) {
  if (!authConfigured()) return loginError(request, 503)
  const { nextauth } = await context.params
  if (nextauth[0] === 'callback' && nextauth[1] === 'credentials') {
    const limited = await rateLimit(request, 'login')
    if (limited) return loginError(request, limited.status, limited.headers)
  }
  try {
    const type = requestMediaType(request) === 'application/json' ? 'application/json' : 'application/x-www-form-urlencoded'
    const bounded = await boundedRequest(request, type, JSON_LIMIT)
    if (nextauth.length === 1 && nextauth[0] === 'signout') {
      const body = type === 'application/json' ? await bounded.clone().json() : Object.fromEntries(await bounded.clone().formData())
      const cookieName = process.env.NODE_ENV === 'production' ? '__Host-next-auth.csrf-token' : 'next-auth.csrf-token'
      const [csrf, signature] = (request.cookies.get(cookieName)?.value ?? '').split('|')
      const expected = createHash('sha256').update(`${csrf}${authOptions.secret}`).digest('hex')
      if (!csrf || typeof body.csrfToken !== 'string' || body.csrfToken !== csrf || !signature
        || !/^[a-f0-9]{64}$/.test(signature) || !timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex')))
        return Response.json({ error: 'Permintaan keluar tidak valid.' }, { status: 403 })
      const token = await getToken({ req: request, secret: authOptions.secret, cookieName: sessionCookieName })
      if (typeof token?.sessionId === 'string') {
        const sessionId = token.sessionId
        await prisma.$transaction(async (tx) => {
          const count = await tx.$executeRaw`DELETE FROM "AdminSession" WHERE "id" = ${sessionId}`
          if (count) await audit(tx, { ...auditActor(typeof token.sub === 'string' ? token.sub : 'public'), action: 'logout' })
        })
      }
    }
    return await handler(new NextRequest(bounded), context)
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return loginError(request, invalid.status)
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const sqlState = typeof error.meta?.code === 'string' && /^[0-9A-Z]{5}$/.test(error.meta.code) ? error.meta.code : 'unknown'
      console.error(`Permintaan autentikasi gagal: Prisma ${error.code}, SQLSTATE ${sqlState}.`)
    } else if (error instanceof Prisma.PrismaClientInitializationError) {
      console.error('Permintaan autentikasi gagal: koneksi database tidak tersedia.')
    } else {
      console.error('Permintaan autentikasi gagal: kesalahan internal.')
    }
    return loginError(request, 503)
  }
}

export const GET = monitorRoute('auth.[...nextauth].get', handleGET)

export const POST = monitorRoute('auth.[...nextauth].post', handlePOST)
