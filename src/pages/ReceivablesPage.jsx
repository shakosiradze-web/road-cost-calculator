import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel } from '../lib/format';

export function ReceivablesPage() {
  const { state, addReceivable, updateReceivable } = useAppState();
  const [customer, setCustomer] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [amount, setAmount] = useState('');
  const [paid, setPaid] = useState('0');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  const submit = (e) => {
    e.preventDefault();
    if (!customer.trim() || !amount) return;
    addReceivable({
      customer: customer.trim(),
      invoiceRef: invoiceRef.trim(),
      amount: Number(amount),
      paid: Number(paid) || 0,
      dueDate,
    });
    setCustomer('');
    setInvoiceRef('');
    setAmount('');
    setPaid('0');
  };

  return (
    <div className="page-stack">
      <TableCard title="დებიტორი — ახალი ჩანაწერი">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">კლიენტი</span>
            <input className="field-input" value={customer} onChange={(e) => setCustomer(e.target.value)} required />
          </label>
          <label className="field">
            <span className="field-label">ინვოისის რეფ.</span>
            <input className="field-input" value={invoiceRef} onChange={(e) => setInvoiceRef(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">თანხა (₾)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">გადახდილი (₾)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={paid} onChange={(e) => setPaid(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ვადა</span>
            <input className="field-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
          <div className="field field-span align-end">
            <Button type="submit">დამატება</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="დებიტორები">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>კლიენტი</th>
                <th>ინვოისი</th>
                <th>თანხა</th>
                <th>გადახდილი</th>
                <th>ნაშთი</th>
                <th>ვადა</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {state.receivableEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                state.receivableEntries.map((r) => {
                  const left = Math.max(0, Number(r.amount) - Number(r.paid));
                  const overdue = left > 0 && new Date(r.dueDate) < new Date();
                  return (
                    <tr key={r.id}>
                      <td>{r.customer}</td>
                      <td>{r.invoiceRef || '—'}</td>
                      <td>{formatGel(r.amount)}</td>
                      <td>{formatGel(r.paid)}</td>
                      <td>
                        {formatGel(left)}{' '}
                        {overdue ? <span className="badge badge-warn">ვადაგადაცილებული</span> : null}
                      </td>
                      <td>{r.dueDate}</td>
                      <td className="row-actions">
                        <Button
                          type="button"
                          variant="secondary"
                          large={false}
                          onClick={() => updateReceivable(r.id, { paid: Number(r.amount) })}
                        >
                          სრულად გადახდილი
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </TableCard>
    </div>
  );
}
