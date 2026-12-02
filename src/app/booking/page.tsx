import { BookingForm } from '@/components/booking-form'
import { todayWib, validDate } from '@/lib/lab-date'
import { resolveLabTimeSlotFromQuery } from '@/lib/lab-time-slots'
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
  return <BookingForm key={date + time} initialDate={date} initialTime={time} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''} />
}
