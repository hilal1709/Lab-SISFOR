export function contentSecurityPolicy(nonce: string, development: boolean) {
  return [
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'self' https://challenges.cloudflare.com${development ? " 'unsafe-eval'" : ''}`,
    "script-src-attr 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}
