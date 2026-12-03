import { monitorRoute } from '@/lib/monitoring'
import { logError } from '@/lib/error-log'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { acceptablePassword, encryptOtp, hashPassword, newOtpSecret, passwordBreached } from '@/lib/admin-credentials'
import { prisma } from '@/lib/prisma'
import { bodyErrorResponse, readJson } from '@/lib/request-body'
import { z } from 'zod'

async function handlePOST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(request)
    if (actor instanceof Response) return actor
    const { id } = await context.params
    const parsed = z.strictObject({ password: z.string().min(15).max(256) }).safeParse(await readJson(request))
    if (!parsed.success) return Response.json({ error: 'Kata sandi minimal 15 karakter.' }, { status: 400 })
    if (!acceptablePassword(parsed.data.password)) return Response.json({ error: 'Pilih kata sandi yang tidak kosong atau hanya satu karakter berulang.' }, { status: 400 })
    if (await passwordBreached(parsed.data.password)) return Response.json({ error: 'Kata sandi pernah bocor. Pilih kata sandi lain.' }, { status: 400 })
    const secret = newOtpSecret()
    const passwordHash = await hashPassword(parsed.data.password)
    const account = await prisma.$transaction(async (tx) => {
      const result = await tx.adminAccount.updateMany({ where: { id }, data: { passwordHash, otpSecret: encryptOtp(secret), otpLastStep: -1, version: { increment: 1 } } })
      if (result.count === 0) return null
      await audit(tx, { ...actor, action: 'admin.reset', resourceId: id })
      return tx.adminAccount.findUnique({ where: { id }, select: { username: true } })
    })
    if (!account) return Response.json({ error: 'Akun tidak ditemukan.' }, { status: 404 })
    return Response.json({ username: account.username, secret }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return invalid
    logError('admin.accounts.reset', error)
    return Response.json({ error: 'Akun belum bisa dipulihkan.' }, { status: 503 })
  }
}

export const POST = monitorRoute('admin.accounts.[id].reset.post', handlePOST)
