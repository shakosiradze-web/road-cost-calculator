import { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-head">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="დახურვა">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConcreteOrdersPage() {
  const { state, addConcreteOrder, updateConcreteOrder, removeConcreteOrder, reloadFromStorage } = useAppState();

  const grades = useMemo(() => ['M250 / C20', 'M300 / C25', 'M350 / C30'], []);

  const [date, setDate] = useState(todayKey());
  const [client, setClient] = useState('');
  const [objectAddress, setObjectAddress] = useState('');
  const [grade, setGrade] = useState(grades[0] || 'M300 / C25');
  const [quantityM3, setQuantityM3] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [pump, setPump] = useState(true);
  const [transportUsed, setTransportUsed] = useState(true);
  const [paymentType, setPaymentType] = useState('ქეში');
  const [dueDate, setDueDate] = useState(todayKey());
  const [paidAmount, setPaidAmount] = useState('');
  const [manager, setManager] = useState('');
  const [notes, setNotes] = useState('');

  const [error, setError] = useState('');
  const [openDetailsId, setOpenDetailsId] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editingOpen, setEditingOpen] = useState(false);

  useEffect(() => {
    reloadFromStorage();
  }, [reloadFromStorage]);

  useEffect(() => {
    const id = window.setInterval(() => reloadFromStorage(), 60_000);
    return () => window.clearInterval(id);
  }, [reloadFromStorage]);

  const orders = state.concreteOrdersEntries || [];

  const computeDerived = (q, p, paid) => {
    const qty = Number(q) || 0;
    const price = Number(p) || 0;
    const totalAmount = qty * price;
    const paidAmountNum = Number(paid) || 0;
    const remainingAmount = Math.max(totalAmount - paidAmountNum, 0);
    let paymentStatus = 'ნაწილობრივ გადახდილია';
    if (remainingAmount <= 0) paymentStatus = 'გადახდილია';
    else if (paidAmountNum <= 0 && remainingAmount > 0) paymentStatus = 'ვალშია';
    else paymentStatus = 'ნაწილობრივ გადახდილია';
    return { totalAmount, paidAmount: paidAmountNum, remainingAmount, paymentStatus };
  };

  const derived = useMemo(() => computeDerived(quantityM3, unitPrice, paidAmount), [quantityM3, unitPrice, paidAmount]);

  const submit = (e) => {
    e.preventDefault();
    setError('');

    const qty = Number(quantityM3);
    const price = Number(unitPrice);
    if (!(qty > 0) || !(price >= 0)) {
      setError('რაოდენობა და ფასი შეამოწმეთ');
      return;
    }
    if (!client.trim() || !objectAddress.trim()) {
      setError('კლიენტი და ობიექტი სავალდებულოა');
      return;
    }

    addConcreteOrder({
      date,
      client: client.trim(),
      objectAddress: objectAddress.trim(),
      grade,
      quantityM3: qty,
      unitPrice: price,
      pump,
      transport: transportUsed,
      paymentType,
      dueDate: dueDate || '',
      paidAmount: derived.paidAmount,
      totalAmount: derived.totalAmount,
      remainingAmount: derived.remainingAmount,
      paymentStatus: derived.paymentStatus,
      manager: manager.trim(),
      notes: notes.trim(),
    });

    setClient('');
    setObjectAddress('');
    setQuantityM3('');
    setUnitPrice('');
    setPaidAmount('');
    setManager('');
    setNotes('');
    setError('');
  };

  const deleteOrder = (id) => {
    removeConcreteOrder(id);
    if (openDetailsId === id) setOpenDetailsId('');
    if (editingId === id) setEditingId('');
  };

  const startEdit = (id) => {
    const row = orders.find((x) => x.id === id);
    if (!row) return;
    setEditingId(id);
    setEditingOpen(true);
  };

  const currentEditing = orders.find((x) => x.id === editingId) || null;

  const detailsRows = useMemo(() => orders, [orders]);

  return (
    <div className="page-stack">
      <TableCard title="ახალი შეკვეთის ჩაწერა">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">თარიღი</span>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">კლიენტი</span>
            <input className="field-input" value={client} onChange={(e) => setClient(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ობიექტი / მისამართი</span>
            <input className="field-input" value={objectAddress} onChange={(e) => setObjectAddress(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ბეტონის მარკა</span>
            <select className="field-input" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">შეკვეთილი რაოდენობა (მ³)</span>
            <input className="field-input" type="number" min="0.001" step="0.001" value={quantityM3} onChange={(e) => setQuantityM3(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ფასი 1 მ³-ზე</span>
            <input className="field-input" type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ტუმბო</span>
            <select className="field-input" value={pump ? 'კი' : 'არა'} onChange={(e) => setPump(e.target.value === 'კი')}>
              <option value="კი">კი</option>
              <option value="არა">არა</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">ტრანსპორტირება</span>
            <select className="field-input" value={transportUsed ? 'კი' : 'არა'} onChange={(e) => setTransportUsed(e.target.value === 'კი')}>
              <option value="კი">კი</option>
              <option value="არა">არა</option>
            </select>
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
            <span className="field-label">ფაქტიურად გადახდილი თანხა</span>
            <input className="field-input" type="number" min="0" step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">სულ თანხა</span>
            <input className="field-input" value={formatGel(derived.totalAmount)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">დარჩენილი თანხა</span>
            <input className="field-input" value={formatGel(derived.remainingAmount)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">სტატუსი</span>
            <input className="field-input" value={derived.paymentStatus} readOnly />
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
            <Button type="submit">შეკვეთის ჩაწერა</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="ბეტონის შეკვეთების რეესტრი">
        {detailsRows.length === 0 ? (
          <p className="muted center">ჩანაწერები არ არის.</p>
        ) : (
          <div className="page-stack">
            {detailsRows.map((row) => {
              const isOpen = openDetailsId === row.id;
              return (
                <section key={row.id} className="table-card">
                  <div className="table-card-body">
                    <div className="form-grid">
                      <div className="field">
                        <span className="field-label">თარიღი</span>
                        <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                          {row.date}
                        </div>
                      </div>
                      <div className="field">
                        <span className="field-label">კლიენტი</span>
                        <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                          {row.client}
                        </div>
                      </div>
                      <div className="field">
                        <span className="field-label">ობიექტი</span>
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
                        <span className="field-label">რაოდენობა (მ³)</span>
                        <div className="field-input" style={{ display: 'flex', alignItems: 'center' }}>
                          {formatNum(row.quantityM3, 3)}
                        </div>
                      </div>
                      <div className="field">
                        <span className="field-label">სულ თანხა</span>
                        <input className="field-input fw-600" value={formatGel(row.totalAmount)} readOnly />
                      </div>
                      <div className="field">
                        <span className="field-label">დარჩენილი</span>
                        <input className="field-input fw-600" value={formatGel(row.remainingAmount)} readOnly />
                      </div>
                      <div className="field">
                        <span className="field-label">სტატუსი</span>
                        <input className="field-input" value={row.paymentStatus} readOnly />
                      </div>
                      <div className="field field-span row-actions">
                        <Button type="button" variant="secondary" large={false} onClick={() => setOpenDetailsId(isOpen ? '' : row.id)}>
                          დეტალები
                        </Button>
                        <Button type="button" variant="secondary" large={false} onClick={() => startEdit(row.id)}>
                          რედაქტირება
                        </Button>
                        <Button type="button" variant="danger" large={false} onClick={() => deleteOrder(row.id)}>
                          წაშლა
                        </Button>
                      </div>
                      {isOpen ? (
                        <div className="field field-span muted">
                          ფასი 1 მ³-ზე: {formatGel(row.unitPrice)} | ტუმბო: {row.pump ? 'კი' : 'არა'} | ტრანსპორტირება: {row.transport ? 'კი' : 'არა'} | გადახდის ტიპი:{' '}
                          {row.paymentType} | როდის იხდის: {row.dueDate || '—'} | ფაქტიურად გადახდილი: {formatGel(row.paidAmount)} | პასუხისმგებელი: {row.manager || '—'} | შენიშვნა:{' '}
                          {row.notes || '—'}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </TableCard>

      {editingOpen && currentEditing ? (
        <EditOrderModal
          row={currentEditing}
          grades={grades}
          onClose={() => {
            setEditingOpen(false);
            setEditingId('');
          }}
          onSave={(patch) => {
            updateConcreteOrder(currentEditing.id, patch);
            setEditingOpen(false);
            setEditingId('');
          }}
        />
      ) : null}
    </div>
  );
}

function EditOrderModal({ row, grades, onClose, onSave }) {
  const [date, setDate] = useState(row.date || todayKey());
  const [client, setClient] = useState(row.client || '');
  const [objectAddress, setObjectAddress] = useState(row.objectAddress || '');
  const [grade, setGrade] = useState(row.grade || grades[0]);
  const [quantityM3, setQuantityM3] = useState(String(row.quantityM3 ?? ''));
  const [unitPrice, setUnitPrice] = useState(String(row.unitPrice ?? ''));
  const [pump, setPump] = useState(Boolean(row.pump));
  const [transport, setTransport] = useState(Boolean(row.transport));
  const [paymentType, setPaymentType] = useState(row.paymentType || 'ქეში');
  const [dueDate, setDueDate] = useState(row.dueDate || todayKey());
  const [paidAmount, setPaidAmount] = useState(String(row.paidAmount ?? ''));
  const [manager, setManager] = useState(row.manager || '');
  const [notes, setNotes] = useState(row.notes || '');
  const [error, setError] = useState('');

  const qty = Number(quantityM3) || 0;
  const price = Number(unitPrice) || 0;
  const totalAmount = qty * price;
  const paid = Number(paidAmount) || 0;
  const remainingAmount = Math.max(totalAmount - paid, 0);
  let paymentStatus = 'ნაწილობრივ გადახდილია';
  if (remainingAmount <= 0) paymentStatus = 'გადახდილია';
  else if (paid <= 0 && remainingAmount > 0) paymentStatus = 'ვალშია';

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!(qty > 0) || !(price >= 0)) {
      setError('რაოდენობა და ფასი შეამოწმეთ');
      return;
    }
    if (!client.trim() || !objectAddress.trim()) {
      setError('კლიენტი და ობიექტი სავალდებულოა');
      return;
    }
    onSave({
      date,
      client: client.trim(),
      objectAddress: objectAddress.trim(),
      grade,
      quantityM3: qty,
      unitPrice: price,
      pump,
      transport,
      paymentType,
      dueDate,
      paidAmount: paid,
      totalAmount,
      remainingAmount,
      paymentStatus,
      manager: manager.trim(),
      notes: notes.trim(),
    });
  };

  return (
    <Modal title="შეკვეთის რედაქტირება" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <label className="field">
          <span className="field-label">თარიღი</span>
          <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">კლიენტი</span>
          <input className="field-input" value={client} onChange={(e) => setClient(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">ობიექტი / მისამართი</span>
          <input className="field-input" value={objectAddress} onChange={(e) => setObjectAddress(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">ბეტონის მარკა</span>
          <select className="field-input" value={grade} onChange={(e) => setGrade(e.target.value)}>
            {grades.map((g) => (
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
          <span className="field-label">ფასი 1 მ³-ზე</span>
          <input className="field-input" type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">ტუმბო</span>
          <select className="field-input" value={pump ? 'კი' : 'არა'} onChange={(e) => setPump(e.target.value === 'კი')}>
            <option value="კი">კი</option>
            <option value="არა">არა</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">ტრანსპორტირება</span>
          <select className="field-input" value={transport ? 'კი' : 'არა'} onChange={(e) => setTransport(e.target.value === 'კი')}>
            <option value="კი">კი</option>
            <option value="არა">არა</option>
          </select>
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
          <span className="field-label">ფაქტიურად გადახდილი</span>
          <input className="field-input" type="number" min="0" step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">სულ თანხა</span>
          <input className="field-input" value={formatGel(totalAmount)} readOnly />
        </label>
        <label className="field">
          <span className="field-label">დარჩენილი</span>
          <input className="field-input" value={formatGel(remainingAmount)} readOnly />
        </label>
        <label className="field">
          <span className="field-label">სტატუსი</span>
          <input className="field-input" value={paymentStatus} readOnly />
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
        <div className="field field-span modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            გაუქმება
          </Button>
          <Button type="submit">შენახვა</Button>
        </div>
      </form>
    </Modal>
  );
}

