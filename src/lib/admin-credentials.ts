import { createCipheriv, createDecipheriv, createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { Secret, TOTP } from 'otpauth'

const scrypt = promisify(scryptCallback)

export function acceptablePassword(password: string) {
  return password.length >= 15 && password.length <= 256 && password.trim().length > 0 && !/^(.)\1+$/su.test(password)
}

export async function passwordBreached(password: string) {
  const hash = createHash('sha1').update(password, 'utf8').digest('hex').toUpperCase()
  const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
    headers: { 'Add-Padding': 'true' }, cache: 'no-store', signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error('Password screening unavailable')
  const lines = (await response.text()).trim().split(/\r?\n/)
  if (!lines.length || lines.some((line) => !/^[A-F0-9]{35}:\d+$/.test(line)))
    throw new Error('Invalid password screening response')
  return lines.some((line) => {
    const [suffix, count] = line.split(':')
    return suffix === hash.slice(5) && Number(count) > 0
  })
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = await scrypt(password, salt, 64) as Buffer
  return `${salt}:${hash.toString('hex')}`
}

export async function verifyPassword(password: string, encoded: string) {
  if (password.length > 256) return false
  const [salt, hash] = encoded.split(':')
  if (!/^[a-f0-9]{32}$/.test(salt ?? '') || !/^[a-f0-9]{128}$/.test(hash ?? '')) return false
  const actual = await scrypt(password, salt, 64) as Buffer
  return timingSafeEqual(actual, Buffer.from(hash, 'hex'))
}

function encryptionKey() {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('AUTH_SECRET is required')
  return createHash('sha256').update('admin-otp-encryption:').update(secret).digest()
}

export function encryptOtp(secret: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const value = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), value].map((part) => part.toString('base64url')).join('.')
}

export function decryptOtp(value: string) {
  const [iv, tag, encrypted] = value.split('.').map((part) => Buffer.from(part, 'base64url'))
  const cipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv)
  cipher.setAuthTag(tag)
  return Buffer.concat([cipher.update(encrypted), cipher.final()]).toString('utf8')
}

export function newOtpSecret() { return new Secret({ size: 20 }).base32 }

export function otpStep(secret: string, token: string, now = Date.now()) {
  if (!/^[0-9]{6}$/.test(token) || !/^[A-Z2-7]{32}$/.test(secret)) return null
  const otp = new TOTP({ secret: Secret.fromBase32(secret), digits: 6, period: 30 })
  const delta = otp.validate({ token, timestamp: now, window: 1 })
  return delta === null ? null : Math.floor(now / 30_000) + delta
}
