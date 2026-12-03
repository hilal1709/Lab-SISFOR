import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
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
  } catch { return Response.json({ error: 'Akun belum bisa dihapus.' }, { status: 503 }) }
}
