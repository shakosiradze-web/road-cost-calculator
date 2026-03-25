import { formatCurrency, getMonthName, getNightsInMonth, getPaidTotal, getRoomDisplayName } from '../data/utils'
import { BOOKING_SOURCES, BOOKING_STATUSES } from '../data/defaults'

const statusLabel = (v) => BOOKING_STATUSES.find((s) => s.value === v)?.label || v
const sourceLabel = (v) => BOOKING_SOURCES.find((s) => s.value === v)?.label || v

export default function PrintReport({ rooms, bookings, year, month, monthStats }) {
  const [mY, mM] = [year, month]
  const monthStr = String(mM).padStart(2, '0')
  const monthBookings = bookings.filter((b) => {
    const nights = getNightsInMonth(b, mY, mM)
    return nights > 0 && b.status !== 'cancelled'
  })
  let paidCash = 0
  let paidBank = 0
  for (const b of monthBookings) {
    if (Array.isArray(b.payments)) {
      for (const p of b.payments) {
        if (p.date && p.date.startsWith(`${mY}-${monthStr}`) && (Number(p.amount) || 0) > 0) {
          if (p.source === 'ნაღდი') paidCash += Number(p.amount) || 0
          else if (p.source === 'საბანკო') paidBank += Number(p.amount) || 0
        }
      }
    }
  }

  return (
    <div className="print-report">
      <h1>Chalet in Bakuriani</h1>
      <h2>ჯავშნების ანგარიში — {getMonthName(year, month)}</h2>
      <table className="print-table">
        <thead>
          <tr>
            <th>ნომერი</th>
            <th>სტუმარი</th>
            <th>ტელეფონი</th>
            <th>სტუმრები</th>
            <th>Check-in</th>
            <th>Check-out</th>
            <th>ღამეები</th>
            <th>დღიური ფასი</th>
            <th>ჯამური</th>
            <th>გადახდილი</th>
            <th>დარჩენილი</th>
            <th>ზედმეტი</th>
            <th>სტატუსი</th>
            <th>წყარო</th>
          </tr>
        </thead>
        <tbody>
          {monthBookings.map((b) => {
            const room = rooms.find((r) => r.id === b.roomId)
            const totalGuests = (b.adultsCount ?? b.guestCount ?? 0) + (b.childrenCount ?? 0)
            const nights = getNightsInMonth(b, mY, mM)
            const total = (b.pricePerNight || 0) * nights
            const paid = getPaidTotal(b)
            const remaining = Math.max(0, total - paid)
            const overpaid = Math.max(0, paid - total)
            return (
              <tr key={b.id}>
                <td>{getRoomDisplayName(room) || b.roomId}</td>
                <td>{b.guestName || '—'}</td>
                <td>{b.phone || '—'}</td>
                <td>{totalGuests}</td>
                <td>{b.checkIn}</td>
                <td>{b.checkOut}</td>
                <td>{nights}</td>
                <td>{formatCurrency(b.pricePerNight || 0)}</td>
                <td>{formatCurrency(total)}</td>
                <td>{formatCurrency(paid)}</td>
                <td>{formatCurrency(remaining)}</td>
                <td>{formatCurrency(overpaid)}</td>
                <td>{statusLabel(b.status)}</td>
                <td>{sourceLabel(b.source)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="print-summary">
        <h3>შეჯამება</h3>
        <p>ჯამური შემოსავალი: {formatCurrency(monthStats.totalRevenue)}</p>
        <p>რეალურად მიღებული: {formatCurrency(monthStats.received)}</p>
        {(paidCash > 0 || paidBank > 0) && (
          <>
            <p>— ნაღდი: {formatCurrency(paidCash)}</p>
            <p>— საბანკო: {formatCurrency(paidBank)}</p>
          </>
        )}
        <p>დარჩენილი მისაღები: {formatCurrency(monthStats.remaining)}</p>
        <p>ზედმეტად მიღებული / ავანსი: {formatCurrency(monthStats.overpaid)}</p>
        <p>დაკავებული ღამეები: {monthStats.occupiedNights}</p>
        <p>დატვირთულობა: {monthStats.occupancy}%</p>
      </div>
    </div>
  )
}
