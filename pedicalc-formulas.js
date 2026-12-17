/**
 * Pure clinical calculation formulas for PediCalc (index.html, calc.html, mlad.html).
 * Exposed as browser globals and CommonJS exports for automated unit testing.
 */

// --- Airway & Equipment Sizing ---

function calculateETTSize(age, weight) {
  if (age === 0) return 'Enter Age (Years/Months)';
  if (age < 1) {
    if (weight === 0) return 'Enter Weight (kg)';
    if (weight < 1.0) return '2.5';
    if (weight <= 2.0) return '3.0';
    return '3.5';
  }
  if (age <= 18) {
    const calculatedSize = (age / 4) + 4;
    return (Math.round(calculatedSize * 2) / 2).toFixed(1);
  }
  return '7.5';
}

function calculateETTDepth(age, weight) {
  const sizeStr = calculateETTSize(age, weight);
  if (sizeStr.includes('Enter') || sizeStr === 'N/A') return 'N/A';
  const size = parseFloat(sizeStr);
  if (age < 0.1 && weight > 0) {
    return (weight + 6).toFixed(1);
  }
  return (size * 3).toFixed(1);
}

function calculateCuffedETTSize(age, weight) {
  const uncuffedSize = calculateETTSize(age, weight);
  if (uncuffedSize.includes('Enter') || uncuffedSize === 'N/A') return 'N/A';
  return (parseFloat(uncuffedSize) - 0.5).toFixed(1);
}

function calculateLaryngoscopeBlade(age) {
  if (age < 1) return '0-1 (Miller)';
  if (age <= 2) return '1 (Miller)';
  if (age <= 6) return '2 (Mac)';
  return '3 (Mac)';
}

function calculateProSealLMASize(weight) {
  if (weight === 0) return { size: 'N/A', cuffVolume: 'N/A' };
  if (weight < 5) return { size: '1', cuffVolume: 'Up to 4 mL' };
  if (weight < 10) return { size: '1.5', cuffVolume: 'Up to 7 mL' };
  if (weight < 20) return { size: '2', cuffVolume: 'Up to 10 mL' };
  if (weight < 30) return { size: '2.5', cuffVolume: 'Up to 14 mL' };
  if (weight < 50) return { size: '3', cuffVolume: 'Up to 20 mL' };
  if (weight < 70) return { size: '4', cuffVolume: 'Up to 30 mL' };
  return { size: '5', cuffVolume: 'Up to 40 mL' };
}

function calculateIGelSize(weight) {
  if (weight < 5) return '1';
  if (weight < 10) return '1.5';
  if (weight < 25) return '2';
  if (weight < 35) return '2.5';
  if (weight < 60) return '3';
  if (weight < 90) return '4';
  return '5';
}

function calculateCentralLineSize(weight) {
  if (weight === 0) return 'N/A';
  if (weight <= 5) return '3.0 Fr';
  if (weight <= 10) return '4.0 Fr';
  if (weight <= 40) return '5.0 Fr';
  return '7.0 Fr';
}

function calculateGuedelAirway(weight, age) {
  if (age > 0) {
    if (age < 0.1) return { size: '00', length: '50 mm', color: 'var(--induction)' };
    if (age < 1) return { size: '0', length: '60 mm', color: '#222222' };
    if (age < 5) return { size: '1', length: '70 mm', color: '#F0F0F0' };
    if (age < 12) return { size: '2', length: '80 mm', color: 'var(--primary-accent)' };
    if (age < 16) return { size: '3', length: '90 mm', color: 'var(--muscle-relaxant)' };
    return { size: '4', length: '100 mm', color: 'var(--reversal)' };
  }
  if (weight > 0) {
    if (weight < 3) return { size: '000', length: '40 mm', color: 'var(--local-anesthetic)' };
    if (weight < 5) return { size: '00', length: '50 mm', color: 'var(--induction)' };
    if (weight < 10) return { size: '0', length: '60 mm', color: '#222222' };
    if (weight < 20) return { size: '1', length: '70 mm', color: '#F0F0F0' };
    if (weight < 40) return { size: '2', length: '80 mm', color: 'var(--primary-accent)' };
    if (weight < 60) return { size: '3', length: '90 mm', color: 'var(--muscle-relaxant)' };
    if (weight < 90) return { size: '4', length: '100 mm', color: 'var(--reversal)' };
    return { size: '5', length: '110 mm', color: 'var(--emergency)' };
  }
  return { size: 'N/A', length: 'N/A', color: 'var(--border-color)' };
}

