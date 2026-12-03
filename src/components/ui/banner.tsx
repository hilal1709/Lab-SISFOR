import type { ReactNode } from 'react'
import { Button } from './button'
import { Icon } from './icon'

export function Banner({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return (
    <div className="banner" role="alert">
      <Icon name="notice" />
      <span>{children}</span>
      {retry && <Button variant="outline" size="sm" onClick={retry}>Coba lagi</Button>}
    </div>
  )
}
