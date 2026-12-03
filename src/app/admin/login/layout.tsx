import { redirect } from 'next/navigation'
import { adminSession } from '@/lib/auth'
import { Suspense } from 'react'
import LoginLoading from './loading'
export const metadata = { title: 'Masuk admin · Lab SISFOR UISI' }
async function CheckSession({ children }: { children: React.ReactNode }) {
  if (await adminSession()) redirect('/admin')
  return children
}
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <><link rel="preload" as="image" href="/art/login-access.svg" fetchPriority="high" /><Suspense fallback={<LoginLoading />}><CheckSession>{children}</CheckSession></Suspense></>
}
