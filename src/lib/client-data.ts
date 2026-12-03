'use client'
import { useCallback, useEffect, useState } from 'react'

export async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const timeout = AbortSignal.timeout(30_000)
  const signal = options?.signal ? AbortSignal.any([options.signal, timeout]) : timeout
  const write = Boolean(options?.method && !['GET', 'HEAD'].includes(options.method.toUpperCase()))
  let response: Response
  let data: { error?: string } | null
  try {
    response = await fetch(url, { cache: 'no-store', ...options, signal })
    data = await response.json()
  } catch (error) {
    if (options?.signal?.aborted) throw error
    if (write) throw new Error('Hasil permintaan belum dapat dipastikan. Periksa data sebelum mencoba lagi.')
    throw new Error('Koneksi terputus atau respons tidak dapat dibaca. Periksa jaringan dan coba lagi.')
  }
  if (!response.ok || data === null)
    throw new Error(data?.error || 'Permintaan gagal. Silakan coba lagi.')
  return data as T
}

export function useRemote<T>(url: string | null) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{
    url: string
    revision: number
    data?: T
    error?: string
  }>()
  const retry = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    requestJson<T>(url, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ url, revision, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ url, revision, error: error.message })
      })
    return () => controller.abort()
  }, [url, revision])
  const current = result?.url === url && result?.revision === revision ? result : undefined
  return { data: current?.data, error: current?.error, loading: !!url && !current, retry }
}
