import { useState, useEffect } from 'react'
import { countNights, formatCurrency, toDateKey, getRoomDisplayName } from '../data/utils'
import { BOOKING_STATUSES, BOOKING_SOURCES, PAYMENT_SOURCES } from '../data/defaults'

function sumPayments(payments) {
  if (!Array.isArray(payments)) return 0
  return payments.reduce((s, p) => s + (Number(p.amount) || 0), 0)
}

export default function BookingModal({ rooms, booking, prefill, defaultPrice = 150, onClose, onSave, onDelete }) {
  const isEdit = !!booking
  const [form, setForm] = useState({
    roomId: '',
    guestName: '',
    phone: '',
    adultsCount: 1,
    childrenCount: 0,
    checkIn: '',
    checkOut: '',
    pricePerNight: 150,
    payments: [],
    status: 'booked',
    source: 'other',
    note: '',
  })
  const [errors, setErrors] = useState({})

  const room = rooms.find((r) => r.id === form.roomId)
  const totalGuests = (form.adultsCount || 0) + (form.childrenCount || 0)
  const nights = countNights(form.checkIn, form.checkOut)
  const total = (form.pricePerNight || 0) * nights
  const paidTotal = sumPayments(form.payments)
  const remaining = Math.max(0, total - paidTotal)
  const overpaid = Math.max(0, paidTotal - total)
  let paymentStatus = 'unpaid'
  if (paidTotal >= total) paymentStatus = 'paid'
  else if (paidTotal > 0) paymentStatus = 'partial'

  useEffect(() => {
    if (booking) {
      const adults = booking.adultsCount ?? (booking.guestCount ?? 1)
      const children = booking.childrenCount ?? 0
      let payments = Array.isArray(booking.payments) ? [...booking.payments] : []
      if (payments.length === 0 && (booking.paidAmount || 0) > 0) {
        payments = [{ date: booking.checkIn || toDateKey(new Date()), amount: booking.paidAmount, source: 'ნაღდი', note: 'მიგრაცია' }]
      }
      setForm({
        roomId: booking.roomId,
        guestName: booking.guestName || '',
        phone: booking.phone || '',
        adultsCount: adults,
        childrenCount: children,
        checkIn: booking.checkIn || '',
        checkOut: booking.checkOut || '',
        pricePerNight: booking.pricePerNight ?? 150,
        payments,
        status: booking.status || 'booked',
        source: booking.source || 'other',
        note: booking.note || '',
      })
    } else if (prefill) {
      const r = prefill.roomId ? rooms.find((x) => x.id === prefill.roomId) : rooms[0]
      let checkOut = prefill.checkOut || ''
      if (prefill.checkIn && !checkOut) {
        const d = new Date(prefill.checkIn)
        d.setDate(d.getDate() + 1)
        checkOut = d.toISOString().slice(0, 10)
      }
      setForm({
        roomId: prefill.roomId || (rooms[0]?.id || ''),
        guestName: prefill.guestName || '',
        phone: prefill.phone || '',
        adultsCount: 1,
        childrenCount: 0,
        checkIn: prefill.checkIn || '',
        checkOut,
        pricePerNight: r?.basePrice ?? defaultPrice,
        payments: [],
        status: 'pending',
        source: 'other',
        note: prefill.note || '',
      })
    }
  }, [booking, prefill, rooms, defaultPrice])

  useEffect(() => {
    if (form.roomId) {
      const r = rooms.find((x) => x.id === form.roomId)
      if (r && !form.checkIn && !form.checkOut) setForm((f) => ({ ...f, pricePerNight: r.basePrice }))
    }
  }, [form.roomId])

  const validate = () => {
    const e = {}
    if (!form.roomId) e.roomId = 'აირჩიეთ ნომერი'
    if (!form.guestName?.trim()) e.guestName = 'სტუმრის სახელი სავალდებულოა'
    if (!form.checkIn) e.checkIn = 'Check-in სავალდებულოა'
    if (!form.checkOut) e.checkOut = 'Check-out სავალდებულოა'
    if (form.checkIn && form.checkOut) {
      const n = countNights(form.checkIn, form.checkOut)
      if (n < 1) e.checkOut = 'Check-out უნდა იყოს check-in-ზე მინიმუმ 1 დღის შემდეგ'
    }
    if (totalGuests < 1) e.guests = 'მინიმუმ 1 სტუმარი (უფროსი ან ბავშვი)'
    if ((form.pricePerNight || 0) < 0) e.pricePerNight = 'ფასი უარყოფითი არ უნდა იყოს'
    const hasNegative = (form.payments || []).some((p) => (Number(p.amount) || 0) < 0)
    if (hasNegative) e.payments = 'გადახდის თანხა უარყოფითი არ უნდა იყოს'
    const r = rooms.find((x) => x.id === form.roomId)
    if (r?.status === 'maintenance') e.roomId = 'ნომერი რემონტზეა'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = () => {
    if (!validate()) return
    const payments = Array.isArray(form.payments)
      ? form.payments
        .filter((p) => (Number(p.amount) || 0) > 0)
        .map((p) => ({
          date: p.date || form.checkIn || toDateKey(new Date()),
          amount: Number(p.amount) || 0,
          source: p.source === 'ნაღდი' || p.source === 'საბანკო' ? p.source : 'ნაღდი',
          note: (p.note || '').trim(),
        }))
      : []
    const adultsCount = Math.max(0, form.adultsCount || 0)
    const childrenCount = Math.max(0, form.childrenCount || 0)
    const totalGuests = adultsCount + childrenCount
    const result = onSave(
      {
        roomId: form.roomId,
        guestName: form.guestName.trim(),
        phone: form.phone?.trim() || '',
        adultsCount,
        childrenCount,
        totalGuests,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        pricePerNight: Number(form.pricePerNight) || 0,
        payments,
        status: form.status,
        source: form.source,
        note: form.note?.trim() || '',
      },
      booking?.id
    )
    if (result.ok) {
      onClose()
    } else {
      setErrors({ submit: result.error })
    }
  }

  const handleDelete = () => {
    if (isEdit && window.confirm('ნამდვილად გსურთ ჯავშნის წაშლა?')) {
      onDelete(booking.id)
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'ჯავშნის რედაქტირება' : 'ახალი ჯავშანი'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {errors.submit && <div className="error-banner">{errors.submit}</div>}
          <div className="form-grid">
            <div className="form-group">
              <label>ნომერი *</label>
              <select
                value={form.roomId}
                onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))}
                className={errors.roomId ? 'invalid' : ''}
              >
                <option value="">აირჩიეთ</option>
                {rooms.filter((r) => r.status === 'active' || r.id === form.roomId).map((r) => (
                  <option key={r.id} value={r.id}>{getRoomDisplayName(r)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>სტუმრის სახელი და გვარი *</label>
              <input
                type="text"
                value={form.guestName}
                onChange={(e) => setForm((f) => ({ ...f, guestName: e.target.value }))}
                placeholder="სახელი გვარი"
                className={errors.guestName ? 'invalid' : ''}
              />
            </div>
            <div className="form-group">
              <label>ტელეფონი</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+995..."
              />
            </div>
            <div className={`form-group ${errors.guests ? 'invalid' : ''}`}>
              <label>უფროსების რაოდენობა</label>
              <input
                type="number"
                min={0}
                value={form.adultsCount}
                onChange={(e) => setForm((f) => ({ ...f, adultsCount: Math.max(0, +e.target.value) }))}
                className={errors.guests ? 'invalid' : ''}
              />
            </div>
            <div className={`form-group ${errors.guests ? 'invalid' : ''}`}>
              <label>ბავშვების რაოდენობა</label>
              <input
                type="number"
                min={0}
                value={form.childrenCount}
                onChange={(e) => setForm((f) => ({ ...f, childrenCount: Math.max(0, +e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label>სულ სტუმრები</label>
              <input type="text" value={totalGuests} readOnly disabled />
            </div>
            <div className="form-group">
              <label>Check-in *</label>
              <input
                type="date"
                value={form.checkIn}
                onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))}
                className={errors.checkIn ? 'invalid' : ''}
              />
            </div>
            <div className="form-group">
              <label>Check-out *</label>
              <input
                type="date"
                value={form.checkOut}
                onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))}
                className={errors.checkOut ? 'invalid' : ''}
              />
            </div>
            <div className="form-group">
              <label>ღამეების რაოდენობა</label>
              <input type="text" value={nights} readOnly disabled />
            </div>
            <div className="form-group">
              <label>ღამის ფასი (₾) *</label>
              <input
                type="number"
                min={0}
                value={form.pricePerNight}
                onChange={(e) => setForm((f) => ({ ...f, pricePerNight: +e.target.value }))}
                className={errors.pricePerNight ? 'invalid' : ''}
              />
            </div>
            <div className="form-group">
              <label>ჯამური თანხა</label>
              <input type="text" value={formatCurrency(total)} readOnly disabled />
            </div>
          </div>
          <div className={`form-group full-width ${errors.payments ? 'invalid' : ''}`}>
            <label>გადახდები</label>
            <div className="payments-section">
              {(form.payments || []).map((p, idx) => (
                <div key={idx} className="payment-row">
                  <input
                    type="date"
                    value={p.date || ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payments: f.payments.map((x, i) => (i === idx ? { ...x, date: e.target.value } : x)),
                      }))
                    }
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="თანხა"
                    value={p.amount ?? ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payments: f.payments.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x)),
                      }))
                    }
                  />
                  <select
                    value={p.source === 'ნაღდი' || p.source === 'საბანკო' ? p.source : 'ნაღდი'}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payments: f.payments.map((x, i) => (i === idx ? { ...x, source: e.target.value } : x)),
                      }))
                    }
                  >
                    {PAYMENT_SOURCES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="შენიშვნა"
                    value={p.note || ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        payments: f.payments.map((x, i) => (i === idx ? { ...x, note: e.target.value } : x)),
                      }))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-icon payment-remove"
                    onClick={() => setForm((f) => ({ ...f, payments: f.payments.filter((_, i) => i !== idx) }))}
                    title="წაშლა"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm add-payment-btn"
                onClick={() => {
                  const defaultDate = form.checkIn || toDateKey(new Date())
                  setForm((f) => ({
                    ...f,
                    payments: [...(f.payments || []), { date: defaultDate, amount: '', source: 'ნაღდი', note: '' }],
                  }))
                }}
              >
                + გადახდის დამატება
              </button>
            </div>
            <div className="payment-summary">
              <span>სულ გადახდილი: {formatCurrency(paidTotal)}</span>
              <span>დარჩენილი: {formatCurrency(remaining)}</span>
              {overpaid > 0 && <span>ზედმეტი: {formatCurrency(overpaid)}</span>}
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>ჯავშნის სტატუსი</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              >
                {BOOKING_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>წყარო</label>
              <select
                value={form.source}
                onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}
              >
                {BOOKING_SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group full-width">
            <label>შენიშვნა</label>
            <textarea
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              rows={2}
            />
          </div>
        </div>
        <div className="modal-footer">
          {isEdit && (
            <button className="btn btn-danger" onClick={handleDelete}>წაშლა</button>
          )}
          <div className="modal-footer-right">
            <button className="btn btn-secondary" onClick={onClose}>გაუქმება</button>
            <button className="btn btn-primary" onClick={handleSave}>შენახვა</button>
          </div>
        </div>
      </div>
    </div>
  )
}
