import { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState, STOCK_UNITS } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

const OP_OPTIONS = [
  { id: 'receipt', label: 'შემოტანა' },
  { id: 'issue', label: 'ხარჯვა' },
];

const MATERIAL_OPTIONS = [
  'CEM I 42.5',
  'CEM II 42.5',
  'ქვიშა',
  'ღორღი (5-20)',
  'ღორღი (5-10)',
  'ღორღი (10-20)',
  'კლასიფიკატორი',
  'წყალი',
  'პლასტიფიკატორი',
  'სუპერპლასტიფიკატორი',
  'აჩქარებელი დანამატი',
  'შემანელებელი დანამატი',
  'ჰაერშემყვანი დანამატი',
  'წყალშემკავებელი დანამატი',
  'წყალგაუმტარობის დანამატი',
  'ანტიფრიზი დანამატი',
  'ბოჭკოვანი დანამატი',
  'ბადე 6 მმ',
  'ბადე 8 მმ',
  'საკრუჩოკე კატანკა 4 მმ',
  'ბიტუმი',
  'ნახმარი ზეთი',
];
const CATEGORIES = ['ცემენტი', 'ქვიშა', 'ღორღი', 'კლასიფიკატორი', 'წყალი', 'დანამატი', 'ბადე', 'სხვა'];
const MATERIAL_TO_CATEGORY = {
  'CEM I 42.5': 'ცემენტი',
  'CEM II 42.5': 'ცემენტი',
  ქვიშა: 'ქვიშა',
  'ღორღი (5-20)': 'ღორღი',
  'ღორღი (5-10)': 'ღორღი',
  'ღორღი (10-20)': 'ღორღი',
  კლასიფიკატორი: 'კლასიფიკატორი',
  წყალი: 'წყალი',
  პლასტიფიკატორი: 'დანამატი',
  სუპერპლასტიფიკატორი: 'დანამატი',
  'აჩქარებელი დანამატი': 'დანამატი',
  'შემანელებელი დანამატი': 'დანამატი',
  'ჰაერშემყვანი დანამატი': 'დანამატი',
  'წყალშემკავებელი დანამატი': 'დანამატი',
  'წყალგაუმტარობის დანამატი': 'დანამატი',
  'ანტიფრიზი დანამატი': 'დანამატი',
  'ბოჭკოვანი დანამატი': 'დანამატი',
  'ბადე 6 მმ': 'ბადე',
  'ბადე 8 მმ': 'ბადე',
  'საკრუჩოკე კატანკა 4 მმ': 'სხვა',
  ბიტუმი: 'სხვა',
  'ნახმარი ზეთი': 'სხვა',
};
const MATERIAL_TO_UNIT = {
  'ბადე 6 მმ': 'მ²',
  'ბადე 8 მმ': 'მ²',
  'საკრუჩოკე კატანკა 4 მმ': 'მეტრი',
  ბიტუმი: 'ლიტრი',
  'ნახმარი ზეთი': 'ლიტრი',
};

