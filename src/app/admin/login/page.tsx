'use client'

import { useRef } from 'react'
import { LoginShowcase } from '@/components/login/login-showcase'
import { LoginForm } from '@/components/login/login-form'
import { useLoginMotion } from '@/components/login/use-login-motion'

export default function LoginPage() {
  const pageRef = useRef<HTMLDivElement>(null)
  useLoginMotion(pageRef)

  return (
    <div className="wrap page login-page" ref={pageRef}>
      <LoginShowcase />
      <LoginForm />
    </div>
  )
}
