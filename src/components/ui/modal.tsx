'use client'
import * as Dialog from '@radix-ui/react-dialog'
import { type ReactNode, type RefObject } from 'react'

export function Modal({
  open,
  close,
  title,
  description,
  children,
  busy = false,
  className,
  returnTo,
  fallbackFocusId,
}: {
  open: boolean
  close: () => void
  title: string
  description: string
  children: ReactNode
  busy?: boolean
  className?: string
  returnTo: RefObject<HTMLElement | null>
  fallbackFocusId?: string
}) {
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
          className={className ? `modal ${className}` : 'modal'}
          onCloseAutoFocus={(event) => {
            if (returnTo.current?.isConnected) {
              event.preventDefault()
              returnTo.current.focus()
            } else {
              event.preventDefault()
              if (fallbackFocusId) document.getElementById(fallbackFocusId)?.focus()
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
