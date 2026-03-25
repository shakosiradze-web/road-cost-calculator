/**
 * 11 ნომრის default მონაცემები
 */

export function createDefaultRooms() {
  return Array.from({ length: 11 }, (_, i) => ({
    id: `room-${i + 1}`,
    number: i + 1,
    name: `ნომერი ${i + 1}`,
    displayName: `ნომერი ${i + 1}`,
    capacity: 2,
    basePrice: 150,
    status: 'active',
  }))
}

export const BOOKING_STATUSES = [
  { value: 'pending', label: 'მოლოდინში' },
  { value: 'booked', label: 'დაჯავშნილი' },
  { value: 'partial', label: 'ნაწილობრივ გადახდილი' },
  { value: 'paid', label: 'სრულად გადახდილი' },
  { value: 'checked_in', label: 'ჩექ-ინში' },
  { value: 'checked_out', label: 'გასული' },
  { value: 'cancelled', label: 'გაუქმებული' },
]

export const BOOKING_SOURCES = [
  { value: 'booking', label: 'Booking' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'ტელეფონი' },
  { value: 'other', label: 'სხვა' },
]

export const PAYMENT_SOURCES = [
  { value: 'ნაღდი', label: 'ნაღდი' },
  { value: 'საბანკო', label: 'საბანკო' },
]