function defaultUnitForCategory(cat) {
  if (cat === 'ცემენტი') return 'ტონა';
  if (cat === 'ქვიშა' || cat === 'ღორღი' || cat === 'კლასიფიკატორი') return 'მ³';
  if (cat === 'წყალი' || cat === 'დანამატი') return 'ლიტრი';
  if (cat === 'ბადე') return 'მ²';
  return 'ტონა';
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function StockMovementPage() {
  const { state, addOrCreateStockReceipt, addStockIssue, reloadFromStorage } = useAppState();
  const [date, setDate] = useState(todayKey);
  const [opType, setOpType] = useState('receipt');
  const [receiptMode, setReceiptMode] = useState('existing');
  const [materialId, setMaterialId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState(STOCK_UNITS[0]);
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [newName, setNewName] = useState(MATERIAL_OPTIONS[0]);
  const [newCategory, setNewCategory] = useState(MATERIAL_TO_CATEGORY[MATERIAL_OPTIONS[0]] || CATEGORIES[0]);
  const [newUnit, setNewUnit] = useState(MATERIAL_TO_UNIT[MATERIAL_OPTIONS[0]] || defaultUnitForCategory(MATERIAL_TO_CATEGORY[MATERIAL_OPTIONS[0]] || CATEGORIES[0]));

  const materials = state.stockItems || [];
  const selected = useMemo(() => materials.find((m) => m.id === materialId) || null, [materials, materialId]);

  useEffect(() => {
    // Auto-select first material (if available) for faster ops.
    if (!materialId && materials.length > 0) {
      setMaterialId(materials[0].id);
    }
  }, [materials, materialId]);

  useEffect(() => {
    // Auto-fill unit/price from selected material.
    if (!selected) return;
    setUnit(selected.unit || STOCK_UNITS[0]);
    if (opType === 'issue') setPrice(String(selected.lastPrice ?? 0));
    else setPrice((prev) => prev); // keep user input for receipt
  }, [selected, opType]);

  useEffect(() => {
    reloadFromStorage();
  }, [reloadFromStorage]);

  useEffect(() => {
    const id = window.setInterval(() => reloadFromStorage(), 60_000);
    return () => window.clearInterval(id);
  }, [reloadFromStorage]);

  const history = useMemo(() => {
    const list = [...(state.stockMovements || [])];
    list.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    return list.slice(0, 80);
  }, [state.stockMovements]);

  const resolvedPrice = useMemo(() => {
    if (opType === 'issue') return Number(selected?.lastPrice ?? 0);
    return Number(price);
  }, [opType, selected, price]);

  const resolvedQty = Number(quantity);
  const availableQty = Number(selected?.quantity ?? 0);

  const submit = (e) => {
    e.preventDefault();
    setError('');

    if (opType === 'issue' && !selected) {
      setError('ჯერ არ არის მასალები საწყობში');
      return;
    }
    if (!(resolvedQty > 0)) {
      setError('რაოდენობა არასწორია');
      return;
    }

    if (opType === 'receipt') {
      if (!Number.isFinite(resolvedPrice) || resolvedPrice < 0) {
        setError('ფასი არასწორია');
        return;
      }
      const out = addOrCreateStockReceipt({
        materialId: receiptMode === 'existing' ? selected?.id : '',
        newMaterial:
          receiptMode === 'new'
            ? {
                name: newName,
                category: newCategory,
                unit: newUnit,
              }
            : null,
        quantity: resolvedQty,
        unitPrice: resolvedPrice,
        note,
        date,
      });
      if (!out.ok) {
        setError(out.error || 'ოპერაცია ვერ შესრულდა');
        return;
      }
      setQuantity('');
      setNote('');
      return;
    }

    // issue
    if (resolvedQty > availableQty) {
      setError('საკმარისი ნაშთი არ არის');
      return;
    }
    addStockIssue({
      materialId: selected.id,
      quantity: resolvedQty,
      note,
      date,
    });
    setQuantity('');
    setNote('');
  };

  const opLabel = (id) => OP_OPTIONS.find((x) => x.id === id)?.label || id;

  return (
    <div className="page-stack">
      <TableCard title="მასალის შემოტანა / ხარჯვა">
        {materials.length === 0 && opType === 'issue' ? (
          <p className="muted" style={{ margin: 0 }}>
            ჯერ არ არის დამატებული მასალები. ჯერ დაამატეთ ნედლეული „ნედლეული / საწყობი“-ში.
          </p>
        ) : (
          <form className="form-grid" onSubmit={submit}>
            <label className="field">
              <span className="field-label">თარიღი</span>
              <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>

            <label className="field">
              <span className="field-label">ოპერაციის ტიპი</span>
              <select className="field-input" value={opType} onChange={(e) => setOpType(e.target.value)}>
                {OP_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            {opType === 'receipt' ? (
              <div className="field field-span">
                <span className="field-label">მასალის წყარო</span>
                <div className="action-bar">
                  <Button type="button" variant={receiptMode === 'existing' ? 'primary' : 'secondary'} large={false} onClick={() => setReceiptMode('existing')}>
                    არსებული მასალა
                  </Button>
                  <Button type="button" variant={receiptMode === 'new' ? 'primary' : 'secondary'} large={false} onClick={() => setReceiptMode('new')}>
                    ახალი მასალა
                  </Button>
                </div>
              </div>
            ) : null}

            {(opType === 'issue' || receiptMode === 'existing') && (
              <label className="field field-span">
                <span className="field-label">მასალა</span>
                <select className="field-input" value={materialId} onChange={(e) => setMaterialId(e.target.value)}>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (ნაშთი {formatNum(m.quantity, 3)} {m.unit})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {opType === 'receipt' && receiptMode === 'new' && (
              <>
                <label className="field">
                  <span className="field-label">დასახელება</span>
                  <select
                    className="field-input"
                    value={newName}
                    onChange={(e) => {
                      const n = e.target.value;
                      setNewName(n);
                      const c = MATERIAL_TO_CATEGORY[n] || CATEGORIES[0];
                      setNewCategory(c);
                      setNewUnit(MATERIAL_TO_UNIT[n] || defaultUnitForCategory(c));
                    }}
                  >
                    {MATERIAL_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">კატეგორია</span>
                  <select className="field-input" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            <label className="field">
              <span className="field-label">რაოდენობა</span>
              <input className="field-input" type="number" min="0.001" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </label>

            <label className="field">
              <span className="field-label">ერთეული</span>
              <input className="field-input" value={opType === 'receipt' && receiptMode === 'new' ? newUnit : unit} readOnly />
            </label>

            <label className="field">
              <span className="field-label">ფასი (₾ / ერთეული)</span>
              <input
                className="field-input"
                type="number"
                min="0"
                step="0.01"
                value={String(resolvedPrice)}
                onChange={(e) => setPrice(e.target.value)}
                disabled={opType === 'issue'}
                required={opType === 'receipt'}
              />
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
              <Button type="submit">{opType === 'receipt' ? 'შენახვა' : 'ჩაწერა'}</Button>
            </div>
          </form>
        )}
      </TableCard>

      <TableCard title="ოპერაციების ისტორია">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>ოპერაციის ტიპი</th>
                <th>მასალა</th>
                <th>რაოდენობა</th>
                <th>ერთეული</th>
                <th>ფასი (₾ / ერთეული)</th>
                <th>ჯამი</th>
                <th>შენიშვნა</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted center">
                    ჯერჯერობით ოპერაციები არ არის.
                  </td>
                </tr>
              ) : (
                history.map((m) => (
                  <tr key={m.id} className={m.operation === 'issue' ? 'mov-issue' : 'mov-receipt'}>
                    <td>{m.date}</td>
                    <td>{opLabel(m.operation)}</td>
                    <td>{m.materialName || '—'}</td>
                    <td>{formatNum(m.quantity, 3)}</td>
                    <td>{m.unit || '—'}</td>
                    <td>{formatGel(m.unitPrice)}</td>
                    <td className="fw-600">{formatGel(m.total)}</td>
                    <td className="muted narrow-note">{m.note || '—'}</td>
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

