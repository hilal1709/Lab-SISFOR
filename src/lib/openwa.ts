import { dateLabel } from './lab-date'
import { getLabTimeSlotLabel } from './lab-time-slots'

export async function sendOpenWANotification(
  config: { url: string; apiKey: string; sessionId: string },
  recipient: string,
  booking: { id: string; name: string; date: string; timeSlots: string[] },
) {
  const response = await fetch(`${config.url.replace(/\/$/, '')}/api/sessions/${encodeURIComponent(config.sessionId)}/messages/send-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': config.apiKey },
    body: JSON.stringify({
      chatId: `${recipient}@c.us`,
      text: `Pengajuan peminjaman lab baru\nNama: ${booking.name}\nID: ${booking.id}\nTanggal: ${dateLabel(booking.date)}\nSesi: ${booking.timeSlots.map(getLabTimeSlotLabel).join(', ')} WIB\nSilakan periksa detail di halaman admin.`,
    }),
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error(`OpenWA merespons dengan status ${response.status}`)
}
