import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';
import { formatGel, formatNum } from '../lib/format';
import { getRecipeForGrade, recipeGradeOptions, resolveRecipeMaterials } from '../lib/recipeAlgebra';

export function ProductionPage() {
  const { state, createProductionWithIssues } = useAppState();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [grade, setGrade] = useState(recipeGradeOptions()[0] || 'M300 / C25');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const sold = useMemo(
    () =>
      (state.concreteSalesEntries || [])
        .filter((s) => s.date === date && s.grade === grade)
        .reduce((sum, s) => sum + (Number(s.quantityM3) || 0), 0),
    [state.concreteSalesEntries, date, grade],
  );
  const internal = useMemo(
    () =>
      (state.productionEntries || [])
        .filter((p) => p.date === date && (p.recordType === 'drainage_40_40' || p.recordType === 'drainage_30_30'))
        .reduce((sum, p) => sum + (Number(p.internalUseM3) || 0), 0),
    [state.productionEntries, date],
  );
  const produced = sold + internal;

  const recipe = useMemo(() => getRecipeForGrade(grade), [grade]);
  const resolved = useMemo(() => resolveRecipeMaterials(recipe, state.stockItems, produced), [recipe, state.stockItems, produced]);
  const preview = useMemo(() => (resolved.ok ? resolved.items.map((r) => ({ ...r, lineCost: r.quantity * r.unitPrice })) : []), [resolved]);
  const totalCost = useMemo(() => preview.reduce((s, r) => s + r.lineCost, 0), [preview]);
  const costPerM3 = produced > 0 ? totalCost / produced : 0;

  const submit = (e) => {
    e.preventDefault();
    setError('');

    if (!(produced > 0)) {
      setError('ამ თარიღზე დამზადებული = გაყიდული + შიდა მოხმარება არის 0');
      return;
    }
    if (!recipe || !resolved.ok) {
      setError('საკმარისი ნედლეული არ არის');
      return;
    }
    const existing = (state.productionEntries || []).find((p) => p.recordType === 'concrete_daily' && p.date === date && p.grade === grade);
    if (existing) {
      setError('ამ თარიღისა და მარკისთვის შეჯამება უკვე დაფიქსირებულია');
      return;
    }
    const insufficient = preview.find((r) => Number((state.stockItems.find((x) => x.id === r.materialId) || {}).quantity) < r.quantity);
    if (insufficient) {
      setError('საკმარისი ნედლეული არ არის');
      return;
    }

    const out = createProductionWithIssues({
      date,
      grade,
      m3: produced,
      recordType: 'concrete_daily',
      producedM3: produced,
      soldM3: sold,
      internalUseM3: internal,
      batchRef: '',
      notes: notes.trim(),
      costPerM3,
      totalCost,
      consumptions: preview.map((r) => ({ materialId: r.materialId, materialName: r.materialName, quantity: r.quantity })),
      finishedGoods: [],
    });
    if (!out.ok) {
      setError(out.error || 'საკმარისი ნედლეული არ არის');
      return;
    }

    setNotes('');
  };

  return (
    <div className="page-stack">
      <TableCard title="ბეტონის დღიური შეჯამება">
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
            <span className="field-label">გაყიდული რაოდენობა (მ³)</span>
            <input className="field-input" value={formatNum(sold, 3)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">შიდა მოხმარება (მ³)</span>
            <input className="field-input" value={formatNum(internal, 3)} readOnly />
          </label>
          <label className="field">
            <span className="field-label">დამზადებული რაოდენობა (მ³)</span>
            <input className="field-input" value={formatNum(produced, 3)} readOnly />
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
            <Button type="submit">დღის ჩანაწერის შენახვა</Button>
          </div>
        </form>
      </TableCard>

      <TableCard title="ნედლეულის ავტომატური ხარჯვა (PREVIEW)">
        {!resolved.ok || !(produced > 0) ? (
          <p className="muted" style={{ margin: 0 }}>
            მიუთითეთ მარკა და დამზადებული რაოდენობა.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>მასალა</th>
                  <th>რაოდენობა</th>
                  <th>ფასი</th>
                  <th>ჯამი</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r) => (
                  <tr key={r.materialId}>
                    <td>{r.materialName}</td>
                    <td>{formatNum(r.quantity, 3)} {r.unit}</td>
                    <td>{formatGel(r.unitPrice)}</td>
                    <td className="fw-600">{formatGel(r.lineCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TableCard>

      <TableCard title="წარმოების რეესტრი">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>თარიღი</th>
                <th>ბეტონის მარკა</th>
                <th>დამზადდა (მ³)</th>
                <th>გაიყიდა (მ³)</th>
                <th>შიდა მოხმარება (მ³)</th>
                <th>შენიშვნა</th>
              </tr>
            </thead>
            <tbody>
              {state.productionEntries.filter((p) => p.recordType === 'concrete_daily').length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted center">
                    ჩანაწერები არ არის.
                  </td>
                </tr>
              ) : (
                state.productionEntries.filter((p) => p.recordType === 'concrete_daily').map((p) => (
                  <tr key={p.id}>
                    <td>{p.date}</td>
                    <td>{p.grade}</td>
                    <td>{formatNum(p.producedM3, 3)}</td>
                    <td>{formatNum(p.soldM3, 3)}</td>
                    <td>{formatNum(p.internalUseM3, 3)}</td>
                    <td className="muted">{p.notes || '—'}</td>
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
