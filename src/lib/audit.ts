import { createHash, randomUUID } from 'node:crypto'
import type { Prisma } from '@prisma/client'

type Action = 'login' | 'booking.create' | 'booking.list' | 'booking.update' | 'booking.delete'
  | 'booking.attachment' | 'gallery.upload' | 'gallery.create' | 'gallery.delete' | 'notification.update'

export const auditActor = (actor: 'sisfor-admin' | 'public') => ({ actor, requestId: randomUUID() })

export async function audit(
  db: Pick<Prisma.TransactionClient, 'auditEvent'>,
  event: ReturnType<typeof auditActor> & { action: Action; resourceId?: string; outcome?: 'success' | 'denied' },
) {
  const { resourceId, outcome = 'success', ...fields } = event
  await db.auditEvent.createMany({
    data: {
      ...fields,
      outcome,
      resourceHash: resourceId === undefined ? null : createHash('sha256').update(resourceId).digest('hex'),
    },
  })
}