function calculateFaceMask(weight, age) {
  if (age > 0) {
    if (age < 0.1) return { size: '0', color: 'var(--local-anesthetic)' };
    if (age < 1) return { size: '1', color: 'var(--emergency)' };
    if (age < 5) return { size: '2', color: '#F0F0F0' };
    if (age < 12) return { size: '3', color: 'var(--muscle-relaxant)' };
    if (age < 16) return { size: '4', color: 'var(--reversal)' };
    return { size: '5', color: 'var(--primary-accent)' };
  }
  if (weight > 0) {
    if (weight < 3) return { size: '0', color: 'var(--local-anesthetic)' };
    if (weight < 10) return { size: '1', color: 'var(--emergency)' };
    if (weight < 20) return { size: '2', color: '#F0F0F0' };
    if (weight < 40) return { size: '3', color: 'var(--muscle-relaxant)' };
    if (weight < 70) return { size: '4', color: 'var(--reversal)' };
    return { size: '5', color: 'var(--primary-accent)' };
  }
  return { size: 'N/A', color: 'var(--border-color)' };
}

function calculateRylesTube(weight, age) {
  if (age > 0) {
    if (age < 0.1) return { size: '6 Fr', color: 'var(--antiemetic)' };
    if (age < 3) return { size: '8 Fr', color: 'var(--induction)' };
    if (age < 8) return { size: '10 Fr', color: '#222222' };
    return { size: '12 Fr', color: '#F0F0F0' };
  }
  if (weight > 0) {
    if (weight < 2.5) return { size: '5 Fr', color: 'var(--antibiotic)' };
    if (weight < 5) return { size: '6 Fr', color: 'var(--antiemetic)' };
    if (weight < 15) return { size: '8 Fr', color: 'var(--induction)' };
    if (weight < 30) return { size: '10 Fr', color: '#222222' };
    return { size: '12 Fr', color: '#F0F0F0' };
  }
  return { size: 'N/A', color: 'var(--border-color)' };
}

// --- Fluids & Blood Volume ---

function calculateMaintenanceFluid(weight) {
  if (weight <= 10) return weight * 4;
  if (weight <= 20) return 40 + (weight - 10) * 2;
  return 60 + (weight - 20) * 1;
}

function calculateEBV(weight, age) {
  if (weight === 0) return 0;
  if (age < 0.1) return weight * 90;
  if (age < 1) return weight * 85;
  if (age < 3) return weight * 80;
  if (age < 6) return weight * 75;
  if (age < 12) return weight * 70;
  return weight * 65;
}

function calculateMABL(EBV, initialHb, targetHb) {
  if (initialHb <= targetHb || initialHb === 0 || EBV === 0) return 0;
  const MABL = EBV * (initialHb - targetHb) / initialHb;
  return Math.max(0, MABL);
}

function calculatePerioperativeBolus(weight) {
  if (weight === 0) return 'N/A';
  const lowRange = weight * 20;
  const highRange = weight * 40;
  return `${lowRange.toFixed(0)}-${highRange.toFixed(0)} mL`;
}

function calculatePostopMaintenance(weight) {
  if (weight === 0) return 'N/A';
  let maintenance = 0;
  if (weight <= 10) {
    maintenance = weight * 2;
  } else if (weight <= 20) {
    maintenance = 20 + (weight - 10) * 1;
  } else {
    maintenance = 30 + (weight - 20) * 0.5;
  }
  return `${maintenance.toFixed(0)} mL/hr`;
}

/**
 * Calculates perioperative NPO fluid deficit using Holliday-Segar maintenance (4-2-1)
 * and standard 50% / 25% / 25% replacement over the first 3 hours.
 */
