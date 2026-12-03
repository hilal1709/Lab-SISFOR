import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user?: DefaultSession['user'] & { id?: string; role?: 'admin'; authVersion?: string; mfa?: boolean; authExpiresAt?: number; sessionId?: string }
  }
}
