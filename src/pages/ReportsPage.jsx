import { useMemo } from 'react';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

export function ReportsPage() {
  const { state } = useAppState();

  const summary = useMemo(() => {
    const prodM3 = state.productionEntries.reduce((s, p) => s + Number(p.m3 || 0), 0);
    const salesTotal = state.salesEntries.reduce((s, x) => s + Number(x.total || 0), 0);
    const debt = state.receivableEntries.reduce((s, r) => s + Math.max(0, Number(r.amount) - Number(r.paid)), 0);
    const cashIn = state.cashEntries.filter((c) => c.type === 'income').reduce((s, c) => s + Number(c.amount), 0);
    const cashOut = state.cashEntries.filter((c) => c.type === 'expense').reduce((s, c) => s + Number(c.amount), 0);
    return { prodM3, salesTotal, debt, cashIn, cashOut };
  }, [state]);

  return (
    <div className="page-stack">
      <TableCard title="შეჯამება (ლოკალური მონაცემები)">
        <div className="report-summary">
          <div className="report-line">
            <span>სულ წარმოებული მ³ (რეესტრიდან)</span>
            <strong>{formatNum(summary.prodM3, 2)} მ³</strong>
          </div>
          <div className="report-line">
            <span>გაყიდვების ჯამი (ინვოისების ჯამი)</span>
            <strong>{formatGel(summary.salesTotal)}</strong>
          </div>
          <div className="report-line">
            <span>დებიტორების ნაშთი</span>
            <strong>{formatGel(summary.debt)}</strong>
          </div>
          <div className="report-line">
            <span>სალარო — შემოსავალი / ხარჯი (სულ)</span>
            <strong>
              {formatGel(summary.cashIn)} / {formatGel(summary.cashOut)}
            </strong>
          </div>
        </div>
        <p className="muted">
          სრული ფინანსური ანგარიშგება და ექსპორტი Excel-ში დაემატება შემდეგ ეტაპზე (API + ფილტრები).
        </p>
      </TableCard>
    </div>
  );
}
