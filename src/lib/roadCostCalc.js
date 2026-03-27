/**
 * გზის თვითღირებულების გამოთვლა — ლოგიკა ემთხვევა პროექტის ძველ script.js-ს.
 */

export const ROAD_INPUT_KEYS = [
  'roadLength',
  'roadWidth',
  'concreteThickness',
  'concretePrice',
  'concreteLoss',
  'concreteTransportDist',
  'concreteTransportPrice',
  'material040Price',
  'material040Volume',
  'material040Loss',
  'material040TransportDist',
  'material040TransportPrice',
  'ballastPrice',
  'ballastVolume',
  'ballastLoss',
  'ballastTransportDist',
  'ballastTransportPrice',
  'armaturePrice',
  'concreteLayingCost',
  'subbaseCost',
  'earthExcavationPrice',
  'earthVolume',
  'earthTransportDist',
  'earthTransportPrice',
  'drainageLength',
  'drainageChannelPrice',
  'drainageInstallCost',
  'drainageTransportDist',
  'drainageTransportPrice',
  'drainageGratePrice',
  'excavatorCost',
  'tractorCost',
  'manCost',
  'servicePersonnelCost',
  'fuelCost',
  'contingencyPercent',
  'overheadPercent',
  'profitPercent',
];

export function getDefaultRoadInputs() {
  const o = Object.fromEntries(ROAD_INPUT_KEYS.map((k) => [k, 0]));
  o.concreteLoss = 3;
  o.material040Loss = 5;
  o.ballastLoss = 5;
  return {
    ...o,
    drainageGrateUsed: false,
    vatIncluded: false,
  };
}

function num(v) {
  const n = Number(v);
  return typeof n === 'number' && !Number.isNaN(n) && n >= 0 ? n : 0;
}

/**
 * @param {Record<string, number|boolean>} inputs
 */
