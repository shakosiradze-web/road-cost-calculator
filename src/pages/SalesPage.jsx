import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

const STATUSES = ['დასათვლელი', 'გადახდილი', 'ნაწილობრივ'];

export function SalesPage() {
  const { state, addSale } = useAppState();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customer, setCustomer] = useState('');
  const [project, setProject] = useState('');
  const [m3, setM3] = useState('');
  const [pricePerM3, setPricePerM3] = useState('');
  const [vatPercent, setVatPercent] = useState('18');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [status, setStatus] = useState('დასათვლელი');

  const submit = (e) => {
    e.preventDefault();
    const q = Number(m3);
    const p = Number(pricePerM3);
    if (!customer.trim() || !q || p < 0) return;
    const sub = q * p;
    const vat = sub * (Number(vatPercent) / 100);
    const total = sub + vat;
    addSale({
      date,
      customer: customer.trim(),
      project: project.trim(),
      m3: q,
      pricePerM3: p,
      subtotal: sub,
      vatPercent: Number(vatPercent),
      vat,
      total,
      invoiceNo: invoiceNo.trim(),
      status,
    });
    setCustomer('');
    setProject('');
    setM3('');
    setInvoiceNo('');
  };

  return (
    <div className="page-stack">
      <TableCard title="გაყიდვა / ინვოისის შედგენა (სწრაფი ჩანაწერი)">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">თარიღი</span>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">შემკვეთი</span>
            <input className="field-input" value={customer} onChange={(e) => setCustomer(e.target.value)} required />
          </label>
          <label className="field">
            <span className="field-label">ობიექტი / პროექტი</span>
            <input className="field-input" value={project} onChange={(e) => setProject(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მოცულობა (მ³)</span>
            <input className="field-input" type="number" min="0.001" step="0.001" value={m3} onChange={(e) => setM3(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ფასი მ³-ზე (₾, დღგ-ს გარეშე)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={pricePerM3} onChange={(e) => setPricePerM3(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">დღგ %</span>
            <input className="field-input" type="number" min="0" max="100" value={vatPercent} onChange={(e) => setVatPercent(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ინვოისის №</span>
            <input className="field-input" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">სტატუსი</span>
            <select className="field-input" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <div className="field field-span align-end">
            <Button type="submit">შენახვა</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="გაყიდვების ცხრილი">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>შემკვეთი</th>
                <th>ობიექტი</th>
                <th>მ³</th>
                <th>ფასი მ³</th>
                <th>დღგ</th>
                <th>ჯამი</th>
                <th>ინვოისი</th>
                <th>სტატუსი</th>
              </tr>
            </thead>
            <tbody>
              {state.salesEntries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                state.salesEntries.map((s) => (
                  <tr key={s.id}>
                    <td>{s.date}</td>
                    <td>{s.customer}</td>
                    <td>{s.project || '—'}</td>
                    <td>{formatNum(s.m3, 3)}</td>
                    <td>{formatGel(s.pricePerM3)}</td>
                    <td>{formatGel(s.vat)}</td>
                    <td>{formatGel(s.total)}</td>
                    <td>{s.invoiceNo || '—'}</td>
                    <td>{s.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </TableCard>
    </div>
  );
}
