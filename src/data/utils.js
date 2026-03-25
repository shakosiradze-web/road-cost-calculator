/**
 * ნაღამეების რაოდენობა (check-out არ ითვლება)
 * effective status (გასული = ავტომატურად თუ today > checkOut)
 * თვის სტატისტიკა
 */

const WEEKDAY_NAMES = ['კვ', 'ორშ', 'სამშ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ']

export function getWeekdayName(date) {
  return WEEKDAY_NAMES[date.getDay()]
}

export function isSunday(date) {
  return date.getDay() === 0
}

export function isSaturday(date) {
  return date.getDay() === 6
}

export function isWeekend(date) {
  const d = date.getDay()
  return d === 0 || d === 6
}

export function countNights(checkIn, checkOut) {
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0
  const diff = end - start
  return Math.max(0, Math.floor(diff / (24 * 60 * 60 * 1000)))
}

export function getEffectiveStatus(booking, today) {
  if (booking.status === 'cancelled') return 'cancelled'
  if (booking.status === 'checked_out') return 'checked_out'
  const todayKey = typeof today === 'string' ? today : toDateKey(today)
  if (todayKey >= booking.checkOut) return 'checked_out'
  return booking.status
}

export function toDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function isDateInRange(dateKey, checkIn, checkOut) {
  if (!dateKey || !checkIn || !checkOut) return false
  return dateKey >= checkIn && dateKey < checkOut
}

export function getNightsInMonth(booking, year, month) {
  const start = new Date(booking.checkIn)
  const end = new Date(booking.checkOut)
  const monthStart = new Date(year, month - 1, 1)
  const monthEnd = new Date(year, month, 0)
  let nights = 0
  const curr = new Date(Math.max(start.getTime(), monthStart.getTime()))
  while (curr < end && curr <= monthEnd) {
    nights++
    curr.setDate(curr.getDate() + 1)
  }
  return nights
}

export function formatCurrency(n) {
  return `${Number(n).toFixed(0)}₾`
}

/** ნომრის სახელი — roomId სტაბილურია, displayName/name ცვლადი */
export function getRoomDisplayName(room) {
  if (!room) return '—'
  return room.displayName || room.name || (room.number ? `ნომერი ${room.number}` : `ნომერი ${String(room.id).replace(/^room-/, '') || room.id}`)
}

/** სტუმრის სახელის შემოკლება: "გ. ბერიძე" ან "G. Smith" */
export function abbreviateGuestName(name) {
  if (!name || !name.trim()) return '—'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 6)
  const first = parts[0][0] || ''
  const last = parts[parts.length - 1]
  if (last.length <= 4) return `${first}. ${last}`
  return `${first}. ${last.slice(0, 4)}…`
}

export function getMonthName(year, month) {
  const months = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
    'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი']
  return `${months[month - 1]} ${year}`
}

/** გადახდების ჯამი — payments array ან legacy paidAmount */
export function getPaidTotal(booking) {
  if (Array.isArray(booking.payments) && booking.payments.length > 0) {
    return booking.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
  }
  return Number(booking.paidAmount) || 0
}

/** თანხა კონკრეტულ dateKey-ზე (payments-ის მიხედვით). Legacy: მხოლოდ check-in დღეს */
export function getPaymentAmountOnDate(booking, dateKey) {
  if (Array.isArray(booking.payments) && booking.payments.length > 0) {
    return booking.payments
      .filter((p) => p.date === dateKey)
      .reduce((s, p) => s + (Number(p.amount) || 0), 0)
  }
  if ((booking.paidAmount || 0) > 0 && booking.checkIn === dateKey) {
    return Number(booking.paidAmount) || 0
  }
  return 0
}

/** მიღებული თანხა თვეში — payments-ის მიხედვით (payment.date in month). Legacy: checkIn in month */
export function getReceivedInMonth(bookings, year, month) {
  const monthStr = String(month).padStart(2, '0')
  let received = 0
  for (const b of bookings) {
    if (Array.isArray(b.payments)) {
      for (const p of b.payments) {
        if (p.date && p.date.startsWith(`${year}-${monthStr}`) && (Number(p.amount) || 0) > 0) {
          received += Number(p.amount) || 0
        }
      }
    } else if ((b.paidAmount || 0) > 0 && b.checkIn && b.checkIn.startsWith(`${year}-${monthStr}`)) {
      received += Number(b.paidAmount) || 0
    }
  }
  return received
}

/** ყველა გადახდა მოცემულ დღეზე — bookings-ისგან, [{ guestName, roomId, roomName, date, amount, source }] */
export function getPaymentsForDay(bookings, rooms, dateKey) {
  const result = []
  for (const b of bookings) {
    if (Array.isArray(b.payments)) {
      for (const p of b.payments) {
        if (p.date === dateKey && (Number(p.amount) || 0) > 0) {
          const room = rooms.find((r) => r.id === b.roomId)
          result.push({
            guestName: b.guestName || '—',
            roomId: b.roomId,
            roomName: getRoomDisplayName(room) || b.roomId,
            date: p.date,
            amount: Number(p.amount) || 0,
            source: p.source || '—',
          })
        }
      }
    } else if ((b.paidAmount || 0) > 0 && b.checkIn === dateKey) {
      const room = rooms.find((r) => r.id === b.roomId)
      result.push({
        guestName: b.guestName || '—',
        roomId: b.roomId,
        roomName: getRoomDisplayName(room) || b.roomId,
        date: b.checkIn,
        amount: Number(b.paidAmount) || 0,
        source: '—',
      })
    }
  }
  return result
}
