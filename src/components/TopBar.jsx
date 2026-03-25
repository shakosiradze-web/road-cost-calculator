import { getMonthName } from '../data/utils'

export default function TopBar({
  currentMonth,
  onMonthChange,
  weekdayPrice,
  weekendPrice,
  onPricesChange,
  onNewBooking,
  onPrint,
}) {
  const [year, month] = currentMonth.split('-').map(Number)

  const prevMonth = () => {
    const d = new Date(year, month - 2, 1)
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const nextMonth = () => {
    const d = new Date(year, month, 1)
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const goToday = () => {
    const d = new Date()
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <div className="month-selector">
          <button className="btn-icon" onClick={prevMonth} title="წინა თვე">‹</button>
          <span className="month-display">{getMonthName(year, month)}</span>
          <button className="btn-icon" onClick={nextMonth} title="შემდეგი თვე">›</button>
          <button className="btn-today" onClick={goToday}>დღეს</button>
        </div>
      </div>
      <div className="topbar-center">
        <div className="quick-prices">
          <label>
            <span className="price-label">ჩვეულებრივი (₾)</span>
            <input
              type="number"
              min={0}
              value={weekdayPrice}
              onChange={(e) => onPricesChange(+e.target.value, weekendPrice)}
            />
          </label>
          <label>
            <span className="price-label">უიქენდი (₾)</span>
            <input
              type="number"
              min={0}
              value={weekendPrice}
              onChange={(e) => onPricesChange(weekdayPrice, +e.target.value)}
            />
          </label>
        </div>
      </div>
      <div className="topbar-right">
        <button className="btn btn-primary" onClick={onNewBooking}>ახალი ჯავშანი</button>
        <button className="btn btn-secondary" onClick={onPrint}>ბეჭდვა / PDF</button>
      </div>
    </header>
  )
}
