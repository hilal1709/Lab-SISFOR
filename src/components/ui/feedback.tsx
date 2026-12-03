'use client'
import * as Dialog from '@radix-ui/react-dialog'
import { useRef, type ReactNode } from 'react'
import { statusText, type BookingStatus } from '@/lib/booking'
import { Icon } from './icon'

export { ToastHost } from './toast-host'
export { Banner } from './banner'
export function Badge({ status }: { status: BookingStatus }) {
  return (
    <span className={'badge ' + status}>
      <Icon
        size={16}
        name={status === 'approved' ? 'check' : status === 'pending' ? 'clock' : 'close'}
        animate={status === 'approved'}
      />
      {statusText[status]}
    </span>
  )
}
export function Modal({
  open,
  close,
  title,
  description,
  children,
  busy = false,
}: {
  open: boolean
  close: () => void
  title: string
  description: string
  children: ReactNode
  busy?: boolean
}) {
  const returnTo = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!value && !busy) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="modal"
          onOpenAutoFocus={() => {
            returnTo.current = document.activeElement as HTMLElement
          }}
          onCloseAutoFocus={(event) => {
            if (returnTo.current?.isConnected) {
              event.preventDefault()
              returnTo.current.focus()
            } else {
              event.preventDefault()
              document.getElementById('desk-heading')?.focus()
            }
          }}
        >
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
