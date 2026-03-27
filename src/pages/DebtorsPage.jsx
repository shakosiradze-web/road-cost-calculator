import { useEffect, useMemo, useState } from 'react';
import { KPICard } from '../components/ui/KPICard';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

function orderAmounts(row) {
  const total = Number(row.totalAmount) || 0;
  const paid = Number(row.paidAmount) || 0;
  const stored = Number(row.remainingAmount);
  const remaining =
    Number.isFinite(stored) && stored >= 0 ? Math.max(stored, 0) : Math.max(total - paid, 0);
  return { total, paid, remaining };
}

function debtorStatus(paid, remaining) {
  if (remaining <= 0) return 'გადახდილია';
  if (paid <= 0 && remaining > 0) return 'ვალშია';
  return 'ნაწილობრივ გადახდილია';
}

export function DebtorsPage() {
  const { state, reloadFromStorage } = useAppState();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('due_asc');

  useEffect(() => {
    reloadFromStorage();
  }, [reloadFromStorage]);

  useEffect(() => {
    const id = window.setInterval(() => reloadFromStorage(), 60_000);
    return () => window.clearInterval(id);
  }, [reloadFromStorage]);

  const enriched = useMemo(() => {
    const rows = state.concreteOrdersEntries || [];
    return rows.map((row) => {
      const { total, paid, remaining } = orderAmounts(row);
      return {
        row,
        total,
        paid,
        remaining,
        status: debtorStatus(paid, remaining),
        clientKey: String(row.client || '').trim().toLowerCase(),
        objectKey: String(row.objectAddress || '').trim().toLowerCase(),
      };
    });
  }, [state.concreteOrdersEntries]);

  const debtOnly = useMemo(() => enriched.filter((e) => e.remaining > 0), [enriched]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return debtOnly;
    return debtOnly.filter((e) => e.clientKey.includes(q) || e.objectKey.includes(q));
  }, [debtOnly, query]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortBy === 'remaining_desc') {
      copy.sort((a, b) => b.remaining - a.remaining);
    } else {
      copy.sort((a, b) => {
        const da = String(a.row.dueDate || '9999-12-31');
        const db = String(b.row.dueDate || '9999-12-31');
        return da.localeCompare(db);
      });
    }
    return copy;
  }, [filtered, sortBy]);

  const summary = useMemo(() => {
    const totalInvoiced = debtOnly.reduce((s, e) => s + e.total, 0);
    const totalPaid = debtOnly.reduce((s, e) => s + e.paid, 0);
    const totalRemaining = debtOnly.reduce((s, e) => s + e.remaining, 0);
    const uniqueClients = new Set(debtOnly.map((e) => e.clientKey).filter(Boolean));
    return {
      totalInvoiced,
      totalPaid,
      totalRemaining,
      debtorCount: uniqueClients.size,
    };
  }, [debtOnly]);

  return (
    <div className="page-stack">
      <div className="kpi-grid" style={{ gap: '0.75rem' }}>
        <KPICard title="ფაქტურირებული" value={formatGel(summary.totalInvoiced)} />
        <KPICard title="გადახდილი" value={formatGel(summary.totalPaid)} tone="success" />
        <KPICard title="დარჩენილი" value={formatGel(summary.totalRemaining)} tone="warning" />
        <KPICard title="დებიტორები" value={String(summary.debtorCount)} />
      </div>

      <TableCard title="ძებნა და დალაგება">
        <div className="form-grid" style={{ marginBottom: '0.25rem' }}>
          <label className="field field-span">
            <span className="field-label">ძებნა (კლიენტი ან ობიექტი)</span>
            <input className="field-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="მაგ. კომპანია, მისამართი..." />
          </label>
          <label className="field">
            <span className="field-label">დალაგება</span>
            <select className="field-input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="due_asc">გადახდის ვადა — უძველესი პირველად</option>
              <option value="remaining_desc">დარჩენილი თანხა — უმაღლესი პირველად</option>
            </select>
          </label>
        </div>
      </TableCard>

      <TableCard title="დებიტორების ბარათების სია">
        <p className="muted" style={{ marginTop: 0 }}>
          ნაჩვენებია მხოლოდ ჩანაწერები, სადაც დარჩენილი თანხა 0-ზე მეტია.
        </p>

        {sorted.length === 0 ? (
          <p className="muted center">დებიტორის ჩანაწერები არ არის (დარჩენილი თანხა 0-ზე მეტი).</p>
        ) : (
          <div className="page-stack" style={{ gap: '0.75rem' }}>
            {sorted.map(({ row, total, paid, remaining, status }) => (
              <section key={row.id} className="table-card">
                <div className="table-card-body">
                  <div className="form-grid">
                    <div className="field">
                      <span className="field-label">კლიენტი</span>
                      <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                        {row.client}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">ობიექტი / მისამართი</span>
                      <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                        {row.objectAddress}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">ბეტონის მარკა</span>
                      <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                        {row.grade}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">თარიღი</span>
                      <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                        {row.date}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">რაოდენობა (მ³)</span>
                      <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                        {formatNum(row.quantityM3, 3)}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">სულ თანხა</span>
                      <input className="field-input fw-600" value={formatGel(total)} readOnly />
                    </div>
                    <div className="field">
                      <span className="field-label">გადახდილი</span>
                      <input className="field-input" value={formatGel(paid)} readOnly />
                    </div>
                    <div className="field">
                      <span className="field-label">დარჩენილი</span>
                      <input className="field-input fw-600" value={formatGel(remaining)} readOnly />
                    </div>
                    <div className="field">
                      <span className="field-label">გადახდის ვადა</span>
                      <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                        {row.dueDate || '—'}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field-label">სტატუსი</span>
                      <input className="field-input" value={status} readOnly />
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </TableCard>
    </div>
  );
}
