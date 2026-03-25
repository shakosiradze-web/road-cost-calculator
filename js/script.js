/**
 * საგზაო თვითღირებულების კალკულატორი
 * სრული იმპლემენტაცია სპეციფიკაციის მიხედვით
 */

(function () {
    'use strict';

    const INPUT_IDS = [
        'roadLength', 'roadWidth', 'concreteThickness',
        'concretePrice', 'concreteLoss', 'concreteTransportDist', 'concreteTransportPrice',
        'material040Price', 'material040Volume', 'material040Loss',
        'material040TransportDist', 'material040TransportPrice',
        'ballastPrice', 'ballastVolume', 'ballastLoss',
        'ballastTransportDist', 'ballastTransportPrice',
        'armaturePrice', 'concreteLayingCost', 'subbaseCost',
        'earthExcavationPrice', 'earthVolume', 'earthTransportDist', 'earthTransportPrice',
        'drainageLength', 'drainageChannelPrice', 'drainageInstallCost',
        'drainageTransportDist', 'drainageTransportPrice', 'drainageGratePrice',
        'excavatorCost', 'tractorCost', 'manCost', 'servicePersonnelCost', 'fuelCost',
        'contingencyPercent', 'overheadPercent', 'profitPercent'
    ];

    const elements = {};

    function init() {
        INPUT_IDS.forEach(id => { elements[id] = document.getElementById(id); });
        elements.drainageGrateUsed = document.getElementById('drainageGrateUsed');
        elements.vatWithout = document.getElementById('vatWithout');
        elements.vatWith = document.getElementById('vatWith');
        elements.calculateBtn = document.getElementById('calculateBtn');
        elements.clearBtn = document.getElementById('clearBtn');
        elements.printBtn = document.getElementById('printBtn');
        elements.validationMessage = document.getElementById('validationMessage');

        bindEvents();
        calculate();
    }

    function getValue(id) {
        const el = elements[id];
        if (!el) return 0;
        const val = parseFloat(el.value);
        return (typeof val === 'number' && !isNaN(val) && val >= 0) ? val : 0;
    }

    function getCheckbox(id) {
        const el = elements[id];
        return el ? el.checked : false;
    }

    function isVatIncluded() {
        return elements.vatWith ? elements.vatWith.checked : false;
    }

    function formatNumber(val, decimals) {
        if (val === null || val === undefined || (typeof val === 'number' && isNaN(val))) return '—';
        const n = Number(val);
        if (n === 0 && decimals === 0) return '0';
        return n.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }

    function setResult(id, value, unit, decimals) {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = (value != null && !isNaN(value)) ? formatNumber(value, decimals) + (unit ? ' ' + unit : '') : '—';
    }

    function validate() {
        const errors = [];
        const length = getValue('roadLength');
        const width = getValue('roadWidth');

        INPUT_IDS.forEach(id => {
            const el = elements[id];
            if (el && el.type === 'number') {
                const v = parseFloat(el.value);
                if (el.value !== '' && !isNaN(v) && v < 0) {
                    errors.push(el.previousElementSibling?.textContent || id + ': უარყოფითი მნიშვნელობა არ დასაშვებია');
                }
            }
        });

        if (length < 0 || width < 0) {
            errors.push('გზის სიგრძე და სიგანე არ შეიძლება იყოს უარყოფითი.');
        } else if (length <= 0 || width <= 0) {
            errors.push('ყურადღება: გზის სიგრძე და სიგანე უნდა იყოს 0-ზე მეტი ძირითადი გამოთვლებისთვის.');
        }

        const msgEl = elements.validationMessage;
        if (msgEl) {
            msgEl.textContent = errors.length ? errors.join(' ') : '';
            msgEl.className = 'validation-message no-print' + (errors.length ? ' error' : '');
        }
        return errors.length === 0;
    }

    function calculate() {
        const length = getValue('roadLength');
        const width = getValue('roadWidth');
        const thicknessCm = getValue('concreteThickness');

        const concretePrice = getValue('concretePrice');
        const concreteLoss = getValue('concreteLoss');
        const concreteTransportDist = getValue('concreteTransportDist');
        const concreteTransportPrice = getValue('concreteTransportPrice');

        const material040Price = getValue('material040Price');
        const material040Volume = getValue('material040Volume');
        const material040Loss = getValue('material040Loss');
        const material040TransportDist = getValue('material040TransportDist');
        const material040TransportPrice = getValue('material040TransportPrice');

        const ballastPrice = getValue('ballastPrice');
        const ballastVolume = getValue('ballastVolume');
        const ballastLoss = getValue('ballastLoss');
        const ballastTransportDist = getValue('ballastTransportDist');
        const ballastTransportPrice = getValue('ballastTransportPrice');

        const armaturePrice = getValue('armaturePrice');
        const concreteLayingCost = getValue('concreteLayingCost');
        const subbaseCost = getValue('subbaseCost');

        const earthExcavationPrice = getValue('earthExcavationPrice');
        const earthVolume = getValue('earthVolume');
        const earthTransportDist = getValue('earthTransportDist');
        const earthTransportPrice = getValue('earthTransportPrice');

        const drainageLength = getValue('drainageLength');
        const drainageChannelPrice = getValue('drainageChannelPrice');
        const drainageInstallCost = getValue('drainageInstallCost');
        const drainageTransportDist = getValue('drainageTransportDist');
        const drainageTransportPrice = getValue('drainageTransportPrice');
        const drainageGratePrice = getValue('drainageGratePrice');
        const drainageGrateUsed = getCheckbox('drainageGrateUsed');

        const excavatorCost = getValue('excavatorCost');
        const tractorCost = getValue('tractorCost');
        const manCost = getValue('manCost');
        const servicePersonnelCost = getValue('servicePersonnelCost');
        const fuelCost = getValue('fuelCost');

        const contingencyPercent = getValue('contingencyPercent');
        const overheadPercent = getValue('overheadPercent');
        const profitPercent = getValue('profitPercent');

        // 1. გზის ფართობი
        const roadArea = length * width;

        // 2. ბეტონის საბაზო მოცულობა
        const concreteBaseVolume = roadArea * (thicknessCm / 100);

        // 3. ბეტონის დასათვლელი მოცულობა დანაკარგით
        const concreteVolumeWithLoss = concreteBaseVolume * (1 + concreteLoss / 100);

        // 4. 0-40 დასათვლელი მოცულობა დანაკარგით
        const material040VolumeWithLoss = material040Volume * (1 + material040Loss / 100);

        // 5. ბალასტის დასათვლელი მოცულობა დანაკარგით
        const ballastVolumeWithLoss = ballastVolume * (1 + ballastLoss / 100);

        // 6. ბეტონის ტრანსპორტირების სრული ღირებულება
        const concreteTransportCost = concreteVolumeWithLoss * concreteTransportDist * concreteTransportPrice;

        // 7. ბეტონის ფასი ადგილზე მიტანილი (1 მ³)
        const concretePriceDelivered = concretePrice + (concreteTransportDist * concreteTransportPrice);

        // 8. 0-40 ტრანსპორტირების სრული ღირებულება
        const material040TransportCost = material040VolumeWithLoss * material040TransportDist * material040TransportPrice;

        // 9. 0-40 ფასი ადგილზე მიტანილი (1 მ³)
        const material040PriceDelivered = material040Price + (material040TransportDist * material040TransportPrice);

        // 10. ბალასტის ტრანსპორტირების სრული ღირებულება
        const ballastTransportCost = ballastVolumeWithLoss * ballastTransportDist * ballastTransportPrice;

        // 11. ბალასტის ფასი ადგილზე მიტანილი (1 მ³)
        const ballastPriceDelivered = ballastPrice + (ballastTransportDist * ballastTransportPrice);

        // 12-14. მიწის სამუშაოები
        const earthExcavationCost = earthVolume * earthExcavationPrice;
        const earthTransportCost = earthVolume * earthTransportDist * earthTransportPrice;
        const earthTotalCost = earthExcavationCost + earthTransportCost;

        // 15. სანიაღვრის სექციების რაოდენობა
        const drainageSections = drainageLength > 0 ? Math.ceil(drainageLength / 2) : 0;

        // 16. სანიაღვრის ტრანსპორტირების სრული ღირებულება
        const drainageTransportCost = drainageSections * drainageTransportDist * drainageTransportPrice;

        // 17. სანიაღვრე სისტემის სრული ღირებულება
        let drainageTotalCost = 0;
        if (drainageLength > 0) {
            drainageTotalCost =
                (drainageSections * drainageChannelPrice) +
                (drainageSections * drainageInstallCost) +
                drainageTransportCost;
            if (drainageGrateUsed) {
                drainageTotalCost += drainageSections * drainageGratePrice;
            }
        }

        // 18. არმატურის სრული ღირებულება
        const armatureTotalCost = roadArea * armaturePrice;

        // 19. ბეტონის დაგების სრული ღირებულება
        const concreteLayingTotalCost = roadArea * concreteLayingCost;

        // 20. ვაკისის მოსწორება, მოშანდაკება და ტკეპნის სრული ღირებულება
        const subbaseTotalCost = roadArea * subbaseCost;

        // 21. ბეტონის მასალის სრული ღირებულება
        const concreteMaterialCost = concreteVolumeWithLoss * concretePrice;

        // 22. 0-40 მასალის სრული ღირებულება
        const material040MaterialCost = material040VolumeWithLoss * material040Price;

        // 23. ბალასტის მასალის სრული ღირებულება
        const ballastMaterialCost = ballastVolumeWithLoss * ballastPrice;

        // 24. პირდაპირი ძირითადი ხარჯების ჯამი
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

        // 25. გაუთვალისწინებელი ხარჯი (ლარი)
        const contingencyCost = directCostsTotal * (contingencyPercent / 100);

        // 26. ზედნადები / ადმინისტრაციული ხარჯი (ლარი)
        const overheadCost = directCostsTotal * (overheadPercent / 100);

        // 27. სრული თვითღირებულება დღგ-ს გარეშე
        const fullCostWithoutVat = directCostsTotal + contingencyCost + overheadCost;

        // 28. მოგება (ლარი)
        const profit = fullCostWithoutVat * (profitPercent / 100);

        // 29. საბოლოო ფასი დღგ-ს გარეშე
        const finalPriceWithoutVat = fullCostWithoutVat + profit;

        // 30. დღგ (ლარი)
        const vatAmount = isVatIncluded() ? finalPriceWithoutVat * 0.18 : 0;

        // 31. საბოლოო ფასი დღგ-ით
        const finalPriceWithVat = finalPriceWithoutVat + vatAmount;

        // 32-36. ერთეულზე ფასები (გაყოფა 0-ზე დაცვა)
        const costPerSqm = roadArea > 0 ? fullCostWithoutVat / roadArea : 0;
        const pricePerSqm = roadArea > 0 ? finalPriceWithoutVat / roadArea : 0;
        const pricePerSqmWithVat = roadArea > 0 ? finalPriceWithVat / roadArea : 0;
        const costPerMeter = length > 0 ? fullCostWithoutVat / length : 0;
        const pricePerMeter = length > 0 ? finalPriceWithoutVat / length : 0;

        const hasData = length > 0 && width > 0;

        // შედეგების ჩვენება
        setResult('outRoadArea', hasData ? roadArea : null, 'კვ.მ', 2);
        setResult('outConcreteVolume', hasData ? concreteBaseVolume : null, 'მ³', 2);
        setResult('outMaterial040Volume', material040Volume, 'მ³', 2);
        setResult('outBallastVolume', ballastVolume, 'მ³', 2);
        setResult('outEarthVolume', earthVolume, 'მ³', 2);
        setResult('outDrainageSections', drainageSections, '', 0);

        setResult('outConcreteMaterialCost', concreteMaterialCost, 'ლარი', 2);
        setResult('outConcreteTransportCost', concreteTransportCost, 'ლარი', 2);
        setResult('outMaterial040Cost', material040MaterialCost, 'ლარი', 2);
        setResult('outMaterial040TransportCost', material040TransportCost, 'ლარი', 2);
        setResult('outBallastMaterialCost', ballastMaterialCost, 'ლარი', 2);
        setResult('outBallastTransportCost', ballastTransportCost, 'ლარი', 2);
        setResult('outArmatureCost', armatureTotalCost, 'ლარი', 2);
        setResult('outConcreteLayingCost', concreteLayingTotalCost, 'ლარი', 2);
        setResult('outSubbaseCost', subbaseTotalCost, 'ლარი', 2);
        setResult('outEarthCost', earthTotalCost, 'ლარი', 2);
        setResult('outDrainageCost', drainageTotalCost, 'ლარი', 2);
        setResult('outExcavatorCost', excavatorCost, 'ლარი', 2);
        setResult('outTractorCost', tractorCost, 'ლარი', 2);
        setResult('outManCost', manCost, 'ლარი', 2);
        setResult('outServicePersonnelCost', servicePersonnelCost, 'ლარი', 2);
        setResult('outFuelCost', fuelCost, 'ლარი', 2);

        setResult('outDirectCostsTotal', directCostsTotal, 'ლარი', 2);
        setResult('outContingencyCost', contingencyCost, 'ლარი', 2);
        setResult('outOverheadCost', overheadCost, 'ლარი', 2);
        setResult('outFullCostWithoutVat', fullCostWithoutVat, 'ლარი', 2);
        setResult('outProfit', profit, 'ლარი', 2);
        setResult('outFinalPriceWithoutVat', finalPriceWithoutVat, 'ლარი', 2);
        setResult('outVatAmount', vatAmount, 'ლარი', 2);
        setResult('outFinalPriceWithVat', finalPriceWithVat, 'ლარი', 2);

        setResult('outCostPerSqm', hasData ? costPerSqm : null, 'ლარი', 2);
        setResult('outPricePerSqm', hasData ? pricePerSqm : null, 'ლარი', 2);
        setResult('outPricePerSqmWithVat', hasData ? pricePerSqmWithVat : null, 'ლარი', 2);
        setResult('outCostPerMeter', hasData && length > 0 ? costPerMeter : null, 'ლარი', 2);
        setResult('outPricePerMeter', hasData && length > 0 ? pricePerMeter : null, 'ლარი', 2);

        setResult('outConcretePriceDelivered', concretePriceDelivered, 'ლარი', 2);
        setResult('outMaterial040PriceDelivered', material040PriceDelivered, 'ლარი', 2);
        setResult('outBallastPriceDelivered', ballastPriceDelivered, 'ლარი', 2);
    }

    function clearForm() {
        const defaults = {
            concreteLoss: 3,
            material040Loss: 5,
            ballastLoss: 5
        };
        INPUT_IDS.forEach(id => {
            const el = elements[id];
            if (el && el.type === 'number') {
                el.value = defaults[id] !== undefined ? defaults[id] : '';
            }
        });
        if (elements.drainageGrateUsed) elements.drainageGrateUsed.checked = false;
        if (elements.vatWithout) elements.vatWithout.checked = true;
        if (elements.validationMessage) elements.validationMessage.textContent = '';
        calculate();
    }

    function doPrint() {
        const dateEl = document.getElementById('printDate');
        if (dateEl) {
            dateEl.textContent = new Date().toLocaleDateString('ka-GE', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
        window.print();
    }

    function bindEvents() {
        if (elements.calculateBtn) elements.calculateBtn.addEventListener('click', () => { validate(); calculate(); });
        if (elements.clearBtn) elements.clearBtn.addEventListener('click', clearForm);
        if (elements.printBtn) elements.printBtn.addEventListener('click', doPrint);

        INPUT_IDS.forEach(id => {
            const el = elements[id];
            if (el) el.addEventListener('keypress', (e) => { if (e.key === 'Enter') { validate(); calculate(); } });
        });

        [elements.vatWithout, elements.vatWith].forEach(el => {
            if (el) el.addEventListener('change', calculate);
        });
        if (elements.drainageGrateUsed) elements.drainageGrateUsed.addEventListener('change', calculate);

        document.querySelectorAll('input[type="number"]').forEach(el => {
            el.addEventListener('input', () => {
                const v = parseFloat(el.value);
                if (el.value !== '' && !isNaN(v) && v < 0) el.value = 0;
            });
        });
    }

    document.addEventListener('DOMContentLoaded', init);
})();
