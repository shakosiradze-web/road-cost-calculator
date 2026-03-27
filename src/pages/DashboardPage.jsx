import { useMemo } from 'react';
import { KPICard } from '../components/ui/KPICard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum, todayKa } from '../lib/format';

export function DashboardPage() {
  const { state } = useAppState();

  const kpis = useMemo(() => {
    const lowStock = state.stockItems.filter((r) => Number(r.quantity) < Number(r.minStock || 0)).length;
    const today = new Date().toDateString();
    const prodToday = state.productionEntries.filter((p) => new Date(p.date).toDateString() === today);
    const m3Today = prodToday.reduce((s, p) => s + Number(p.m3 || 0), 0);
    const debt = state.receivableEntries.reduce((s, r) => {
      const amt = Number(r.amount || 0);
      const paid = Number(r.paid || 0);
      return s + Math.max(0, amt - paid);
    }, 0);
    const cashToday = state.cashEntries
      .filter((c) => new Date(c.date).toDateString() === today)
      .reduce((s, c) => s + (c.type === 'income' ? 1 : -1) * Number(c.amount || 0), 0);
    return { lowStock, m3Today, debt, cashToday };
  }, [state]);

  return (
    <div className="page-stack">
      <p className="muted intro-line">{todayKa()}</p>
      <div className="kpi-grid">
        <KPICard
          title="საწყობი — დაბალი ნაშთი"
          value={String(kpis.lowStock)}
          hint="პოზიციები მინ. ზღვარს ქვემოთ"
          tone={kpis.lowStock > 0 ? 'warning' : 'success'}
        />
        <KPICard title="დღევანდელი წარმოება" value={`${formatNum(kpis.m3Today, 2)} მ³`} hint="ჩანაწერების ჯამი" />
        <KPICard title="დებიტორების ნაშთი" value={formatGel(kpis.debt)} hint="გადასახდელი ჯამი" />
        <KPICard
          title="სალარო დღეს (წმინდა)"
          value={formatGel(kpis.cashToday)}
          hint="შემოსავალი − ხარჯი"
        />
      </div>
      <div className="hint-box">
        <strong>შენიშვნა:</strong> ეს ინტერფეისი მუშაობს ლოკალურად. მომავალ ეტაპზე შეიძლება დაუკავშირდეს ბექზე API-ს.
      </div>
    </div>
  );
}
