/**
 * localStorage — ნომრები, ჯავშნები, მიმდინარე თვე
 * Export/Import JSON — backup
 */

import { getPaidTotal, countNights, getRoomDisplayName } from './utils'

const STORAGE_KEYS = {
  ROOMS: 'chalet_rooms',
  BOOKINGS: 'chalet_bookings',
  CURRENT_MONTH: 'chalet_current_month',
  SELECTED_DAY: 'chalet_selected_day',
  WEEKDAY_PRICE: 'chalet_weekday_price',
  WEEKEND_PRICE: 'chalet_weekend_price',
  AUTO_BACKUPS: 'chalet_auto_backups',
}

export function loadRooms() {
  try {
    const s = localStorage.getItem(STORAGE_KEYS.ROOMS)
    if (s) return JSON.parse(s)
  } catch (e) {}
  return null
}

export function saveRooms(rooms) {
  localStorage.setItem(STORAGE_KEYS.ROOMS, JSON.stringify(rooms))
}

export function loadBookings() {
  try {
    const s = localStorage.getItem(STORAGE_KEYS.BOOKINGS)
    if (s) return JSON.parse(s)
  } catch (e) {}
  return []
}

export function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings))
}

/**
 * Auto-backups for safety after booking create/edit/delete.
 * Stored as an array of: [{ json: <full backup json string>, createdAt: <iso> }, ...]
 * Only the latest 3 are kept.
 */
export function loadAutoBackups() {
  try {
    const s = localStorage.getItem(STORAGE_KEYS.AUTO_BACKUPS)
    if (!s) return []
    const parsed = JSON.parse(s)
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch (e) {
    return []
  }
}

function saveAutoBackups(list) {
  localStorage.setItem(STORAGE_KEYS.AUTO_BACKUPS, JSON.stringify(list))
}

export function pushAutoBackupSnapshot(backupJson) {
  const list = loadAutoBackups()
  const next = [{ json: backupJson, createdAt: new Date().toISOString() }, ...list]
  saveAutoBackups(next.slice(0, 3))
}

export function loadLatestAutoBackupJson() {
  const list = loadAutoBackups()
  return list[0]?.json || null
}

export function loadCurrentMonth() {
  try {
    const s = localStorage.getItem(STORAGE_KEYS.CURRENT_MONTH)
    if (s) return s
  } catch (e) {}
  return null
}

export function saveCurrentMonth(yearMonth) {
  localStorage.setItem(STORAGE_KEYS.CURRENT_MONTH, yearMonth)
}

export function loadSelectedDay() {
  try {
    const s = localStorage.getItem(STORAGE_KEYS.SELECTED_DAY)
    return s || null
  } catch (e) {}
  return null
}

export function saveSelectedDay(dateKey) {
  if (dateKey) localStorage.setItem(STORAGE_KEYS.SELECTED_DAY, dateKey)
}

export function loadPrices() {
  try {
    const wd = localStorage.getItem(STORAGE_KEYS.WEEKDAY_PRICE)
    const we = localStorage.getItem(STORAGE_KEYS.WEEKEND_PRICE)
    return { weekday: wd ? +wd : 150, weekend: we ? +we : 180 }
  } catch (e) {}
  return { weekday: 150, weekend: 180 }
}

export function savePrices(weekday, weekend) {
  localStorage.setItem(STORAGE_KEYS.WEEKDAY_PRICE, String(weekday))
  localStorage.setItem(STORAGE_KEYS.WEEKEND_PRICE, String(weekend))
}

export function exportData(rooms, bookings, prices = null) {
  return JSON.stringify({ rooms, bookings, prices, exportedAt: new Date().toISOString() }, null, 2)
}

/** Full backup: rooms, bookings, payments (inside bookings), settings */
export function exportFullBackup(rooms, bookings, prices, currentMonth, selectedDay) {
  const backup = {
    rooms: rooms || [],
    bookings: bookings || [],
    prices: prices || { weekday: 150, weekend: 180 },
    currentMonth: currentMonth || null,
    selectedDay: selectedDay || null,
    exportedAt: new Date().toISOString(),
  }
  return JSON.stringify(backup, null, 2)
}

/** Restore from full backup JSON */
export function importFullBackup(jsonStr) {
  try {
    const data = JSON.parse(jsonStr)
    if (!data.rooms || !Array.isArray(data.rooms) || !Array.isArray(data.bookings ?? [])) {
      return { ok: false, error: 'არასწორი ფორმატი - საჭიროა rooms და bookings' }
    }
    return {
      ok: true,
      rooms: data.rooms,
      bookings: data.bookings || [],
      prices: data.prices || null,
      currentMonth: data.currentMonth || null,
      selectedDay: data.selectedDay || null,
    }
  } catch (e) {
    return { ok: false, error: 'JSON გაშიფვრა ვერ მოხერხდა' }
  }
}

export function importData(jsonStr) {
  try {
    const data = JSON.parse(jsonStr)
    if (!data.rooms || !Array.isArray(data.rooms) || !Array.isArray(data.bookings ?? [])) {
      return { ok: false, error: 'არასწორი ფორმატი' }
    }
    return { ok: true, rooms: data.rooms, bookings: data.bookings || [] }
  } catch (e) {
    return { ok: false, error: 'JSON გაშიფვრა ვერ მოხერხდა' }
  }
}

function csvEscape(val) {
  if (val == null) return ''
  const s = String(val)
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"'
  return s
}

/** Export all bookings to CSV for Excel */
export function exportBookingsToCSV(rooms, bookings) {
  const cols = ['room', 'guestName', 'phone', 'checkIn', 'checkOut', 'nights', 'adults', 'children', 'totalPrice', 'paidAmount', 'remainingAmount', 'paymentStatus', 'bookingStatus', 'notes']
  const rows = [cols.join(',')]
  for (const b of bookings || []) {
    const room = (rooms || []).find((r) => r.id === b.roomId)
    const nights = b.nights ?? countNights(b.checkIn, b.checkOut)
    const totalPrice = (b.pricePerNight || 0) * (nights || 0)
    const paidAmount = getPaidTotal(b)
    const remainingAmount = Math.max(0, totalPrice - paidAmount)
    let paymentStatus = 'unpaid'
    if (paidAmount >= totalPrice) paymentStatus = 'paid'
    else if (paidAmount > 0) paymentStatus = 'partial'
    rows.push([
      csvEscape(getRoomDisplayName(room)),
      csvEscape(b.guestName),
      csvEscape(b.phone),
      csvEscape(b.checkIn),
      csvEscape(b.checkOut),
      csvEscape(nights),
      csvEscape(b.adultsCount ?? b.guestCount ?? 0),
      csvEscape(b.childrenCount ?? 0),
      csvEscape(totalPrice),
      csvEscape(paidAmount),
      csvEscape(remainingAmount),
      csvEscape(paymentStatus),
      csvEscape(b.status),
      csvEscape(b.note),
    ].join(','))
  }
  return rows.join('\r\n')
}
