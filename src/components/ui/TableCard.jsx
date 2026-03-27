export function TableCard({ title, actions, children, className = '' }) {
  return (
    <section className={['table-card', className].filter(Boolean).join(' ')}>
      <div className="table-card-head">
        <h2 className="table-card-title">{title}</h2>
        {actions ? <div className="table-card-actions">{actions}</div> : null}
      </div>
      <div className="table-card-body">{children}</div>
    </section>
  );
}
