import { createHash, randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { promisify } from 'node:util'

const password = process.env.ADMIN_KEY ?? ''
if (password.length < 15 || password.length > 256 || !password.trim() || /^(.)\1+$/su.test(password))
  throw new Error('ADMIN_KEY must contain 15–256 characters and cannot be blank or one repeated character')
const digest = createHash('sha1').update(password, 'utf8').digest('hex').toUpperCase()
const response = await fetch(`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`, {
  headers: { 'Add-Padding': 'true' }, signal: AbortSignal.timeout(5000),
})
if (!response.ok) throw new Error('Password screening unavailable')
const lines = (await response.text()).trim().split(/\r?\n/)
if (!lines.length || lines.some((line) => !/^[A-F0-9]{35}:\d+$/.test(line))) throw new Error('Invalid password screening response')
if (lines.some((line) => {
  const [suffix, count] = line.split(':')
  return suffix === digest.slice(5) && Number(count) > 0
})) throw new Error('Password has appeared in a breach; choose another')
const salt = randomBytes(16).toString('hex')
const hash = await promisify(scryptCallback)(password, salt, 64)
process.stdout.write(`${salt}:${hash.toString('hex')}\n`)
