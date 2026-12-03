import { createHash, timingSafeEqual } from 'node:crypto'
import { getServerSession, type NextAuthOptions, type Session } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { audit, auditActor } from './audit'
import { prisma } from './prisma'
import { rateLimit } from './rate-limit'

const ADMIN_ACTOR = 'sisfor-admin'

function matches(input: string | undefined, configured: string | undefined, limit: number) {
  if (typeof input !== 'string' || !input.trim() || input.length > limit || !configured?.trim()) return false
  const digest = (value: string) => createHash('sha256').update(value.trim()).digest()
  return timingSafeEqual(digest(input), digest(configured))
}

export function authConfigured() {
  const secret = authOptions.secret?.trim()
  return Boolean(secret && (process.env.NODE_ENV !== 'production' || Buffer.byteLength(secret) >= 32)
    && process.env.ADMIN_ID?.trim() && process.env.ADMIN_KEY?.trim())
}

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  useSecureCookies: process.env.NODE_ENV === 'production' ? true : undefined,
  session: { strategy: 'jwt', maxAge: 24 * 60 * 60 },
  pages: { signIn: '/admin/login' },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id === ADMIN_ACTOR) token.role = 'admin'
      return token
    },
    session({ session, token }) {
      session.user = { ...session.user, id: token.sub, role: token.role === 'admin' ? 'admin' : undefined }
      return session
    },
  },
  providers: [
    Credentials({
      credentials: {
        id: { label: 'ID admin', type: 'text' },
        key: { label: 'Kata sandi', type: 'password' },
      },
      async authorize(credentials) {
        const idMatches = matches(credentials?.id, process.env.ADMIN_ID, 128)
        const keyMatches = matches(credentials?.key, process.env.ADMIN_KEY, 256)
        const authorized = idMatches && keyMatches
        try {
          await audit(prisma, {
            ...auditActor(authorized ? ADMIN_ACTOR : 'public'),
            action: 'login',
            outcome: authorized ? 'success' : 'denied',
          })
        } catch {
          console.error('Audit login tidak tersedia.')
          throw new Error('AuthUnavailable')
        }
        return authorized ? { id: ADMIN_ACTOR, name: 'Admin SISFOR' } : null
      },
    }),
  ],
}

function isAdmin(session: Session | null) {
  return session?.user?.id === ADMIN_ACTOR && session.user.role === 'admin'
}

export async function adminSession() {
  if (!authConfigured()) return null
  const session = await getServerSession(authOptions)
  return isAdmin(session) ? session : null
}

export async function requireAdmin(request: Request) {
  if (!authConfigured()) return Response.json({ error: 'Login admin sementara tidak tersedia.' }, { status: 503 })
  const session = await getServerSession(authOptions)
  if (!session)
    return Response.json({ error: 'Sesi admin berakhir. Silakan masuk kembali.' }, { status: 401 })
  if (!isAdmin(session))
    return Response.json({ error: 'Akses admin ditolak. Silakan masuk kembali.' }, { status: 403 })

  const limited = await rateLimit(request, 'admin', ADMIN_ACTOR)
  return limited ?? auditActor(ADMIN_ACTOR)
}
