// Only fixed operation names and HTTP status codes leave the application.
export async function sendMetric(operation: string, status: number) {
  const token = process.env.AXIOM_INGEST_TOKEN
  if (!token) return
  try {
    const response = await fetch('https://us-east-1.aws.edge.axiom.co/v1/ingest/lab-sisfor-production', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([{ _time: new Date().toISOString(), operation, status }]),
      signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) console.error('Monitoring ingest failed', response.status)
  } catch {
    console.error('Monitoring ingest unavailable')
  }
}

