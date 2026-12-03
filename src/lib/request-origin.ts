export function requestOrigin(request: Request) {
  const vercel = process.env.VERCEL === '1'
  const url = new URL(request.url)
  const host = request.headers.get('host')
  if (!host) return vercel ? null : url.origin
  if (!/^(?:[a-z0-9.-]+|\[[\da-f:]+\])(?::\d{1,5})?$/i.test(host)) return null

  // Next.js can normalize 127.0.0.1 to localhost in the internal URL.
  try {
    return new URL(`${vercel ? 'https:' : url.protocol}//${host}`).origin
  } catch {
    return null
  }
}

export function acceptsOrigin(request: Request, originRequired: boolean) {
  const origin = request.headers.get('origin')
  return origin === null ? !originRequired : origin === requestOrigin(request)
}
