import { getMonthName, formatCurrency } from '../data/utils'

export default function Dashboard({
  currentMonth,
  onMonthChange,
  onNewBooking,
  searchQuery,
  onSearchChange,
  stats,
  monthStats,
  onPrint,
  searchResultCount,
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
    <div className="dashboard no-print">
      <div className="dashboard-top">
        <div className="month-nav">
          <button className="btn btn-secondary" onClick={prevMonth}>წინა</button>
          <span className="month-label">{getMonthName(year, month)}</span>
          <button className="btn btn-secondary" onClick={nextMonth}>შემდეგი</button>
          <button className="btn btn-secondary" onClick={goToday}>დღეს</button>
        </div>
        <div className="dashboard-actions">
          <div className="search-wrap">
            <input
              type="text"
              className="search-input"
              placeholder="ძებნა: სახელი / ტელეფონი"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchResultCount != null && (
              <span className="search-result">მოიძებნა: {searchResultCount}</span>
            )}
          </div>
          <button className="btn btn-primary" onClick={onNewBooking}>
            ახალი ჯავშანი
          </button>
          <button className="btn btn-secondary" onClick={onPrint}>
            ბეჭდვა / PDF
          </button>
        </div>
      </div>
      <div className="stats-cards">
        <div className="stat-card">
          <span className="stat-label">სულ ნომრები</span>
          <span className="stat-value">{stats.totalRooms}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">დღეს დაკავებული</span>
          <span className="stat-value">{stats.todayOccupied}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">დღეს თავისუფალი</span>
          <span className="stat-value">{stats.todayFree}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">თვეში ჯამური შემოსავალი</span>
          <span className="stat-value">{formatCurrency(monthStats.totalRevenue)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">თვეში დარჩენილი მისაღები</span>
          <span className="stat-value">{formatCurrency(monthStats.remaining)}</span>
        </div>
      </div>
    </div>
  )
}