function calculateNPODeficit(weight, npoHours) {
  if (!weight || weight <= 0 || npoHours === null || npoHours === undefined || isNaN(npoHours) || npoHours < 0) {
    return { valid: false };
  }
  const maintenance = calculateMaintenanceFluid(weight);
  const totalDeficit = maintenance * npoHours;
  const firstHour = totalDeficit * 0.5;
  const secondHour = totalDeficit * 0.25;
  const thirdHour = totalDeficit * 0.25;

  return {
    valid: true,
    npoHours,
    maintenance,
    totalDeficit,
    firstHour,
    secondHour,
    thirdHour
  };
}

function calculateIntralipidDoses(weight) {
  const concentrationMgPerMl = 200;
  const bolusMl = 1.5 * weight;
  const bolusMg = bolusMl * concentrationMgPerMl;
  const infusionMlPerMin = 0.25 * weight;
  const maxCumulativeMl = 10 * weight;
  return {
    bolusMl,
    bolusMg,
    infusionMlPerMin,
    maxCumulativeMl
  };
}

// --- Drug Dosing & Reference Helpers ---

function parseMaxDoseFromRange(rangeString, drugUnit) {
  if (!rangeString) return null;

  // Prefer explicit per-kg dosing clauses (ignoring mL/kg volume notes and absolute max caps)
  const perKgRegex = /(\d+\.?\d*)(?:\s*[-–]\s*(\d+\.?\d*))?\s*(mg|mcg|mEq|units|g|J|Joules)?\s*\/\s*kg/gi;
  const targetIsMg = (drugUnit || '').toLowerCase().startsWith('mg');
  let maxPerKg = 0;
  let match;

  while ((match = perKgRegex.exec(rangeString)) !== null) {
    const unitMatched = (match[3] || '').toLowerCase();
    if (unitMatched === 'ml') continue;

    const nums = [parseFloat(match[1])];
    if (match[2]) nums.push(parseFloat(match[2]));

    for (let val of nums) {
      if (isNaN(val)) continue;
      if (unitMatched === 'mcg' && targetIsMg) {
        val = val / 1000;
      }
      if (val > maxPerKg) maxPerKg = val;
    }
  }

  if (maxPerKg > 0) return maxPerKg;

  // Fallback for custom ranges without /kg (strip parenthetical max/min notes first)
  const cleaned = rangeString.replace(/\([^)]*\)/g, '');
  const numbers = cleaned.match(/(\d+\.?\d*)/g);
  if (!numbers || numbers.length === 0) return null;
  const maxDose = numbers.reduce((max, cur) => {
    const num = parseFloat(cur);
    return (!isNaN(num) && num > max) ? num : max;
  }, 0);
  return maxDose > 0 ? maxDose : null;
}

/**
 * Formats a computed drug dose with its unit.
 * Preserves mcg values as-is because weight-based mcg/kg drugs already compute totalDose in mcg.
 */
function getDisplayDoseUnit(unit) {
  const lowerUnit = (unit || '').toLowerCase();
  if (lowerUnit.includes('joules') || lowerUnit === 'j') return 'Joules';
  if (lowerUnit.includes('mcg')) return 'mcg';
  if (lowerUnit.includes('meq')) return 'mEq';
  if (lowerUnit.includes('units')) return 'units';
  if (lowerUnit.startsWith('g/') || lowerUnit === 'g') return 'g';
  return 'mg';
}

function formatDrugDoseDisplay(totalDose, unit) {
  const doseUnit = getDisplayDoseUnit(unit);
  return `${totalDose.toFixed(2)} ${doseUnit}`;
}

function getMassUnitFactorMcg(unitStr) {
  const lower = (unitStr || '').toLowerCase();
  if (lower.includes('mcg')) return 1;
  if (lower.includes('mg') || lower.includes('%')) return 1000;
  if (lower.startsWith('g/') || lower.startsWith('g ') || lower === 'g') return 1000000;
  return null;
}

