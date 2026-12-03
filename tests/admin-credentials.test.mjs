import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { TOTP, Secret } from 'otpauth'
import { createHash } from 'node:crypto'
import { acceptablePassword, decryptOtp, encryptOtp, hashPassword, newOtpSecret, otpStep, passwordBreached, verifyPassword } from '../src/lib/admin-credentials.ts'

test('rejects blank and repeated passwords while allowing long passphrases', () => {
  assert.equal(acceptablePassword(' '.repeat(15)), false)
  assert.equal(acceptablePassword('a'.repeat(15)), false)
  assert.equal(acceptablePassword('kata sandi panjang yang unik'), true)
})

test('checks a padded password range and fails closed on errors', async (context) => {
  const original = globalThis.fetch
  context.after(() => { globalThis.fetch = original })
  const hash = createHash('sha1').update('contoh password yang bocor').digest('hex').toUpperCase()
  globalThis.fetch = async (url, options) => {
    assert.equal(url, `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`)
    assert.equal(options.headers['Add-Padding'], 'true')
    return new Response(`${hash.slice(5)}:2\r\n${'0'.repeat(35)}:0`)
  }
  assert.equal(await passwordBreached('contoh password yang bocor'), true)
  globalThis.fetch = async () => new Response(`${hash.slice(5)}:0`)
  assert.equal(await passwordBreached('contoh password yang bocor'), false)
  globalThis.fetch = async () => new Response('invalid')
  await assert.rejects(passwordBreached('contoh password yang bocor'))
  globalThis.fetch = async () => new Response('', { status: 503 })
  await assert.rejects(passwordBreached('contoh password yang bocor'))
})

test('hashes passwords with a unique salt and rejects invalid passwords', async () => {
  const first = await hashPassword('kata sandi yang sangat panjang')
  const second = await hashPassword('kata sandi yang sangat panjang')
  assert.notEqual(first, second)
  assert.equal(await verifyPassword('kata sandi yang sangat panjang', first), true)
  assert.equal(await verifyPassword('salah', first), false)
  assert.equal(await verifyPassword('salah', 'invalid'), false)
})

test('encrypts and authenticates authenticator secrets', (context) => {
  const previous = process.env.AUTH_SECRET
  process.env.AUTH_SECRET = '01234567890123456789012345678901'
  context.after(() => { if (previous === undefined) delete process.env.AUTH_SECRET; else process.env.AUTH_SECRET = previous })
  const secret = newOtpSecret()
  const encrypted = encryptOtp(secret)
  assert.notEqual(encrypted, secret)
  assert.equal(decryptOtp(encrypted), secret)
  const parts = encrypted.split('.')
  const tag = Buffer.from(parts[1], 'base64url')
  tag[0] ^= 1
  parts[1] = tag.toString('base64url')
  assert.throws(() => decryptOtp(parts.join('.')))
})

test('validates a six-digit code and rejects codes outside the allowed time window', () => {
  const secret = newOtpSecret()
  const now = 1_700_000_010_000
  const otp = new TOTP({ secret: Secret.fromBase32(secret) })
  const token = otp.generate({ timestamp: now })
  assert.equal(otpStep(secret, token, now), Math.floor(now / 30_000))
  assert.equal(otpStep(secret, token, now + 90_000), null)
  assert.equal(otpStep(secret, '123', now), null)
  assert.equal(otpStep('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', '287082', 59_000), 1)
})
