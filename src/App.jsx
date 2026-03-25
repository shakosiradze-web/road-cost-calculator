import { useState, useEffect, useCallback, useRef } from 'react'
import {
  loadRooms,
  saveRooms,
  loadBookings,
  saveBookings,
  loadCurrentMonth,
  saveCurrentMonth,
  loadSelectedDay,
  saveSelectedDay,
  loadPrices,
  savePrices,
  importFullBackup,
  exportFullBackup,
  pushAutoBackupSnapshot,
  loadLatestAutoBackupJson,
} from './data/storage'
import { createDefaultRooms } from './data/defaults'
import { createDummyBookings } from './data/dummyData'
import { hasConflict } from './data/conflict'
import {
  countNights,
  getEffectiveStatus,
  toDateKey,
  isDateInRange,
  getNightsInMonth,
  formatCurrency,
  getMonthName,
  getPaidTotal,
  getReceivedInMonth,
} from './data/utils'
import TopBar from './components/TopBar'
import CalendarGrid from './components/CalendarGrid'
import BookingModal from './components/BookingModal'
import SettingsModal from './components/SettingsModal'
import ManageRoomsModal from './components/ManageRoomsModal'
import SummaryPanel from './components/SummaryPanel'
import PrintReport from './components/PrintReport'
import RentalHistoryView from './components/RentalHistoryView'
import './App.css'

