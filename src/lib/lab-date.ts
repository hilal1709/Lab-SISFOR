const wibFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const todayWib = (now = new Date()) => wibFormatter.format(now)

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function shiftDate(value: string, days: number) {
  const date = new Date(value + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function shiftMonth(value: string, amount: number) {
  const [year, month] = value.split('-').map(Number)
  const index = year * 12 + month - 1 + amount
  const nextYear = Math.floor(index / 12)
  if (nextYear < 1 || nextYear > 9999) return value
  return `${String(nextYear).padStart(4, '0')}-${String(index % 12 + 1).padStart(2, '0')}-01`
}

export function calendarDays(value: string) {
  const first = value.slice(0, 8) + '01'
  const start = new Date(first + 'T00:00:00Z')
  const offset = (start.getUTCDay() + 6) % 7
  const end = new Date(start)
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  const days = Array.from({ length: end.getUTCDate() }, (_, index) => first.slice(0, 8) + String(index + 1).padStart(2, '0'))
  return { offset, days }
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>()

export function dateLabel(value: string, options?: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(options ?? null)
  let formatter = dateFormatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('id-ID', {
      ...(options || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      timeZone: 'Asia/Jakarta',
    })
    dateFormatters.set(key, formatter)
  }
  return formatter.format(new Date(value.slice(0, 10) + 'T00:00:00Z'))
}
