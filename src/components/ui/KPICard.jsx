export function KPICard({ title, value, hint, tone = 'default' }) {
  const toneClass = tone === 'warning' ? 'kpi-warning' : tone === 'danger' ? 'kpi-danger' : tone === 'success' ? 'kpi-success' : '';
  return (
    <div className={`kpi-card ${toneClass}`.trim()}>
      <div className="kpi-title">{title}</div>
      <div className="kpi-value">{value}</div>
      {hint ? <div className="kpi-hint">{hint}</div> : null}
    </div>
  );
}
