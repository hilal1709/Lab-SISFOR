import { monitorRoute } from '@/lib/monitoring'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { audit } from '@/lib/audit'
import { logError } from '@/lib/error-log'
import { prisma } from '@/lib/prisma'
import { parseLabTimeSlots } from '@/lib/lab-time-slots'
import { requireAdmin } from '@/lib/auth'
import { bookingTimeSlots, receiptFields, withBookingTimeSlots } from '@/lib/booking'
import { bookingInputFields, validRecordId } from '@/lib/booking-input'
import { bookingDay, bookingTransaction, findBookingConflict } from '@/lib/booking-db'
import { validDate } from '@/lib/lab-date'
import { rateLimit } from '@/lib/rate-limit'
import { bodyErrorResponse, readJson } from '@/lib/request-body'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ id: string }> }

const patchFields = z.strictObject({
  ...bookingInputFields,
  status: z.enum(['pending', 'approved', 'rejected']),
  date: z.string().max(35),
}).partial().refine((value) => Object.keys(value).length > 0)

function notFound() {
  return NextResponse.json({ error: 'ID peminjaman tidak ditemukan.' }, { status: 404 })
}

async function handleGET(request: NextRequest, { params }: Context) {
  try {
    const denied = await rateLimit(request, 'status')
    if (denied) return denied
    const { id } = await params
    if (!validRecordId(id)) return notFound()
    const booking = await prisma.booking.findUnique({
      where: { id },
      select: receiptFields,
    })
    return booking
      ? NextResponse.json(withBookingTimeSlots(booking))
      : notFound()
  } catch (error) {
    logError('booking.status', error)
    return NextResponse.json({ error: 'Status belum bisa dimuat. Coba lagi.' }, { status: 503 })
  }
}

async function handlePATCH(request: NextRequest, { params }: Context) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const { id } = await params
    if (!validRecordId(id)) return notFound()
    const parsed = patchFields.safeParse(await readJson(request))
    if (!parsed.success)
      return NextResponse.json({ error: 'Data perubahan tidak valid.' }, { status: 400 })
    const body = parsed.data
    const requestedSlots = body.timeSlots ?? (body.timeSlot === undefined ? undefined : [body.timeSlot])
    const timeSlots = parseLabTimeSlots(requestedSlots)
    if (requestedSlots && !timeSlots)
      return NextResponse.json({ error: 'Sesi tidak valid.' }, { status: 400 })
    const day = body.date?.slice(0, 10)
    if (body.date !== undefined && (!day || !validDate(day) || !Number.isFinite(Date.parse(body.date))))
      return NextResponse.json({ error: 'Tanggal tidak valid.' }, { status: 400 })
    const result = await bookingTransaction(async (tx) => {
      const current = await tx.booking.findUnique({ where: { id }, select: receiptFields })
      if (!current) return { error: 'ID peminjaman tidak ditemukan.', status: 404 }
      const currentSlots = bookingTimeSlots(current)
      if (currentSlots.length > 1 && body.timeSlot !== undefined && body.timeSlots === undefined)
        return { error: 'Kirim daftar sesi untuk mengubah pengajuan beberapa sesi.', status: 400 }

      const status = body.status ?? current.status
      if (status !== 'rejected' && (day || timeSlots || current.status === 'rejected')) {
        const targetDay = day ?? current.date.toISOString().slice(0, 10)
        if (await findBookingConflict(tx, targetDay, timeSlots ?? currentSlots, current.id))
          return { error: 'Salah satu sesi sudah terisi. Pilih sesi lain.', status: 409 }
      }

      const booking = await tx.booking.update({
        where: { id: current.id },
        data: {
          fullName: body.fullName,
          studentId: body.borrowerId ?? body.studentId,
          borrowerType: body.borrowerType,
          prodi: body.prodi,
          purpose: body.purpose,
          status: body.status,
          timeSlot: timeSlots?.[0],
          timeSlots: timeSlots ?? undefined,
          date: day ? bookingDay(day).gte : undefined,
        },
        select: receiptFields,
      })
      await audit(tx, { ...admin, action: 'booking.update', resourceId: id })
      return { booking }
    })
    return result.booking
      ? NextResponse.json(withBookingTimeSlots(result.booking))
      : NextResponse.json({ error: result.error }, { status: result.status })
  } catch (error) {
    const invalid = bodyErrorResponse(error)
    if (invalid) return invalid
    logError('booking.update', error)
    return NextResponse.json({ error: 'Perubahan belum tersimpan. Coba lagi.' }, { status: 503 })
  }
}

async function handleDELETE(request: NextRequest, { params }: Context) {
  try {
    const admin = await requireAdmin(request)
    if (admin instanceof Response) return admin
    const { id } = await params
    if (!validRecordId(id)) return notFound()
    const deleted = await prisma.$transaction(async (tx) => {
      const { count } = await tx.booking.deleteMany({ where: { id } })
      if (count) await audit(tx, { ...admin, action: 'booking.delete', resourceId: id })
      return count > 0
    })
    return deleted ? NextResponse.json({ ok: true }) : notFound()
  } catch (error) {
    logError('booking.delete', error)
    return NextResponse.json(
      { error: 'Pengajuan belum terhapus. Muat ulang daftar.' },
      { status: 503 },
    )
  }
}

export const GET = monitorRoute('bookings.[id].get', handleGET)

export const PATCH = monitorRoute('bookings.[id].patch', handlePATCH)

export const DELETE = monitorRoute('bookings.[id].delete', handleDELETE)
