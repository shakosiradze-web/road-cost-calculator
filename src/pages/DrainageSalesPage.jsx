import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function DrainageSalesPage() {
  const { state, addDrainageSale } = useAppState();
  const [date, setDate] = useState(todayKey);
  const [type, setType] = useState('40/40');
  const [quantity, setQuantity] = useState('');
  const [buyer, setBuyer] = useState('');
  const [transport, setTransport] = useState('');
  const [paymentType, setPaymentType] = useState('ქეში');
  const [dueDate, setDueDate] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [manager, setManager] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [openDetailsId, setOpenDetailsId] = useState('');

  const qty = Number(quantity) || 0;
  const price = Number(unitPrice) || 0;
  const totalAmount = qty * price;
  const paid = Number(paidAmount) || 0;
  const remaining = Math.max(totalAmount - paid, 0);

  const productName = type === '40/40' ? 'სანიაღვრე 40/40' : 'სანიაღვრე 30/30';
  const available = useMemo(
    () =>
      (state.stockItems || [])
        .filter((s) => s.name === productName)
        .reduce((sum, s) => sum + (Number(s.quantity) || 0), 0),
    [state.stockItems, productName],
  );

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!(qty > 0)) {
      setError('გთხოვთ, შეიყვანოთ სწორი რაოდენობა');
      return;
    }
    if (qty > available) {
      setError('მარაგში საკმარისი რაოდენობა არ არის');
      return;
    }
    if (paid > totalAmount) {
      setError('ფაქტიურად გადახდილი თანხა ვერ იქნება სულ თანხაზე მეტი');
      return;
    }
    const out = addDrainageSale({
      date,
      type,
      quantity: qty,
      buyer: buyer.trim(),
      transport: transport.trim(),
      paymentType,
      dueDate: dueDate || '',
      unitPrice: price,
      totalAmount,
      paidAmount: paid,
      remainingAmount: remaining,
      manager: manager.trim(),
      note: note.trim(),
    });
    if (!out.ok) {
      setError(out.error || 'ოპერაცია ვერ შესრულდა');
      return;
    }
    setQuantity('');
    setBuyer('');
    setTransport('');
    setDueDate('');
    setUnitPrice('');
    setPaidAmount('');
    setManager('');
    setNote('');
  };

  const registry = useMemo(
    () =>
      (state.drainageSalesEntries || []).sort(
        (a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)),
      ),
    [state.drainageSalesEntries],
  );

  const paymentStatus = (row) => {
    const rem = Number(row.remainingAmount) || 0;
    const paidNow = Number(row.paidAmount) || 0;
    if (rem <= 0) return 'გადახდილია';
    if (paidNow <= 0 && rem > 0) return 'ვალშია';
    return 'ნაწილობრივ გადახდილია';
  };

  return (
    <div className="page-stack">
      <TableCard title="სანიაღვრეების გაყიდვა">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">თარიღი</span>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ტიპი</span>
            <select className="field-input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="40/40">40/40</option>
              <option value="30/30">30/30</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">რაოდენობა (ცალი)</span>
            <input className="field-input" type="number" min="1" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მიმდინარე ნაშთი (ცალი)</span>
            <input className="field-input" value={formatNum(available, 3)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">მყიდველი</span>
            <input className="field-input" value={buyer} onChange={(e) => setBuyer(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ტრანსპორტი / მანქანა</span>
            <input className="field-input" value={transport} onChange={(e) => setTransport(e.target.value)} />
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
            <span className="field-label">ფასი 1 ცალზე</span>
            <input className="field-input" type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">სულ თანხა</span>
            <input className="field-input" value={formatGel(totalAmount)} readOnly />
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
            <input className="field-input" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          {error ? (
            <p className="field field-span" style={{ color: '#ff8a80', margin: 0 }}>
              {error}
            </p>
          ) : null}
          <div className="field field-span align-end">
            <Button type="submit">გაყიდვის ჩაწერა</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="სანიაღვრეების გაყიდვის რეესტრი (მოკლე)">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>ტიპი</th>
                <th>რაოდენობა</th>
                <th>მყიდველი</th>
                <th>გადახდის ტიპი</th>
                <th>სულ თანხა</th>
                <th>დარჩენილი</th>
                <th>სტატუსი</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {registry.length === 0 ? (
                <tr>
                  <td colSpan={9} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                registry.flatMap((r) => {
                  const isOpen = openDetailsId === r.id;
                  const summary = (
                    <tr key={r.id}>
                      <td>{r.date}</td>
                      <td>{r.type}</td>
                      <td>{formatNum(r.quantity, 3)} ცალი</td>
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
                        ფასი 1 ცალზე: {formatGel(r.unitPrice)} | გადახდილი თანხა: {formatGel(r.paidAmount)} |
                        პასუხისმგებელი: {r.manager || '—'} | ტრანსპორტი / მანქანა: {r.transport || '—'} | როდის იხდის:{' '}
                        {r.dueDate || '—'} | შენიშვნა: {r.note || '—'}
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

