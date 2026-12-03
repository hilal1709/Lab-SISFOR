export const statusText = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
} as const
export type BookingStatus = keyof typeof statusText
export const borrowerLabels = { mahasiswa: 'Mahasiswa', dosen: 'Dosen' } as const
export type BorrowerType = keyof typeof borrowerLabels
export type OccupiedSlot = { timeSlot: string; fullName: string }
export const BOOKING_ATTACHMENT_LIMIT = 2 * 1024 * 1024
export const BOOKING_TEXT_LIMITS = { fullName: 120, studentId: 64, prodi: 100, purpose: 2000 } as const

export function validBookingText(value: string, maxLength: number) {
  return value.trim().length > 0 && value.length <= maxLength
}

export function bookingVerificationAvailable(production: boolean, siteKey?: string, secret?: string) {
  return (!production && !siteKey && !secret) || Boolean(siteKey?.trim() && secret?.trim())
}
export type Receipt = {
  id: string
  date: string
  timeSlot: string
  timeSlots: string[]
  status: BookingStatus
  whatsappNumber?: string | null
}
export type AdminBooking = Receipt & {
  createdAt: string
  fullName: string
  studentId: string
  borrowerType: BorrowerType
  prodi: string
  purpose: string
  ktmFilename: string | null
  korinFilename: string | null
}
export type GalleryItem = {
  id: string
  title: string
  imageUrl: string
  description: string | null
}

export const receiptFields = {
  id: true,
  date: true,
  timeSlot: true,
  timeSlots: true,
  status: true,
} as const
export const adminFields = {
  ...receiptFields,
  fullName: true,
  studentId: true,
  borrowerType: true,
  prodi: true,
  purpose: true,
  createdAt: true,
  ktmFilename: true,
  korinFilename: true,
} as const

export function bookingTimeSlots({ timeSlot, timeSlots }: { timeSlot: string; timeSlots: string[] }) {
  return timeSlots.length ? timeSlots : [timeSlot]
}

export function occupiedSlots(rows: { fullName: string; timeSlot: string; timeSlots: string[] }[]): OccupiedSlot[] {
  const occupied = new Map<string, string>()
  for (const row of rows) {
    for (const timeSlot of bookingTimeSlots(row)) {
      if (!occupied.has(timeSlot)) {
        const name = row.fullName.length > BOOKING_TEXT_LIMITS.fullName
          ? row.fullName.slice(0, BOOKING_TEXT_LIMITS.fullName - 1).replace(/[\uD800-\uDBFF]$/, '') + '…'
          : row.fullName
        occupied.set(timeSlot, name)
      }
    }
  }
  return Array.from(occupied, ([timeSlot, fullName]) => ({ timeSlot, fullName }))
}

export function withBookingTimeSlots<T extends { timeSlot: string; timeSlots: string[] }>(row: T) {
  return { ...row, timeSlots: bookingTimeSlots(row) }
}
