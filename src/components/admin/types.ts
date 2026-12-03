import type { AdminBooking, GalleryItem, BookingStatus } from '@/lib/booking'
import type { useRemote } from '@/lib/client-data'

export type Selection =
  | { type: 'detail' | 'deleteBooking'; booking: AdminBooking }
  | { type: 'deletePhoto'; item: GalleryItem }

export type StatusFilter = BookingStatus | 'all'
export type BookingsRemote = ReturnType<typeof useRemote<AdminBooking[]>>
export type GalleryRemote = ReturnType<typeof useRemote<GalleryItem[]>>
