import { monitorRoute } from '@/lib/monitoring'
import { logError } from '@/lib/error-log'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function handleDELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(request)
    if (actor instanceof Response) return actor
    const { id } = await context.params
    const deleted = await prisma.$transaction(async (tx) => {
      const result = await tx.adminAccount.deleteMany({ where: { id } })
      if (result.count) await audit(tx, { ...actor, action: 'admin.delete', resourceId: id })
      return result.count
    })
    if (!deleted) return Response.json({ error: 'Akun tidak ditemukan.' }, { status: 404 })
    return Response.json({ deleted: true })
  } catch (error) { logError('admin.accounts.delete', error); return Response.json({ error: 'Akun belum bisa dihapus.' }, { status: 503 }) }
}

export const DELETE = monitorRoute('admin.accounts.[id].delete', handleDELETE)
