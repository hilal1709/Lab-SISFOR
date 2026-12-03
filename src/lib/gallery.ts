import path from 'node:path'
import { prisma } from './prisma'
import { logError } from './error-log'

export const GALLERY_UPLOAD_LIMIT = 2 * 1024 * 1024
export const galleryUploadPrefix = '/uploads/gallery/'
export const galleryFields = { id: true, title: true, imageUrl: true, description: true } as const
export const galleryDiskPath = (filename: string) => path.join(process.cwd(), 'public', 'uploads', 'gallery', filename)

const imageTypes = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
} as const

export function galleryFileType(filename: string) {
  const match = /^\d{1,16}-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\.(png|jpe?g|webp)$/i.exec(filename)
  return match ? imageTypes[match[1].toLowerCase() as keyof typeof imageTypes] : null
}

export function verifiedImageType(filename: string, bytes: Buffer) {
  const type = galleryFileType(filename)
  if (type === 'image/jpeg' && bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return type
  if (type === 'image/png' && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return type
  if (type === 'image/webp' && bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP' && bytes.readUInt32LE(4) + 8 === bytes.length) return type
  return null
}

export function validGalleryUrl(value: string) {
  if (value.includes('\\') || [...value].some((char) => char < ' ' || char === '\x7f')) return false
  if (value.startsWith(galleryUploadPrefix)) return Boolean(galleryFileType(value.slice(galleryUploadPrefix.length)))
  if (value.startsWith('/')) return !value.startsWith('//')
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

export async function pruneGalleryUploads() {
  const expired = { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60_000) }, entries: { none: {} } }
  try {
    const candidates = await prisma.galleryUpload.findMany({ where: expired, take: 100, select: { filename: true } })
    if (candidates.length) await prisma.galleryUpload.deleteMany({
      where: { ...expired, filename: { in: candidates.map((item) => item.filename) } },
    })
  } catch (error) {
    logError('gallery.cleanup', error)
  }
}
