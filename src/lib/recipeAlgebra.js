/**
 * ბეტონის ნორმები (1 მ³-ზე)
 * quantityPerM3 + unit => ნორმა.
 */
const RECIPE_ALGEBRA = {
  'M250 / C20': [
    { key: 'cement', label: 'ცემენტი', quantityPerM3: 320, unit: 'კგ' },
    { key: 'sand', label: 'ქვიშა', quantityPerM3: 0.52, unit: 'მ³' },
    { key: 'gravel', label: 'ღორღი', quantityPerM3: 0.82, unit: 'მ³' },
    { key: 'water', label: 'წყალი', quantityPerM3: 175, unit: 'ლიტრი' },
    { key: 'plasticizer', label: 'პლასტიფიკატორი', quantityPerM3: 2.0, unit: 'ლიტრი', preferredName: 'პლასტიფიკატორი' },
  ],
  'M300 / C25': [
    { key: 'cement', label: 'ცემენტი', quantityPerM3: 350, unit: 'კგ' },
    { key: 'sand', label: 'ქვიშა', quantityPerM3: 0.5, unit: 'მ³' },
    { key: 'gravel', label: 'ღორღი', quantityPerM3: 0.8, unit: 'მ³' },
    { key: 'water', label: 'წყალი', quantityPerM3: 180, unit: 'ლიტრი' },
    { key: 'plasticizer', label: 'პლასტიფიკატორი', quantityPerM3: 2.5, unit: 'ლიტრი', preferredName: 'პლასტიფიკატორი' },
  ],
  'M350 / C30': [
    { key: 'cement', label: 'ცემენტი', quantityPerM3: 380, unit: 'კგ' },
    { key: 'sand', label: 'ქვიშა', quantityPerM3: 0.48, unit: 'მ³' },
    { key: 'gravel', label: 'ღორღი', quantityPerM3: 0.78, unit: 'მ³' },
    { key: 'water', label: 'წყალი', quantityPerM3: 185, unit: 'ლიტრი' },
    { key: 'plasticizer', label: 'პლასტიფიკატორი', quantityPerM3: 3.0, unit: 'ლიტრი', preferredName: 'პლასტიფიკატორი' },
  ],
};

const COMPONENT_CATEGORY_HINTS = {
  cement: ['ცემენტი'],
  sand: ['ქვიშა'],
  gravel: ['ღორღი'],
  water: ['წყალი'],
  plasticizer: ['დანამატი', 'ქიმია'],
};

function legacyInertRoleByName(name) {
  const n = norm(name);
  if (n.includes('ქვიშა') || n.includes('sand')) return 'sand';
  if (n.includes('ღორღი') || n.includes('ხრეში') || n.includes('gravel') || n.includes('aggregate')) return 'gravel';
  return '';
}

function matchesPartByCategory(partKey, material) {
  const c = norm(material.category);
  const catHints = COMPONENT_CATEGORY_HINTS[partKey] || [];
  if (catHints.some((h) => c === norm(h) || c.includes(norm(h)))) return true;
  if (c === 'ინერტული') return legacyInertRoleByName(material.name) === partKey;
  return false;
}

function norm(s) {
  return String(s || '').trim().toLowerCase();
}

function convertQtyByUnit(qty, fromUnit, toUnit) {
  const f = norm(fromUnit);
  const t = norm(toUnit);
  const q = Number(qty) || 0;
  if (!q) return 0;
  if (f === t) return q;

  // Cement common conversion
  if ((f === 'კგ' || f === 'kg') && t === 'ტონა') return q / 1000;
  if (f === 'ტონა' && (t === 'კგ' || t === 'kg')) return q * 1000;
  // Length aliases
  if ((f === 'მ' || f === 'meter') && t === 'მეტრი') return q;
  if (f === 'მეტრი' && (t === 'მ' || t === 'meter')) return q;
  // Liter aliases
  if ((f === 'ლ' || f === 'l') && t === 'ლიტრი') return q;
  if (f === 'ლიტრი' && (t === 'ლ' || t === 'l')) return q;
  // Unsupported conversion
  return NaN;
}

export function recipeGradeOptions() {
  return Object.keys(RECIPE_ALGEBRA);
}

export function getRecipeForGrade(grade) {
  const key = String(grade || '').trim();
  return RECIPE_ALGEBRA[key] || null;
}

export function normalizeGradeLabel(grade) {
  return String(grade || '').trim();
}

export function resolveRecipeMaterials(recipe, stockItems, multiplier = 1) {
  if (!Array.isArray(recipe)) return { ok: false, error: 'არჩეული მარკისთვის რეცეპტი არ არის განსაზღვრული' };
  const items = Array.isArray(stockItems) ? stockItems : [];
  const consumed = [];
  const usedIds = new Set();
  const m = Number(multiplier) || 0;
  if (!(m > 0)) return { ok: false, error: 'რაოდენობა არასწორია' };

  for (const part of recipe) {
    const byCategory = items
      .filter((m) => matchesPartByCategory(part.key, m))
      .sort((a, b) => {
        const aActive = a.active !== false && a.disabled !== true ? 1 : 0;
        const bActive = b.active !== false && b.disabled !== true ? 1 : 0;
        if (bActive !== aActive) return bActive - aActive;
        if (part.preferredName) {
          const aPref = norm(a.name).includes(norm(part.preferredName)) ? 1 : 0;
          const bPref = norm(b.name).includes(norm(part.preferredName)) ? 1 : 0;
          if (bPref !== aPref) return bPref - aPref;
        }
        return (Number(b.quantity) || 0) - (Number(a.quantity) || 0);
      });
    const found = byCategory.find((m) => !usedIds.has(m.id)) || byCategory[0];
    if (!found) {
      return { ok: false, error: `არასაკმარისი ნაშთი: ${part.label}` };
    }
    usedIds.add(found.id);
    const reqRecipeUnit = (Number(part.quantityPerM3) || 0) * m;
    const reqStockUnit = convertQtyByUnit(reqRecipeUnit, part.unit, found.unit);
    if (!Number.isFinite(reqStockUnit)) {
      return { ok: false, error: `ერთეულები შეუთავსებელია: ${part.label}` };
    }
    consumed.push({
      key: part.key,
      label: part.label,
      materialId: found.id,
      materialName: found.name,
      unit: found.unit, // stock unit
      recipeUnit: part.unit,
      quantityPerM3: Number(part.quantityPerM3) || 0,
      quantity: reqStockUnit,
      unitPrice: Number(found.lastPrice) || 0,
    });
  }

  return { ok: true, items: consumed };
}