export function calculateRoadCost(inputs) {
  const get = (k) => num(inputs[k]);
  const length = get('roadLength');
  const width = get('roadWidth');
  const thicknessCm = get('concreteThickness');

  const concretePrice = get('concretePrice');
  const concreteLoss = get('concreteLoss');
  const concreteTransportDist = get('concreteTransportDist');
  const concreteTransportPrice = get('concreteTransportPrice');

  const material040Price = get('material040Price');
  const material040Volume = get('material040Volume');
  const material040Loss = get('material040Loss');
  const material040TransportDist = get('material040TransportDist');
  const material040TransportPrice = get('material040TransportPrice');

  const ballastPrice = get('ballastPrice');
  const ballastVolume = get('ballastVolume');
  const ballastLoss = get('ballastLoss');
  const ballastTransportDist = get('ballastTransportDist');
  const ballastTransportPrice = get('ballastTransportPrice');

  const armaturePrice = get('armaturePrice');
  const concreteLayingCost = get('concreteLayingCost');
  const subbaseCost = get('subbaseCost');

  const earthExcavationPrice = get('earthExcavationPrice');
  const earthVolume = get('earthVolume');
  const earthTransportDist = get('earthTransportDist');
  const earthTransportPrice = get('earthTransportPrice');

  const drainageLength = get('drainageLength');
  const drainageChannelPrice = get('drainageChannelPrice');
  const drainageInstallCost = get('drainageInstallCost');
  const drainageTransportDist = get('drainageTransportDist');
  const drainageTransportPrice = get('drainageTransportPrice');
  const drainageGratePrice = get('drainageGratePrice');
  const drainageGrateUsed = Boolean(inputs.drainageGrateUsed);

  const excavatorCost = get('excavatorCost');
  const tractorCost = get('tractorCost');
  const manCost = get('manCost');
  const servicePersonnelCost = get('servicePersonnelCost');
  const fuelCost = get('fuelCost');

  const contingencyPercent = get('contingencyPercent');
  const overheadPercent = get('overheadPercent');
  const profitPercent = get('profitPercent');

  const roadArea = length * width;
  const concreteBaseVolume = roadArea * (thicknessCm / 100);
  const concreteVolumeWithLoss = concreteBaseVolume * (1 + concreteLoss / 100);
  const material040VolumeWithLoss = material040Volume * (1 + material040Loss / 100);
  const ballastVolumeWithLoss = ballastVolume * (1 + ballastLoss / 100);

  const concreteTransportCost = concreteVolumeWithLoss * concreteTransportDist * concreteTransportPrice;
  const concretePriceDelivered = concretePrice + concreteTransportDist * concreteTransportPrice;

  const material040TransportCost =
    material040VolumeWithLoss * material040TransportDist * material040TransportPrice;
  const material040PriceDelivered = material040Price + material040TransportDist * material040TransportPrice;

  const ballastTransportCost = ballastVolumeWithLoss * ballastTransportDist * ballastTransportPrice;
  const ballastPriceDelivered = ballastPrice + ballastTransportDist * ballastTransportPrice;

  const earthExcavationCost = earthVolume * earthExcavationPrice;
  const earthTransportCost = earthVolume * earthTransportDist * earthTransportPrice;
  const earthTotalCost = earthExcavationCost + earthTransportCost;

  const drainageSections = drainageLength > 0 ? Math.ceil(drainageLength / 2) : 0;
  const drainageTransportCost = drainageSections * drainageTransportDist * drainageTransportPrice;

  let drainageTotalCost = 0;
  if (drainageLength > 0) {
    drainageTotalCost =
      drainageSections * drainageChannelPrice +
      drainageSections * drainageInstallCost +
      drainageTransportCost;
    if (drainageGrateUsed) {
      drainageTotalCost += drainageSections * drainageGratePrice;
    }
  }

  const armatureTotalCost = roadArea * armaturePrice;
  const concreteLayingTotalCost = roadArea * concreteLayingCost;
  const subbaseTotalCost = roadArea * subbaseCost;

  const concreteMaterialCost = concreteVolumeWithLoss * concretePrice;
  const material040MaterialCost = material040VolumeWithLoss * material040Price;
  const ballastMaterialCost = ballastVolumeWithLoss * ballastPrice;

  const directCostsTotal =
    concreteMaterialCost +
    concreteTransportCost +
    material040MaterialCost +
    material040TransportCost +
    ballastMaterialCost +
    ballastTransportCost +
    armatureTotalCost +
    concreteLayingTotalCost +
    subbaseTotalCost +
    earthTotalCost +
    drainageTotalCost +
    excavatorCost +
    tractorCost +
    manCost +
    servicePersonnelCost +
    fuelCost;

  const contingencyCost = directCostsTotal * (contingencyPercent / 100);
  const overheadCost = directCostsTotal * (overheadPercent / 100);
  const fullCostWithoutVat = directCostsTotal + contingencyCost + overheadCost;
  const profit = fullCostWithoutVat * (profitPercent / 100);
  const finalPriceWithoutVat = fullCostWithoutVat + profit;

  const vatIncluded = Boolean(inputs.vatIncluded);
  const vatAmount = vatIncluded ? finalPriceWithoutVat * 0.18 : 0;
  const finalPriceWithVat = finalPriceWithoutVat + vatAmount;

  const hasData = length > 0 && width > 0;

  const costPerSqm = roadArea > 0 ? fullCostWithoutVat / roadArea : 0;
  const pricePerSqm = roadArea > 0 ? finalPriceWithoutVat / roadArea : 0;
  const pricePerSqmWithVat = roadArea > 0 ? finalPriceWithVat / roadArea : 0;
  const costPerMeter = length > 0 ? fullCostWithoutVat / length : 0;
  const pricePerMeter = length > 0 ? finalPriceWithoutVat / length : 0;

  return {
    roadArea,
    concreteBaseVolume,
    concreteVolumeWithLoss,
    material040VolumeWithLoss,
    ballastVolumeWithLoss,
    drainageSections,
    concretePriceDelivered,
    material040PriceDelivered,
    ballastPriceDelivered,
    concreteMaterialCost,
    concreteTransportCost,
    material040MaterialCost,
    material040TransportCost,
    ballastMaterialCost,
    ballastTransportCost,
    armatureTotalCost,
    concreteLayingTotalCost,
    subbaseTotalCost,
    earthTotalCost,
    drainageTotalCost,
    excavatorCost,
    tractorCost,
    manCost,
    servicePersonnelCost,
    fuelCost,
    directCostsTotal,
    contingencyCost,
    overheadCost,
    fullCostWithoutVat,
    profit,
    finalPriceWithoutVat,
    vatAmount,
    finalPriceWithVat,
    hasData,
    costPerSqm,
    pricePerSqm,
    pricePerSqmWithVat,
    costPerMeter,
    pricePerMeter,
    material040Volume,
    ballastVolume,
    earthVolume,
  };
}
