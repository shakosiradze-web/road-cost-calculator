/**
 * Conflict detection — იმავე ნომერზე აქტიური ჯავშნა არ უნდა გადაფაროს
 * აქტიური = დაჯავშნილი | ჩასახლებული
 * გაუქმებული და გასული არ ბლოკავენ
 */

const ACTIVE_STATUSES = ['pending', 'booked', 'partial', 'paid', 'checked_in']

function parseDate(str) {
  const d = new Date(str)
  return isNaN(d.getTime()) ? null : d
}

function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getNightDates(checkIn, checkOut) {
  const start = parseDate(checkIn)
  const end = parseDate(checkOut)
  if (!start || !end) return []
  const nights = []
  const curr = new Date(start)
  while (curr < end) {
    nights.push(toDateKey(new Date(curr)))
    curr.setDate(curr.getDate() + 1)
  }
  return nights
}

export function hasConflict(roomId, checkIn, checkOut, excludeBookingId, bookings) {
  const newNights = new Set(getNightDates(checkIn, checkOut))
  if (newNights.size === 0) return false

  for (const b of bookings) {
    if (b.roomId !== roomId) continue
    if (b.id === excludeBookingId) continue
    if (!ACTIVE_STATUSES.includes(b.status)) continue

    const existingNights = getNightDates(b.checkIn, b.checkOut)
    for (const night of existingNights) {
      if (newNights.has(night)) return true
    }
  }
  return false
}
