'use client'
import { Toaster } from 'sonner'
import { Icon } from './icon'

export function ToastHost() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{ className: 'lab-toast', duration: 3600 }}
      icons={{
        success: <Icon name="check" size={18} />,
        error: <Icon name="close" size={18} />,
        warning: <Icon name="notice" size={18} />,
        info: <Icon name="notice" size={18} />,
        loading: <Icon name="refresh" size={18} />,
        close: <Icon name="close" size={18} />,
      }}
    />
  )
}
