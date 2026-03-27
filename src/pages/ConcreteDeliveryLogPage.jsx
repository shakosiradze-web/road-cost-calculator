import { useEffect, useMemo, useState } from 'react';
import { KPICard } from '../components/ui/KPICard';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatNum } from '../lib/format';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function nextTripNo(entries, orderId, date) {
  const same = (entries || []).filter((x) => String(x.orderId || '') === String(orderId || '') && x.date === date);
  const maxNo = same.reduce((m, x) => Math.max(m, Number(x.tripNo) || 0), 0);
  return maxNo + 1;
}

export function ConcreteDeliveryLogPage() {
  const { state, addConcreteDelivery, reloadFromStorage } = useAppState();
  const [date, setDate] = useState(todayKey());
  const [orderId, setOrderId] = useState('');
  const [client, setClient] = useState('');
  const [objectAddress, setObjectAddress] = useState('');
  const [grade, setGrade] = useState('M300 / C25');
  const [truckId, setTruckId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [deliveredQuantityM3, setDeliveredQuantityM3] = useState('');
  const [notes, setNotes] = useState('');
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    reloadFromStorage();
  }, [reloadFromStorage]);

  useEffect(() => {
    const id = window.setInterval(() => reloadFromStorage(), 60_000);
    return () => window.clearInterval(id);
  }, [reloadFromStorage]);

  const orders = state.concreteOrdersEntries || [];
  const deliveries = state.concreteDeliveryEntries || [];
  const memory = state.concreteDeliveryMemory || { clients: [], objects: [], trucks: [], drivers: [] };
  const selectedOrder = useMemo(() => orders.find((o) => o.id === orderId) || null, [orders, orderId]);

  const remembered = useMemo(() => {
    const uniq = (arr) => [...new Set(arr.map((x) => String(x || '').trim()).filter(Boolean))];
    return {
      clients: uniq([...(memory.clients || []), ...deliveries.map((d) => d.client)]),
      objects: uniq([...(memory.objects || []), ...deliveries.map((d) => d.objectAddress)]),
      trucks: uniq([...(memory.trucks || []), ...deliveries.map((d) => d.truckId)]),
      drivers: uniq([...(memory.drivers || []), ...deliveries.map((d) => d.driverName)]),
    };
  }, [memory, deliveries]);

  useEffect(() => {
    if (!selectedOrder) return;
    setClient(String(selectedOrder.client || ''));
    setObjectAddress(String(selectedOrder.objectAddress || ''));
    setGrade(String(selectedOrder.grade || 'M300 / C25'));
  }, [selectedOrder]);

  const orderDeliveredBefore = useMemo(() => {
    if (!selectedOrder) return 0;
    return deliveries
      .filter((d) => String(d.orderId || '') === String(selectedOrder.id))
      .reduce((s, d) => s + (Number(d.deliveredQuantityM3) || 0), 0);
  }, [deliveries, selectedOrder]);

  const orderTotal = Number(selectedOrder?.quantityM3) || 0;
  const currentQty = Number(deliveredQuantityM3) || 0;
  const remainingAfterThisTrip = Math.max(orderTotal - (orderDeliveredBefore + currentQty), 0);
  const tripNo = useMemo(() => nextTripNo(deliveries, orderId, date), [deliveries, orderId, date]);

  const summary = useMemo(() => {
    const totalTrips = deliveries.length;
    const totalDelivered = deliveries.reduce((s, d) => s + (Number(d.deliveredQuantityM3) || 0), 0);
    const todayDelivered = deliveries
      .filter((d) => d.date === todayKey())
      .reduce((s, d) => s + (Number(d.deliveredQuantityM3) || 0), 0);
    const activeObjects = new Set(deliveries.map((d) => String(d.objectAddress || '').trim()).filter(Boolean)).size;
    return { totalTrips, totalDelivered, todayDelivered, activeObjects };
  }, [deliveries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deliveries
      .filter((d) => (dateFilter ? d.date === dateFilter : true))
      .filter((d) => {
        if (!q) return true;
        return [d.client, d.objectAddress, d.truckId, d.driverName].some((v) => String(v || '').toLowerCase().includes(q));
      })
      .sort((a, b) => {
        const da = String(a.date || '');
        const db = String(b.date || '');
        if (da !== db) return db.localeCompare(da);
        return (Number(b.tripNo) || 0) - (Number(a.tripNo) || 0);
      });
  }, [deliveries, query, dateFilter]);

  const submit = (e) => {
    e.preventDefault();
    setError('');
    const qty = Number(deliveredQuantityM3);
    if (!date || !client.trim() || !objectAddress.trim() || !truckId.trim() || !driverName.trim() || !(qty > 0)) {
      setError('გთხოვთ, შეავსოთ სავალდებულო ველები სწორად');
      return;
    }
    const res = addConcreteDelivery({
      date,
      client: client.trim(),
      objectAddress: objectAddress.trim(),
      grade: String(grade || '').trim(),
      truckId: truckId.trim(),
      driverName: driverName.trim(),
      deliveredQuantityM3: qty,
      orderId: orderId || '',
      orderRef: selectedOrder ? `${selectedOrder.date || ''} / ${selectedOrder.client || ''}` : '',
      tripNo,
      notes: notes.trim(),
    });
    if (!res?.ok) {
      setError(res?.error || 'რეისის ჩაწერა ვერ მოხერხდა');
      return;
    }
    setTruckId('');
    setDriverName('');
    setDeliveredQuantityM3('');
    setNotes('');
  };

  return (
    <div className="page-stack">
      <div className="kpi-grid">
        <KPICard title="სულ რეისები" value={String(summary.totalTrips)} />
        <KPICard title="სულ მიწოდებული (მ³)" value={formatNum(summary.totalDelivered, 3)} />
        <KPICard title="დღეს მიწოდებული (მ³)" value={formatNum(summary.todayDelivered, 3)} tone="success" />
        <KPICard title="აქტიური ობიექტები" value={String(summary.activeObjects)} />
      </div>

      <TableCard title="რეისის დამატება">
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span className="field-label">თარიღი</span>
            <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field field-span">
            <span className="field-label">შეკვეთის ბმა (სურვილისამებრ)</span>
            <select className="field-input" value={orderId} onChange={(e) => setOrderId(e.target.value)}>
              <option value="">შეკვეთის გარეშე</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {`${o.date || ''} • ${o.client || ''} • ${o.objectAddress || ''} • ${formatNum(Number(o.quantityM3) || 0, 3)} მ³`}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">კლიენტი</span>
            <input className="field-input" list="delivery-clients" value={client} onChange={(e) => setClient(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ობიექტი / მისამართი</span>
            <input className="field-input" list="delivery-objects" value={objectAddress} onChange={(e) => setObjectAddress(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ბეტონის მარკა</span>
            <select className="field-input" value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="M250 / C20">M250 / C20</option>
              <option value="M300 / C25">M300 / C25</option>
              <option value="M350 / C30">M350 / C30</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">მანქანა / მიქსერი</span>
            <input className="field-input" list="delivery-trucks" value={truckId} onChange={(e) => setTruckId(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მძღოლი</span>
            <input className="field-input" list="delivery-drivers" value={driverName} onChange={(e) => setDriverName(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მიწოდებული რაოდენობა (მ³)</span>
            <input className="field-input" type="number" min="0.001" step="0.001" value={deliveredQuantityM3} onChange={(e) => setDeliveredQuantityM3(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">რეისის ნომერი</span>
            <input className="field-input" value={`რეისი #${tripNo}`} readOnly />
          </label>
          <label className="field field-span">
            <span className="field-label">შენიშვნა</span>
            <input className="field-input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>

          {selectedOrder ? (
            <div className="field field-span muted">
              შეკვეთის ჯამური რაოდენობა: {formatNum(orderTotal, 3)} მ³ | უკვე მიწოდებული: {formatNum(orderDeliveredBefore, 3)} მ³ | დარჩენილი (ამ რეისის შემდეგ):{' '}
              {formatNum(remainingAfterThisTrip, 3)} მ³
            </div>
          ) : null}

          {error ? (
            <p className="field field-span" style={{ color: '#ff8a80', margin: 0 }}>
              {error}
            </p>
          ) : null}

          <div className="field field-span align-end">
            <button className="btn btn-primary" type="submit">
              რეისის ჩაწერა
            </button>
          </div>

          <datalist id="delivery-clients">
            {remembered.clients.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <datalist id="delivery-objects">
            {remembered.objects.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <datalist id="delivery-trucks">
            {remembered.trucks.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <datalist id="delivery-drivers">
            {remembered.drivers.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        </form>
      </TableCard>

      <TableCard title="ბეტონის რეისების ჟურნალი">
        <div className="form-grid" style={{ marginBottom: '0.75rem' }}>
          <label className="field field-span">
            <span className="field-label">ძებნა (კლიენტი / ობიექტი / მანქანა / მძღოლი)</span>
            <input className="field-input" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">თარიღით ფილტრი</span>
            <input className="field-input" type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          </label>
        </div>

        {filtered.length === 0 ? (
          <p className="muted center">რეისების ჩანაწერები ვერ მოიძებნა.</p>
        ) : (
          <div className="page-stack">
            {filtered.map((d) => (
              <section key={d.id} className="table-card">
                <div className="table-card-body">
                  <div className="form-grid">
                    <div className="field">
                      <span className="field-label">თარიღი</span>
                      <div className="field-input">{d.date}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">კლიენტი</span>
                      <div className="field-input">{d.client}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">ობიექტი / მისამართი</span>
                      <div className="field-input">{d.objectAddress}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">ბეტონის მარკა</span>
                      <div className="field-input">{d.grade}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">მანქანა / მიქსერი</span>
                      <div className="field-input">{d.truckId}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">მძღოლი</span>
                      <div className="field-input">{d.driverName}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">მიწოდებული (მ³)</span>
                      <div className="field-input">{formatNum(d.deliveredQuantityM3, 3)}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">რეისის ნომერი</span>
                      <div className="field-input">{`რეისი #${Number(d.tripNo) || 0}`}</div>
                    </div>
                    <div className="field">
                      <span className="field-label">შეკვეთის ბმა</span>
                      <div className="field-input">{d.orderRef || '—'}</div>
                    </div>
                    <div className="field field-span">
                      <span className="field-label">შენიშვნა</span>
                      <div className="field-input">{d.notes || '—'}</div>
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

