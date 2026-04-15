import { datesOverlap } from './dates'

export function findConflict(newBooking, approvedBookings) {
  for (const existing of approvedBookings) {
    const overlaps = datesOverlap(
      newBooking.startDate,
      newBooking.endDate,
      existing.startDate,
      existing.endDate,
    )
    if (overlaps && (newBooking.exclusive || existing.exclusive)) {
      return existing
    }
  }
  return null
}

export function getConflictMessage(conflict, isNewExclusive) {
  if (isNewExclusive) {
    return `Exclusive bookings cannot overlap with existing stays. ${conflict.fullName} (${conflict.family} family) already has dates from ${conflict.startDate} to ${conflict.endDate}.`
  }
  return `These dates overlap with an exclusive booking by ${conflict.fullName} (${conflict.family} family, ${conflict.startDate} – ${conflict.endDate}). Exclusive bookings block all other stays.`
}
