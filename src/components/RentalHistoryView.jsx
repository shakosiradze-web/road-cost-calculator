import { useState, useMemo } from 'react'
import { countNights, formatCurrency, getPaidTotal, getRoomDisplayName } from '../data/utils'
import { exportBookingsToCSV, loadBookings } from '../data/storage'
import { BOOKING_STATUSES } from '../data/defaults'

const statusLabel = (v) => BOOKING_STATUSES.find((s) => s.value === v)?.label || v

/** Uses same storage source as calendar/export: prop from App state (loaded via loadBookings). Fallback to loadBookings() when prop empty. */
function getBookingsSource(bookings) {
  const fromProp = Array.isArray(bookings) ? bookings : []
  if (fromProp.length > 0) return fromProp
  const fromStorage = loadBookings()
  return Array.isArray(fromStorage) ? fromStorage : []
}

export default function RentalHistoryView({ rooms, bookings, onBookingClick }) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [roomFilter, setRoomFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const filteredAndSorted = useMemo(() => {
    const dataSource = getBookingsSource(bookings)
    let list = [...dataSource]
    if (dateFrom) list = list.filter((b) => (b.checkOut || '') >= dateFrom)
    if (dateTo) list = list.filter((b) => (b.checkIn || '') <= dateTo)
    if (roomFilter) list = list.filter((b) => b.roomId === roomFilter)
    if (statusFilter) list = list.filter((b) => b.status === statusFilter)
    list.sort((a, b) => (b.checkIn || '').localeCompare(a.checkIn || ''))
    return list
  }, [bookings, dateFrom, dateTo, roomFilter, statusFilter])

  const handleExport = () => {
    const csv = exportBookingsToCSV(rooms, filteredAndSorted)
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hotel-history-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="rental-history-view">
      <h2 className="history-title">გაქირავებული ნომრების ისტორია</h2>

      <div className="history-filters">
        <div className="history-filter-group">
          <label>შესვლიდან</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div className="history-filter-group">
          <label>გასვლამდე</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
        <div className="history-filter-group">
          <label>ნომერი</label>
          <select value={roomFilter} onChange={(e) => setRoomFilter(e.target.value)}>
            <option value="">ყველა</option>
            {(rooms || []).map((r) => (
              <option key={r.id} value={r.id}>{getRoomDisplayName(r)}</option>
            ))}
          </select>
        </div>
        <div className="history-filter-group">
          <label>სტატუსი</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">ყველა</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="history-filter-group history-export">
          <button className="btn btn-primary" onClick={handleExport}>
            Export Excel
          </button>
        </div>
      </div>

      <div className="history-table-wrap">
        <table className="history-table">
          <thead>
            <tr>
              <th>ნომერი</th>
              <th>სტუმარი</th>
              <th>ტელეფონი</th>
              <th>შესვლა</th>
              <th>გასვლა</th>
              <th>ღამეები</th>
              <th>სულ თანხა</th>
              <th>გადახდილი</th>
              <th>დარჩენილი</th>
              <th>სტატუსი</th>
              <th>შენიშვნა</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={11} className="history-empty">
                  ჯავშნები ვერ მოიძებნა
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((b) => {
                const room = (rooms || []).find((r) => r.id === b.roomId)
                const nights = b.nights ?? countNights(b.checkIn, b.checkOut)
                const total = (b.pricePerNight || 0) * (nights || 0)
                const paid = getPaidTotal(b)
                const remaining = Math.max(0, total - paid)
                return (
                  <tr
                    key={b.id}
                    className={onBookingClick ? 'clickable' : ''}
                    onClick={() => onBookingClick?.(b)}
                  >
                    <td>{getRoomDisplayName(room)}</td>
                    <td>{b.guestName || '—'}</td>
                    <td>{b.phone || '—'}</td>
                    <td>{b.checkIn || '—'}</td>
                    <td>{b.checkOut || '—'}</td>
                    <td>{nights}</td>
                    <td>{formatCurrency(total)}</td>
                    <td className="received">{formatCurrency(paid)}</td>
                    <td className="remaining">{formatCurrency(remaining)}</td>
                    <td>{statusLabel(b.status)}</td>
                    <td className="note-cell">{b.note || '—'}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      <p className="history-count">
        ჯამი: {filteredAndSorted.length} ჯავშანი
      </p>
    </div>
  )
}
