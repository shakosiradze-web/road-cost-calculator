import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'concrete_plant_erp_v1';

/** საწყობის ერთეულები — მხოლოდ ეს სია */
export const STOCK_UNITS = ['მ³', 'მ²', 'ტონა', 'კგ', 'ლიტრი', 'მეტრი', 'ცალი'];
export const STOCK_UNIT_DEFAULT = 'ტონა';

export function coerceStockUnit(input) {
  const s = String(input ?? '').trim();
  if (STOCK_UNITS.includes(s)) return s;
  const lower = s.toLowerCase();
  if (s === 'ტ' || lower === 't' || lower === 'ton' || lower === 'tn') return 'ტონა';
  if (lower === 'kg' || s === 'კგ') return 'კგ';
  if (s === 'ლ' || lower === 'l' || lower === 'ltr') return 'ლიტრი';
  if (lower === 'm' || lower === 'meter' || lower === 'meters' || s === 'მ' || s === 'მეტრი') return 'მეტრი';
  if (lower === 'm2' || s === 'მ2' || s === 'მ²') return 'მ²';
  if (lower === 'm3' || s === 'მ3' || s === 'm³') return 'მ³';
  if (lower === 'pc' || lower === 'piece' || lower === 'pieces' || s === 'ცალი') return 'ცალი';
  return STOCK_UNIT_DEFAULT;
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return createEmptyState();
    return normalizeState(p);
  } catch {
    return createEmptyState();
  }
}

function createEmptyState() {
  return {
    stockItems: [],
    stockMovements: [],
    productionEntries: [],
    concreteSalesEntries: [],
    drainageSalesEntries: [],
    concreteOrdersEntries: [],
    concreteDeliveryEntries: [],
    concreteDeliveryMemory: {
      clients: [],
      objects: [],
      trucks: [],
      drivers: [],
    },
    salesEntries: [],
    receivableEntries: [],
    cashEntries: [],
  };
}

function normalizeStockItem(i) {
  if (!i || typeof i !== 'object') return null;
  return {
    ...i,
    quantity: Number(i.quantity) || 0,
    minStock: Number(i.minStock) || 0,
    lastPrice: Number(i.lastPrice) || 0,
    unit: coerceStockUnit(i.unit),
  };
}

function normalizeMovement(m) {
  if (!m || typeof m !== 'object') return null;
  const u = m.unit;
  return {
    ...m,
    unit: u != null && String(u).trim() ? coerceStockUnit(u) : u,
  };
}

function normalizeProductionEntry(p) {
  if (!p || typeof p !== 'object') return null;
  return {
    ...p,
    recordType: String(p.recordType || ''),
    drainageType: String(p.drainageType || ''),
    meshType: String(p.meshType || ''),
    qtyPieces: Number(p.qtyPieces) || 0,
    concreteUsedM3: Number(p.concreteUsedM3) || 0,
    m3: Number(p.m3) || 0,
    producedM3: Number(p.producedM3 ?? p.m3) || 0,
    soldM3: Number(p.soldM3) || 0,
    internalUseM3: Number(p.internalUseM3) || 0,
    costPerM3: Number(p.costPerM3) || 0,
    totalCost: Number(p.totalCost) || 0,
  };
}

function normalizeConcreteSaleEntry(r) {
  if (!r || typeof r !== 'object') return null;
  return {
    ...r,
    quantityM3: Number(r.quantityM3) || 0,
    unitPrice: Number(r.unitPrice) || 0,
    totalAmount: Number(r.totalAmount) || 0,
    paidAmount: Number(r.paidAmount) || 0,
    remainingAmount: Number(r.remainingAmount) || 0,
  };
}

function normalizeDrainageSaleEntry(r) {
  if (!r || typeof r !== 'object') return null;
  return {
    ...r,
    quantity: Number(r.quantity) || 0,
    unitPrice: Number(r.unitPrice) || 0,
    totalAmount: Number(r.totalAmount) || 0,
    paidAmount: Number(r.paidAmount) || 0,
    remainingAmount: Number(r.remainingAmount) || 0,
  };
}

