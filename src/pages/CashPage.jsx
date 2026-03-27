import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel } from '../lib/format';

export function CashPage() {
  const { state, addCash } = useAppState();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [type, setType] = useState('income');
  const [category, setCategory] = useState('სალარო');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!amount) return;
    addCash({ date, type, category: category.trim() || 'საერთო', amount: Number(amount), note: note.trim() });
    setAmount('');
    setNote('');
  };

  return (
    <div className="page-stack">
      <TableCard title="დღის ოპერაცია">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">თარიღი</span>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ტიპი</span>
            <select className="field-input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="income">შემოსავალი</option>
              <option value="expense">ხარჯი</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">კატეგორია</span>
            <input className="field-input" value={category} onChange={(e) => setCategory(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">თანხა (₾)</span>
            <input className="field-input" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="field field-span">
            <span className="field-label">შენიშვნა</span>
            <input className="field-input" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="field field-span align-end">
            <Button type="submit">ჩაწერა</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="სალაროს ჟურნალი">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>ტიპი</th>
                <th>კატეგორია</th>
                <th>თანხა</th>
                <th>შენიშვნა</th>
              </tr>
            </thead>
            <tbody>
              {state.cashEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                state.cashEntries.map((c) => (
                  <tr key={c.id}>
                    <td>{c.date}</td>
                    <td>{c.type === 'income' ? 'შემოსავალი' : 'ხარჯი'}</td>
                    <td>{c.category}</td>
                    <td className={c.type === 'expense' ? 'text-expense' : 'text-income'}>
                      {c.type === 'expense' ? '−' : '+'}
                      {formatGel(c.amount).replace('₾', '').trim()} ₾
                    </td>
                    <td className="muted">{c.note || '—'}</td>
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
