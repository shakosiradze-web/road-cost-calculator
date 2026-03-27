import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';
import { recipeGradeOptions } from '../lib/recipeAlgebra';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function ConcreteSalesPage() {
  const { state, addConcreteSale } = useAppState();
  const [date, setDate] = useState(todayKey);
  const [grade, setGrade] = useState(recipeGradeOptions()[0] || 'M300 / C25');
  const [quantityM3, setQuantityM3] = useState('');
  const [buyer, setBuyer] = useState('');
  const [truckNumber, setTruckNumber] = useState('');
  const [paymentType, setPaymentType] = useState('ქეში');
  const [dueDate, setDueDate] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('გადასახდელია');
  const [paidAmount, setPaidAmount] = useState('');
  const [manager, setManager] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [openDetailsId, setOpenDetailsId] = useState('');

  const qty = Number(quantityM3) || 0;
  const price = Number(unitPrice) || 0;
  const totalAmount = qty * price;
  const paid = Number(paidAmount) || 0;
  const remaining = Math.max(totalAmount - paid, 0);

  const entries = state.concreteSalesEntries || [];
  const dayEntries = entries.filter((e) => e.date === date);
  const daily = useMemo(
    () => ({
      soldM3: dayEntries.reduce((s, e) => s + (Number(e.quantityM3) || 0), 0),
      salesAmount: dayEntries.reduce((s, e) => s + (Number(e.totalAmount) || 0), 0),
      paidAmount: dayEntries.reduce((s, e) => s + (Number(e.paidAmount) || 0), 0),
      remainingAmount: dayEntries.reduce((s, e) => s + (Number(e.remainingAmount) || 0), 0),
    }),
    [dayEntries],
  );

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!(qty > 0) || !(price >= 0)) {
      setError('რაოდენობა და ფასი შეამოწმეთ');
      return;
    }
    if (paid > totalAmount) {
      setError('ფაქტიურად გადახდილი თანხა ვერ იქნება სულ თანხაზე მეტი');
      return;
    }
    addConcreteSale({
      date,
      grade,
      quantityM3: qty,
      buyer: buyer.trim(),
      truckNumber: truckNumber.trim(),
      paymentType,
      dueDate: dueDate || '',
      unitPrice: price,
      totalAmount,
      paymentStatus,
      paidAmount: paid,
      remainingAmount: remaining,
      manager: manager.trim(),
      notes: notes.trim(),
    });
    setQuantityM3('');
    setBuyer('');
    setTruckNumber('');
    setDueDate('');
    setUnitPrice('');
    setPaidAmount('');
    setManager('');
    setNotes('');
  };

  return (
    <div className="page-stack">
      <TableCard title="ბეტონის გაყიდვები">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">თარიღი</span>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ბეტონის მარკა</span>
            <select className="field-input" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {recipeGradeOptions().map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">რაოდენობა (მ³)</span>
            <input className="field-input" type="number" min="0.001" step="0.001" value={quantityM3} onChange={(e) => setQuantityM3(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მყიდველი</span>
            <input className="field-input" value={buyer} onChange={(e) => setBuyer(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მანქანა / ნომერი</span>
            <input className="field-input" value={truckNumber} onChange={(e) => setTruckNumber(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">გადახდის ტიპი</span>
            <select className="field-input" value={paymentType} onChange={(e) => setPaymentType(e.target.value)}>
              <option value="ქეში">ქეში</option>
              <option value="ოფიციალური">ოფიციალური</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">როდის იხდის</span>
            <input className="field-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ფასი 1 მ³-ზე</span>
            <input className="field-input" type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">სულ თანხა</span>
            <input className="field-input" value={formatGel(totalAmount)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">გადახდის სტატუსი</span>
            <select className="field-input" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              <option value="გადახდილია">გადახდილია</option>
              <option value="ნაწილობრივ">ნაწილობრივ</option>
              <option value="გადასახდელია">გადასახდელია</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">ფაქტიურად გადახდილი თანხა</span>
            <input className="field-input" type="number" min="0" step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">დარჩენილი თანხა</span>
            <input className="field-input" value={formatGel(remaining)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">პასუხისმგებელი პირი</span>
            <input className="field-input" value={manager} onChange={(e) => setManager(e.target.value)} />
          </label>
          <label className="field field-span">
            <span className="field-label">შენიშვნა</span>
            <input className="field-input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          {error ? (
            <p className="field field-span" style={{ color: '#ff8a80', margin: 0 }}>
              {error}
            </p>
          ) : null}
          <div className="field field-span align-end">
            <Button type="submit">გაყიდვის დამატება</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="დღიური ჯამი">
        <div className="result-grid">
          <div>
            <div className="result-label">დღის გაყიდული ბეტონი (მ³)</div>
            <div className="result-value">{formatNum(daily.soldM3, 3)}</div>
          </div>
          <div>
            <div className="result-label">დღის გაყიდვების თანხა</div>
            <div className="result-value">{formatGel(daily.salesAmount)}</div>
          </div>
          <div>
            <div className="result-label">დღის ფაქტიურად მიღებული თანხა</div>
            <div className="result-value">{formatGel(daily.paidAmount)}</div>
          </div>
          <div>
            <div className="result-label">დღის დარჩენილი გადასახდელი თანხა</div>
            <div className="result-value">{formatGel(daily.remainingAmount)}</div>
          </div>
        </div>
      </TableCard>

      <TableCard title="გაყიდვების რეესტრი (მოკლე)">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>მარკა</th>
                <th>რაოდენობა (მ³)</th>
                <th>მყიდველი</th>
                <th>გადახდის ტიპი</th>
                <th>სულ თანხა</th>
                <th>დარჩენილი</th>
                <th>სტატუსი</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                [...entries]
                  .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)))
                  .flatMap((r) => {
                    const isOpen = openDetailsId === r.id;
                    const summary = (
                      <tr key={r.id}>
                        <td>{r.date}</td>
                        <td>{r.grade}</td>
                        <td>{formatNum(r.quantityM3, 3)}</td>
                        <td>{r.buyer || '—'}</td>
                        <td>{r.paymentType || '—'}</td>
                        <td className="fw-600">{formatGel(r.totalAmount)}</td>
                        <td>{formatGel(r.remainingAmount)}</td>
                        <td>{paymentStatus(r)}</td>
                        <td className="row-actions">
                          <Button
                            type="button"
                            variant="secondary"
                            large={false}
                            onClick={() => setOpenDetailsId(isOpen ? '' : r.id)}
                          >
                            დეტალები
                          </Button>
                        </td>
                      </tr>
                    );
                    if (!isOpen) return [summary];
                    const details = (
                      <tr key={`${r.id}-details`}>
                        <td colSpan={9} className="muted">
                          ფასი 1 მ³-ზე: {formatGel(r.unitPrice)} | გადახდილი თანხა: {formatGel(r.paidAmount)} |
                          პასუხისმგებელი: {r.manager || '—'} | ტრანსპორტი / მანქანა: {r.truckNumber || '—'} | როდის იხდის:{' '}
                          {r.dueDate || '—'} | შენიშვნა: {r.notes || '—'}
                        </td>
                      </tr>
                    );
                    return [summary, details];
                  })
              )}
            </tbody>
          </table>
        </div>
      </TableCard>
    </div>
  );
}

