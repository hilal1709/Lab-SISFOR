import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { getServerSession, type NextAuthOptions, type Session } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { audit, auditActor } from './audit'
import { logError } from './error-log'
import { prisma } from './prisma'
import { rateLimit } from './rate-limit'
import { decryptOtp, otpStep, verifyPassword } from './admin-credentials'

const ADMIN_ACTOR = 'sisfor-admin'
const SESSION_MAX_AGE = 8 * 60 * 60
const SESSION_IDLE_MINUTES = 30
export const sessionCookieName = process.env.NODE_ENV === 'production' ? '__Host-next-auth.session-token' : 'next-auth.session-token'

function matches(input: string | undefined, configured: string | undefined, limit: number) {
  if (typeof input !== 'string' || !input.trim() || input.length > limit || !configured?.trim()) return false
  const digest = (value: string) => createHash('sha256').update(value.trim()).digest()
  return timingSafeEqual(digest(input), digest(configured))
}

export function authConfigured() {
  const secret = authOptions.secret?.trim()
  return Boolean(secret && Buffer.byteLength(secret) >= 32
    && process.env.ADMIN_ID?.trim() && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(process.env.ADMIN_KEY_HASH ?? '')
    && /^[A-Z2-7]{32}$/.test(process.env.ADMIN_TOTP_SECRET ?? ''))
}

function bootstrapVersion() {
  return createHash('sha256').update(process.env.ADMIN_TOTP_SECRET ?? '').update('\0').update(process.env.ADMIN_ID ?? '').update('\0').update(process.env.ADMIN_KEY_HASH ?? '').digest('hex')
}

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  useSecureCookies: process.env.NODE_ENV === 'production' ? true : undefined,
  cookies: { sessionToken: { name: sessionCookieName, options: { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production' } } },
  session: { strategy: 'jwt', maxAge: SESSION_MAX_AGE },
  pages: { signIn: '/admin/login' },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = 'admin'
        token.mfa = true
        token.authVersion = user.name
        const expiresAt = Date.now() + SESSION_MAX_AGE * 1000
        token.authExpiresAt = expiresAt
        token.sessionId = randomBytes(32).toString('hex')
        await prisma.$executeRaw`DELETE FROM "AdminSession" WHERE "expiresAt" < NOW()`
        await prisma.$executeRaw`INSERT INTO "AdminSession" ("id", "expiresAt") VALUES (${token.sessionId}, ${new Date(expiresAt)})`
      }
      return token
    },
    session({ session, token }) {
      session.user = { ...session.user, id: token.sub, role: token.role === 'admin' ? 'admin' : undefined,
        mfa: token.mfa === true, authVersion: typeof token.authVersion === 'string' ? token.authVersion : undefined,
        authExpiresAt: typeof token.authExpiresAt === 'number' ? token.authExpiresAt : undefined,
        sessionId: typeof token.sessionId === 'string' ? token.sessionId : undefined }
      return session
    },
  },
  providers: [
    Credentials({
      credentials: {
        id: { label: 'ID admin', type: 'text' },
        key: { label: 'Kata sandi', type: 'password' },
        otp: { label: 'Kode authenticator', type: 'text' },
      },
      async authorize(credentials) {
        const id = credentials?.id?.trim() ?? ''
        const password = credentials?.key ?? ''
        const token = credentials?.otp ?? ''
        const isBootstrap = matches(id, process.env.ADMIN_ID, 128)
        let actor = ''
        let version = ''
        try {
          if (isBootstrap && await verifyPassword(password, process.env.ADMIN_KEY_HASH ?? '')) {
            const step = otpStep(process.env.ADMIN_TOTP_SECRET ?? '', token)
            if (step !== null) {
              const consumed = await prisma.$executeRaw`
                INSERT INTO "AdminOtpUse" ("id", "lastStep") VALUES (${ADMIN_ACTOR}, ${step})
                ON CONFLICT ("id") DO UPDATE SET "lastStep" = EXCLUDED."lastStep"
                WHERE "AdminOtpUse"."lastStep" < EXCLUDED."lastStep"`
              if (consumed === 1) { actor = ADMIN_ACTOR; version = bootstrapVersion() }
            }
          } else if (!isBootstrap && id.length <= 128 && password.length <= 256) {
            const user = await prisma.adminAccount.findUnique({ where: { username: id.toLowerCase() } })
            if (user && await verifyPassword(password, user.passwordHash)) {
              const step = otpStep(decryptOtp(user.otpSecret), token)
              if (step !== null) {
                const consumed = await prisma.adminAccount.updateMany({
                  where: { id: user.id, version: user.version, otpLastStep: { lt: step } },
                  data: { otpLastStep: step },
                })
                if (consumed.count === 1) { actor = user.id; version = String(user.version) }
              }
            }
          }
          await audit(prisma, {
            ...auditActor(actor || 'public'),
            action: 'login',
            outcome: actor ? 'success' : 'denied',
          })
        } catch (error) {
          logError('auth.authorize', error)
          throw new Error('AuthUnavailable')
        }
        return actor ? { id: actor, name: version } : null
      },
    }),
  ],
}

async function isAdmin(session: Session | null) {
  const user = session?.user
  if (!user?.id || user.role !== 'admin' || !user.mfa || !user.authVersion
    || !user.authExpiresAt || Date.now() >= user.authExpiresAt || !user.sessionId) return false
  if (user.id === ADMIN_ACTOR) {
    if (user.authVersion !== bootstrapVersion()) return false
  } else {
    const account = await prisma.adminAccount.findUnique({ where: { id: user.id }, select: { version: true } })
    if (!account || user.authVersion !== String(account.version)) return false
  }
  const active = await prisma.$executeRaw`UPDATE "AdminSession" SET "lastActiveAt" = NOW()
    WHERE "id" = ${user.sessionId} AND "expiresAt" > NOW()
    AND "lastActiveAt" > NOW() - (${SESSION_IDLE_MINUTES} * INTERVAL '1 minute')`
  return active === 1
}

export async function adminSession() {
  if (!authConfigured()) return null
  const session = await getServerSession(authOptions)
  try { return await isAdmin(session) ? session : null } catch (error) { logError('auth.session', error); return null }
}

export async function requireAdmin(request: Request) {
  if (!authConfigured()) return Response.json({ error: 'Login admin sementara tidak tersedia.' }, { status: 503 })
  const session = await getServerSession(authOptions)
  if (!session)
    return Response.json({ error: 'Sesi admin berakhir. Silakan masuk kembali.' }, { status: 401 })
  if (!(await isAdmin(session)))
    return Response.json({ error: 'Akses admin ditolak. Silakan masuk kembali.' }, { status: 403 })

  const actor = session.user!.id!
  const limited = await rateLimit(request, 'admin', actor)
  return limited ?? auditActor(actor)
}
