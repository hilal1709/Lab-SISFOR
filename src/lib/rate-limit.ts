import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { prisma } from './prisma'
import { logError } from './error-log'

const limits = {
  login: { hits: 5, seconds: 15 * 60 },
  booking: { hits: 10, seconds: 10 * 60 },
  status: { hits: 30, seconds: 60 },
  public: { hits: 120, seconds: 60 },
  admin: { hits: 120, seconds: 60 },
}

let lastCleanup = 0

async function pruneBuckets() {
  if (Date.now() - lastCleanup < 60_000) return
  lastCleanup = Date.now()
  await prisma.$executeRaw`
    DELETE FROM "RateLimitBucket"
    WHERE ("scope", "clientKey", "expiresAt") IN (
      SELECT "scope", "clientKey", "expiresAt" FROM "RateLimitBucket"
      WHERE "expiresAt" < (statement_timestamp() AT TIME ZONE 'UTC')
      ORDER BY "expiresAt" LIMIT 100 FOR UPDATE SKIP LOCKED
    )
  `.catch((error: unknown) => logError('rate-limit.cleanup', error))
}

export async function rateLimit(request: Request, scope: keyof typeof limits, actor = '') {
  try {
    const secret = process.env.RATE_LIMIT_SECRET?.trim()
      || (process.env.NODE_ENV === 'development' ? 'local-development' : '')
    if (!secret || (process.env.NODE_ENV === 'production' && Buffer.byteLength(secret) < 32))
      throw new Error('RATE_LIMIT_SECRET is required')

    const forwarded = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for') : null
    const ip = forwarded && isIP(forwarded) ? forwarded : 'unknown'
    const clientKey = createHmac('sha256', secret).update(`${ip}|${actor}`).digest('hex')
    const { hits, seconds } = limits[scope]
    const [result] = await prisma.$queryRaw<{ allowed: boolean; retryAfter: number }[]>`
      WITH bucket AS (
        SELECT to_timestamp((floor(extract(epoch FROM statement_timestamp()) / ${seconds}::int) + 1)
          * ${seconds}::int) AT TIME ZONE 'UTC' AS "expiresAt"
      ), incremented AS (
        INSERT INTO "RateLimitBucket" ("scope", "clientKey", "expiresAt", "hits")
        SELECT ${scope}, ${clientKey}, "expiresAt", 1 FROM bucket
        ON CONFLICT ("scope", "clientKey", "expiresAt") DO UPDATE
          SET "hits" = "RateLimitBucket"."hits" + 1
          WHERE "RateLimitBucket"."hits" < ${hits}::int
        RETURNING 1
      )
      SELECT EXISTS (SELECT 1 FROM incremented) AS allowed,
        GREATEST(1, ceil(extract(epoch FROM "expiresAt" - (statement_timestamp() AT TIME ZONE 'UTC'))))::int
          AS "retryAfter"
      FROM bucket
    `
    if (result.allowed) {
      await pruneBuckets()
      return null
    }
    return Response.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, {
      status: 429,
      headers: { 'Retry-After': String(result.retryAfter) },
    })
  } catch (error) {
    logError('rate-limit.check', error)
    return Response.json({ error: 'Layanan sementara tidak tersedia. Coba lagi sebentar.' }, { status: 503 })
  }
}
