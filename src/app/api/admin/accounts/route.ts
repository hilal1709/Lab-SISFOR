import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { acceptablePassword, encryptOtp, hashPassword, newOtpSecret, passwordBreached } from '@/lib/admin-credentials'
import { prisma } from '@/lib/prisma'
import { bodyErrorResponse, readJson } from '@/lib/request-body'

const input = z.strictObject({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,64}$/),
  password: z.string().min(15).max(256),
})

export async function GET(request: Request) {
  try {
    const actor = await requireAdmin(request)
    if (actor instanceof Response) return actor
    const accounts = await prisma.adminAccount.findMany({ select: { id: true, username: true, createdAt: true }, orderBy: { createdAt: 'asc' } })
    return Response.json(accounts, { headers: { 'Cache-Control': 'no-store' } })
  } catch { return Response.json({ error: 'Akun belum bisa dimuat.' }, { status: 503 }) }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(request)
    if (actor instanceof Response) return actor
    const parsed = input.safeParse(await readJson(request))
    if (!parsed.success) return Response.json({ error: 'ID harus 3–64 karakter (huruf, angka, titik, garis bawah, atau tanda hubung); kata sandi minimal 15 karakter.' }, { status: 400 })
    if (!acceptablePassword(parsed.data.password)) return Response.json({ error: 'Pilih kata sandi yang tidak kosong atau hanya satu karakter berulang.' }, { status: 400 })
    if (parsed.data.username === process.env.ADMIN_ID?.trim().toLowerCase()) return Response.json({ error: 'ID sudah digunakan.' }, { status: 409 })
    if (await passwordBreached(parsed.data.password)) return Response.json({ error: 'Kata sandi pernah bocor. Pilih kata sandi lain.' }, { status: 400 })
    const secret = newOtpSecret()
    const passwordHash = await hashPassword(parsed.data.password)
    await prisma.$transaction(async (tx) => {
      const user = await tx.adminAccount.create({ data: { username: parsed.data.username, passwordHash, otpSecret: encryptOtp(secret) } })
      await audit(tx, { ...actor, action: 'admin.create', resourceId: user.id })
    })
    return Response.json({ username: parsed.data.username, secret }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return Response.json({ error: 'ID sudah digunakan.' }, { status: 409 })
    return bodyErrorResponse(error) ?? Response.json({ error: 'Akun belum bisa dibuat.' }, { status: 503 })
  }
}
