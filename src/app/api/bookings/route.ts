import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import {
  adminFields, BOOKING_ATTACHMENT_LIMIT, BOOKING_TEXT_LIMITS, bookingVerificationAvailable,
  occupiedSlots, receiptFields, validBookingText, withBookingTimeSlots,
} from '@/lib/booking'
import { bookingDay, bookingTransaction, findBookingConflict } from '@/lib/booking-db'
import { parseLabTimeSlots } from '@/lib/lab-time-slots'
import { validDate } from '@/lib/lab-date'
import { prisma } from '@/lib/prisma'
import { sendOpenWANotification } from '@/lib/openwa'

export const dynamic = 'force-dynamic'

const MAX_REQUEST_BYTES = 2 * BOOKING_ATTACHMENT_LIMIT + 64 * 1024

async function boundedBody(request: NextRequest): Promise<Request | null> {
  const length = request.headers.get('content-length')
  if (length && /^\d+$/.test(length) && Number(length) > MAX_REQUEST_BYTES) return null
  const reader = request.body?.getReader()
  if (!reader) return new Request(request.url, { method: 'POST', headers: request.headers })
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_REQUEST_BYTES) {
      void reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  return new Request(request.url, { method: 'POST', headers: request.headers, body: new Uint8Array(Buffer.concat(chunks)) })
}

export async function GET(request: NextRequest) {
  try {
    const day = request.nextUrl.searchParams.get('date')
    if (day !== null) {
      if (!validDate(day))
        return NextResponse.json({ error: 'Tanggal tidak valid.' }, { status: 400 })
      const rows = await prisma.booking.findMany({
        where: {
          date: bookingDay(day),
          status: { not: 'rejected' },
        },
        select: { timeSlot: true, timeSlots: true, fullName: true },
      })
      return NextResponse.json(occupiedSlots(rows))
    }
    const denied = await requireAdmin()
    if (denied) return denied
    const rows = await prisma.booking.findMany({ orderBy: { createdAt: 'desc' }, select: adminFields })
    return NextResponse.json(rows.map(withBookingTimeSlots))
  } catch {
    return NextResponse.json({ error: 'Data peminjaman belum bisa dimuat.' }, { status: 503 })
  }
}

const formats = {
  pdf: { mime: 'application/pdf', signature: '255044462d' },
  doc: { mime: 'application/msword', signature: 'd0cf11e0a1b11ae1' },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    signature: '504b0304',
  },
  jpg: { mime: 'image/jpeg', signature: 'ffd8ff' },
  jpeg: { mime: 'image/jpeg', signature: 'ffd8ff' },
  png: { mime: 'image/png', signature: '89504e470d0a1a0a' },
}

async function attachment(
  file: FormDataEntryValue | null,
  kind: 'ktm' | 'korin',
): Promise<{ error?: string; name?: string; data?: string }> {
  if (!file || (typeof file !== 'string' && !file.name && !file.size)) return {}
  const label = kind === 'ktm' ? 'Foto KTM' : 'Surat Korin'
  const formatError = {
    error: `${label} harus berupa ${kind === 'ktm' ? 'JPG atau PNG' : 'PDF, DOC, atau DOCX'}.`,
  }
  if (typeof file === 'string' || !file.size) return formatError
  if (file.size > BOOKING_ATTACHMENT_LIMIT) return { error: `Ukuran ${label} maksimal 2 MB.` }
  const extension = file.name.match(/\.([a-z]+)$/i)?.[1].toLowerCase() ?? ''
  const allowed = kind === 'ktm' ? ['jpg', 'jpeg', 'png'] : ['pdf', 'doc', 'docx']
  if (!allowed.includes(extension)) return formatError
  const { mime, signature } = formats[extension as keyof typeof formats]
  const bytes = Buffer.from(await file.arrayBuffer())
  if (!bytes.subarray(0, signature.length / 2).equals(Buffer.from(signature, 'hex')) ||
    (extension === 'docx' && !bytes.includes('word/document.xml')))
    return formatError
  return { name: file.name, data: `data:${mime};base64,${bytes.toString('base64')}` }
}

