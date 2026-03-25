import { formatCurrency, isDateInRange, getEffectiveStatus, getPaidTotal, getPaymentsForDay } from '../data/utils'

export default function SummaryPanel({
  rooms,
  bookings,
  selectedDayKey,
  currentMonth,
  todayKey,
  today,
}) {
  if (!selectedDayKey) {
    return (
      <aside className="summary-panel no-print">
        <h3>დღის შეჯამება</h3>
        <p className="panel-hint">აირჩიეთ დღე კალენდარში</p>
      </aside>
    )
  }

  const [year, month] = currentMonth.split('-').map(Number)
  const activeRooms = rooms.filter((r) => r.status === 'active')

  let freeCount = 0
  let bookedCount = 0
  let paidCount = 0
  let occupiedCount = 0
  let problemCount = 0
  let potentialIncome = 0
  let receivedForDay = 0
  let remainingForDay = 0
  let overpaidForDay = 0

  for (const room of activeRooms) {
    const booking = bookings.find((b) => {
      const eff = getEffectiveStatus(b, today)
      if (eff === 'cancelled' || eff === 'checked_out') return false
      return b.roomId === room.id && isDateInRange(selectedDayKey, b.checkIn, b.checkOut)
    })

    if (!booking) {
      freeCount++
      potentialIncome += room.basePrice || 150
    } else {
      const total = (booking.pricePerNight || 0) * (booking.nights || 0)
      const paid = getPaidTotal(booking)
      const remaining = Math.max(0, total - paid)

      if (getEffectiveStatus(booking, today) === 'checked_in') {
        occupiedCount++
      } else {
        if (paid >= total) paidCount++
        else if (paid > 0) bookedCount++
        else problemCount++
      }

      potentialIncome += booking.pricePerNight || 0
      if (total > 0) {
        const fraction = 1 / (booking.nights || 1)
        receivedForDay += fraction * Math.min(paid, total)
        remainingForDay += fraction * remaining
        overpaidForDay += Math.max(0, paid - total)
      }
    }
  }

  const dayPayments = getPaymentsForDay(bookings, rooms, selectedDayKey)
  const receivedOnDay = dayPayments.reduce((s, p) => s + p.amount, 0)
  const cashOnDay = dayPayments.filter((p) => p.source === 'ნაღდი').reduce((s, p) => s + p.amount, 0)
  const bankOnDay = dayPayments.filter((p) => p.source === 'საბანკო').reduce((s, p) => s + p.amount, 0)

  const selectedDayLabel = selectedDayKey === todayKey ? 'დღევანდელი' : selectedDayKey

  return (
    <aside className="summary-panel no-print">
      <h3>დღის შეჯამება</h3>
      <div className="panel-selected-day">{selectedDayLabel}</div>
      <div className="panel-stats">
        <div className="panel-row">
          <span className="panel-label">თავისუფალი ნომრები</span>
          <span className="panel-value free">{freeCount}</span>
        </div>
        <div className="panel-row">
          <span className="panel-label">ნაწილობრივ (PARTIAL)</span>
          <span className="panel-value booked">{bookedCount}</span>
        </div>
        <div className="panel-row">
          <span className="panel-label">სრულად გადახდილი</span>
          <span className="panel-value paid">{paidCount}</span>
        </div>
        <div className="panel-row">
          <span className="panel-label">ჩექ-ინში</span>
          <span className="panel-value occupied">{occupiedCount}</span>
        </div>
        <div className="panel-row">
          <span className="panel-label">პრობლემური</span>
          <span className="panel-value problem">{problemCount}</span>
        </div>
        <div className="panel-divider" />
        <div className="panel-row">
          <span className="panel-label">ჯავშნების სრული ღირებულება</span>
          <span className="panel-value">{formatCurrency(potentialIncome)}</span>
        </div>
        <div className="panel-row">
          <span className="panel-label">რეალურად მიღებული</span>
          <span className="panel-value received">{formatCurrency(receivedForDay)}</span>
        </div>
        <div className="panel-row">
          <span className="panel-label">დარჩენილი მისაღები</span>
          <span className="panel-value remaining">{formatCurrency(remainingForDay)}</span>
        </div>
        {overpaidForDay > 0 && (
          <div className="panel-row">
            <span className="panel-label">ზედმეტი</span>
            <span className="panel-value overpaid">{formatCurrency(overpaidForDay)}</span>
          </div>
        )}
      </div>
      {dayPayments.length > 0 && (
        <div className="panel-payments-detail">
          <h4>გადახდები ({selectedDayLabel})</h4>
          <div className="payments-detail-list">
            {dayPayments.map((p, i) => (
              <div key={i} className="payment-detail-row">
                <span className="payment-guest">{p.guestName}</span>
                <span className="payment-room">{p.roomName}</span>
                <span className="payment-date">{p.date}</span>
                <span className="payment-amount">{formatCurrency(p.amount)}</span>
                <span className="payment-source">{p.source}</span>
              </div>
            ))}
          </div>
          <div className="payments-detail-total">
            სულ მიღებული: {formatCurrency(receivedOnDay)}
          </div>
          <div className="payments-source-breakdown">
            {cashOnDay > 0 && <span>ნაღდი: {formatCurrency(cashOnDay)}</span>}
            {bankOnDay > 0 && <span>საბანკო: {formatCurrency(bankOnDay)}</span>}
          </div>
        </div>
      )}
    </aside>
  )
}
