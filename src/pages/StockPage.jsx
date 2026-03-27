import { useEffect, useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { KPICard } from '../components/ui/KPICard';
import { STOCK_UNITS, useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';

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
const UNIT_OPTIONS = ['ტონა', 'კგ', 'ლიტრი', 'მ³', 'მ²', 'მეტრი', 'ცალი'];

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

/** ახალი პოზიციის ნაგულისხმევი ერთეული კატეგორიის მიხედვით */
function defaultUnitForCategory(cat) {
  const c = String(cat || '').trim();
  if (c === 'ცემენტი') return 'ტონა';
  if (c === 'ქვიშა' || c === 'ღორღი' || c === 'კლასიფიკატორი') return 'მ³';
  if (c === 'წყალი' || c === 'დანამატი') return 'ლიტრი';
  if (c === 'ბადე') return 'მ²';
  return 'ტონა';
}

function movementUnit(row, stockItems) {
  if (row.unit != null && String(row.unit).trim()) return row.unit;
  const m = stockItems.find((i) => i.id === row.materialId);
  return m?.unit ?? '—';
}

const OP_LABEL = {
  receipt: 'შემოტანა',
  issue: 'ხარჯვა',
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/** სტატუსი: normal | low | critical */
function stockStatus(quantity, minStock) {
  const q = Number(quantity) || 0;
  const m = Number(minStock) || 0;
  if (m <= 0) return 'normal';
  if (q <= m * 0.5) return 'critical';
  if (q < m) return 'low';
  return 'normal';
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

export function StockPage() {
  const {
    state,
    updateStockItem,
    removeStockItem,
    addOrCreateStockReceipt,
    addStockIssue,
    reloadFromStorage,
  } = useAppState();

  const [modal, setModal] = useState(null);
  const [editingId, setEditingId] = useState('');
  const [editingGroupIds, setEditingGroupIds] = useState([]);

  useEffect(() => {
    reloadFromStorage();
  }, [reloadFromStorage]);

  useEffect(() => {
    const id = window.setInterval(() => reloadFromStorage(), 60_000);
    return () => window.clearInterval(id);
  }, [reloadFromStorage]);

  const kpis = useMemo(() => {
    const items = state.stockItems || [];
    const movements = state.stockMovements || [];
    const t = todayKey();

    const totalValue = items.reduce((s, r) => {
      const q = Number(r.quantity) || 0;
      const p = Number(r.lastPrice) || 0;
      return s + q * p;
    }, 0);

    let criticalCount = 0;
    for (const r of items) {
      if (stockStatus(r.quantity, r.minStock) === 'critical') criticalCount += 1;
    }

    let todayIn = 0;
    let todayOut = 0;
    for (const m of movements) {
      if (m.date !== t) continue;
      const tot = Number(m.total) || 0;
      if (m.operation === 'receipt') todayIn += tot;
      else if (m.operation === 'issue') todayOut += tot;
    }

    return { totalValue, criticalCount, todayIn, todayOut };
  }, [state.stockItems, state.stockMovements]);

  const recentMovements = useMemo(() => {
    const list = [...(state.stockMovements || [])];
    list.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    return list.slice(0, 50);
  }, [state.stockMovements]);

  const groupedStockItems = useMemo(() => {
    const map = new Map();
    for (const r of state.stockItems || []) {
      const key = `${r.name}__${r.category}__${r.unit}`;
      const q = Number(r.quantity) || 0;
      const p = Number(r.lastPrice) || 0;
      const value = q * p;
      const min = Number(r.minStock) || 0;
      const cur = map.get(key);
      if (!cur) {
        map.set(key, {
          key,
          ids: [r.id],
          name: r.name,
          category: r.category,
          unit: r.unit,
          quantity: q,
          minStock: min,
          totalValue: value,
        });
      } else {
        cur.ids.push(r.id);
        cur.quantity += q;
        cur.minStock += min;
        cur.totalValue += value;
      }
    }
    return [...map.values()].map((g) => ({
      ...g,
      lastPrice: g.quantity > 0 ? g.totalValue / g.quantity : 0,
    }));
  }, [state.stockItems]);

  const closeModal = () => setModal(null);
  const editingItem = useMemo(() => state.stockItems.find((x) => x.id === editingId) || null, [state.stockItems, editingId]);

  return (
    <div className="page-stack warehouse-page">
      <div className="kpi-grid">
        <KPICard title="სულ ნედლეულის ღირებულება" value={formatGel(kpis.totalValue)} hint="ნაშთი × ბოლო ფასი" />
        <KPICard
          title="კრიტიკულ ზღვარზე (≤50% მინ.)"
          value={String(kpis.criticalCount)}
          hint="პოზიციების რაოდენობა"
          tone={kpis.criticalCount > 0 ? 'danger' : 'success'}
        />
        <KPICard title="დღევანდელი შემოტანა (₾)" value={formatGel(kpis.todayIn)} hint="ჟურნალის ჯამი" />
        <KPICard title="დღევანდელი ჩამოწერა (₾)" value={formatGel(kpis.todayOut)} hint="შეფასებით ჯამი" />
      </div>

      <TableCard title="ნედლეულის მასტერი" className="warehouse-master-card">
        {state.stockItems.length === 0 ? (
          <div className="warehouse-empty">
            <p className="warehouse-empty-title">საწყობში ჯერ არაფერია შეყვანილი</p>
            <p className="warehouse-empty-text muted">
              დაამატეთ ცემენტი, ქვიშა, ღორღი და სხვა ნედლეული — აქ გამოჩნდება ნაშთი, ზღვრები და ღირებულება. ერთი პოზიციიდან
              დაიწყება სრული სურათი.
            </p>
            <Button type="button" onClick={() => setModal('receipt')}>
              შემოტანით დაამატეთ პირველი მასალა
            </Button>
          </div>
        ) : (
          <div className="table-wrap warehouse-master-wrap">
            <table className="data-table data-table-stocks data-table-master">
              <thead>
                <tr>
                  <th>დასახელება</th>
                  <th>კატეგორია</th>
                  <th>ერთეული</th>
                  <th>მიმდინარე ნაშთი</th>
                  <th>ბლოკო ფასი (₾ / ერთეული)</th>
                  <th>მთლიანი ღირებულება</th>
                  <th>სტატუსი</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {groupedStockItems.map((r) => {
                  const q = Number(r.quantity) || 0;
                  const p = Number(r.lastPrice) || 0;
                  const lineVal = Number(r.totalValue) || q * p;
                  const st = stockStatus(q, r.minStock);
                  const rowClass =
                    st === 'critical' ? 'stock-row stock-row-critical' : st === 'low' ? 'stock-row stock-row-low' : 'stock-row stock-row-ok';
                  let badge;
                  if (st === 'critical') badge = <span className="badge badge-crit">კრიტიკული</span>;
                  else if (st === 'low') badge = <span className="badge badge-low">დაბალი</span>;
                  else badge = <span className="badge badge-ok">ნორმა</span>;
                  return (
                    <tr key={r.key} className={rowClass}>
                      <td className="fw-600">{r.name}</td>
                      <td>{r.category}</td>
                      <td>{r.unit}</td>
                      <td>
                        {formatNum(q, 3)} {r.unit}
                      </td>
                      <td>{formatGel(p)}</td>
                      <td className="fw-600">{formatGel(lineVal)}</td>
                      <td>{badge}</td>
                      <td className="row-actions">
                        <Button
                          type="button"
                          variant="secondary"
                          large={false}
                          onClick={() => {
                            setEditingId(r.ids[0]);
                            setEditingGroupIds(r.ids);
                            setModal('edit');
                          }}
                        >
                          რედაქტირება
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          large={false}
                          onClick={() => {
                            r.ids.forEach((id) => removeStockItem(id));
                          }}
                        >
                          წაშლა
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </TableCard>

      <TableCard
        title="სწრაფი მოქმედებები"
        actions={
          <div className="action-bar">
            <Button type="button" variant="secondary" onClick={() => setModal('receipt')}>
              შემოტანა
            </Button>
            <Button type="button" variant="secondary" onClick={() => setModal('issue')} disabled={!state.stockItems.length}>
              მასალის ჩამოწერა
            </Button>
            <Button type="button" variant="secondary" onClick={() => setModal('price')} disabled={!state.stockItems.length}>
              ფასის განახლება
            </Button>
          </div>
        }
      >
        <p className="muted" style={{ margin: 0 }}>
          ყველა ოპერაცია ინახება ლოკალურად და აისახება „ბოლო მოძრაობებში“. ჩამოწერის ჯამი: რაოდენობა × მიმდინარე ბოლო ფასი.
        </p>
      </TableCard>

      <TableCard title="ბოლო მოძრაობები" className="warehouse-movements-card">
        <div className="table-wrap warehouse-movements-wrap">
          <table className="data-table data-table-movements">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>მასალა</th>
                <th>ოპერაცია</th>
                <th>რაოდენობა</th>
                <th>ერთეული</th>
                <th>ფასი</th>
                <th>ჯამი</th>
                <th>შენიშვნა</th>
              </tr>
            </thead>
            <tbody>
              {recentMovements.length === 0 ? (
                <tr>
                  <td colSpan={8} className="muted center">
                    {state.stockItems.length === 0
                      ? 'ჯერ არ არის მასალა — მოძრაობები გამოჩნდება შემოტანისა თუ ჩამოწერის შემდეგ.'
                      : 'ამ ეტაპზე მოძრაობები არ ფიქსირდება.'}
                  </td>
                </tr>
              ) : (
                recentMovements.map((m) => (
                  <tr key={m.id} className={m.operation === 'issue' ? 'mov-issue' : 'mov-receipt'}>
                    <td>{m.date}</td>
                    <td>{m.materialName || '—'}</td>
                    <td>{OP_LABEL[m.operation] || m.operation}</td>
                    <td>{formatNum(m.quantity, 3)}</td>
                    <td>{movementUnit(m, state.stockItems)}</td>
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

      {modal === 'receipt' && (
        <ReceiptModal
          items={state.stockItems}
          categories={CATEGORIES}
          onClose={closeModal}
          onSave={(payload) => {
            const q = Number(payload.quantity);
            const p = Number(payload.unitPrice);
            if (!(q > 0) || !Number.isFinite(p) || p < 0) {
              window.alert('შეამოწმეთ მასალა, რაოდენობა და ფასი');
              return;
            }
            const out = addOrCreateStockReceipt(payload);
            if (!out.ok) {
              window.alert(out.error || 'ოპერაცია ვერ შესრულდა');
              return;
            }
            closeModal();
          }}
        />
      )}
      {modal === 'issue' && (
        <IssueModal
          items={state.stockItems}
          onClose={closeModal}
          onSave={(payload) => {
            const mat = state.stockItems.find((i) => i.id === payload.materialId);
            const q = Number(payload.quantity);
            if (!mat || !(q > 0)) {
              window.alert('შეამოწმეთ მასალა და რაოდენობა');
              return;
            }
            if (q > Number(mat.quantity)) {
              window.alert('ნაშთი არასაკმარისია');
              return;
            }
            addStockIssue(payload);
            closeModal();
          }}
        />
      )}
      {modal === 'price' && (
        <PriceModal
          items={state.stockItems}
          onClose={closeModal}
          onSave={(id, price) => {
            updateStockItem(id, { lastPrice: Number(price) || 0 });
            closeModal();
          }}
        />
      )}
      {modal === 'edit' && editingItem && (
        <EditMaterialModal
          item={editingItem}
          categories={CATEGORIES}
          onClose={() => {
            setEditingId('');
            setEditingGroupIds([]);
            closeModal();
          }}
          onSave={(payload) => {
            (editingGroupIds.length ? editingGroupIds : [editingItem.id]).forEach((id) => updateStockItem(id, payload));
            setEditingId('');
            setEditingGroupIds([]);
            closeModal();
          }}
        />
      )}
    </div>
  );
}

function AddMaterialModal({ categories, onClose, onSave }) {
  const [name, setName] = useState(MATERIAL_OPTIONS[0]);
  const [category, setCategory] = useState(MATERIAL_TO_CATEGORY[MATERIAL_OPTIONS[0]] || categories[0]);
  const [unit, setUnit] = useState(() => defaultUnitForCategory(categories[0]));
  const [quantity, setQuantity] = useState('');
  const [lastPrice, setLastPrice] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      window.alert('დასახელება სავალდებულოა');
      return;
    }
    onSave({
      name: name.trim(),
      category,
      unit,
      quantity: Number(quantity) || 0,
      minStock: 0,
      lastPrice: Number(lastPrice) || 0,
    });
  };

  return (
    <Modal title="ახალი მასალის დამატება" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <label className="field">
          <span className="field-label">დასახელება</span>
          <select
            className="field-input"
            value={name}
            onChange={(e) => {
              const selectedName = e.target.value;
              setName(selectedName);
              const mappedCategory = MATERIAL_TO_CATEGORY[selectedName];
              if (mappedCategory) {
                setCategory(mappedCategory);
                setUnit(MATERIAL_TO_UNIT[selectedName] || defaultUnitForCategory(mappedCategory));
              }
            }}
          >
            {MATERIAL_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">კატეგორია</span>
          <select
            className="field-input"
            value={category}
            onChange={(e) => {
              const c = e.target.value;
              setCategory(c);
              setUnit(defaultUnitForCategory(c));
            }}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">ერთეული</span>
          <select className="field-input" value={unit} onChange={(e) => setUnit(e.target.value)}>
            {UNIT_OPTIONS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">რაოდენობა</span>
          <input className="field-input" type="number" min="0" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">ფასი (ლ / ერთეული)</span>
          <input className="field-input" type="number" min="0" step="0.01" value={lastPrice} onChange={(e) => setLastPrice(e.target.value)} />
        </label>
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

function ReceiptModal({ items, categories, onClose, onSave }) {
  const [mode, setMode] = useState(items.length ? 'existing' : 'new');
  const [materialId, setMaterialId] = useState(items[0]?.id || '');
  const [newName, setNewName] = useState(MATERIAL_OPTIONS[0]);
  const [newCategory, setNewCategory] = useState(MATERIAL_TO_CATEGORY[MATERIAL_OPTIONS[0]] || categories[0]);
  const [newUnit, setNewUnit] = useState(MATERIAL_TO_UNIT[MATERIAL_OPTIONS[0]] || defaultUnitForCategory(newCategory));
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [date, setDate] = useState(todayKey);
  const [note, setNote] = useState('');

  const selectedMat = items.find((i) => i.id === materialId);
  const u = mode === 'new' ? newUnit : selectedMat?.unit ?? '';

  const submit = (e) => {
    e.preventDefault();
    onSave({
      materialId: mode === 'existing' ? materialId : '',
      newMaterial:
        mode === 'new'
          ? {
              name: newName,
              category: newCategory,
              unit: newUnit,
            }
          : null,
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
      date,
      note,
    });
  };

  return (
    <Modal title="საწყობში შემოტანა" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <div className="field field-span">
          <span className="field-label">რეჟიმი</span>
          <div className="action-bar">
            <Button type="button" variant={mode === 'existing' ? 'primary' : 'secondary'} large={false} onClick={() => setMode('existing')} disabled={!items.length}>
              არსებული მასალა
            </Button>
            <Button type="button" variant={mode === 'new' ? 'primary' : 'secondary'} large={false} onClick={() => setMode('new')}>
              ახალი მასალა
            </Button>
          </div>
        </div>
        {mode === 'existing' ? (
          <label className="field field-span">
            <span className="field-label">მასალა</span>
            <select className="field-input" value={materialId} onChange={(e) => setMaterialId(e.target.value)}>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label className="field">
              <span className="field-label">დასახელება</span>
              <select
                className="field-input"
                value={newName}
                onChange={(e) => {
                  const n = e.target.value;
                  setNewName(n);
                  const c = MATERIAL_TO_CATEGORY[n] || categories[0];
                  setNewCategory(c);
                  setNewUnit(MATERIAL_TO_UNIT[n] || defaultUnitForCategory(c));
                }}
              >
                {MATERIAL_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">კატეგორია</span>
              <select className="field-input" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <label className="field">
          <span className="field-label">თარიღი</span>
          <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">რაოდენობა{u ? ` (${u})` : ''}</span>
          <input className="field-input" type="number" min="0.001" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        </label>
        <label className="field">
          <span className="field-label">ერთეულის ფასი (₾ / {u || 'ერთ.'})</span>
          <input className="field-input" type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required />
        </label>
        <label className="field field-span">
          <span className="field-label">შენიშვნა (მიწოდება №, მძღოლი...)</span>
          <input className="field-input" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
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

function IssueModal({ items, onClose, onSave }) {
  const [materialId, setMaterialId] = useState(items[0]?.id || '');
  const [quantity, setQuantity] = useState('');
  const [date, setDate] = useState(todayKey);
  const [note, setNote] = useState('');

  const selectedMat = items.find((i) => i.id === materialId);
  const u = selectedMat?.unit ?? '';

  const submit = (e) => {
    e.preventDefault();
    onSave({
      materialId,
      quantity: Number(quantity),
      date,
      note,
    });
  };

  return (
    <Modal title="მასალის ჩამოწერა" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <label className="field field-span">
          <span className="field-label">მასალა</span>
          <select className="field-input" value={materialId} onChange={(e) => setMaterialId(e.target.value)}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">ხელმისაწვდომი ნაშთი</span>
          <input className="field-input" value={`${formatNum(selectedMat?.quantity ?? 0, 3)} ${u}`} readOnly />
        </label>
        <label className="field">
          <span className="field-label">თარიღი</span>
          <input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">ჩამოსაწერი რაოდენობა</span>
          <input className="field-input" type="number" min="0.001" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
        </label>
        <label className="field">
          <span className="field-label">ერთეული</span>
          <input className="field-input" value={u} readOnly />
        </label>
        <label className="field">
          <span className="field-label">ფასი (₾ / ერთეული)</span>
          <input className="field-input" value={formatGel(selectedMat?.lastPrice ?? 0)} readOnly />
        </label>
        <label className="field field-span">
          <span className="field-label">შენიშვნა (წარმოება, პარტია...)</span>
          <input className="field-input" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="field field-span modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            გაუქმება
          </Button>
          <Button type="submit">ჩაწერა</Button>
        </div>
      </form>
    </Modal>
  );
}

function PriceModal({ items, onClose, onSave }) {
  const [materialId, setMaterialId] = useState(items[0]?.id || '');
  const [lastPrice, setLastPrice] = useState(String(items[0]?.lastPrice ?? ''));

  const onMat = (id) => {
    setMaterialId(id);
    const m = items.find((i) => i.id === id);
    setLastPrice(m ? String(m.lastPrice ?? '') : '');
  };

  const sel = items.find((i) => i.id === materialId);
  const u = sel?.unit ?? '';

  const submit = (e) => {
    e.preventDefault();
    onSave(materialId, lastPrice);
  };

  return (
    <Modal title="ბოლო ფასის განახლება" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <label className="field field-span">
          <span className="field-label">მასალა</span>
          <select className="field-input" value={materialId} onChange={(e) => onMat(e.target.value)}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field field-span">
          <span className="field-label">ახალი ფასი (₾ / {u || 'ერთეული'})</span>
          <input
            className="field-input"
            type="number"
            min="0"
            step="0.01"
            value={lastPrice}
            onChange={(e) => setLastPrice(e.target.value)}
            required
          />
        </label>
        <p className="muted field-span" style={{ margin: 0 }}>
          ფასის შეცვლა არ ქმნის ჟურნალის ჩანაწერს — მხოლოდ მთლიანი ღირებულების გადათვლისთვის.
        </p>
        <div className="field field-span modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            გაუქმება
          </Button>
          <Button type="submit">განახლება</Button>
        </div>
      </form>
    </Modal>
  );
}

function EditMaterialModal({ item, categories, onClose, onSave }) {
  const [name, setName] = useState(item.name || '');
  const [category, setCategory] = useState(item.category || categories[0]);
  const [unit, setUnit] = useState(item.unit || UNIT_OPTIONS[0]);
  const [quantity, setQuantity] = useState(String(item.quantity ?? 0));
  const [lastPrice, setLastPrice] = useState(String(item.lastPrice ?? 0));

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      window.alert('დასახელება სავალდებულოა');
      return;
    }
    onSave({
      name: name.trim(),
      category,
      unit,
      quantity: Number(quantity) || 0,
      lastPrice: Number(lastPrice) || 0,
    });
  };

  return (
    <Modal title="მასალის რედაქტირება" onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <label className="field">
          <span className="field-label">დასახელება</span>
          <select
            className="field-input"
            value={name}
            onChange={(e) => {
              const selectedName = e.target.value;
              setName(selectedName);
              const mappedCategory = MATERIAL_TO_CATEGORY[selectedName];
              if (mappedCategory) setCategory(mappedCategory);
              setUnit(MATERIAL_TO_UNIT[selectedName] || defaultUnitForCategory(mappedCategory || category));
            }}
          >
            {MATERIAL_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">კატეგორია</span>
          <select className="field-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">ერთეული</span>
          <select className="field-input" value={unit} onChange={(e) => setUnit(e.target.value)}>
            {UNIT_OPTIONS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">რაოდენობა</span>
          <input className="field-input" type="number" min="0" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">ფასი (₾ / ერთეული)</span>
          <input className="field-input" type="number" min="0" step="0.01" value={lastPrice} onChange={(e) => setLastPrice(e.target.value)} />
        </label>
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