export async function POST(request: NextRequest) {
  try {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
    const secret = process.env.TURNSTILE_SECRET_KEY
    if (!bookingVerificationAvailable(process.env.NODE_ENV === 'production', siteKey, secret))
      return NextResponse.json({ error: 'Verifikasi keamanan belum tersedia. Hubungi pengelola laboratorium.' }, { status: 503 })
    const bounded = await boundedBody(request)
    if (!bounded) return NextResponse.json({ error: 'Ukuran pengajuan terlalu besar.' }, { status: 413 })
    const multipart = request.headers.get('content-type')?.includes('multipart/form-data')
    const form = multipart ? await bounded.formData().catch(() => null) : null
    const input: unknown = multipart ? form : await bounded.json().catch(() => null)
    if (!input || typeof input !== 'object' || Array.isArray(input))
      return NextResponse.json({ error: 'Data pengajuan tidak valid.' }, { status: 400 })
    const get = (key: string): unknown =>
      form ? form.get(key) : (input as Record<string, unknown>)[key]
    const field = (key: string): string => {
      const value = get(key)
      return typeof value === 'string' ? value.trim() : ''
    }
    if (siteKey && secret) {
      const token = field('cf-turnstile-response')
      if (!token || token.length > 2048) return NextResponse.json({ error: 'Selesaikan verifikasi keamanan terlebih dahulu.' }, { status: 400 })
      try {
        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ secret, response: token }),
          signal: AbortSignal.timeout(5000),
        })
        const result: { success?: boolean; action?: string } = await response.json()
        if (!response.ok || result.success !== true || result.action !== 'booking')
          return NextResponse.json({ error: 'Verifikasi keamanan gagal. Silakan coba lagi.' }, { status: 403 })
      } catch {
        return NextResponse.json({ error: 'Verifikasi keamanan sedang tidak tersedia.' }, { status: 503 })
      }
    }
    const rawBorrowerType = get('borrowerType')
    const borrowerType = (form ? rawBorrowerType === null : rawBorrowerType === undefined)
      ? 'mahasiswa'
      : field('borrowerType')
    const fullName = field('fullName'),
      studentId = field('borrowerId') || field('studentId'),
      prodi = field('prodi'),
      purpose = field('purpose')
    const day = field('date')
    const requestedSlots = form ? form.getAll('timeSlots') : get('timeSlots')
    const hasTimeSlots = form ? form.has('timeSlots') : requestedSlots !== undefined
    const timeSlots = parseLabTimeSlots(hasTimeSlots ? requestedSlots : [field('timeSlot')])
    if (
      !validBookingText(fullName, BOOKING_TEXT_LIMITS.fullName) ||
      !validBookingText(studentId, BOOKING_TEXT_LIMITS.studentId) ||
      !validBookingText(prodi, BOOKING_TEXT_LIMITS.prodi) ||
      !validBookingText(purpose, BOOKING_TEXT_LIMITS.purpose) ||
      !validDate(day) ||
      (borrowerType !== 'mahasiswa' && borrowerType !== 'dosen') ||
      !timeSlots
    ) {
      return NextResponse.json(
        { error: 'Periksa identitas, tanggal, sesi, dan keperluan peminjaman.' },
        { status: 400 },
      )
    }
    const ktm = await attachment(
      borrowerType === 'mahasiswa' ? form?.get('ktm') ?? null : null,
      'ktm',
    )
    const korin = await attachment(form?.get('korin') ?? null, 'korin')
    if (ktm.error || korin.error)
      return NextResponse.json({ error: ktm.error || korin.error }, { status: 400 })

    const result = await bookingTransaction(async (tx) => {
      if (await findBookingConflict(tx, day, timeSlots)) return null
      return tx.booking.create({
        data: {
          fullName,
          studentId,
          borrowerType,
          prodi,
          purpose,
          date: bookingDay(day).gte,
          timeSlot: timeSlots[0],
          timeSlots,
          ktmFilename: ktm.name,
          ktmData: ktm.data,
          korinFilename: korin.name,
          korinData: korin.data,
        },
        select: receiptFields,
      })
    })
    if (result) {
      const settings = await prisma.notificationSettings.findUnique({ where: { id: 'default' } }).catch(() => null)
      const { OPENWA_URL, OPENWA_API_KEY, OPENWA_SESSION_ID } = process.env
      if (settings?.whatsappNumber && OPENWA_URL && OPENWA_API_KEY && OPENWA_SESSION_ID) {
        try {
          await sendOpenWANotification(
            { url: OPENWA_URL, apiKey: OPENWA_API_KEY, sessionId: OPENWA_SESSION_ID },
            settings.whatsappNumber, { id: result.id, name: fullName, date: day, timeSlots },
          )
        } catch (error) {
          console.error('Notifikasi OpenWA gagal:', error)
        }
      }
      return NextResponse.json({ ...result, whatsappNumber: settings?.whatsappNumber || null }, { status: 201 })
    }
  } catch {
    return NextResponse.json(
      { error: 'Pengajuan belum tersimpan. Periksa koneksi lalu coba lagi.' },
      { status: 503 },
    )
  }
  return NextResponse.json(
    { error: 'Sesi baru saja terisi. Silakan pilih sesi lain.' },
    { status: 409 },
  )
}