/**
 * Calculates weight-based dose, applies min/max caps and Paracetamol <10 kg adjustment,
 * converts concentration units (including %), and selects diluted tiers when volume < 1 mL.
 */
function calculateStandardDrugDose({
  weight,
  drugName,
  dosePerKg,
  defaultDose,
  unit,
  maxDose,
  minDose,
  concentration,
  concentrationUnit,
  isInjectable,
  dilutionTiersMap
}) {
  let effectiveDosePerKg = dosePerKg;
  let doseAdjusted = false;
  let limitApplied = false;

  if (
    drugName &&
    drugName.includes('Paracetamol') &&
    weight > 0 &&
    weight < 10 &&
    effectiveDosePerKg === defaultDose &&
    defaultDose === 15
  ) {
    effectiveDosePerKg = 7.5;
    doseAdjusted = true;
  }

  let totalDose = weight * effectiveDosePerKg;

  if (maxDose && totalDose > maxDose) {
    totalDose = maxDose;
    limitApplied = true;
  }
  if (minDose && totalDose < minDose) {
    totalDose = minDose;
    limitApplied = true;
  }

  let volume = null;
  let currentConc = concentration;
  let diluted = false;

  if (isInjectable && typeof totalDose === 'number' && totalDose > 0 && concentration > 0) {
    const isPercent = concentrationUnit === '%';
    const concMultiplier = isPercent ? 10 : 1; // 1% w/v = 10 mg/mL
    const doseMassFactor = getMassUnitFactorMcg(unit);
    const concMassFactor = getMassUnitFactorMcg(concentrationUnit);
    const doseForVolume =
      doseMassFactor && concMassFactor
        ? totalDose * (doseMassFactor / concMassFactor)
        : totalDose;

    volume = doseForVolume / (concentration * concMultiplier);
    const tiers = !isPercent && dilutionTiersMap && drugName ? dilutionTiersMap[drugName] : null;
    if (volume < 1 && tiers) {
      const newConc = tiers.find(conc => (doseForVolume / conc) >= 1);
      if (newConc) {
        volume = doseForVolume / newConc;
        currentConc = newConc;
        diluted = currentConc !== concentration;
      }
    }
  }

  return {
    dosePerKg: effectiveDosePerKg,
    totalDose,
    limitApplied,
    doseAdjusted,
    volume,
    concentrationUsed: currentConc,
    diluted
  };
}

