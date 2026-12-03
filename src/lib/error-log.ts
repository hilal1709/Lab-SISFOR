import { createHash } from 'node:crypto'

// Never log error messages or stacks: providers and database errors can contain secrets.
export function logError(operation: string, error: unknown, resourceId?: string) {
  const code = typeof error === 'object' && error !== null && 'code' in error &&
    typeof error.code === 'string' && /^P\d{4}$/.test(error.code) ? error.code : undefined
  const kind = error instanceof Error && ['AbortError', 'TimeoutError', 'CircuitOpenError'].includes(error.name)
    ? error.name : 'InternalError'
  console.error(JSON.stringify({ event: 'operation_error', operation, kind, code,
    resource: resourceId ? createHash('sha256').update(resourceId).digest('hex') : undefined }))
}
