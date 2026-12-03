import { after } from 'next/server'

import { sendMetric } from './monitoring-ingest'

export function recordMetric(operation: string, status: number) {
  if (process.env.AXIOM_INGEST_TOKEN) after(() => sendMetric(operation, status))
}

export function monitorRoute<Args extends unknown[]>(operation: string, handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    let status = 500
    try {
      const response = await handler(...args)
      status = response.status
      return response
    } finally {
      recordMetric(operation, status)
    }
  }
}
