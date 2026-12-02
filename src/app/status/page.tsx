import { StatusLookup } from '@/components/status-lookup'
export default async function Status({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const query = await searchParams
  const id = typeof query.id === 'string' ? query.id.trim() : ''
  return <StatusLookup key={id} initialId={id} />
}
