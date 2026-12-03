import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { normalizeWhatsAppNumber } from '@/lib/whatsapp-number'

export async function GET() {
  const denied = await requireAdmin()
  if (denied) return denied
  try {
    const settings = await prisma.notificationSettings.findUnique({ where: { id: 'default' } })
    return NextResponse.json({ whatsappNumber: settings?.whatsappNumber ?? '' })
  } catch {
    return NextResponse.json({ error: 'Pengaturan notifikasi belum bisa dimuat.' }, { status: 503 })
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  const body = await request.json().catch(() => null)
  if (typeof body?.whatsappNumber !== 'string') return NextResponse.json({ error: 'Nomor WhatsApp tidak valid.' }, { status: 400 })
  const number = body.whatsappNumber.trim() ? normalizeWhatsAppNumber(body.whatsappNumber) : ''
  if (number === null) return NextResponse.json({ error: 'Masukkan nomor WhatsApp yang valid, misalnya 081234567890.' }, { status: 400 })
  try {
    await prisma.notificationSettings.upsert({ where: { id: 'default' }, create: { id: 'default', whatsappNumber: number }, update: { whatsappNumber: number } })
    return NextResponse.json({ whatsappNumber: number })
  } catch {
    return NextResponse.json({ error: 'Nomor WhatsApp belum bisa disimpan.' }, { status: 503 })
  }
}
