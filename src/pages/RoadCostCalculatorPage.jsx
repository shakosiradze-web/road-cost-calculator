import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { calculateRoadCost, getDefaultRoadInputs } from '../lib/roadCostCalc';
import { formatGel, formatNum } from '../lib/format';

const SECTIONS = [
  {
    title: 'გეომეტრია',
    fields: [
      ['roadLength', 'გზის სიგრძე (მ)'],
      ['roadWidth', 'გზის სიგანე (მ)'],
      ['concreteThickness', 'ბეტონის სისქე (სმ)'],
    ],
  },
  {
    title: 'ბეტონი',
    fields: [
      ['concretePrice', 'ფასი 1 მ³ (₾)'],
      ['concreteLoss', 'დანაკარგი %'],
      ['concreteTransportDist', 'ტრანსპორტის მანძილი (ჯამ. კოეფ.)'],
      ['concreteTransportPrice', 'ტრანსპორტის ფასი (₾)'],
    ],
  },
  {
    title: 'მასალა 0–40',
    fields: [
      ['material040Price', 'ფასი 1 მ³ (₾)'],
      ['material040Volume', 'მოცულობა (მ³)'],
      ['material040Loss', 'დანაკარგი %'],
      ['material040TransportDist', 'ტრანსპორტის მანძილი'],
      ['material040TransportPrice', 'ტრანსპორტის ფასი'],
    ],
  },
  {
    title: 'ბალასტი',
    fields: [
      ['ballastPrice', 'ფასი 1 მ³ (₾)'],
      ['ballastVolume', 'მოცულობა (მ³)'],
      ['ballastLoss', 'დანაკარგი %'],
      ['ballastTransportDist', 'ტრანსპორტის მანძილი'],
      ['ballastTransportPrice', 'ტრანსპორტის ფასი'],
    ],
  },
  {
    title: 'არმატურა, დაგება, ვაკე',
    fields: [
      ['armaturePrice', 'არმატურა (₾/კვ.მ)'],
      ['concreteLayingCost', 'ბეტონის დაგება (₾/კვ.მ)'],
      ['subbaseCost', 'ვაკის/ქვის ფენა (₾/კვ.მ)'],
    ],
  },
  {
    title: 'მიწის სამუშაოები',
    fields: [
      ['earthExcavationPrice', 'ამოღების ფასი (₾/მ³)'],
      ['earthVolume', 'მოცულობა (მ³)'],
      ['earthTransportDist', 'ტრანსპორტის მანძილი'],
      ['earthTransportPrice', 'ტრანსპორტის ფასი'],
    ],
  },
  {
    title: 'სანიაღვრე',
    fields: [
      ['drainageLength', 'სიგრძე (მ) — უჯრა 2 მ'],
      ['drainageChannelPrice', 'არტეზიანი / ერთი სექციის ფასი (₾)'],
      ['drainageInstallCost', 'მონტაჟი სექციაზე (₾)'],
      ['drainageTransportDist', 'ტრანსპორტის მანძილი'],
      ['drainageTransportPrice', 'ტრანსპორტის ფასი'],
      ['drainageGratePrice', 'ცხრილის ფასი სექციაზე (₾)'],
    ],
  },
  {
    title: 'ტექნიკა და პერსონალი (ფიქსირებული ₾)',
    fields: [
      ['excavatorCost', 'ექსკავატორი (სულ ₾)'],
      ['tractorCost', 'ტრაქტორი (სულ ₾)'],
      ['manCost', 'სამუშაო ხელის ხარჯი (₾)'],
      ['servicePersonnelCost', 'სერვის პერსონალი (₾)'],
      ['fuelCost', 'საწვავი სულ (₾)'],
    ],
  },
  {
    title: 'რისკი და მარჟა (%)',
    fields: [
      ['contingencyPercent', 'გაუთვალისწინებელი %'],
      ['overheadPercent', 'ზედნადები %'],
      ['profitPercent', 'მოგება %'],
    ],
  },
];

function Field({ k, label, value, onChange }) {
  const v = value[k];
  const show = typeof v === 'boolean' ? null : (
    <input
      className="field-input"
      type="number"
      min="0"
      step="0.01"
      value={v === 0 || v === '' ? '' : v}
      onChange={(e) => {
        const raw = e.target.value;
        onChange(k, raw === '' ? 0 : parseFloat(raw) || 0);
      }}
    />
  );
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {show}
    </label>
  );
}

export function RoadCostCalculatorPage() {
  const [inputs, setInputs] = useState(() => getDefaultRoadInputs());

  const out = useMemo(() => calculateRoadCost(inputs), [inputs]);

  const setField = (k, v) => setInputs((s) => ({ ...s, [k]: v }));

  const reset = () => setInputs(getDefaultRoadInputs());

  return (
    <div className="page-stack road-calc">
      <div className="road-calc-top">
        <TableCard
          title="შედეგები"
          actions={
            <Button type="button" variant="secondary" onClick={reset}>
              გასუფთავება
            </Button>
          }
        >
          <div className="result-grid">
            <div>
              <div className="result-label">ფართობი</div>
              <div className="result-value">{out.hasData ? `${formatNum(out.roadArea, 2)} კვ.მ` : '—'}</div>
            </div>
            <div>
              <div className="result-label">ბეტონის მოცულობა</div>
              <div className="result-value">{out.hasData ? `${formatNum(out.concreteBaseVolume, 2)} მ³` : '—'}</div>
            </div>
            <div>
              <div className="result-label">თვითღირებულება (დღგ-ს გარეშე)</div>
              <div className="result-value">{formatGel(out.fullCostWithoutVat)}</div>
            </div>
            <div>
              <div className="result-label">საბოლოო (დღგ-ს გარეშე)</div>
              <div className="result-value accent">{formatGel(out.finalPriceWithoutVat)}</div>
            </div>
            <div>
              <div className="result-label">საბოლოო (დღგ-ით)</div>
              <div className="result-value">{formatGel(out.finalPriceWithVat)}</div>
            </div>
            <div>
              <div className="result-label">თითო კვ.მ (თვითღირებ.)</div>
              <div className="result-value">{out.hasData ? formatGel(out.costPerSqm) : '—'}</div>
            </div>
            <div>
              <div className="result-label">თითო კვ.მ (ფასი, დღგ-ს გარეშე)</div>
              <div className="result-value">{out.hasData ? formatGel(out.pricePerSqm) : '—'}</div>
            </div>
            <div>
              <div className="result-label">თითო კვ.მ (დღგ-ით)</div>
              <div className="result-value">{out.hasData ? formatGel(out.pricePerSqmWithVat) : '—'}</div>
            </div>
          </div>
          <div className="checkbox-row">
            <label className="check">
              <input type="checkbox" checked={inputs.drainageGrateUsed} onChange={(e) => setField('drainageGrateUsed', e.target.checked)} />
              სანიაღვრის ცხრილი ჩათვლილი
            </label>
            <label className="check">
              <input type="checkbox" checked={inputs.vatIncluded} onChange={(e) => setField('vatIncluded', e.target.checked)} />
              დღგ 18% საბოლოზე
            </label>
          </div>
        </TableCard>
      </div>

      {SECTIONS.map((sec) => (
        <TableCard key={sec.title} title={sec.title}>
          <div className="calc-grid">
            {sec.fields.map(([k, label]) => (
              <Field key={k} k={k} label={label} value={inputs} onChange={setField} />
            ))}
          </div>
        </TableCard>
      ))}
    </div>
  );
}
