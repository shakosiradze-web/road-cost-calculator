import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';
import { buildDrainageConsumption, DRAINAGE_TYPES } from '../lib/drainageProductionConfig';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function findByName(items, keys) {
  return items.find((m) => keys.some((k) => String(m.name || '').toLowerCase().includes(k.toLowerCase())));
}

export function DrainageProductionPage() {
  const { state, createProductionWithIssues } = useAppState();
  const [date, setDate] = useState(todayKey);
  const [type, setType] = useState('40/40');
  const [qty, setQty] = useState('');
  const [mesh, setMesh] = useState(DRAINAGE_TYPES['40/40'].meshOptions[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const n = Number(qty) || 0;
  const plan = useMemo(() => buildDrainageConsumption(type, n, mesh), [type, n, mesh]);
  const items = state.stockItems || [];
  const lines = useMemo(() => {
    if (!plan) return null;
    const meshMat = findByName(items, [plan.meshName]);
    const katanka = findByName(items, ['კატანკა']);
    const bitumen = findByName(items, ['ბიტუმ']);
    const usedOil = findByName(items, ['ნახმარი ზეთი', 'ნახმარ ზეთი']);
    if (!meshMat || !katanka || !bitumen || !usedOil) return null;
    return [
      { label: 'ბადე', material: meshMat, quantity: plan.total.meshM2 },
      { label: 'კატანკა 4 მმ', material: katanka, quantity: plan.total.katanka4mmM },
      { label: 'ბიტუმი', material: bitumen, quantity: plan.total.bitumenL },
      { label: 'ნახმარი ზეთი', material: usedOil, quantity: plan.total.usedOilL },
    ].map((r) => ({ ...r, lineCost: r.quantity * (Number(r.material.lastPrice) || 0) }));
  }, [plan, items]);
  const totalCost = useMemo(() => (lines || []).reduce((s, r) => s + r.lineCost, 0), [lines]);
  const costPerPiece = n > 0 ? totalCost / n : 0;
  const history = useMemo(() => {
    const isDrainage = (p) => {
      const rt = String(p.recordType || '');
      const g = String(p.grade || '');
      return (
        rt === 'drainage_40_40' ||
        rt === 'drainage_30_30' ||
        g.includes('სანიაღვრე 40/40') ||
        g.includes('სანიაღვრე 30/30')
      );
    };
    return (state.productionEntries || [])
      .filter(isDrainage)
      .filter((p) => Number(p.qtyPieces) > 0)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  }, [state.productionEntries]);
  const currentBalance = useMemo(() => {
    const stock = state.stockItems || [];
    const qty4040 = stock
      .filter((s) => s.name === 'სანიაღვრე 40/40')
      .reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
    const qty3030 = stock
      .filter((s) => s.name === 'სანიაღვრე 30/30')
      .reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);
    return { qty4040, qty3030 };
  }, [state.stockItems]);

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!String(qty).trim() || !(n > 0)) {
      setError('გთხოვთ, შეიყვანოთ სწორი რაოდენობა');
      return;
    }
    if (!type || !mesh) {
      setError('გთხოვთ, შეავსოთ აუცილებელი ველები');
      return;
    }
    if (!plan || !lines) {
      setError('საკმარისი ნედლეული არ არის');
      return;
    }
    const low = lines.find((r) => Number(r.material.quantity) < r.quantity);
    if (low) {
      setError('საკმარისი ნედლეული არ არის');
      return;
    }
    const fgName = type === '40/40' ? 'სანიაღვრე 40/40' : 'სანიაღვრე 30/30';
    const out = createProductionWithIssues({
      date,
      grade: fgName,
      recordType: type === '40/40' ? 'drainage_40_40' : 'drainage_30_30',
      m3: plan.total.concreteM3,
      qtyPieces: n,
      meshType: mesh,
      drainageType: type,
      concreteUsedM3: plan.total.concreteM3,
      producedM3: plan.total.concreteM3,
      soldM3: 0,
      internalUseM3: plan.total.concreteM3,
      batchRef: '',
      notes: notes.trim(),
      costPerM3: costPerPiece,
      totalCost,
      consumptions: lines.map((r) => ({ materialId: r.material.id, materialName: r.material.name, quantity: r.quantity })),
      finishedGoods: [{ name: fgName, category: 'მზა პროდუქტი', unit: 'ცალი', quantity: n, unitPrice: costPerPiece, note: 'სანიაღვრე წარმოება' }],
    });
    if (!out.ok) {
      setError(out.error || 'საკმარისი ნედლეული არ არის');
      return;
    }
    setQty('');
    setNotes('');
  };

  return (
    <div className="page-stack">
      <TableCard title="სანიაღვრეების წარმოება">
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
            <input className="field-input" type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ბადე</span>
            <select className="field-input" value={mesh} onChange={(e) => setMesh(e.target.value)}>
              {DRAINAGE_TYPES[type].meshOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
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
            <Button type="submit">წარმოების ჩაწერა</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="ხარჯვის PREVIEW">
        {!plan || !lines ? (
          <p className="muted" style={{ margin: 0 }}>
            აირჩიეთ ტიპი და რაოდენობა.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>მასალა</th>
                  <th>რაოდენობა</th>
                  <th>ჯამი</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((r) => (
                  <tr key={r.material.id}>
                    <td>{r.material.name}</td>
                    <td>{formatNum(r.quantity, 3)} {r.material.unit}</td>
                    <td className="fw-600">{formatGel(r.lineCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TableCard>

      <TableCard title="მიმდინარე ნაშთი">
        <div className="result-grid">
          <div>
            <div className="result-label">სანიაღვრე 40/40</div>
            <div className="result-value">{formatNum(currentBalance.qty4040, 3)} ცალი</div>
          </div>
          <div>
            <div className="result-label">სანიაღვრე 30/30</div>
            <div className="result-value">{formatNum(currentBalance.qty3030, 3)} ცალი</div>
          </div>
        </div>
      </TableCard>

      <TableCard title="სანიაღვრეების წარმოების რეესტრი">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>ტიპი</th>
                <th>რაოდენობა</th>
                <th>ბადე</th>
                <th>დახარჯული ბეტონი (მ³)</th>
                <th>შენიშვნა</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                history.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td>{r.drainageType || (String(r.grade).includes('40/40') ? '40/40' : '30/30')}</td>
                    <td>{formatNum(r.qtyPieces || 0, 3)} ცალი</td>
                    <td>{r.meshType || '—'}</td>
                    <td>{formatNum(r.concreteUsedM3 ?? r.internalUseM3, 3)}</td>
                    <td className="muted">{r.notes || '—'}</td>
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

