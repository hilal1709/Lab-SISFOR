export const JSON_LIMIT = 16 * 1024
export const MULTIPART = 'multipart/form-data'

export class RequestBodyError extends Error {
  readonly status: 400 | 413 | 415

  constructor(status: RequestBodyError['status'], message: string) {
    super(message)
    this.status = status
  }
}

export function requestMediaType(request: Request) {
  return request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
}

export async function boundedRequest(request: Request, mediaType: string, limit: number) {
  if (requestMediaType(request) !== mediaType)
    throw new RequestBodyError(415, 'Format permintaan tidak didukung.')

  const tooLarge = () => new RequestBodyError(413, 'Ukuran permintaan terlalu besar.')
  if (Number(request.headers.get('content-length')) > limit) throw tooLarge()

  const chunks: Uint8Array[] = []
  let size = 0
  const reader = request.body?.getReader()
  if (reader) {
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > limit) {
          void reader.cancel().catch(() => undefined)
          throw tooLarge()
        }
        chunks.push(value)
      }
    } catch (error) {
      if (error instanceof RequestBodyError) throw error
      throw new RequestBodyError(400, 'Data permintaan tidak dapat dibaca.')
    } finally {
      reader.releaseLock()
    }
  }

  return new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body: new Uint8Array(Buffer.concat(chunks, size)),
  })
}

export async function readJson(request: Request): Promise<unknown> {
  const bounded = await boundedRequest(request, 'application/json', JSON_LIMIT)
  return bounded.json().catch(() => { throw new RequestBodyError(400, 'Data JSON tidak valid.') })
}

export async function readForm(request: Request, limit: number) {
  const bounded = await boundedRequest(request, MULTIPART, limit)
  return bounded.formData().catch(() => { throw new RequestBodyError(400, 'Data formulir tidak valid.') })
}

export function bodyErrorResponse(error: unknown) {
  if (error instanceof RequestBodyError) return Response.json({ error: error.message }, { status: error.status })
  return null
}
