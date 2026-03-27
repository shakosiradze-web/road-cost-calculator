import { useMemo, useState } from 'react';
import { TableCard } from '../components/ui/TableCard';
import { formatGel, formatNum } from '../lib/format';

export function ConcreteCalculatorPage() {
  const [cement, setCement] = useState('180');
  const [sand, setSand] = useState('45');
  const [gravel, setGravel] = useState('120');
  const [additive, setAdditive] = useState('12');
  const [water, setWater] = useState('1');
  const [electricity, setElectricity] = useState('8');
  const [fuelAlloc, setFuelAlloc] = useState('15');
  const [labor, setLabor] = useState('35');
  const [depreciation, setDepreciation] = useState('6');
  const [transport, setTransport] = useState('20');
  const [overhead, setOverhead] = useState('10');
  const [m3, setM3] = useState('1');

  const perM3 = useMemo(() => {
    const parts = [
      Number(cement) || 0,
      Number(sand) || 0,
      Number(gravel) || 0,
      Number(additive) || 0,
      Number(water) || 0,
      Number(electricity) || 0,
      Number(fuelAlloc) || 0,
      Number(labor) || 0,
      Number(depreciation) || 0,
      Number(transport) || 0,
      Number(overhead) || 0,
    ];
    return parts.reduce((a, b) => a + b, 0);
  }, [cement, sand, gravel, additive, water, electricity, fuelAlloc, labor, depreciation, transport, overhead]);

  const volume = Number(m3) || 1;
  const total = perM3 * volume;

  return (
    <div className="page-stack">
      <TableCard title="ბეტონის სრული თვითღირებულება (მ³) — სწრაფი მოდელი">
        <p className="muted">
          შეიყვანეთ სავარაუდო ხარჯები ლარში ერთ მ³-ზე. სისტემა დააჯამებს კომპონენტებს. ფორმულა: <strong>Σ კომპონენტი × მოცულობა</strong>.
        </p>
        <div className="calc-grid">
          <label className="field">
            <span className="field-label">ცემენტი (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={cement} onChange={(e) => setCement(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ქვიშა (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={sand} onChange={(e) => setSand(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ღორღი (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={gravel} onChange={(e) => setGravel(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">დანამატები (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={additive} onChange={(e) => setAdditive(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">წყალი / მომარაგება (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={water} onChange={(e) => setWater(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ელექტროენერგია (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={electricity} onChange={(e) => setElectricity(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">საწვავის მიბმა (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={fuelAlloc} onChange={(e) => setFuelAlloc(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">საშრომო (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={labor} onChange={(e) => setLabor(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ამორტიზაცია (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={depreciation} onChange={(e) => setDepreciation(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ტრანსპორტი / მიწოდება (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={transport} onChange={(e) => setTransport(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">ზედნადები (₾/მ³)</span>
            <input className="field-input" type="number" min="0" step="0.01" value={overhead} onChange={(e) => setOverhead(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">მოცულობა (მ³)</span>
            <input className="field-input" type="number" min="0.001" step="0.001" value={m3} onChange={(e) => setM3(e.target.value)} />
          </label>
        </div>
        <div className="result-panel">
          <div>
            <div className="result-label">თვითღირებულება 1 მ³-ზე</div>
            <div className="result-value">{formatGel(perM3)}</div>
          </div>
          <div>
            <div className="result-label">სულ ({formatNum(volume, 3)} მ³)</div>
            <div className="result-value accent">{formatGel(total)}</div>
          </div>
        </div>
      </TableCard>
    </div>
  );
}
