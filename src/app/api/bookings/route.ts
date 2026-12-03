import { monitorRoute, recordMetric } from '@/lib/monitoring'
import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { audit, auditActor } from '@/lib/audit'
import { logError } from '@/lib/error-log'
import { requireAdmin } from '@/lib/auth'
import {
  adminFields, BOOKING_ATTACHMENT_LIMIT, bookingVerificationAvailable, occupiedSlots, receiptFields, withBookingTimeSlots,
} from '@/lib/booking'
import { bookingDay, bookingTransaction, findBookingConflict } from '@/lib/booking-db'
import { bookingFormFields, bookingSubmission } from '@/lib/booking-input'
import { parseLabTimeSlots } from '@/lib/lab-time-slots'
import { validDate } from '@/lib/lab-date'
import { prisma } from '@/lib/prisma'
import { sendOpenWANotification } from '@/lib/openwa'
import { rateLimit } from '@/lib/rate-limit'
import { bodyErrorResponse, MULTIPART, readForm, readJson, requestMediaType } from '@/lib/request-body'
import { requestOrigin } from '@/lib/request-origin'

export const dynamic = 'force-dynamic'

const MAX_REQUEST_BYTES = 2 * BOOKING_ATTACHMENT_LIMIT + 64 * 1024

async function handleGET(request: NextRequest) {
  try {
    const day = request.nextUrl.searchParams.get('date')
    if (day !== null) {
      const denied = await rateLimit(request, 'public')
      if (denied) return denied
      if (!validDate(day) || request.nextUrl.searchParams.getAll('date').length !== 1)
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
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const rows = await prisma.booking.findMany({ orderBy: { createdAt: 'desc' }, select: adminFields })
    await audit(prisma, { ...admin, action: 'booking.list' })
    return NextResponse.json(rows.map(withBookingTimeSlots))
  } catch (error) {
    logError('booking.list', error)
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
  file: File | undefined,
  kind: 'ktm' | 'korin',
): Promise<{ error?: string; name?: string; data?: string }> {
  if (!file || (!file.name && !file.size)) return {}
  const label = kind === 'ktm' ? 'Foto KTM' : 'Surat Korin'
  const formatError = {
    error: `${label} harus berupa ${kind === 'ktm' ? 'JPG atau PNG' : 'PDF, DOC, atau DOCX'}.`,
  }
  if (!file.size || file.name.length > 255) return formatError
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

async function handlePOST(request: NextRequest) {
  try {
    const denied = await rateLimit(request, 'booking')
    if (denied) return denied
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
    const secret = process.env.TURNSTILE_SECRET_KEY
    if (!bookingVerificationAvailable(process.env.NODE_ENV === 'production', siteKey, secret))
      return NextResponse.json({ error: 'Verifikasi keamanan belum tersedia. Hubungi pengelola laboratorium.' }, { status: 503 })
    const input = requestMediaType(request) === MULTIPART
      ? bookingFormFields(await readForm(request, MAX_REQUEST_BYTES))
      : await readJson(request)
    const parsed = bookingSubmission.safeParse(input)
    if (!parsed.success)
      return NextResponse.json({ error: 'Periksa identitas, tanggal, sesi, dan keperluan peminjaman.' }, { status: 400 })
    const { borrowerType, fullName, prodi, purpose, date: day } = parsed.data
    const studentId = parsed.data.borrowerId || parsed.data.studentId
    const timeSlots = parseLabTimeSlots(parsed.data.timeSlots ?? [parsed.data.timeSlot])
    if (!studentId || !timeSlots)
      return NextResponse.json({ error: 'Periksa identitas dan sesi peminjaman.' }, { status: 400 })
    const ktmFile = borrowerType === 'mahasiswa' ? parsed.data.ktm : undefined
    const korinFile = parsed.data.korin
    if ([ktmFile, korinFile].some((file) => file && file.size > BOOKING_ATTACHMENT_LIMIT))
      return NextResponse.json({ error: 'Ukuran setiap lampiran maksimal 2 MB.' }, { status: 413 })

    if (siteKey && secret) {
      const token = parsed.data['cf-turnstile-response']
      if (!token) return NextResponse.json({ error: 'Selesaikan verifikasi keamanan terlebih dahulu.' }, { status: 400 })
      try {
        const origin = requestOrigin(request)
        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ secret, response: token }),
          signal: AbortSignal.timeout(5000),
          redirect: 'error',
        })
        if (!response.ok) throw new Error('Verification service unavailable')
        const result: { success?: boolean; action?: string; hostname?: string } = await response.json()
        if (result.success !== true || result.action !== 'booking' ||
          !origin || result.hostname !== new URL(origin).hostname)
          return NextResponse.json({ error: 'Verifikasi keamanan gagal. Silakan coba lagi.' }, { status: 403 })
      } catch (error) {
        logError('booking.verification', error)
        return NextResponse.json({ error: 'Verifikasi keamanan sedang tidak tersedia.' }, { status: 503 })
      }
    }
    const ktm = await attachment(ktmFile, 'ktm')
    const korin = await attachment(korinFile, 'korin')
    if (ktm.error || korin.error)
      return NextResponse.json({ error: ktm.error || korin.error }, { status: 400 })

    const actor = auditActor('public')
    const result = await bookingTransaction(async (tx) => {
      if (await findBookingConflict(tx, day, timeSlots)) return null
      const booking = await tx.booking.create({
        data: {
          id: randomUUID(),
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
      await audit(tx, { ...actor, action: 'booking.create', resourceId: booking.id })
      return booking
    })
    if (result) {
      const settings = await prisma.notificationSettings.findUnique({ where: { id: 'default' } }).catch((error: unknown) => { logError('notification.settings', error, result.id); return null })
      const { OPENWA_URL, OPENWA_API_KEY, OPENWA_SESSION_ID } = process.env
      if (settings?.whatsappNumber && OPENWA_URL && OPENWA_API_KEY && OPENWA_SESSION_ID) {
        try {
          await sendOpenWANotification(
            { url: OPENWA_URL, apiKey: OPENWA_API_KEY, sessionId: OPENWA_SESSION_ID },
            settings.whatsappNumber, { id: result.id, name: fullName, date: day, timeSlots },
          )
          recordMetric('notification.openwa', 200)
        } catch (error) {
          logError('notification.openwa', error, result.id)
          recordMetric('notification.openwa', 503)
        }
      }
      return NextResponse.json({ ...result, whatsappNumber: settings?.whatsappNumber || null }, { status: 201 })
    }
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return invalid
    logError('booking.create', error)
    return NextResponse.json(
      { error: 'Pengajuan belum dapat dipastikan. Periksa jadwal atau hubungi pengelola sebelum mencoba lagi.' },
      { status: 503 },
    )
  }
  return NextResponse.json(
    { error: 'Sesi baru saja terisi. Silakan pilih sesi lain.' },
    { status: 409 },
  )
}

export const GET = monitorRoute('bookings.get', handleGET)

export const POST = monitorRoute('bookings.post', handlePOST)
