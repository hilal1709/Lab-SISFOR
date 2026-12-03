/** Normalize an Indonesian or international mobile number to WhatsApp's country-code format. */
export function normalizeWhatsAppNumber(value: string): string | null {
  const input = value.trim()
  if (!/^\+?[\d\s().-]+$/.test(input)) return null
  let digits = input.replace(/\D/g, '')
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null
}
