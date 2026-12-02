import { BookingForm } from '@/components/booking-form'
import { todayWib, validDate } from '@/lib/lab-date'
import { resolveLabTimeSlotFromQuery } from '@/lib/lab-time-slots'
import { bookingVerificationAvailable } from '@/lib/booking'
export default async function Booking({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; time?: string }>
}) {
  const query = await searchParams
  const date =
    typeof query.date === 'string' && validDate(query.date)
      ? query.date
      : todayWib()
  const time =
    typeof query.time === 'string' ? resolveLabTimeSlotFromQuery(query.time) : ''
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
  const verificationAvailable = bookingVerificationAvailable(
    process.env.NODE_ENV === 'production', turnstileSiteKey, process.env.TURNSTILE_SECRET_KEY,
  )
  return <BookingForm key={date + time} initialDate={date} initialTime={time} turnstileSiteKey={turnstileSiteKey} verificationAvailable={verificationAvailable} />
}