function normalizeConcreteOrderEntry(r) {
  if (!r || typeof r !== 'object') return null;
  const quantityM3 = Number(r.quantityM3) || 0;
  const unitPrice = Number(r.unitPrice) || 0;
  const totalAmount = Number(r.totalAmount) || quantityM3 * unitPrice;
  const paidAmount = Number(r.paidAmount) || 0;
  const remainingAmount = Number(r.remainingAmount) || Math.max(totalAmount - paidAmount, 0);
  let paymentStatus = r.paymentStatus;
  if (remainingAmount <= 0) paymentStatus = 'გადახდილია';
  else if (paidAmount <= 0 && remainingAmount > 0) paymentStatus = 'ვალშია';
  else paymentStatus = 'ნაწილობრივ გადახდილია';
  return {
    ...r,
    quantityM3,
    unitPrice,
    totalAmount,
    paidAmount,
    remainingAmount,
    paymentStatus,
    pump: Boolean(r.pump),
    transport: Boolean(r.transport),
  };
}

function normalizeConcreteDeliveryEntry(r) {
  if (!r || typeof r !== 'object') return null;
  return {
    ...r,
    deliveredQuantityM3: Number(r.deliveredQuantityM3) || 0,
    tripNo: Number(r.tripNo) || 0,
  };
}

function normalizeMemoryList(list) {
  if (!Array.isArray(list)) return [];
  const uniq = new Set();
  for (const x of list) {
    const v = String(x || '').trim();
    if (v) uniq.add(v);
  }
  return [...uniq];
}

function normalizeConcreteDeliveryMemory(m) {
  const x = m && typeof m === 'object' ? m : {};
  return {
    clients: normalizeMemoryList(x.clients),
    objects: normalizeMemoryList(x.objects),
    trucks: normalizeMemoryList(x.trucks),
    drivers: normalizeMemoryList(x.drivers),
  };
}