function getYearMonth(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function initRooms() {
  let r = loadRooms()
  if (!r || !Array.isArray(r) || r.length === 0) {
    r = createDefaultRooms()
  } else {
    r = r.map((room) => ({
      ...room,
      displayName: room.displayName || room.name || `ნომერი ${room.number || room.id?.replace?.(/^room-/, '') || room.id}`,
      name: room.name || room.displayName || `ნომერი ${room.number || room.id?.replace?.(/^room-/, '') || room.id}`,
    }))
  }
  return r
}

function App() {
  const [rooms, setRooms] = useState(initRooms)
  const [bookings, setBookings] = useState(() => {
    const b = loadBookings()
    return Array.isArray(b) ? b : []
  })
  const [currentMonth, setCurrentMonth] = useState(() => loadCurrentMonth() || getYearMonth(new Date()))
  const [selectedDayKey, setSelectedDayKeyState] = useState(() => loadSelectedDay() || toDateKey(new Date()))
  const setSelectedDayKey = useCallback((key) => {
    setSelectedDayKeyState(key)
    if (key) saveSelectedDay(key)
  }, [])
  const [filter, setFilter] = useState('all')
  const [prices, setPrices] = useState({ weekday: 150, weekend: 180 })
  const [modalBooking, setModalBooking] = useState(null)
  const [modalPrefill, setModalPrefill] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const [showManageRooms, setShowManageRooms] = useState(false)
  const [printMode, setPrintMode] = useState(false)
  const [viewMode, setViewMode] = useState('calendar')
  const restoreFileInputRef = useRef(null)
  const autoBackupPendingRef = useRef(false)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayKey = toDateKey(today)

  useEffect(() => {
    const p = loadPrices()
    setPrices(p)
  }, [])

  useEffect(() => {
    if (rooms.length > 0) saveRooms(rooms)
  }, [rooms])

  useEffect(() => {
    saveBookings(bookings)
  }, [bookings])

  // Auto-backup safety: only snapshot after explicit booking create/edit/delete.
  useEffect(() => {
    if (!autoBackupPendingRef.current) return
    autoBackupPendingRef.current = false
    const backupJson = exportFullBackup(rooms, bookings, prices, currentMonth, selectedDayKey)
    pushAutoBackupSnapshot(backupJson)
  }, [bookings, rooms, prices, currentMonth, selectedDayKey])

  useEffect(() => {
    saveCurrentMonth(currentMonth)
  }, [currentMonth])

  const handlePricesChange = useCallback((weekday, weekend) => {
    setPrices({ weekday, weekend })
    savePrices(weekday, weekend)
  }, [])

  const saveBooking = useCallback((data, editId) => {
    const nights = countNights(data.checkIn, data.checkOut)
    if (nights < 1) return { ok: false, error: 'Check-out უნდა იყოს check-in-ზე მინიმუმ 1 დღის შემდეგ' }
    const totalGuests = (data.adultsCount ?? 0) + (data.childrenCount ?? 0)
    if (totalGuests < 1) return { ok: false, error: 'მინიმუმ 1 სტუმარი (უფროსი ან ბავშვი)' }

    const room = rooms.find((r) => r.id === data.roomId)
    if (!room) return { ok: false, error: 'ნომერი ვერ მოიძებნა' }
    if (room.status === 'maintenance') return { ok: false, error: 'ნომერი რემონტზეა, ჯავშანი დაუშვებელია' }

    const total = (data.pricePerNight || 0) * nights
    const paid = Array.isArray(data.payments) && data.payments.length > 0
      ? data.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
      : (data.paidAmount || 0)
    const remaining = Math.max(0, total - paid)

    let status = data.status
    if (['checked_in', 'checked_out', 'cancelled'].includes(status)) {
      // manual status - keep as is
    } else {
      if (remaining === 0) status = 'paid'
      else if (paid > 0) status = 'partial'
      else status = 'pending'
    }

    const payload = { ...data, nights, status, paidAmount: paid }

    if (editId) {
      if (hasConflict(data.roomId, data.checkIn, data.checkOut, editId, bookings)) {
        return { ok: false, error: 'ამ პერიოდში უკვე არსებობს აქტიური ჯავშანი' }
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === editId ? { ...b, ...payload } : b))
      )
      autoBackupPendingRef.current = true
    } else {
      if (hasConflict(data.roomId, data.checkIn, data.checkOut, null, bookings)) {
        return { ok: false, error: 'ამ პერიოდში უკვე არსებობს აქტიური ჯავშანი' }
      }
      setBookings((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, ...payload, createdAt: new Date().toISOString() },
      ])
      autoBackupPendingRef.current = true
    }
    return { ok: true }
  }, [rooms, bookings])

  const deleteBooking = useCallback((id) => {
    setBookings((prev) => prev.filter((b) => b.id !== id))
    autoBackupPendingRef.current = true
  }, [])

  const updateRooms = useCallback((newRooms) => {
    setRooms(newRooms)
  }, [])

  const handleImport = useCallback((newRooms, newBookings) => {
    setRooms(newRooms)
    setBookings(newBookings || [])
  }, [])

  const handleFullRestore = useCallback((data) => {
    setRooms(data.rooms)
    setBookings(data.bookings || [])
    if (data.prices) {
      setPrices(data.prices)
      savePrices(data.prices.weekday, data.prices.weekend)
    }
    if (data.currentMonth) {
      setCurrentMonth(data.currentMonth)
      saveCurrentMonth(data.currentMonth)
    }
    if (data.selectedDay) {
      setSelectedDayKeyState(data.selectedDay)
      saveSelectedDay(data.selectedDay)
    }
  }, [])

  const handleLoadDemo = useCallback(() => {
    setBookings(createDummyBookings(rooms))
  }, [rooms])

  const handleClearAllBookings = useCallback(() => {
    const first = window.confirm('ეს წაშლის ყველა ჯავშანს (ყველა ნომერი/ყველა თარიღი). გაგრძელება?')
    if (first) {
      const second = window.confirm('დარწმუნებული ხართ? ყველა ჯავშანი საბოლოოდ წაიშლება და ჩანაცვლდება ცარიელი მონაცემებით.')
      if (!second) return false
      setBookings([])
      autoBackupPendingRef.current = true
      return true
    }
    return false
  }, [])

  const handleRestoreFromBackup = useCallback((e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = importFullBackup(reader.result)
      if (result.ok) {
        if (window.confirm('ნამდვილად გსურთ მონაცემების აღდგენა? მიმდინარე მონაცემები ჩანაცვლდება.')) {
          handleFullRestore(result)
        }
      }
      e.target.value = ''
    }
    reader.readAsText(file)
  }, [handleFullRestore])

  const handleRestoreLatestAutoBackup = useCallback(() => {
    const latestJson = loadLatestAutoBackupJson()
    if (!latestJson) {
      window.alert('ავტომატური ბეკაპი ჯერ არ არის.')
      return
    }
    if (!window.confirm('აღადგინო ბოლო ავტომატური ბეკაპი? ეს ჩაანაცვლებს არსებულ მონაცემებს.')) return
    const result = importFullBackup(latestJson)
    if (result.ok) {
      handleFullRestore(result)
    } else {
      window.alert(result.error || 'აღდგენა ვერ მოხერხდა.')
    }
  }, [handleFullRestore])

  const [year, month] = currentMonth.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const activeRooms = rooms.filter((r) => r.status === 'active')

  const monthStats = {
    totalRevenue: 0,
    received: 0,
    remaining: 0,
    occupiedNights: 0,
    freeNights: 0,
    occupancy: 0,
    bookingCount: 0,
  }

  for (const b of bookings) {
    const eff = getEffectiveStatus(b, today)
    if (eff === 'cancelled') continue
    const nightsInMonth = getNightsInMonth(b, year, month)
    if (nightsInMonth === 0) continue
    monthStats.totalRevenue += (b.pricePerNight || 0) * nightsInMonth
    monthStats.bookingCount++
    monthStats.occupiedNights += nightsInMonth
  }

  monthStats.received = getReceivedInMonth(bookings, year, month)
  monthStats.remaining = Math.max(0, monthStats.totalRevenue - monthStats.received)
  monthStats.overpaid = 0
  for (const b of bookings) {
    const eff = getEffectiveStatus(b, today)
    if (eff === 'cancelled') continue
    const nightsInMonth = getNightsInMonth(b, year, month)
    if (nightsInMonth === 0) continue
    const total = (b.pricePerNight || 0) * (b.nights || countNights(b.checkIn, b.checkOut))
    const paid = getPaidTotal(b)
    monthStats.overpaid += Math.max(0, paid - total)
  }

  monthStats.freeNights = Math.max(0, activeRooms.length * daysInMonth - monthStats.occupiedNights)
  monthStats.occupancy =
    activeRooms.length * daysInMonth > 0
      ? Math.round((monthStats.occupiedNights / (activeRooms.length * daysInMonth)) * 100)
      : 0

  return (
    <div className={printMode ? 'app print-mode' : 'app'}>
      <header className="app-header no-print">
        <h1 className="app-title">Chalet in Bakuriani</h1>
        <div className="header-buttons">
          <button
            className={`btn btn-sm ${viewMode === 'calendar' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('calendar')}
          >
            კალენდარი
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'history' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('history')}
          >
            ისტორია
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowManageRooms(true)}>
            ნომრების მართვა
          </button>
          <input
            ref={restoreFileInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleRestoreFromBackup}
          />
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => restoreFileInputRef.current?.click()}
            title="Backup ფაილის აღდგენა"
          >
            Backup-ის აღდგენა
          </button>
          <button className="btn-icon settings-btn" onClick={() => setShowSettings(true)} title="პარამეტრები">
            ⚙
          </button>
        </div>
      </header>

      {viewMode === 'calendar' && (
        <TopBar
          currentMonth={currentMonth}
          onMonthChange={setCurrentMonth}
          weekdayPrice={prices.weekday}
          weekendPrice={prices.weekend}
          onPricesChange={handlePricesChange}
          onNewBooking={() => {
            setModalPrefill(selectedDayKey ? { checkIn: selectedDayKey } : {})
            setModalBooking(null)
          }}
          onPrint={() => setPrintMode(true)}
        />
      )}

      {!printMode && viewMode === 'history' && (
        <div className="main-content">
          <RentalHistoryView
            rooms={rooms}
            bookings={bookings}
            onBookingClick={(b) => {
              setModalBooking(b)
              setModalPrefill(null)
            }}
          />
        </div>
      )}

      {!printMode && viewMode === 'calendar' && (
        <>
          <div className="filters no-print">
            <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>ყველა</button>
            <button className={`filter-btn ${filter === 'free' ? 'active' : ''}`} onClick={() => setFilter('free')}>თავისუფალი</button>
            <button className={`filter-btn ${filter === 'booked' ? 'active' : ''}`} onClick={() => setFilter('booked')}>დაჯავშნილი</button>
            <button className={`filter-btn ${filter === 'paid' ? 'active' : ''}`} onClick={() => setFilter('paid')}>გადახდილი</button>
            <button className={`filter-btn ${filter === 'problem' ? 'active' : ''}`} onClick={() => setFilter('problem')}>პრობლემური</button>
          </div>

          <div className="top-summary no-print">
            <div className="top-summary-box">
              <span className="top-summary-label">ჯავშნების სრული ღირებულება</span>
              <span className="top-summary-value">{formatCurrency(monthStats.totalRevenue)}</span>
            </div>
            <div className="top-summary-box">
              <span className="top-summary-label">რეალურად მიღებული</span>
              <span className="top-summary-value received">{formatCurrency(monthStats.received)}</span>
            </div>
            <div className="top-summary-box">
              <span className="top-summary-label">დარჩენილი მისაღები</span>
              <span className="top-summary-value remaining">{formatCurrency(monthStats.remaining)}</span>
            </div>
            <div className="top-summary-box">
              <span className="top-summary-label">ზედმეტად მიღებული / ავანსი</span>
              <span className="top-summary-value overpaid">{formatCurrency(monthStats.overpaid)}</span>
            </div>
          </div>

          <div className="main-content">
            <div className="calendar-area">
              <CalendarGrid
                rooms={rooms}
                bookings={bookings}
                filter={filter}
                currentMonth={currentMonth}
                todayKey={todayKey}
                selectedDayKey={selectedDayKey}
                getEffectiveStatus={getEffectiveStatus}
                today={today}
                weekdayPrice={prices.weekday}
                weekendPrice={prices.weekend}
                onCellClick={(room, dateKey, booking) => {
                  if (booking) {
                    setModalBooking(booking)
                    setModalPrefill(null)
                  } else {
                    setModalPrefill({ roomId: room.id, checkIn: dateKey })
                    setModalBooking(null)
                  }
                }}
                onDaySelect={setSelectedDayKey}
              />
            </div>
            <SummaryPanel
              rooms={rooms}
              bookings={bookings}
              selectedDayKey={selectedDayKey}
              currentMonth={currentMonth}
              todayKey={todayKey}
              today={today}
            />
          </div>
        </>
      )}

      {printMode && (
        <>
          <div className="print-preview">
            <PrintReport rooms={rooms} bookings={bookings} year={year} month={month} monthStats={monthStats} />
          </div>
          <div className="print-overlay no-print">
            <button className="btn btn-primary" onClick={() => window.print()}>ბეჭდვა / PDF</button>
            <button className="btn btn-secondary" onClick={() => setPrintMode(false)}>დახურვა</button>
          </div>
        </>
      )}

      {(modalBooking !== null || modalPrefill !== null) && (
        <BookingModal
          rooms={rooms}
          booking={modalBooking}
          prefill={modalPrefill}
          defaultPrice={prices.weekday}
          onClose={() => {
            setModalBooking(null)
            setModalPrefill(null)
          }}
          onSave={saveBooking}
          onDelete={deleteBooking}
        />
      )}

      {showManageRooms && (
        <ManageRoomsModal
          rooms={rooms}
          onClose={() => setShowManageRooms(false)}
          onSave={updateRooms}
        />
      )}

      {showSettings && (
        <SettingsModal
          rooms={rooms}
          bookings={bookings}
          prices={prices}
          currentMonth={currentMonth}
          selectedDayKey={selectedDayKey}
          onClose={() => setShowSettings(false)}
          onRoomsChange={updateRooms}
          onImport={handleImport}
          onFullRestore={handleFullRestore}
          onLoadDemo={handleLoadDemo}
          onClearAllBookings={handleClearAllBookings}
          onRestoreLatestAutoBackup={handleRestoreLatestAutoBackup}
        />
      )}
    </div>
  )
}

export default App
