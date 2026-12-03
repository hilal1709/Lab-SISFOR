import { z } from 'zod'
import { BOOKING_TEXT_LIMITS } from './booking'
import { validDate } from './lab-date'
import { LAB_TIME_SLOT_VALUES } from './lab-time-slots'

const text = (maximum: number) => z.string().trim().min(1).max(maximum)

export const bookingInputFields = {
  fullName: text(BOOKING_TEXT_LIMITS.fullName),
  studentId: text(BOOKING_TEXT_LIMITS.studentId).optional(),
  borrowerId: text(BOOKING_TEXT_LIMITS.studentId).optional(),
  borrowerType: z.enum(['mahasiswa', 'dosen']),
  prodi: text(BOOKING_TEXT_LIMITS.prodi),
  purpose: text(BOOKING_TEXT_LIMITS.purpose),
  timeSlot: z.string().trim().length(5).optional(),
  timeSlots: z.array(z.string().length(5)).min(1).max(LAB_TIME_SLOT_VALUES.length).optional(),
}

export const bookingSubmission = z.strictObject({
  ...bookingInputFields,
  borrowerType: bookingInputFields.borrowerType.default('mahasiswa'),
  borrowerId: z.string().trim().max(BOOKING_TEXT_LIMITS.studentId).optional(),
  studentId: z.string().trim().max(BOOKING_TEXT_LIMITS.studentId).optional(),
  timeSlot: z.string().trim().max(5).optional(),
  date: z.string().refine(validDate),
  'cf-turnstile-response': z.string().trim().max(2048).optional(),
  ktm: z.instanceof(File).optional(),
  korin: z.instanceof(File).optional(),
})

export function bookingFormFields(form: FormData) {
  return Object.fromEntries(Array.from(new Set(form.keys()), (key) => {
    const values = form.getAll(key)
    // Only timeSlots is repeatable. Other duplicates fail the input schema.
    return [key, key === 'timeSlots' || values.length > 1 ? values : values[0]]
  }))
}

export const validRecordId = (id: string) => /^[a-z0-9_-]{1,128}$/i.test(id)