function normalizeState(p) {
  const e = createEmptyState();
  e.stockItems = Array.isArray(p.stockItems) ? p.stockItems.map(normalizeStockItem).filter(Boolean) : [];
  e.stockMovements = Array.isArray(p.stockMovements) ? p.stockMovements.map(normalizeMovement).filter(Boolean) : [];
  e.productionEntries = Array.isArray(p.productionEntries) ? p.productionEntries.map(normalizeProductionEntry).filter(Boolean) : [];
  e.concreteSalesEntries = Array.isArray(p.concreteSalesEntries) ? p.concreteSalesEntries.map(normalizeConcreteSaleEntry).filter(Boolean) : [];
  e.drainageSalesEntries = Array.isArray(p.drainageSalesEntries) ? p.drainageSalesEntries.map(normalizeDrainageSaleEntry).filter(Boolean) : [];
  e.concreteOrdersEntries = Array.isArray(p.concreteOrdersEntries) ? p.concreteOrdersEntries.map(normalizeConcreteOrderEntry).filter(Boolean) : [];
  e.concreteDeliveryEntries = Array.isArray(p.concreteDeliveryEntries) ? p.concreteDeliveryEntries.map(normalizeConcreteDeliveryEntry).filter(Boolean) : [];
  e.concreteDeliveryMemory = normalizeConcreteDeliveryMemory(p.concreteDeliveryMemory);
  e.salesEntries = Array.isArray(p.salesEntries) ? p.salesEntries : [];
  e.receivableEntries = Array.isArray(p.receivableEntries) ? p.receivableEntries : [];
  e.cashEntries = Array.isArray(p.cashEntries) ? p.cashEntries : [];
  return e;
}

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ბრაუზერის შეზღუდვა */
    }
  }, [state]);

  const addStockItem = useCallback((row) => {
    setState((s) => ({
      ...s,
      stockItems: [
        ...s.stockItems,
        normalizeStockItem({
          id: uid(),
          name: row.name,
          category: row.category,
          quantity: row.quantity ?? 0,
          unit: coerceStockUnit(row.unit ?? STOCK_UNIT_DEFAULT),
          minStock: row.minStock ?? 0,
          lastPrice: row.lastPrice ?? 0,
        }),
      ],
    }));
  }, []);

  const updateStockItem = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      stockItems: s.stockItems.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        return normalizeStockItem(next);
      }),
    }));
  }, []);

  const removeStockItem = useCallback((id) => {
    setState((s) => ({
      ...s,
      stockItems: s.stockItems.filter((r) => r.id !== id),
    }));
  }, []);

  /** შემოტანა: ნაშთი მატება, ბოლო ფასი განახლება, ჟურნალში ჩანაწერი */
  const addStockReceipt = useCallback(({ materialId, quantity, unitPrice, note, date }) => {
    const qty = Number(quantity);
    const price = Number(unitPrice);
    const d = date || new Date().toISOString().slice(0, 10);
    setState((s) => {
      const mat = s.stockItems.find((i) => i.id === materialId);
      if (!mat || !(qty > 0) || !Number.isFinite(price) || price < 0) return s;
      const total = qty * price;
      const mov = {
        id: uid(),
        date: d,
        materialId,
        materialName: mat.name,
        unit: mat.unit,
        operation: 'receipt',
        quantity: qty,
        unitPrice: price,
        total,
        note: note || '',
      };
      return {
        ...s,
        stockItems: s.stockItems.map((i) =>
          i.id === materialId
            ? normalizeStockItem({
                ...i,
                quantity: Number(i.quantity) + qty,
                lastPrice: price,
              })
            : i,
        ),
        stockMovements: [mov, ...(s.stockMovements || [])],
      };
    });
  }, []);

  /**
   * შემოტანის ერთიანი ოპერაცია:
   * - არსებული მასალა: ნაშთის გაზრდა
   * - ახალი მასალა: შექმნა + იმავე ოპერაციით შემოტანა
   */
  const addOrCreateStockReceipt = useCallback(({ materialId, newMaterial, quantity, unitPrice, note, date }) => {
    const qty = Number(quantity);
    const price = Number(unitPrice);
    const d = date || new Date().toISOString().slice(0, 10);
    if (!(qty > 0) || !Number.isFinite(price) || price < 0) return { ok: false, error: 'შეამოწმეთ რაოდენობა და ფასი' };

    let result = { ok: false, error: 'ოპერაცია ვერ შესრულდა' };
    setState((s) => {
      let target = s.stockItems.find((i) => i.id === materialId);
      let stockItems = s.stockItems;

      if (!target) {
        if (!newMaterial || !String(newMaterial.name || '').trim()) {
          result = { ok: false, error: 'აირჩიეთ მასალა ან შექმენით ახალი' };
          return s;
        }
        const created = normalizeStockItem({
          id: uid(),
          name: String(newMaterial.name || '').trim(),
          category: String(newMaterial.category || '').trim(),
          quantity: 0,
          unit: coerceStockUnit(newMaterial.unit ?? STOCK_UNIT_DEFAULT),
          minStock: Number(newMaterial.minStock) || 0,
          lastPrice: price,
        });
        target = created;
        stockItems = [...s.stockItems, created];
      }

      const total = qty * price;
      const mov = {
        id: uid(),
        date: d,
        materialId: target.id,
        materialName: target.name,
        unit: target.unit,
        operation: 'receipt',
        quantity: qty,
        unitPrice: price,
        total,
        note: note || '',
      };

      result = { ok: true, materialId: target.id };
      return {
        ...s,
        stockItems: stockItems.map((i) =>
          i.id === target.id ? normalizeStockItem({ ...i, quantity: Number(i.quantity) + qty, lastPrice: price }) : i,
        ),
        stockMovements: [mov, ...(s.stockMovements || [])],
      };
    });
    return result;
  }, []);

  /** ჩამოწერა: ნაშთი კლება, ჯამი = რაოდენობა × ბოლო ფასი (ვალიდაცია UI-ში) */
  const addStockIssue = useCallback(({ materialId, quantity, note, date }) => {
    const qty = Number(quantity);
    const d = date || new Date().toISOString().slice(0, 10);
    setState((s) => {
      const mat = s.stockItems.find((i) => i.id === materialId);
      if (!mat || !(qty > 0)) return s;
      const qNow = Number(mat.quantity) || 0;
      if (qty > qNow) return s;
      const unitP = Number(mat.lastPrice) || 0;
      const total = qty * unitP;
      const mov = {
        id: uid(),
        date: d,
        materialId,
        materialName: mat.name,
        unit: mat.unit,
        operation: 'issue',
        quantity: qty,
        unitPrice: unitP,
        total,
        note: note || '',
      };
      return {
        ...s,
        stockItems: s.stockItems.map((i) =>
          i.id === materialId ? normalizeStockItem({ ...i, quantity: qNow - qty }) : i,
        ),
        stockMovements: [mov, ...(s.stockMovements || [])],
      };
    });
  }, []);

  const addProduction = useCallback((row) => {
    setState((s) => ({
      ...s,
      productionEntries: [normalizeProductionEntry({ id: uid(), ...row }), ...s.productionEntries],
    }));
  }, []);

  const addConcreteSale = useCallback((row) => {
    setState((s) => ({
      ...s,
      concreteSalesEntries: [normalizeConcreteSaleEntry({ id: uid(), ...row }), ...(s.concreteSalesEntries || [])],
    }));
  }, []);

  const addConcreteOrder = useCallback((row) => {
    const normalized = normalizeConcreteOrderEntry({ id: uid(), ...row });
    setState((s) => ({
      ...s,
      concreteOrdersEntries: [normalized, ...(s.concreteOrdersEntries || [])],
    }));
    return normalized ? { ok: true, id: normalized.id } : { ok: false };
  }, []);

  const updateConcreteOrder = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      concreteOrdersEntries: (s.concreteOrdersEntries || []).map((x) => {
        if (x.id !== id) return x;
        return normalizeConcreteOrderEntry({ ...x, ...patch });
      }),
    }));
  }, []);

  const removeConcreteOrder = useCallback((id) => {
    setState((s) => ({
      ...s,
      concreteOrdersEntries: (s.concreteOrdersEntries || []).filter((x) => x.id !== id),
    }));
  }, []);

  const addConcreteDelivery = useCallback((row) => {
    const normalized = normalizeConcreteDeliveryEntry({ id: uid(), ...row });
    if (!normalized || !(normalized.deliveredQuantityM3 > 0)) return { ok: false, error: 'რაოდენობა არასწორია' };
    setState((s) => ({
      ...s,
      concreteDeliveryEntries: [normalized, ...(s.concreteDeliveryEntries || [])],
      concreteDeliveryMemory: normalizeConcreteDeliveryMemory({
        ...(s.concreteDeliveryMemory || {}),
        clients: [...(s.concreteDeliveryMemory?.clients || []), String(normalized.client || '').trim()],
        objects: [...(s.concreteDeliveryMemory?.objects || []), String(normalized.objectAddress || '').trim()],
        trucks: [...(s.concreteDeliveryMemory?.trucks || []), String(normalized.truckId || '').trim()],
        drivers: [...(s.concreteDeliveryMemory?.drivers || []), String(normalized.driverName || '').trim()],
      }),
    }));
    return { ok: true, id: normalized.id };
  }, []);

  /**
   * სანიაღვრეების გაყიდვა:
   * - ამოწმებს მზა პროდუქტის ნაშთს
   * - აკლებს ნაშთს
   * - ამატებს გაყიდვის რეესტრში
   */
  const addDrainageSale = useCallback((row) => {
    const qty = Number(row.quantity);
    if (!(qty > 0)) return { ok: false, error: 'რაოდენობა არასწორია' };

    const type = String(row.type || '').trim();
    const productName = type === '40/40' ? 'სანიაღვრე 40/40' : type === '30/30' ? 'სანიაღვრე 30/30' : '';
    if (!productName) return { ok: false, error: 'ტიპი არასწორია' };

    let result = { ok: false, error: 'ოპერაცია ვერ შესრულდა' };
    setState((s) => {
      const matches = s.stockItems.filter((i) => i.name === productName);
      const available = matches.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
      if (available < qty) {
        result = { ok: false, error: 'მარაგში საკმარისი რაოდენობა არ არის' };
        return s;
      }

      let remainingToDeduct = qty;
      const sorted = [...matches].sort((a, b) => (Number(a.quantity) || 0) - (Number(b.quantity) || 0));
      const stockItems = s.stockItems.map((i) => {
        if (i.name !== productName || remainingToDeduct <= 0) return i;
        const qNow = Number(i.quantity) || 0;
        const deduct = Math.min(qNow, remainingToDeduct);
        remainingToDeduct -= deduct;
        return normalizeStockItem({ ...i, quantity: qNow - deduct });
      });

      const unitPrice = Number(row.unitPrice) || 0;
      const totalAmount = Number(row.totalAmount) || qty * unitPrice;
      const paidAmount = Number(row.paidAmount) || 0;
      const remainingAmount = Number(row.remainingAmount) || Math.max(totalAmount - paidAmount, 0);
      const sale = normalizeDrainageSaleEntry({ id: uid(), ...row, quantity: qty, unitPrice, totalAmount, paidAmount, remainingAmount });

      const movement = {
        id: uid(),
        date: row.date || new Date().toISOString().slice(0, 10),
        materialId: sorted[0]?.id || '',
        materialName: productName,
        unit: 'ცალი',
        operation: 'issue',
        quantity: qty,
        unitPrice,
        total: totalAmount,
        note: `სანიაღვრე გაყიდვა${row.buyer ? ` — ${row.buyer}` : ''}`,
      };

      result = { ok: true };
      return {
        ...s,
        stockItems,
        stockMovements: [movement, ...(s.stockMovements || [])],
        drainageSalesEntries: [sale, ...(s.drainageSalesEntries || [])],
      };
    });
    return result;
  }, []);

  /**
   * წარმოების ატომური შენახვა:
   * 1) საწყობში ყველა კომპონენტი იკმარებს
   * 2) ყველა კომპონენტი ერთად ჩამოიწერება
   * 3) წარმოების ჩანაწერი ემატება რეესტრს
   */
  const createProductionWithIssues = useCallback(
    ({
      date,
      grade,
      recordType,
      drainageType,
      meshType,
      qtyPieces,
      concreteUsedM3,
      m3,
      producedM3,
      soldM3,
      internalUseM3,
      batchRef,
      notes,
      costPerM3,
      totalCost,
      consumptions,
      finishedGoods = [],
    }) => {
      const d = date || new Date().toISOString().slice(0, 10);
      const vol = Number(m3);
      const perM3 = Number(costPerM3) || 0;
      const total = Number(totalCost) || 0;
      if (!(vol > 0) || !Array.isArray(consumptions) || consumptions.length === 0) {
        return { ok: false, error: 'მონაცემები არასწორია' };
      }

      let result = { ok: false, error: 'ოპერაცია ვერ შესრულდა' };
      setState((s) => {
        const issues = [];
        for (const c of consumptions) {
          const qty = Number(c.quantity);
          if (!(qty > 0)) continue;
          const mat = s.stockItems.find((x) => x.id === c.materialId);
          if (!mat) {
            result = { ok: false, error: 'საკმარისი ნედლეული არ არის' };
            return s;
          }
          const qNow = Number(mat.quantity) || 0;
          if (qNow < qty) {
            result = { ok: false, error: 'საკმარისი ნედლეული არ არის' };
            return s;
          }
          const p = Number(mat.lastPrice) || 0;
          issues.push({
            materialId: mat.id,
            materialName: mat.name,
            unit: mat.unit,
            quantity: qty,
            unitPrice: p,
            total: qty * p,
          });
        }

        if (issues.length === 0) {
          result = { ok: false, error: 'ჩამოსაწერი მასალა ვერ მოიძებნა' };
          return s;
        }

        const notesText = String(notes || '').trim();
        const batchText = String(batchRef || '').trim();
        let stockMovements = [
          ...issues.map((it) => ({
            id: uid(),
            date: d,
            materialId: it.materialId,
            materialName: it.materialName,
            unit: it.unit,
            operation: 'issue',
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            total: it.total,
            note: batchText ? `წარმოება პარტია ${batchText}${notesText ? ` — ${notesText}` : ''}` : `წარმოება${notesText ? ` — ${notesText}` : ''}`,
          })),
        ];

        let stockItems = s.stockItems.map((it) => {
          const used = issues.find((x) => x.materialId === it.id);
          if (!used) return it;
          return normalizeStockItem({ ...it, quantity: (Number(it.quantity) || 0) - used.quantity });
        });

        for (const fg of finishedGoods) {
          const fgQty = Number(fg.quantity) || 0;
          if (!fgQty) continue;
          const fgName = String(fg.name || '').trim();
          const fgCategory = String(fg.category || 'მზა პროდუქტი').trim();
          const fgUnit = coerceStockUnit(fg.unit || STOCK_UNIT_DEFAULT);
          const fgPrice = Number(fg.unitPrice) || 0;
          let mat = stockItems.find((x) => x.name === fgName && x.category === fgCategory && x.unit === fgUnit);
          if (!mat) {
            if (fgQty < 0) {
              result = { ok: false, error: 'საკმარისი ნედლეული არ არის' };
              return s;
            }
            mat = normalizeStockItem({
              id: uid(),
              name: fgName,
              category: fgCategory,
              quantity: 0,
              unit: fgUnit,
              minStock: 0,
              lastPrice: fgPrice,
            });
            stockItems = [...stockItems, mat];
          }
          const qNow = Number(mat.quantity) || 0;
          if (fgQty < 0 && qNow < Math.abs(fgQty)) {
            result = { ok: false, error: 'საკმარისი ნედლეული არ არის' };
            return s;
          }
          stockItems = stockItems.map((x) =>
            x.id === mat.id ? normalizeStockItem({ ...x, quantity: Number(x.quantity) + fgQty, lastPrice: fgPrice }) : x,
          );
          stockMovements.push({
            id: uid(),
            date: d,
            materialId: mat.id,
            materialName: mat.name,
            unit: fgUnit,
            operation: fgQty >= 0 ? 'receipt' : 'issue',
            quantity: Math.abs(fgQty),
            unitPrice: fgPrice,
            total: Math.abs(fgQty) * fgPrice,
            note: String(fg.note || `წარმოება${batchText ? ` პარტია ${batchText}` : ''}`),
          });
        }
        stockMovements = [...stockMovements, ...(s.stockMovements || [])];

        const productionRow = normalizeProductionEntry({
          id: uid(),
          date: d,
          grade: String(grade || '').trim(),
          recordType: String(recordType || ''),
          drainageType: String(drainageType || ''),
          meshType: String(meshType || ''),
          qtyPieces: Number(qtyPieces) || 0,
          concreteUsedM3: Number(concreteUsedM3) || 0,
          m3: vol,
          producedM3: Number(producedM3 ?? vol) || 0,
          soldM3: Number(soldM3) || 0,
          internalUseM3: Number(internalUseM3) || 0,
          batchRef: batchText,
          notes: notesText,
          costPerM3: perM3,
          totalCost: total,
        });

        result = { ok: true };
        return {
          ...s,
          stockItems,
          stockMovements,
          productionEntries: [productionRow, ...s.productionEntries],
        };
      });
      return result;
    },
    [],
  );

  const addSale = useCallback((row) => {
    setState((s) => ({
      ...s,
      salesEntries: [{ id: uid(), ...row }, ...s.salesEntries],
    }));
  }, []);

  const addReceivable = useCallback((row) => {
    setState((s) => ({
      ...s,
      receivableEntries: [{ id: uid(), ...row }, ...s.receivableEntries],
    }));
  }, []);

  const updateReceivable = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      receivableEntries: s.receivableEntries.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }, []);

  const addCash = useCallback((row) => {
    setState((s) => ({
      ...s,
      cashEntries: [{ id: uid(), ...row }, ...s.cashEntries],
    }));
  }, []);

  const importFullState = useCallback((data) => {
    setState(normalizeState(data));
  }, []);

  const exportFullState = useCallback(() => state, [state]);

  const reloadFromStorage = useCallback(() => {
    setState(loadState());
  }, []);

  useEffect(() => {
    const applyRemote = (raw) => {
      try {
        if (!raw) return;
        setState(normalizeState(JSON.parse(raw)));
      } catch {
        /* ignore */
      }
    };
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY || e.newValue == null) return;
      applyRemote(e.newValue);
    };
    const onFocus = () => applyRemote(localStorage.getItem(STORAGE_KEY));
    const onVis = () => {
      if (document.visibilityState === 'visible') onFocus();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const value = useMemo(
    () => ({
      state,
      setState,
      addStockItem,
      updateStockItem,
      removeStockItem,
      addStockReceipt,
      addOrCreateStockReceipt,
      addStockIssue,
      addProduction,
      addConcreteSale,
      addDrainageSale,
      addConcreteOrder,
      updateConcreteOrder,
      removeConcreteOrder,
      addConcreteDelivery,
      createProductionWithIssues,
      addSale,
      addReceivable,
      updateReceivable,
      addCash,
      importFullState,
      exportFullState,
      reloadFromStorage,
    }),
    [
      state,
      addStockItem,
      updateStockItem,
      removeStockItem,
      addStockReceipt,
      addOrCreateStockReceipt,
      addStockIssue,
      addProduction,
      addConcreteSale,
      addDrainageSale,
      addConcreteOrder,
      updateConcreteOrder,
      removeConcreteOrder,
      addConcreteDelivery,
      createProductionWithIssues,
      addSale,
      addReceivable,
      updateReceivable,
      addCash,
      importFullState,
      exportFullState,
      reloadFromStorage,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const v = useContext(AppStateContext);
  if (!v) throw new Error('useAppState: მომწოდებელი არ არის');
  return v;
}
