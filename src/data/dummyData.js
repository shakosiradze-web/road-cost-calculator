/**
 * Dummy data — 8–10 ჯავშანი ყველა სტატუსის სანახავად
 * რამდენიმე paid, რამდენიმე partial, ერთი occupied, ერთი problem
 */

function addDays(d, n) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
function toKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function createDummyBookings(rooms) {
  if (!rooms?.length) return []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return [
    { id: 'dummy-1', roomId: rooms[0].id, guestName: 'გიორგი ბერიძე', phone: '+995 555 111 222', adultsCount: 2, childrenCount: 0, checkIn: toKey(addDays(today, 2)), checkOut: toKey(addDays(today, 5)), pricePerNight: 150, nights: 3, paidAmount: 0, status: 'pending', note: '', createdAt: new Date().toISOString() },
    { id: 'dummy-2', roomId: rooms[1].id, guestName: 'ანა კვირიკაშვილი', phone: '+995 599 333 444', adultsCount: 3, childrenCount: 1, checkIn: toKey(addDays(today, -3)), checkOut: toKey(addDays(today, 2)), pricePerNight: 180, nights: 5, paidAmount: 360, status: 'booked', note: 'ავანსი მიღებული', createdAt: new Date().toISOString() },
    { id: 'dummy-3', roomId: rooms[2].id, guestName: 'დავით მამულაშვილი', phone: '+995 577 555 666', adultsCount: 2, childrenCount: 0, checkIn: toKey(addDays(today, -5)), checkOut: toKey(addDays(today, 1)), pricePerNight: 200, nights: 6, paidAmount: 1200, status: 'paid', note: 'სრულად გადახდილი', createdAt: new Date().toISOString() },
    { id: 'dummy-4', roomId: rooms[3].id, guestName: 'ნინო ლომიძე', phone: '+995 532 777 888', adultsCount: 2, childrenCount: 1, checkIn: toKey(addDays(today, -1)), checkOut: toKey(addDays(today, 3)), pricePerNight: 250, nights: 4, paidAmount: 1000, status: 'checked_in', note: 'ჩექ-ინში', createdAt: new Date().toISOString() },
    { id: 'dummy-5', roomId: rooms[4].id, guestName: 'ლევან ჯავახიშვილი', phone: '+995 598 999 000', adultsCount: 2, childrenCount: 0, checkIn: toKey(addDays(today, -7)), checkOut: toKey(addDays(today, -2)), pricePerNight: 150, nights: 5, paidAmount: 750, status: 'checked_out', note: 'გასული', createdAt: new Date().toISOString() },
    { id: 'dummy-6', roomId: rooms[5].id, guestName: 'მარიამ ნოზაძე', phone: '+995 555 123 456', adultsCount: 2, childrenCount: 0, checkIn: toKey(addDays(today, 5)), checkOut: toKey(addDays(today, 8)), pricePerNight: 220, nights: 3, paidAmount: 0, status: 'booked', note: 'გადახდის პრობლემა', createdAt: new Date().toISOString() },
    { id: 'dummy-7', roomId: rooms[6].id, guestName: 'თამარ კიკნაძე', phone: '+995 599 111 333', adultsCount: 2, childrenCount: 0, checkIn: toKey(addDays(today, 1)), checkOut: toKey(addDays(today, 4)), pricePerNight: 180, nights: 3, paidAmount: 540, status: 'paid', note: '', createdAt: new Date().toISOString() },
    { id: 'dummy-8', roomId: rooms[7].id, guestName: 'ნიკოლოზ ვაშაკიძე', phone: '+995 577 444 555', adultsCount: 3, childrenCount: 0, checkIn: toKey(addDays(today, -2)), checkOut: toKey(addDays(today, 2)), pricePerNight: 200, nights: 4, paidAmount: 400, status: 'booked', note: 'ნაწილობრივ გადახდილი', createdAt: new Date().toISOString() },
    { id: 'dummy-9', roomId: rooms[8].id, guestName: 'სოფიო ბერიშვილი', phone: '+995 555 666 777', adultsCount: 2, childrenCount: 0, checkIn: toKey(addDays(today, 10)), checkOut: toKey(addDays(today, 13)), pricePerNight: 250, nights: 3, paidAmount: 750, status: 'paid', note: 'სრულად გადახდილი', createdAt: new Date().toISOString() },
    { id: 'dummy-10', roomId: rooms[9].id, guestName: 'გიგა მამულაშვილი', phone: '+995 598 888 999', adultsCount: 3, childrenCount: 1, checkIn: toKey(addDays(today, 3)), checkOut: toKey(addDays(today, 6)), pricePerNight: 280, nights: 3, paidAmount: 280, status: 'booked', note: 'ავანსი 1 ღამე', createdAt: new Date().toISOString() },
  ]
}
