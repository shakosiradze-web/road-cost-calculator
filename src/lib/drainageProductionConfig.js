/**
 * მომავალი მოდულისთვის კონფიგი (UI-ის გარეშე):
 * ბეტონის სანიაღვრეების რეცეპტები და შრომის პარამეტრები.
 */
export const DRAINAGE_TYPES = {
  '40/40': {
    innerSizeM: { w: 0.4, h: 0.4 },
    lengthM: 2,
    wallThicknessM: 0.1,
    concreteM3: 0.28,
    meshAreaM2PerPiece: 2.55,
    meshOptions: ['ბადე 6 მმ', 'ბადე 8 მმ'],
    katanka4mmM: 4,
    bitumenL: 1,
    usedOilL: 0.1,
  },
  '30/30': {
    innerSizeM: { w: 0.3, h: 0.3 },
    lengthM: 2,
    wallThicknessM: 0.1,
    concreteM3: 0.26,
    meshAreaM2PerPiece: 2.4,
    meshOptions: ['ბადე 6 მმ', 'ბადე 8 მმ'],
    katanka4mmM: 4,
    bitumenL: 1,
    usedOilL: 0.1,
  },
};

export const DRAINAGE_LABOR_ASSUMPTIONS = {
  workers: 2,
  salaryPerWorkerGelPerMonth: 2500,
  totalLaborGelPerMonth: 5000,
  productionCadence: {
    everyOtherDayTotalPcs: 22,
    pcs4040: 17,
    pcs3030: 5,
  },
};

/**
 * მომავალი ავტომატური ხარჯვისთვის:
 * აბრუნებს ერთ ცალზე ნორმას და მთლიან მოხმარებას qty-ზე.
 */
export function buildDrainageConsumption(typeKey, qtyPieces, selectedMeshName) {
  const t = DRAINAGE_TYPES[typeKey];
  const qty = Number(qtyPieces) || 0;
  if (!t || !(qty > 0)) return null;
  const meshName = selectedMeshName && t.meshOptions.includes(selectedMeshName) ? selectedMeshName : t.meshOptions[0];

  const perPiece = {
    concreteM3: t.concreteM3,
    meshM2: t.meshAreaM2PerPiece,
    katanka4mmM: t.katanka4mmM,
    bitumenL: t.bitumenL,
    usedOilL: t.usedOilL,
  };
  const total = {
    concreteM3: perPiece.concreteM3 * qty,
    meshM2: perPiece.meshM2 * qty,
    katanka4mmM: perPiece.katanka4mmM * qty,
    bitumenL: perPiece.bitumenL * qty,
    usedOilL: perPiece.usedOilL * qty,
  };
  return { typeKey, qtyPieces: qty, meshName, perPiece, total };
}

