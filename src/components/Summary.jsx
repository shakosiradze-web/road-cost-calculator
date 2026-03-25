import { formatCurrency, getMonthName } from '../data/utils'

export default function Summary({ monthStats, year, month }) {
  return (
    <div className="summary no-print">
      <h3>შეჯამება — {getMonthName(year, month)}</h3>
      <div className="summary-grid">
        <div className="summary-item">
          <span className="summary-label">ჯამური შემოსავალი</span>
          <span className="summary-value">{formatCurrency(monthStats.totalRevenue)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">მიღებული თანხა</span>
          <span className="summary-value">{formatCurrency(monthStats.received)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">დარჩენილი მისაღები</span>
          <span className="summary-value">{formatCurrency(monthStats.remaining)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">დაკავებული ღამეები</span>
          <span className="summary-value">{monthStats.occupiedNights}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">თავისუფალი ღამეები</span>
          <span className="summary-value">{monthStats.freeNights}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">დატვირთულობა</span>
          <span className="summary-value">{monthStats.occupancy}%</span>
        </div>
      </div>
    </div>
  )
}