function calculateKetorolacDoseAndInfo(patient, drug) {
  const age = patient.age;
  const weight = patient.weight;
  const route = drug.currentRoute;
  let dosePerKg = 0.5;
  let totalDose = 0;
  let maxDosePerDose = 0;
  let maxDailyDose = 0;
  let duration = '';
  let doseInfo = '';
  let specialNote = '';
  let displayDoseString = 'N/A';

  if (age < 2.0) {
    if (route === 'IV' || route === 'IM') {
      dosePerKg = 0.5;
      totalDose = weight * dosePerKg;
      maxDosePerDose = 15;
      totalDose = Math.min(totalDose, maxDosePerDose);
      displayDoseString = `${totalDose.toFixed(2)} mg Q6-8H`;
      doseInfo = `Recommended: 0.5 mg/kg/dose Q6-8H (Range: 0.25-0.5 mg/kg/dose). Max ${maxDosePerDose} mg/dose.`;
      duration = 'Limited to 48-72 hours.';
      if (route === 'IM' && age < 0.5) {
        doseInfo = `IM use described in patients ≥6 months of age. Recommended IV: 0.5 mg/kg/dose Q6-8H. Max ${maxDosePerDose} mg/dose.`;
      }
    } else {
      doseInfo = 'Oral use is not recommended in this age group (<2 years).';
      displayDoseString = 'Not Recommended';
      totalDose = 'Not Recommended';
    }
  } else if (age >= 2.0 && age < 17.0) {
    if (route === 'IM' || route === 'IV') {
      dosePerKg = 0.5;
      totalDose = weight * dosePerKg;
      maxDosePerDose = 30;
      totalDose = Math.min(totalDose, maxDosePerDose);
      displayDoseString = `${totalDose.toFixed(2)} mg Q6-8H`;
      doseInfo = `0.5 mg/kg/dose Q6-8H. Max ${maxDosePerDose} mg/dose. Max duration: 5 days.`;
      duration = 'Max duration: 5 days.';
    } else if (route === 'Oral') {
      dosePerKg = 1.0;
      totalDose = weight * dosePerKg;
      maxDosePerDose = 10;
      maxDailyDose = 40;
      totalDose = Math.min(totalDose, maxDosePerDose);
      displayDoseString = `${totalDose.toFixed(2)} mg Q4-6H (Max ${maxDailyDose} mg/day)`;
      doseInfo = `1 mg/kg/dose Q4-6H. Max ${maxDosePerDose} mg/dose. Max daily: ${maxDailyDose} mg/day.`;
      specialNote = 'Oral must <strong>only</strong> be used as a continuation of IV or IM therapy; do not use as initial therapy.';
      duration = 'Max combined duration: 5 days.';
    }
  } else if (age >= 17.0) {
    const isUnder50kg = weight < 50;
    if (route === 'IM') {
      totalDose = isUnder50kg ? 15 : 30;
      maxDosePerDose = isUnder50kg ? 30 : 60;
      maxDailyDose = isUnder50kg ? 60 : 120;
      dosePerKg = weight > 0 ? totalDose / weight : 0;
      displayDoseString = isUnder50kg
        ? '15 mg Q6H (Max 30 mg single dose; Max daily: 60 mg)'
        : '30 mg Q6H (Max 60 mg single dose; Max daily: 120 mg)';
      doseInfo = `${totalDose} mg every 6 hours (OR ${maxDosePerDose} mg as a single dose). Max daily: ${maxDailyDose} mg/day.`;
      duration = 'Max combined duration (parenteral + oral): 5 days.';
    } else if (route === 'IV') {
      totalDose = isUnder50kg ? 15 : 30;
      maxDosePerDose = isUnder50kg ? 15 : 30;
      maxDailyDose = isUnder50kg ? 60 : 120;
      dosePerKg = weight > 0 ? totalDose / weight : 0;
      displayDoseString = isUnder50kg
        ? '15 mg Q6H (Max 15 mg single dose; Max daily: 60 mg)'
        : '30 mg Q6H (Max 30 mg single dose; Max daily: 120 mg)';
      doseInfo = `${totalDose} mg every 6 hours (OR ${maxDosePerDose} mg as a single dose). Max daily: ${maxDailyDose} mg/day.`;
      duration = 'Max combined duration (parenteral + oral): 5 days.';
    } else if (route === 'Oral') {
      totalDose = 10;
      maxDosePerDose = 10;
      maxDailyDose = 40;
      dosePerKg = weight > 0 ? 10 / weight : 0;
      displayDoseString = isUnder50kg
        ? 'Initial 10 mg, then 10 mg Q4-6H (Max 40 mg/day)'
        : 'Initial 20 mg, then 10 mg Q4-6H (Max 40 mg/day)';
      doseInfo = `Initial: ${isUnder50kg ? 10 : 20} mg, then 10 mg every 4 to 6 hours. Max daily: 40 mg/day.`;
      specialNote = 'The maximum combined duration of treatment (parenteral and oral) is 5 days. Oral is generally continuation therapy.';
      duration = 'Max combined duration: 5 days.';
    }
  } else {
    doseInfo = 'Enter Age and Weight for Ketorolac Dose.';
  }

  const editableDosePerKg = dosePerKg > 0 ? dosePerKg : 0;

  return {
    dosePerKg: editableDosePerKg,
    totalDose,
    displayDoseString,
    doseUnit: 'mg',
    doseInfo,
    specialNote,
    maxDosePerDose,
    maxDailyDose,
    duration
  };
}

