import { useState, useRef } from 'react'
import {
  exportFullBackup,
  importFullBackup,
  exportBookingsToCSV,
  saveRooms,
  saveBookings,
  savePrices,
  saveCurrentMonth,
  saveSelectedDay,
} from '../data/storage'
import { getRoomDisplayName } from '../data/utils'

export default function SettingsModal({
  rooms,
  bookings,
  prices,
  currentMonth,
  selectedDayKey,
  onClose,
  onRoomsChange,
  onBookingsChange,
  onImport,
  onFullRestore,
  onLoadDemo,
  onClearAllBookings,
  onRestoreLatestAutoBackup,
}) {
  const [importError, setImportError] = useState(null)
  const restoreInputRef = useRef(null)

  const handleBackupJSON = () => {
    const json = exportFullBackup(rooms, bookings, prices, currentMonth, selectedDayKey)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hotel-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleRestoreJSON = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError(null)
    const reader = new FileReader()
    reader.onload = () => {
      const result = importFullBackup(reader.result)
      if (result.ok) {
        if (window.confirm('ნამდვილად გსურთ მონაცემების აღდგენა? მიმდინარე მონაცემები ჩანაცვლდება.')) {
          if (onFullRestore) {
            onFullRestore(result)
          } else if (onImport) {
            onImport(result.rooms, result.bookings)
          } else {
            onRoomsChange(result.rooms)
            onBookingsChange?.(result.bookings)
          }
          saveRooms(result.rooms)
          saveBookings(result.bookings)
          if (result.prices) savePrices(result.prices.weekday, result.prices.weekend)
          if (result.currentMonth) saveCurrentMonth(result.currentMonth)
          if (result.selectedDay) saveSelectedDay(result.selectedDay)
          onClose()
        }
      } else {
        setImportError(result.error || 'შეცდომა')
      }
      e.target.value = ''
    }
    reader.readAsText(file)
  }

  const handleExportExcel = () => {
    const csv = exportBookingsToCSV(rooms, bookings)
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hotel-bookings-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>პარამეტრები</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <h3>ნომრების მართვა</h3>
          <div className="rooms-edit-list">
            {rooms.map((r) => (
              <div key={r.id} className="room-edit-row">
                <input
                  type="text"
                  value={r.displayName ?? r.name}
                  onChange={(e) => {
                    const val = e.target.value
                    onRoomsChange(
                      rooms.map((x) => (x.id === r.id ? { ...x, name: val, displayName: val } : x))
                    )
                  }}
                  placeholder="სახელი"
                />
                <input
                  type="number"
                  min={1}
                  value={r.capacity}
                  onChange={(e) =>
                    onRoomsChange(
                      rooms.map((x) => (x.id === r.id ? { ...x, capacity: +e.target.value } : x))
                    )
                  }
                />
                <input
                  type="number"
                  min={0}
                  value={r.basePrice}
                  onChange={(e) =>
                    onRoomsChange(
                      rooms.map((x) => (x.id === r.id ? { ...x, basePrice: +e.target.value } : x))
                    )
                  }
                />
                <select
                  value={r.status}
                  onChange={(e) =>
                    onRoomsChange(
                      rooms.map((x) => (x.id === r.id ? { ...x, status: e.target.value } : x))
                    )
                  }
                >
                  <option value="active">აქტიური</option>
                  <option value="maintenance">რემონტზე</option>
                </select>
              </div>
            ))}
          </div>
          <p className="text-muted text-small">სვეტები: სახელი | ტევადობა | ფასი | სტატუსი</p>
          <h3>მონაცემები</h3>
          <div className="settings-actions" style={{ marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            {onLoadDemo && (
              <button
                className="btn btn-secondary"
                onClick={() => {
                  const ok = window.confirm('დარწმუნებული ხართ, რომ გსურთ დემო მონაცემების დაბრუნება? ეს ჩაანაცვლებს არსებულ ჯავშნებს.')
                  if (!ok) return
                  onLoadDemo()
                  onClose()
                }}
              >
                Reset demo data
              </button>
            )}
            {onClearAllBookings && (
              <button
                className="btn btn-danger"
                onClick={() => {
                  if (onClearAllBookings()) onClose()
                }}
              >
                Clear all bookings
              </button>
            )}
          </div>
          <h3>ბეკაპი და ექსპორტი</h3>
          <div className="settings-tools-area settings-actions">
            <button className="btn btn-primary" onClick={handleBackupJSON}>Backup JSON</button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleRestoreJSON}
            />
            <button className="btn btn-secondary" onClick={() => restoreInputRef.current?.click()}>Restore JSON</button>
            {onRestoreLatestAutoBackup && (
              <button
                className="btn btn-secondary"
                onClick={() => onRestoreLatestAutoBackup()}
                title="აღადგენს ბოლო ავტომატურ ბეკაპს"
              >
                ავტომატური ბეკაპის ბოლო ვერსიის აღდგენა
              </button>
            )}
            <button className="btn btn-secondary" onClick={handleExportExcel}>Export Excel</button>
          </div>
          <p className="text-muted text-small" style={{ marginTop: '0.5rem' }}>
            Backup — სრული მონაცემები; Restore — აღდგენა დადასტურების შემდეგ; Export Excel — ჯავშნების CSV.
          </p>
          {importError && <p className="error-text">{importError}</p>}
        </div>
      </div>
    </div>
  )
}
