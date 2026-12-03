import { PrismaClient } from '@prisma/client'

function databaseUrl() {
  const configured = process.env.DATABASE_URL
  if (!configured) return ''
  try {
    const url = new URL(configured)
    if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') throw new Error()
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (process.env.NODE_ENV === 'production' || !loopback) {
      url.searchParams.set('sslmode', 'require')
      url.searchParams.set('sslaccept', 'strict')
    }
    return url.href
  } catch {
    throw new Error('DATABASE_URL harus berupa URL PostgreSQL yang valid.')
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl(),
      },
    },
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