function calculateInfusionPumpRate({
  weight,
  dose,
  doseUnit,
  dilutionAmount,
  dilutionUnit,
  dilutionVol
}) {
  const concentrationInMcgOrUnits =
    dilutionUnit === 'mg'
      ? (dilutionAmount * 1000) / dilutionVol
      : dilutionAmount / dilutionVol;

  let totalDosePerHr = doseUnit.includes('/min')
    ? dose * weight * 60
    : dose * weight;

  if (doseUnit.startsWith('mg') && dilutionUnit !== 'units') {
    totalDosePerHr = totalDosePerHr * 1000;
  }

  let rate = totalDosePerHr / concentrationInMcgOrUnits;
  if (isNaN(rate) || !isFinite(rate) || rate < 0) {
    rate = 0;
  }

  return { concentrationInMcgOrUnits, rate };
}

function getAgeBracket(ageInMonths, ageInYears, data) {
  const table = data || (typeof normalValuesData !== 'undefined' ? normalValuesData : null);
  if (!table || (ageInMonths === 0 && ageInYears === 0)) return null;
  if (ageInMonths < 1 && ageInYears === 0) return table.find(v => v.key === 'term');
  const bracket = table.find(v => ageInMonths >= v.ageMinMonths && ageInMonths < v.ageMaxMonths);
  return bracket || table[table.length - 1];
}

// --- Infusion & Dilution Calculators (calc.html) ---

function computeInfusionRate(totalVolume, timeHours, timeMinutes, dropFactor) {
  if (!totalVolume || totalVolume <= 0) {
    return { valid: false, note: 'Enter valid volume' };
  }
  const totalTimeHours = (timeHours || 0) + ((timeMinutes || 0) / 60);
  if (totalTimeHours <= 0) {
    return { valid: false, note: 'Enter valid time' };
  }
  if (!dropFactor || dropFactor <= 0) {
    return { valid: false, note: 'Enter valid drop factor' };
  }

  const infusionRate = totalVolume / totalTimeHours;
  const dripRate = (totalVolume * dropFactor) / (totalTimeHours * 60);

  let note = '';
  if (dropFactor === 60) {
    note = 'Microdrip set: mL/hr = gtts/min';
  } else if (infusionRate > 150) {
    note = 'High flow rate - consider pump limits';
  } else if (infusionRate < 5) {
    note = 'Low flow rate - use syringe pump';
  }

  return { valid: true, infusionRate, dripRate, note };
}

function computeDoseBasedRate({ desiredDose, doseUnit, patientWeight, medAmount, medUnit, medVolume }) {
  if (!desiredDose || desiredDose <= 0 || !medAmount || medAmount <= 0 || !medVolume || medVolume <= 0) {
    return { valid: false, note: 'Enter valid values' };
  }

  const needsWeight = doseUnit === 'mcg/kg/min' || doseUnit === 'mg/kg/min' || doseUnit === 'units/kg/hr';
  if (needsWeight && (!patientWeight || patientWeight <= 0)) {
    return { valid: false, note: 'Enter patient weight' };
  }

  let doseInMcgPerMin;
  switch (doseUnit) {
    case 'mcg/kg/min':
      doseInMcgPerMin = desiredDose * patientWeight;
      break;
    case 'mg/kg/min':
      doseInMcgPerMin = desiredDose * patientWeight * 1000;
      break;
    case 'mcg/min':
      doseInMcgPerMin = desiredDose;
      break;
    case 'mg/min':
      doseInMcgPerMin = desiredDose * 1000;
      break;
    case 'units/kg/hr':
      doseInMcgPerMin = (desiredDose * patientWeight) / 60;
      break;
    case 'units/hr':
      doseInMcgPerMin = desiredDose / 60;
      break;
    default:
      doseInMcgPerMin = desiredDose;
  }

  let concentrationMcgPerMl;
  switch (medUnit) {
    case 'mg':
      concentrationMcgPerMl = (medAmount * 1000) / medVolume;
      break;
    case 'mcg':
      concentrationMcgPerMl = medAmount / medVolume;
      break;
    case 'g':
      concentrationMcgPerMl = (medAmount * 1000000) / medVolume;
      break;
    case 'units':
    default:
      concentrationMcgPerMl = medAmount / medVolume;
  }

  let infusionRate;
  if (doseUnit === 'units/kg/hr' || doseUnit === 'units/hr') {
    infusionRate = desiredDose / (medAmount / medVolume);
    if (doseUnit === 'units/kg/hr') {
      infusionRate *= patientWeight;
    }
  } else {
    infusionRate = (doseInMcgPerMin * 60) / concentrationMcgPerMl;
  }

  let note = '';
  if (infusionRate > 150) {
    note = 'High flow rate - verify pump limits';
  } else if (infusionRate < 1) {
    note = 'Very low flow - use syringe pump';
  } else if (infusionRate < 5) {
    note = 'Low flow rate - consider syringe pump';
  }

  return { valid: true, infusionRate, note };
}

