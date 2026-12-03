'use client'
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
