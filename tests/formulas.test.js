/**
 * Unit tests for PediCalc clinical formulas and edge cases.
 * Compatible with Node.js (`node tests/formulas.test.js`) and JavaScriptCore (`jsc tests/formulas.test.js`).
 */

if (typeof require === 'function' && typeof module !== 'undefined') {
  const data = require('../pedicalc-data.js');
  const formulas = require('../pedicalc-formulas.js');
  Object.assign(globalThis, data, formulas);
} else if (typeof load === 'function') {
  load('pedicalc/pedicalc-data.js');
  load('pedicalc/pedicalc-formulas.js');
}

let passed = 0;
let failed = 0;

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    failed += 1;
    throw new Error(`FAIL [${label}]: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
  passed += 1;
}

function assertClose(actual, expected, tolerance, label) {
  if (Math.abs(actual - expected) > tolerance) {
    failed += 1;
    throw new Error(`FAIL [${label}]: expected ~${expected}, got ${actual}`);
  }
  passed += 1;
}

function runTest(name, fn) {
  try {
    fn();
  } catch (err) {
    if (typeof console !== 'undefined' && console.error) {
      console.error(err.message || err);
    } else if (typeof print === 'function') {
      print(err.message || err);
    }
  }
}

runTest('Airway ETT sizing and depth', () => {
  assertEqual(calculateETTSize(0, 10), 'Enter Age (Years/Months)', 'missing age');
  assertEqual(calculateETTSize(0.5, 0), 'Enter Weight (kg)', 'infant missing weight');
  assertEqual(calculateETTSize(0.5, 0.8), '2.5', 'micro-preemie <1 kg');
  assertEqual(calculateETTSize(0.5, 1.8), '3.0', 'infant <=2 kg');
  assertEqual(calculateETTSize(0.5, 5), '3.5', 'infant >2 kg');
  assertEqual(calculateETTSize(4, 16), '5.0', '4yo Cole formula');
  assertEqual(calculateETTSize(5, 18), '5.5', '5yo rounded to 0.5');
  assertEqual(calculateCuffedETTSize(4, 16), '4.5', '4yo cuffed ETT');
  assertEqual(calculateETTDepth(0.05, 3.2), '9.2', 'neonate ETT depth weight + 6');
  assertEqual(calculateETTDepth(4, 16), '15.0', 'older child ETT depth 3x size');
  assertEqual(calculateLaryngoscopeBlade(0.5), '0-1 (Miller)', 'infant blade');
  assertEqual(calculateLaryngoscopeBlade(4), '2 (Mac)', 'preschool blade');
});

runTest('Equipment sizing boundaries', () => {
  assertEqual(calculateProSealLMASize(0).size, 'N/A', 'LMA zero weight');
  assertEqual(calculateProSealLMASize(4.9).size, '1', 'LMA <5kg');
  assertEqual(calculateProSealLMASize(5).size, '1.5', 'LMA 5kg');
  assertEqual(calculateIGelSize(24), '2', 'i-gel <25kg');
  assertEqual(calculateCentralLineSize(10), '4.0 Fr', 'central line 10kg');
  assertEqual(calculateGuedelAirway(12, 3).size, '1', 'Guedel 3yo');
  assertEqual(calculateFaceMask(12, 3).size, '2', 'Mask 3yo');
  assertEqual(calculateRylesTube(12, 3).size, '10 Fr', 'Ryles 3yo');
});

runTest('Fluids, EBV, MABL, and Intralipid', () => {
  assertEqual(calculateMaintenanceFluid(8), 32, '4-2-1 <=10 kg');
  assertEqual(calculateMaintenanceFluid(15), 50, '4-2-1 10-20 kg');
  assertEqual(calculateMaintenanceFluid(30), 70, '4-2-1 >20 kg');

  assertEqual(calculateEBV(3, 0.05), 270, 'neonate EBV 90 mL/kg');
  assertEqual(calculateEBV(10, 1.5), 800, 'toddler EBV 80 mL/kg');
  assertEqual(calculateMABL(800, 12, 9), 200, 'MABL 800*(12-9)/12');
  assertEqual(calculateMABL(800, 8, 9), 0, 'MABL when initial <= target');

  assertEqual(calculatePerioperativeBolus(10), '200-400 mL', 'periop bolus');
  assertEqual(calculatePostopMaintenance(25), '33 mL/hr', 'postop 2-1-0.5 rule');

  // Custom NPO deficit (4-2-1 maintenance * hours, 50% / 25% / 25% replacement)
  const npo8 = calculateNPODeficit(15, 8); // 50 mL/hr * 8h = 400 mL -> 200 / 100 / 100
  assertEqual(npo8.valid, true, 'NPO valid');
  assertEqual(npo8.totalDeficit, 400, 'NPO 15kg 8h total deficit');
  assertEqual(npo8.firstHour, 200, 'NPO 1st hr 50%');
  assertEqual(npo8.secondHour, 100, 'NPO 2nd hr 25%');
  assertEqual(npo8.thirdHour, 100, 'NPO 3rd hr 25%');

  const npoZero = calculateNPODeficit(15, 0);
  assertEqual(npoZero.valid, true, 'NPO 0h valid');
  assertEqual(npoZero.totalDeficit, 0, 'NPO 0h total deficit is 0');
  assertEqual(calculateNPODeficit(15, -1).valid, false, 'NPO negative invalid');
  assertEqual(calculateNPODeficit(0, 6).valid, false, 'NPO zero weight invalid');

  const lipid = calculateIntralipidDoses(10);
  assertEqual(lipid.bolusMl, 15, 'intralipid bolus mL');
  assertEqual(lipid.bolusMg, 3000, 'intralipid bolus mg');
  assertEqual(lipid.infusionMlPerMin, 2.5, 'intralipid infusion rate');
  assertEqual(lipid.maxCumulativeMl, 100, 'intralipid max cumulative');
});

runTest('Standard drug dosing, caps, Paracetamol <10kg, and mcg formatting', () => {
  // Paracetamol <10kg reduces 15 mg/kg to 7.5 mg/kg
  const pcm = calculateStandardDrugDose({
    weight: 8,
    drugName: 'Paracetamol',
    dosePerKg: 15,
    defaultDose: 15,
    maxDose: 1000,
    concentration: 10,
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(pcm.dosePerKg, 7.5, 'Paracetamol <10kg dosePerKg');
  assertEqual(pcm.totalDose, 60, 'Paracetamol 8kg totalDose');
  assertEqual(pcm.doseAdjusted, true, 'Paracetamol doseAdjusted flag');

  // Atropine min dose 0.1 mg and max dose 0.6 mg
  const atrLow = calculateStandardDrugDose({
    weight: 3,
    drugName: 'Atropine',
    dosePerKg: 0.02,
    defaultDose: 0.02,
    minDose: 0.1,
    maxDose: 0.6,
    concentration: 0.6,
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(atrLow.totalDose, 0.1, 'Atropine minDose clamp');
  assertEqual(atrLow.limitApplied, true, 'Atropine min limit flag');
  assertEqual(atrLow.concentrationUsed, 0.1, 'Atropine diluted tier selected');
  assertClose(atrLow.volume, 1.0, 0.001, 'Atropine diluted volume >= 1 mL');

  const atrHigh = calculateStandardDrugDose({
    weight: 40,
    drugName: 'Atropine',
    dosePerKg: 0.02,
    defaultDose: 0.02,
    minDose: 0.1,
    maxDose: 0.6,
    concentration: 0.6,
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(atrHigh.totalDose, 0.6, 'Atropine maxDose clamp');

  // Regression check: <1 mcg dose must NOT be multiplied by 1000
  const adrSmall = calculateStandardDrugDose({
    weight: 0.8,
    drugName: 'Adrenaline (Epinephrine) Anaphylaxis',
    dosePerKg: 1,
    defaultDose: 1,
    concentration: 10,
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertClose(adrSmall.totalDose, 0.8, 0.0001, 'Adrenaline 0.8kg totalDose in mcg');
  assertEqual(formatDrugDoseDisplay(adrSmall.totalDose, 'mcg/kg'), '0.80 mcg', 'mcg <1 formatting regression');
});

runTest('Ketorolac age, weight, and route rules', () => {
  const infantOral = calculateKetorolacDoseAndInfo({ age: 1, weight: 10 }, { currentRoute: 'Oral' });
  assertEqual(infantOral.displayDoseString, 'Not Recommended', 'Ketorolac oral <2y');

  const childIV = calculateKetorolacDoseAndInfo({ age: 10, weight: 80 }, { currentRoute: 'IV' });
  assertEqual(childIV.totalDose, 30, 'Ketorolac IV 2-17y capped at 30 mg');

  // Ketorolac oral 2-17y <10kg displays actual calculated dose, not hardcoded 10 mg
  const childOral8kg = calculateKetorolacDoseAndInfo({ age: 2, weight: 8 }, { currentRoute: 'Oral' });
  assertEqual(childOral8kg.totalDose, 8, 'Ketorolac oral 8kg totalDose');
  assertEqual(childOral8kg.displayDoseString, '8.00 mg Q4-6H (Max 40 mg/day)', 'Ketorolac oral 8kg display');

  const adultUnder50IV = calculateKetorolacDoseAndInfo({ age: 17, weight: 45 }, { currentRoute: 'IV' });
  assertEqual(adultUnder50IV.totalDose, 15, 'Ketorolac IV >=17y <50kg');
});

runTest('Adrenaline concentration, maxDose caps, and custom unit conversions', () => {
  const epiArrest10 = calculateStandardDrugDose({
    weight: 10,
    drugName: 'Adrenaline (Epinephrine) Arrest',
    dosePerKg: 10,
    defaultDose: 10,
    unit: 'mcg/kg',
    maxDose: 1000,
    concentration: 100,
    concentrationUnit: 'mcg/mL',
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(epiArrest10.totalDose, 100, 'Adrenaline Arrest 10kg dose 100 mcg');
  assertEqual(epiArrest10.concentrationUsed, 100, 'Adrenaline Arrest 10kg uses 1:10,000 (100 mcg/mL)');
  assertClose(epiArrest10.volume, 1.0, 0.001, 'Adrenaline Arrest 10kg volume 1.0 mL');

  const epiArrest5 = calculateStandardDrugDose({
    weight: 5,
    drugName: 'Adrenaline (Epinephrine) Arrest',
    dosePerKg: 10,
    defaultDose: 10,
    unit: 'mcg/kg',
    maxDose: 1000,
    concentration: 100,
    concentrationUnit: 'mcg/mL',
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(epiArrest5.concentrationUsed, 10, 'Adrenaline Arrest 5kg auto-dilutes to 10 mcg/mL');
  assertClose(epiArrest5.volume, 5.0, 0.001, 'Adrenaline Arrest 5kg diluted volume 5.0 mL');

  const epiArrest120 = calculateStandardDrugDose({
    weight: 120,
    drugName: 'Adrenaline (Epinephrine) Arrest',
    dosePerKg: 10,
    defaultDose: 10,
    unit: 'mcg/kg',
    maxDose: 1000,
    concentration: 100,
    concentrationUnit: 'mcg/mL',
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(epiArrest120.totalDose, 1000, 'Adrenaline Arrest capped at 1000 mcg (1 mg)');

  // Custom units: units/kg, g/kg with mg/mL, and % concentration
  assertEqual(formatDrugDoseDisplay(750, 'units/kg'), '750.00 units', 'units/kg display');
  assertEqual(formatDrugDoseDisplay(10, 'mEq/kg'), '10.00 mEq', 'mEq/kg display');

  const gramDrug = calculateStandardDrugDose({
    weight: 20,
    drugName: 'Custom Gram Drug',
    dosePerKg: 0.1,
    defaultDose: 0.1,
    unit: 'g/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertEqual(formatDrugDoseDisplay(gramDrug.totalDose, 'g/kg'), '2.00 g', 'g/kg display');
  assertClose(gramDrug.volume, 20, 0.001, '2 g @ 100 mg/mL = 20 mL');

  const pctDrug = calculateStandardDrugDose({
    weight: 10,
    drugName: 'Custom Percent Drug',
    dosePerKg: 10,
    defaultDose: 10,
    unit: 'mg/kg',
    concentration: 2,
    concentrationUnit: '%',
    isInjectable: true,
    dilutionTiersMap: dilutionTiers
  });
  assertClose(pctDrug.volume, 5, 0.001, '100 mg @ 2% (20 mg/mL) = 5 mL');
});

runTest('parseMaxDoseFromRange accuracy across drug catalog', () => {
  assertClose(parseMaxDoseFromRange('20 mcg/kg (min 100mcg, max 600mcg)', 'mg/kg'), 0.02, 0.0001, 'Atropine rangeMax');
  assertClose(parseMaxDoseFromRange('10 mcg/kg (titrate, max 200mcg)', 'mg/kg'), 0.01, 0.0001, 'Flumazenil rangeMax');
  assertClose(parseMaxDoseFromRange('0.05-0.15 mg/kg (max 8mg)', 'mg/kg'), 0.15, 0.0001, 'Ondansetron rangeMax');
  assertClose(parseMaxDoseFromRange('60-100 mg/kg/dose (0.6-1 mL/kg) (max 2000mg)', 'mg/kg'), 100, 0.0001, 'Calcium Gluconate rangeMax');
  assertClose(parseMaxDoseFromRange('2.5 mg/kg IV bolus, repeat as needed (Max 10 mg/kg)', 'mg/kg'), 10, 0.0001, 'Dantrolene rangeMax');

  drugs.forEach(d => {
    const rMax = parseMaxDoseFromRange(d.range, d.unit);
    if (rMax !== null && d.name !== 'Dantrolene (Ryanodex)') {
      assertEqual(d.defaultDose <= rMax, true, `defaultDose <= rangeMax for ${d.name}`);
    }
  });
});

runTest('Normal values 8-9y age bracket and Propofol mcg dilution parity', () => {
  const bracket9y = getAgeBracket(108, 9, normalValuesData);
  assertEqual(bracket9y.key, 'school_6_7', '9yo maps to School-age 6-9y instead of Adolescent');

  const propMcg = calculateInfusionPumpRate({
    weight: 20,
    dose: 9,
    doseUnit: 'mg/kg/hr',
    dilutionAmount: 500000,
    dilutionUnit: 'mcg',
    dilutionVol: 50
  });
  assertClose(propMcg.rate, 18, 0.001, 'Propofol mg/kg/hr with mcg dilution matches mg dilution');

  const diaz = drugs.find(d => d.name === 'Diazepam');
  const lora = drugs.find(d => d.name === 'Lorazepam');
  const domp = drugs.find(d => d.name === 'Domperidone');
  const phen = drugs.find(d => d.name === 'Phenytoin (Loading Dose)');
  assertEqual(diaz.maxDose, 10, 'Diazepam maxDose 10');
  assertEqual(lora.maxDose, 4, 'Lorazepam maxDose 4');
  assertEqual(domp.maxDose, 10, 'Domperidone maxDose 10');
  assertEqual(phen.maxDose, 1500, 'Phenytoin maxDose 1500');
});

runTest('Local anesthetic toxicity range parity across tables, Toxicity Meter, and MLAD', () => {
  const byName = name => localAnesthetics.find(l => l.name === name).maxDose;
  assertEqual(byName('Ropivacaine'), laCalcData['ropivacaine-custom'].maxMgPerKg, 'Ropivacaine table == meter');
  assertEqual(byName('Ropivacaine'), mladDrugData.ropivacaine.maxDose_mg_kg, 'Ropivacaine table == MLAD');

  assertEqual(byName('Bupivacaine (Plain)'), laCalcData['bupivacaine-custom'].maxMgPerKg, 'Bupivacaine plain table == meter');
  assertEqual(byName('Bupivacaine (Plain)'), mladDrugData.bupivacaine.maxDose_mg_kg, 'Bupivacaine plain table == MLAD');
  assertEqual(byName('Bupivacaine (With Epinephrine)'), laCalcData['bupivacaine-epi-0.25'].maxMgPerKg, 'Bupivacaine+Epi table == meter');

  assertEqual(byName('Levobupivacaine'), laCalcData['levobupivacaine-custom'].maxMgPerKg, 'Levobupivacaine table == meter');

  assertEqual(byName('Lignocaine (Plain)'), laCalcData['lidocaine-custom'].maxMgPerKg, 'Lidocaine plain table == meter');
  assertEqual(byName('Lignocaine (Plain)'), mladDrugData.lidocaine.maxDose_mg_kg, 'Lidocaine plain table == MLAD');
  assertEqual(byName('Lignocaine (With Epinephrine)'), laCalcData['lidocaine-epi-1'].maxMgPerKg, 'Lidocaine+Epi table == meter');
});

runTest('Infusion pump rate calculations', () => {
  // Adrenaline 0.1 mcg/kg/min for 10 kg, 4 mg in 50 mL (80 mcg/mL) -> 60 mcg/hr -> 0.75 mL/hr
  const epi = calculateInfusionPumpRate({
    weight: 10,
    dose: 0.1,
    doseUnit: 'mcg/kg/min',
    dilutionAmount: 4,
    dilutionUnit: 'mg',
    dilutionVol: 50
  });
  assertClose(epi.concentrationInMcgOrUnits, 80, 0.001, 'Epi conc mcg/mL');
  assertClose(epi.rate, 0.75, 0.001, 'Epi rate mL/hr');

  // Propofol 9 mg/kg/hr for 20 kg, 500 mg in 50 mL (10 mg/mL = 10000 mcg/mL) -> 18 mL/hr
  const prop = calculateInfusionPumpRate({
    weight: 20,
    dose: 9,
    doseUnit: 'mg/kg/hr',
    dilutionAmount: 500,
    dilutionUnit: 'mg',
    dilutionVol: 50
  });
  assertClose(prop.rate, 18, 0.001, 'Propofol mg/kg/hr rate mL/hr');
});

runTest('Infusion & dilution calculators (calc.html)', () => {
  const rate = computeInfusionRate(500, 5, 0, 60);
  assertEqual(rate.valid, true, 'rate valid');
  assertClose(rate.infusionRate, 100, 0.001, '100 mL/hr');
  assertClose(rate.dripRate, 100, 0.001, 'microdrip mL/hr == gtts/min');
  assertEqual(computeInfusionRate(500, 5, 0, NaN).valid, false, 'invalid custom drop factor');

  // Duration carry-over regression: 119.9 mL at 60 mL/hr -> 2 hrs, NOT 1 hr 60 min
  const dur = computeDuration(119.9, 60);
  assertEqual(dur.hours, 2, 'duration minute carry hours');
  assertEqual(dur.minutes, 0, 'duration minute carry minutes');
  assertEqual(dur.durationText, '2 hrs', 'duration text');

  const dilOk = computeDilution(2, '%', 5, 5, 'mg/mL'); // 20 mg/mL * 5 mL -> 5 mg/mL => V2=20, add=15
  assertEqual(dilOk.status, 'ok', 'dilution ok');
  assertClose(dilOk.diluentToAdd, 15, 0.001, 'dilution diluent mL');
  assertClose(dilOk.finalVolume, 20, 0.001, 'dilution final volume mL');

  const dilErr = computeDilution(5, 'mg/mL', 10, 10, 'mg/mL');
  assertEqual(dilErr.status, 'error', 'cannot dilute up');
});

runTest('MLAD & Armitage calculators (mlad.html)', () => {
  const arm = computeArmitage(10, 1.25, 'bupivacaine', 0.25); // 12.5 mL * 2.5 mg/mL = 31.25 mg > 25 mg max
  assertEqual(arm.valid, true, 'Armitage valid');
  assertClose(arm.totalMl, 12.5, 0.001, 'Armitage total mL');
  assertClose(arm.totalMg, 31.25, 0.001, 'Armitage total mg');
  assertEqual(arm.isToxic, true, 'Armitage toxic warning');

  const mlad = computeMLAD(10, 'pnb', 'ropivacaine', 0.2, 0.56); // 5.6 mg / 2 mg/mL = 2.8 mL
  assertEqual(mlad.valid, true, 'MLAD valid');
  assertClose(mlad.totalMg, 5.6, 0.001, 'MLAD total mg');
  assertClose(mlad.totalMl, 2.8, 0.001, 'MLAD total mL');
  assertEqual(mlad.isToxic, false, 'MLAD safe');
});

const summary = `PediCalc formula tests: ${passed} passed, ${failed} failed`;
if (typeof console !== 'undefined' && console.log) {
  console.log(summary);
} else if (typeof print === 'function') {
  print(summary);
}
if (failed > 0 && typeof process !== 'undefined' && process.exit) {
  process.exit(1);
}