function computeDuration(totalVolume, infusionRate) {
  if (!totalVolume || totalVolume <= 0 || !infusionRate || infusionRate <= 0) {
    return { valid: false, note: 'Enter valid values' };
  }

  const totalHours = totalVolume / infusionRate;
  let hours = Math.floor(totalHours);
  let minutes = Math.round((totalHours - hours) * 60);
  if (minutes === 60) {
    hours += 1;
    minutes = 0;
  }

  let durationText = '';
  if (hours > 0) {
    durationText += `${hours} hr`;
    if (hours > 1) durationText += 's';
  }
  if (minutes > 0) {
    if (hours > 0) durationText += ' ';
    durationText += `${minutes} min`;
  }
  if (hours === 0 && minutes === 0) {
    durationText = 'Less than 1 minute';
  }

  let note = '';
  if (totalHours > 24) {
    const days = (totalHours / 24).toFixed(1);
    note = `Approximately ${days} days`;
  } else if (totalHours < 0.5) {
    note = 'Short infusion - monitor closely';
  }

  return { valid: true, totalHours, hours, minutes, durationText, note };
}

function computeVolume(infusionRate, volumeHours, volumeMinutes) {
  if (!infusionRate || infusionRate <= 0) {
    return { valid: false, note: 'Enter valid rate' };
  }
  const totalTimeHours = (volumeHours || 0) + ((volumeMinutes || 0) / 60);
  if (totalTimeHours <= 0) {
    return { valid: false, note: 'Enter valid time' };
  }

  const totalVolume = infusionRate * totalTimeHours;
  let note = '';
  if (totalVolume > 1000) {
    note = 'Large volume - monitor fluid balance';
  } else if (totalVolume < 10) {
    note = 'Small volume - verify calculation';
  }

  return { valid: true, totalVolume, note };
}

function computeDilution(initialConcVal, initialConcUnit, initialVolume, desiredConcVal, desiredConcUnit) {
  const toMgPerMl = (value, unit) => (unit === '%' ? value * 10 : value);

  if (!initialConcVal || !initialVolume || !desiredConcVal) {
    return { status: 'empty', note: 'Enter all values' };
  }

  const c1 = toMgPerMl(initialConcVal, initialConcUnit);
  const v1 = initialVolume;
  const c2 = toMgPerMl(desiredConcVal, desiredConcUnit);

  if (c1 <= 0 || v1 <= 0 || c2 <= 0) {
    return { status: 'invalid', note: 'Values must be greater than zero' };
  }
  if (c2 > c1) {
    return { status: 'error', note: 'Desired concentration must be less than initial concentration.' };
  }
  if (c2 === c1) {
    return {
      status: 'equal',
      diluentToAdd: 0,
      finalVolume: v1,
      note: 'No dilution needed; concentrations are equal.'
    };
  }

  const v2 = (c1 * v1) / c2;
  const diluentToAdd = v2 - v1;
  return {
    status: 'ok',
    diluentToAdd,
    finalVolume: v2,
    note: `Add ${diluentToAdd.toFixed(1)} mL of diluent to your ${v1} mL solution.`
  };
}

// --- MLAD & Armitage Calculators (mlad.html) ---

