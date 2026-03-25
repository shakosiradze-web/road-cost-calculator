import { Fragment } from 'react'
import {
  isSunday,
  isSaturday,
  isDateInRange,
  formatCurrency,
  abbreviateGuestName,
  getPaidTotal,
  getNightsInMonth,
  countNights,
  getRoomDisplayName,
} from '../data/utils'

const DAY_NAMES = ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ']

function getRoomTotalsForMonth(roomId, bookings, year, month) {
  const monthStr = String(month).padStart(2, '0')
  let total = 0
  let received = 0
  for (const b of bookings) {
    if (b.roomId !== roomId) continue
    const nights = getNightsInMonth(b, year, month)
    if (nights === 0) continue
    total += (b.pricePerNight || 0) * nights
  }
  for (const b of bookings) {
    if (b.roomId !== roomId) continue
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
  const remaining = Math.max(0, total - received)
  const overpaid = Math.max(0, received - total)
  return { total, received, remaining, overpaid }
}

export default function CalendarGrid({
  rooms,
  bookings,
  filter,
  currentMonth,
  todayKey,
  selectedDayKey,
  getEffectiveStatus,
  today,
  weekdayPrice,
  weekendPrice,
  onCellClick,
  onDaySelect,
}) {
  const [year, month] = currentMonth.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()

  const getPriceForDate = (roomId, dateKey) => {
    const room = rooms.find((r) => r.id === roomId)
    const base = room?.basePrice ?? 150
    const [y, m, d] = dateKey.split('-').map(Number)
    const date = new Date(y, m - 1, d)
    const isWe = isSunday(date) || isSaturday(date)
    return isWe ? (weekendPrice ?? base) : (weekdayPrice ?? base)
  }

  const getCellData = (roomId, day) => {
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const date = new Date(year, month - 1, day)
    const isSat = isSaturday(date)
    const isSun = isSunday(date)

    if (rooms.find((r) => r.id === roomId)?.status === 'maintenance') {
      return { status: 'maintenance', badge: '—', booking: null, dateKey, isSat, isSun, isToday: dateKey === todayKey, paymentProblem: false }
    }

    const booking = bookings.find((b) => {
      const eff = getEffectiveStatus(b, today)
      if (eff === 'cancelled') return false
      return b.roomId === roomId && isDateInRange(dateKey, b.checkIn, b.checkOut)
    })

    if (!booking) {
      const price = getPriceForDate(roomId, dateKey)
      return { status: 'free', badge: 'FREE', price, booking: null, dateKey, isSat, isSun, isToday: dateKey === todayKey, paymentProblem: false }
    }

    const eff = getEffectiveStatus(booking, today)
    const totalNights = booking.nights || countNights(booking.checkIn, booking.checkOut)
    const total = (booking.pricePerNight || 0) * totalNights
    const paid = getPaidTotal(booking)
    const remaining = Math.max(0, total - paid)
    const overpaid = Math.max(0, paid - total)
    const paymentProblem = (eff === 'booked' || eff === 'checked_in') && remaining > 0 && paid === 0
    const allocatedPerNight = totalNights > 0 ? Math.round(total / totalNights) : (booking.pricePerNight || 0)

    let paymentBadge = 'UNPAID'
    if (paid >= total) paymentBadge = 'PAID'
    else if (paid > 0) paymentBadge = 'PARTIAL'

    let cellStatus = 'free'
    if (eff === 'checked_out') {
      cellStatus = 'checked-out'
    } else if (eff === 'checked_in') {
      cellStatus = paymentProblem ? 'problem' : 'occupied'
    } else if (paymentProblem) {
      cellStatus = 'problem'
    } else if (paid >= total) {
      cellStatus = 'paid'
    } else if (paid > 0) {
      cellStatus = 'booked-advance'
    } else {
      cellStatus = 'booked'
    }

    return {
      status: cellStatus,
      paymentBadge,
      allocatedPerNight,
      remaining,
      overpaid,
      total,
      booking,
      dateKey,
      isSat,
      isSun,
      isToday: dateKey === todayKey,
      paymentProblem,
    }
  }

  const roomPassesFilter = (room) => {
    if (filter === 'all') return true
    if (filter === 'free') {
      return !bookings.some((b) => {
        const eff = getEffectiveStatus(b, today)
        if (eff === 'cancelled') return false
        return b.roomId === room.id && isDateInRange(selectedDayKey || todayKey, b.checkIn, b.checkOut)
      }) && room.status === 'active'
    }
    if (filter === 'booked') {
      return bookings.some((b) => {
        const eff = getEffectiveStatus(b, today)
        return (eff === 'booked' || eff === 'partial' || eff === 'paid') && b.roomId === room.id && isDateInRange(selectedDayKey || todayKey, b.checkIn, b.checkOut)
      })
    }
    if (filter === 'paid') {
      return bookings.some((b) => {
        const eff = getEffectiveStatus(b, today)
        const total = (b.pricePerNight || 0) * (b.nights || 0)
        const paid = getPaidTotal(b)
        return b.roomId === room.id && isDateInRange(selectedDayKey || todayKey, b.checkIn, b.checkOut) && (eff === 'checked_in' ? paid >= total : eff === 'paid')
      })
    }
    if (filter === 'problem') {
      return bookings.some((b) => {
        const eff = getEffectiveStatus(b, today)
        const total = (b.pricePerNight || 0) * (b.nights || 0)
        const paid = getPaidTotal(b)
        const remaining = Math.max(0, total - paid)
        return b.roomId === room.id && isDateInRange(selectedDayKey || todayKey, b.checkIn, b.checkOut) && (eff === 'booked' || eff === 'checked_in') && remaining > 0 && paid === 0
      })
    }
    return true
  }

  const filteredRooms = filter === 'all' ? rooms : rooms.filter(roomPassesFilter)

  const roomTotalsMap = {}
  let grandTotal = 0
  let grandReceived = 0
  let grandRemaining = 0
  let grandOverpaid = 0
  for (const room of filteredRooms) {
    const t = getRoomTotalsForMonth(room.id, bookings, year, month)
    roomTotalsMap[room.id] = t
    grandTotal += t.total
    grandReceived += t.received
    grandRemaining += t.remaining
    grandOverpaid += t.overpaid
  }

  const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
    const date = new Date(year, month - 1, day)
    const isSat = isSaturday(date)
    const isSun = isSunday(date)
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const isToday = dateKey === todayKey
    const isSelected = dateKey === selectedDayKey
    return (
      <div
        key={day}
        className={`day-header ${isSat ? 'saturday' : ''} ${isSun ? 'sunday' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
        onClick={() => onDaySelect?.(dateKey)}
      >
        <span className="day-num">{day}</span>
        <span className="day-name">{DAY_NAMES[date.getDay()]}</span>
      </div>
    )
  })

  const totalsHeaderCells = (
    <>
      <div className="totals-header">სულ</div>
      <div className="totals-header">შემოსული</div>
      <div className="totals-header">შემოსასვლელი</div>
      <div className="totals-header">ზედმეტი</div>
    </>
  )

  return (
    <div className="calendar-wrapper">
      <div
        className="calendar-grid"
        style={{ gridTemplateColumns: `90px repeat(${daysInMonth}, minmax(44px, 1fr)) 70px 80px 95px 70px` }}
      >
        <div className="grid-corner" />
        {dayHeaders}
        {totalsHeaderCells}
        {filteredRooms.map((room) => (
          <Fragment key={room.id}>
            <div className={`room-label ${room.status === 'maintenance' ? 'maintenance' : ''}`}>
              {getRoomDisplayName(room)}
            </div>
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const cell = getCellData(room.id, day)
              const isSelected = cell.dateKey === selectedDayKey
              return (
                <div
                  key={`${room.id}-${day}`}
                  className={`cell ${cell.status} ${cell.isSat ? 'saturday' : ''} ${cell.isSun ? 'sunday' : ''} ${cell.isToday ? 'today' : ''} ${cell.paymentProblem ? 'payment-problem' : ''} ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    onDaySelect?.(cell.dateKey)
                    onCellClick(room, cell.dateKey, cell.booking)
                  }}
                >
                  {cell.booking && cell.status !== 'free' && cell.status !== 'maintenance' && (
                    <>
                      <span className="cell-badge">{cell.paymentBadge}</span>
                      <span className="cell-price">{formatCurrency(cell.allocatedPerNight)}</span>
                      {cell.remaining > 0 && <span className="cell-remaining">დარჩა {formatCurrency(cell.remaining)}</span>}
                      {cell.overpaid > 0 && <span className="cell-overpaid">ზედმეტი {formatCurrency(cell.overpaid)}</span>}
                      <span className="cell-guest" title={cell.booking.guestName}>{abbreviateGuestName(cell.booking.guestName)}</span>
                    </>
                  )}
                </div>
              )
            })}
            {(() => {
              const t = roomTotalsMap[room.id] || { total: 0, received: 0, remaining: 0, overpaid: 0 }
              return (
                <>
                  <div className="room-total-cell">{formatCurrency(t.total)}</div>
                  <div className="room-total-cell received">{formatCurrency(t.received)}</div>
                  <div className="room-total-cell remaining">{formatCurrency(t.remaining)}</div>
                  <div className="room-total-cell overpaid">{formatCurrency(t.overpaid)}</div>
                </>
              )
            })()}
          </Fragment>
        ))}
        <div className="grand-total-label">ჯამი</div>
        {Array.from({ length: daysInMonth }, (_, i) => (
          <div key={`gt-${i}`} className="grand-total-empty" />
        ))}
        <div className="grand-total-cell">{formatCurrency(grandTotal)}</div>
        <div className="grand-total-cell received">{formatCurrency(grandReceived)}</div>
        <div className="grand-total-cell remaining">{formatCurrency(grandRemaining)}</div>
        <div className="grand-total-cell overpaid">{formatCurrency(grandOverpaid)}</div>
      </div>
    </div>
  )
}
