import { CircuitBreaker } from './circuit-breaker'
import { dateLabel } from './lab-date'
import { getLabTimeSlotLabel } from './lab-time-slots'

const circuit = new CircuitBreaker()

export async function sendOpenWANotification(
  config: { url: string; apiKey: string; sessionId: string },
  recipient: string,
  booking: { id: string; name: string; date: string; timeSlots: string[] },
) {
  const gateway = new URL(config.url)
  const local = process.env.NODE_ENV !== 'production' && gateway.protocol === 'http:'
    && ['localhost', '127.0.0.1', '[::1]'].includes(gateway.hostname)
  if ((gateway.protocol !== 'https:' && !local) || gateway.username || gateway.password || gateway.search || gateway.hash)
    throw new Error('OpenWA membutuhkan URL HTTPS yang valid.')
  const url = `${gateway.href.replace(/\/$/, '')}/api/sessions/${encodeURIComponent(config.sessionId)}/messages/send-text`
  await circuit.run(async () => {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': config.apiKey },
      body: JSON.stringify({
        chatId: `${recipient}@c.us`,
        text: `Pengajuan peminjaman lab baru\nNama: ${booking.name}\nID: ${booking.id}\nTanggal: ${dateLabel(booking.date)}\nSesi: ${booking.timeSlots.map(getLabTimeSlotLabel).join(', ')} WIB\nSilakan periksa detail di halaman admin.`,
      }),
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    })
    if (!response.ok) throw new Error(`OpenWA merespons dengan status ${response.status}`)
  })
}