const mladDrugData = {
  ropivacaine: {
    maxDose_mg_kg: 3.0,
    concentrations: [0.1, 0.2, 0.5, 0.75],
    mlad: {
      caudal_sacral: { type: 'volume', val: 0.5, unit: 'mL/kg' },
      pnb: { type: 'dose', val: 0.56, unit: 'mg/kg' },
      spinal: { type: 'dose', val: 0.8, unit: 'mg/kg' }
    }
  },
  bupivacaine: {
    maxDose_mg_kg: 2.0,
    concentrations: [0.0625, 0.125, 0.25, 0.5],
    mlad: {
      caudal_sacral: { type: 'volume', val: 0.5, unit: 'mL/kg' },
      pnb: { type: 'dose', val: 0.5, unit: 'mg/kg' },
      spinal: { type: 'dose', val: 1.0, unit: 'mg/kg' }
    }
  },
  lidocaine: {
    maxDose_mg_kg: 4.5,
    concentrations: [0.5, 1.0, 1.5, 2.0],
    mlad: {
      caudal_sacral: { type: 'volume', val: 0.5, unit: 'mL/kg' },
      pnb: { type: 'dose', val: 1.5, unit: 'mg/kg' },
      spinal: { type: 'dose', val: 1.5, unit: 'mg/kg' }
    }
  }
};

function computeArmitage(weight, volumeMlKg, drugName, concPerc) {
  if (!weight || weight <= 0) {
    return { valid: false };
  }
  const drugInfo = mladDrugData[drugName];
  if (!drugInfo || !concPerc || concPerc <= 0) {
    return { valid: false };
  }

  const concMgMl = concPerc * 10;
  const totalMl = weight * volumeMlKg;
  const totalMg = totalMl * concMgMl;
  const maxMg = drugInfo.maxDose_mg_kg * weight;
  const isToxic = totalMg > maxMg;

  return {
    valid: true,
    totalMl,
    totalMg,
    maxMg,
    isToxic
  };
}

function computeMLAD(weight, procedure, drug, concPerc, dosingParamValue) {
  if (!weight || weight <= 0 || !dosingParamValue || dosingParamValue <= 0 || !concPerc) {
    return { valid: false };
  }

  const drugInfo = mladDrugData[drug];
  const mladInfo = drugInfo && drugInfo.mlad ? drugInfo.mlad[procedure] : null;
  if (!drugInfo || !mladInfo) {
    return { valid: false };
  }

  const concMgMl = concPerc * 10;
  let totalMg;
  let totalMl;

  if (mladInfo.type === 'volume') {
    totalMl = dosingParamValue * weight;
    totalMg = totalMl * concMgMl;
  } else {
    totalMg = dosingParamValue * weight;
    totalMl = totalMg / concMgMl;
  }

  const maxMg = drugInfo.maxDose_mg_kg * weight;
  const maxMl = maxMg / concMgMl;
  const isToxic = totalMg > maxMg;

  return {
    valid: true,
    type: mladInfo.type,
    unit: mladInfo.unit,
    concMgMl,
    totalMg,
    totalMl,
    maxMg,
    maxMl,
    isToxic,
    maxDose_mg_kg: drugInfo.maxDose_mg_kg
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calculateETTSize,
    calculateETTDepth,
    calculateCuffedETTSize,
    calculateLaryngoscopeBlade,
    calculateProSealLMASize,
    calculateIGelSize,
    calculateCentralLineSize,
    calculateGuedelAirway,
    calculateFaceMask,
    calculateRylesTube,
    calculateMaintenanceFluid,
    calculateEBV,
    calculateMABL,
    calculatePerioperativeBolus,
    calculatePostopMaintenance,
    calculateNPODeficit,
    calculateIntralipidDoses,
    parseMaxDoseFromRange,
    getDisplayDoseUnit,
    formatDrugDoseDisplay,
    calculateStandardDrugDose,
    calculateKetorolacDoseAndInfo,
    calculateInfusionPumpRate,
    getAgeBracket,
    computeInfusionRate,
    computeDoseBasedRate,
    computeDuration,
    computeVolume,
    computeDilution,
    mladDrugData,
    computeArmitage,
    computeMLAD
  };
}
