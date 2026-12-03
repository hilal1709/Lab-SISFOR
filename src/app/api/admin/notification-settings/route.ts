import { NextResponse } from 'next/server'
import { z } from 'zod'
import { audit } from '@/lib/audit'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { bodyErrorResponse, readJson } from '@/lib/request-body'
import { normalizeWhatsAppNumber } from '@/lib/whatsapp-number'

const settingsInput = z.strictObject({ whatsappNumber: z.string().trim().max(32) })

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const settings = await prisma.notificationSettings.findUnique({ where: { id: 'default' } })
    return NextResponse.json({ whatsappNumber: settings?.whatsappNumber ?? '' })
  } catch {
    return NextResponse.json({ error: 'Pengaturan notifikasi belum bisa dimuat.' }, { status: 503 })
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const parsed = settingsInput.safeParse(await readJson(request))
    if (!parsed.success) return NextResponse.json({ error: 'Nomor WhatsApp tidak valid.' }, { status: 400 })
    const number = parsed.data.whatsappNumber ? normalizeWhatsAppNumber(parsed.data.whatsappNumber) : ''
    if (number === null) return NextResponse.json({ error: 'Masukkan nomor WhatsApp yang valid, misalnya 081234567890.' }, { status: 400 })
    await prisma.$transaction(async (tx) => {
      await tx.notificationSettings.upsert({
        where: { id: 'default' },
        create: { id: 'default', whatsappNumber: number },
        update: { whatsappNumber: number },
      })
      await audit(tx, { ...admin, action: 'notification.update' })
    })
    return NextResponse.json({ whatsappNumber: number })
  } catch (error) {
    return bodyErrorResponse(error) ?? NextResponse.json({ error: 'Nomor WhatsApp belum bisa disimpan.' }, { status: 503 })
  }
}
