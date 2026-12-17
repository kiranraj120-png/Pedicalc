/**
 * PediCalc main application UI and state handlers.
 */

// Global state variables
let lastProcessedWeight = 0;
let allExpanded = false;
let allInfusionsExpanded = false;
let allAntibioticsExpanded = false;
let activeEditIndex = null;
let antibioticExpanded = [];
let currentBaseDeficit = 0;
let showFavoritesOnly = false;

let currentWeightUnit = 'kg'; // 'kg' or 'lbs'
const KG_TO_LBS = 2.20462;

let currentHeightUnit = 'cm'; // 'cm' or 'ft'
const CM_TO_IN = 0.393701;
const IN_TO_CM = 2.54;
const FT_TO_CM = 30.48;

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

const debouncedCalculateAll = debounce(calculateAll, 250);
const debouncedClampAndCalculate = debounce(clampAgeAndCalculate, 250);


function filterDrugs() {
  const searchTerm = document.getElementById('drug-search').value.toLowerCase().trim();
  const drugCards = document.querySelectorAll('#drug-results .drug-card');
  const categoryHeadings = document.querySelectorAll('#drug-results .category-heading');
  let visibleCategories = new Set();

  drugCards.forEach((card, index) => {
    const originalIndex = parseInt(card.id.split('-')[2], 10);
    const drug = drugs[originalIndex];
    if (!drug) return;

    if (showFavoritesOnly && !drug.isFavorite) {
      card.style.display = 'none';
      return;
    }

    const drugName = drug.name.toLowerCase();
    const drugCategory = drug.categoryLabel.toLowerCase();
    const isMatch = drugName.includes(searchTerm) || drugCategory.includes(searchTerm);

    if (isMatch) {
      card.style.display = 'block';
      visibleCategories.add(drug.categoryLabel);
    } else {
      card.style.display = 'none';
    }
  });

  categoryHeadings.forEach(heading => {
    const categoryName = heading.textContent;
    if (visibleCategories.has(categoryName)) {
      heading.style.display = 'block';
    } else {
      heading.style.display = 'none';
    }
  });
}

// --- LOAD CUSTOM DRUGS START ---
const savedCustomDrugs = JSON.parse(localStorage.getItem('pediatricAnesthesiaCustomDrugs') || '[]');
if (savedCustomDrugs.length > 0) {
  drugs.push(...savedCustomDrugs);
}
// --- LOAD CUSTOM DRUGS END ---

drugs.forEach(drug => {
  drug.customDoseIV = null;
  drug.customDoseIM = null;
  drug.customDoseOral = null;
  drug.customConcentration = null;
  drug.isExpanded = false;
  drug.isFavorite = false;
});
let laDosesGiven = [];

function adjustLAVolume(amount) {
  const input = document.getElementById('la-calc-volume');
  let currentVal = parseFloat(input.value) || 0;
  currentVal += amount;
  if (currentVal < 0) currentVal = 0;
  input.value = currentVal;
  calculateLAToxicity();
}

function toggleLAConcInputs() {
  const selectEl = document.getElementById('la-calc-agent');
  const wrapper = document.getElementById('la-conc-wrapper');
  const concInput = document.getElementById('la-calc-conc');
  const unitSelect = document.getElementById('la-calc-unit');

  const drugKey = selectEl.value;
  const drugData = laCalcData[drugKey];

  if (drugData && drugData.type === 'custom') {
    wrapper.style.display = 'block';
    if (concInput.value === '') {
      concInput.value = drugData.defaultConc;
      unitSelect.value = drugData.defaultUnit;
    }
  } else {
    wrapper.style.display = 'none';
  }
}

function addLADose() {
  const patient = getPatientData();
  if (!patient.weight || patient.weight <= 0) {
    showToast('Please enter patient weight first.');
    return;
  }

  const selectEl = document.getElementById('la-calc-agent');
  const volInput = document.getElementById('la-calc-volume');
  const volume = parseFloat(volInput.value);

  if (!volume || volume <= 0) return;

  const drugKey = selectEl.value;
  const drugData = laCalcData[drugKey];

  let mgPerMl = 0;
  let displayName = drugData.name;

  // Determine Concentration
  if (drugData.type === 'custom') {
    const concVal = parseFloat(document.getElementById('la-calc-conc').value);
    const unit = document.getElementById('la-calc-unit').value;

    if (!concVal || concVal <= 0) {
      showToast('Please enter a valid concentration.');
      const concEl = document.getElementById('la-calc-conc');
      if (concEl) concEl.focus();
      return;
    }

    if (unit === '%') {
      mgPerMl = concVal * 10;
      displayName = `${drugData.name} ${concVal}%`;
    } else {
      mgPerMl = concVal;
      displayName = `${drugData.name} ${concVal} mg/mL`;
    }
  } else {
    mgPerMl = drugData.mgPerMl;
  }

  // Calculate metrics
  const mgGiven = volume * mgPerMl;
  const maxMgForAgent = patient.weight * drugData.maxMgPerKg;
  const toxicityFraction = (mgGiven / maxMgForAgent) * 100;

  const doseEntry = {
    id: Date.now(),
    name: displayName,
    volume: volume,
    mg: mgGiven,
    toxicityPercent: toxicityFraction
  };

  laDosesGiven.push(doseEntry);
  volInput.value = ''; // Reset volume input

  renderLADoses();
  calculateLAToxicity();
}

function removeLADose(id) {
  laDosesGiven = laDosesGiven.filter(d => d.id !== id);
  renderLADoses();
  calculateLAToxicity();
}

function resetLACalculator() {
  laDosesGiven = [];
  document.getElementById('la-calc-volume').value = '';
  renderLADoses();
  calculateLAToxicity();
}

function renderLADoses() {
  const listContainer = document.getElementById('la-dose-list');

  if (laDosesGiven.length === 0) {
    listContainer.innerHTML = `<div style="text-align:center; color:var(--text-tertiary); font-size:0.8em; font-style:italic; padding:10px;">No doses added to total yet.</div>`;
    return;
  }

  listContainer.innerHTML = laDosesGiven.map(dose => `
      <div class="dose-item">
          <div>
              <div style="font-weight:700; color:var(--text-primary);">${dose.name}</div>
              <div style="color:var(--text-secondary); font-size:0.9em;">${dose.volume} mL (${dose.mg.toFixed(1)} mg)</div>
          </div>
          <div style="display:flex; align-items:center; gap:10px;">
              <span style="font-weight:600; color:${getGradientColor(dose.toxicityPercent)}">${dose.toxicityPercent.toFixed(1)}% Load</span>
              <div class="dose-remove-btn" onclick="removeLADose(${dose.id})"><i class="fas fa-times-circle"></i></div>
          </div>
      </div>
  `).join('');
}

// Main Real-Time Calculation Function
function calculateLAToxicity() {
  const patient = getPatientData();
  const weight = patient.weight;

  const volInput = document.getElementById('la-calc-volume');
  if (volInput.value && parseFloat(volInput.value) < 0) volInput.value = 0;

  // If no weight, ensure bar is reset to confirmed doses only
  if (!weight || weight <= 0) {
    const confirmedToxicity = laDosesGiven.reduce((sum, dose) => sum + dose.toxicityPercent, 0);
    updateLAVisuals(confirmedToxicity);
    return;
  }

  // 1. Calculate Confirmed Toxicity (from List)
  const confirmedToxicity = laDosesGiven.reduce((sum, dose) => sum + dose.toxicityPercent, 0);

  // 2. Calculate Current Input Toxicity (Preview)
  let currentInputToxicity = 0;
  const selectEl = document.getElementById('la-calc-agent');
  const vol = parseFloat(volInput.value);
  const drugKey = selectEl.value;

  if (vol > 0 && drugKey && laCalcData[drugKey]) {
    const drugData = laCalcData[drugKey];
    let mgPerMl = 0;

    if (drugData.type === 'custom') {
      const concVal = parseFloat(document.getElementById('la-calc-conc').value);
      const unit = document.getElementById('la-calc-unit').value;
      if (concVal > 0) {
        mgPerMl = (unit === '%') ? concVal * 10 : concVal;
      }
    } else {
      mgPerMl = drugData.mgPerMl;
    }

    const mg = vol * mgPerMl;
    const maxMg = weight * drugData.maxMgPerKg;

    if (maxMg > 0) {
      currentInputToxicity = (mg / maxMg) * 100;
    }
  }

  // 3. Total Projected Toxicity
  const totalToxicity = confirmedToxicity + currentInputToxicity;
  updateLAVisuals(totalToxicity);
}

function updateLAVisuals(totalToxicity) {
  const progressBar = document.getElementById('la-progress-bar');
  const progressPercentEl = document.getElementById('la-progress-percent');
  const statusText = document.getElementById('la-status-text');
  const cumulativeText = document.getElementById('la-cumulative-toxicity');

  const visualWidth = Math.min(totalToxicity, 100);
  progressBar.style.width = `${visualWidth}%`;
  progressPercentEl.textContent = `${totalToxicity.toFixed(0)}%`;

  let hue = 120 - (totalToxicity * 1.2);
  if (hue < 0) hue = 0;
  const color = `hsl(${hue}, 100%, 40%)`;

  progressBar.style.backgroundColor = color;
  progressBar.style.boxShadow = `0 0 15px ${color}`;

  cumulativeText.textContent = `${totalToxicity.toFixed(1)}% of Toxic Threshold`;

  if (totalToxicity >= 100) {
    statusText.textContent = "TOXIC DOSE EXCEEDED";
    statusText.style.color = "var(--reversal)";
    progressBar.style.animation = "pulse 0.5s infinite alternate";
  } else if (totalToxicity >= 80) {
    statusText.textContent = "High Risk";
    statusText.style.color = color;
    progressBar.style.animation = "none";
  } else {
    statusText.textContent = "Safe Range";
    statusText.style.color = color;
    progressBar.style.animation = "none";
  }
}


function getGradientColor(percent) {
  let hue = 120 - (percent * 1.2);
  if (hue < 0) hue = 0;
  return `hsl(${hue}, 100%, 35%)`;
}

function toggleFavorite(index) {
  const drug = drugs[index];
  if (!drug) return;

  drug.isFavorite = !drug.isFavorite;
  saveFavorites();

  const btn = document.getElementById(`fav-btn-${index}`);
  if (btn) {

    if (drug.isFavorite) {
      btn.classList.add('favorited');
    } else {
      btn.classList.remove('favorited');
    }

    void btn.offsetWidth;

    btn.classList.add('pulse');

    setTimeout(() => {
      btn.classList.remove('pulse');
    }, 400);
  }

  if (showFavoritesOnly && !drug.isFavorite) {
    filterDrugs();
  }
}

function saveFavorites() {
  const favorites = drugs.filter(d => d.isFavorite).map(d => d.name);
  localStorage.setItem('pediatricAnesthesiaFavorites', JSON.stringify(favorites));
}

function loadFavorites() {
  const favorites = JSON.parse(localStorage.getItem('pediatricAnesthesiaFavorites') || '[]');
  favorites.forEach(name => {
    const drug = drugs.find(d => d.name === name);
    if (drug) {
      drug.isFavorite = true;
    }
  });
}
function toggleFavoritesFilter() {
  showFavoritesOnly = !showFavoritesOnly;

  const btn = document.getElementById('favorites-filter-toggle');
  btn.classList.toggle('active', showFavoritesOnly);
  btn.innerHTML = showFavoritesOnly
    ? '<i class="fas fa-star"></i> Showing Favorites'
    : '<i class="fas fa-star"></i> Show Favorites Only';

  filterDrugs(); // Re-run filter
}

drugs.forEach(drug => {
  if (drug.name === 'Ketorolac') { drug.routes = ['IV', 'IM', 'Oral']; drug.defaultRoute = 'IV'; }
  else { drug.routes = drug.defaultRoute ? [drug.defaultRoute] : ['IV']; if (drug.imDose !== undefined) drug.routes.push('IM'); if (drug.oralDose !== undefined) drug.routes.push('Oral'); }
  drug.currentRoute = drug.defaultRoute;
});

antibiotics.forEach(antibiotic => {
  antibiotic.routes = antibiotic.routes.filter(route => route !== 'IM');
  if (antibiotic.defaultRoute === 'IM') { antibiotic.defaultRoute = antibiotic.routes.includes('IV') ? 'IV' : antibiotic.routes[0]; }
  antibiotic.currentRoute = antibiotic.defaultRoute;
  antibiotic.currentIndication = antibiotic.indications ? antibiotic.indications[0].name : 'Standard';
});

const initialDrugs = JSON.parse(JSON.stringify(drugs.map(d => ({
  name: d.name,
  defaultDose: d.defaultDose,
  imDose: d.imDose,
  oralDose: d.oralDose,
  concentration: d.concentration
}))));

function getPatientData() {
  const years = parseFloat(document.getElementById('age-years').value) || 0;
  const months = parseFloat(document.getElementById('age-months').value) || 0;
  const totalAge = years + (months / 12);

  let weightInKg = parseFloat(document.getElementById('weight').value) || 0;

  if (currentWeightUnit === 'lbs' && weightInKg > 0) {
    weightInKg = weightInKg / KG_TO_LBS;
  }

  let heightInCm = 0;
  if (currentHeightUnit === 'cm') {
    heightInCm = parseFloat(document.getElementById('height-cm').value) || 0;
  } else {
    const ft = parseFloat(document.getElementById('height-ft').value) || 0;
    const inches = parseFloat(document.getElementById('height-in').value) || 0;
    heightInCm = (ft * FT_TO_CM) + (inches * IN_TO_CM);
  }

  const sex = document.getElementById('sex-male').checked ? 'male' : 'female';
  const totalAgeInMonths = (years * 12) + months;
  const npoInputEl = document.getElementById('npo-hours');
  const rawNpo = npoInputEl ? npoInputEl.value.trim() : '';
  const parsedNpo = rawNpo === '' ? null : parseFloat(rawNpo);
  const npoHours = (parsedNpo !== null && !isNaN(parsedNpo)) ? Math.max(0, parsedNpo) : null;

  return {
    age: totalAge, ageYears: years, ageMonths: months,
    totalAgeInMonths: totalAgeInMonths,
    sex: sex,
    weight: weightInKg,
    height: heightInCm,
    currentHb: parseFloat(document.getElementById('currentHb').value) || 0,
    targetHb: parseFloat(document.getElementById('targetHb').value) || 0,
    npoHours: npoHours
  };
}

function syncNpoInput(val) {
  const mainNpo = document.getElementById('npo-hours');
  const fluidNpo = document.getElementById('fluid-npo-hours');
  if (mainNpo && mainNpo.value !== val) mainNpo.value = val;
  if (fluidNpo && fluidNpo.value !== val) fluidNpo.value = val;
}
function clampAgeAndCalculate() {
  const ageYearsInput = document.getElementById('age-years');
  const ageMonthsInput = document.getElementById('age-months');
  let years = parseFloat(ageYearsInput.value);
  let months = parseFloat(ageMonthsInput.value);

  if (!isNaN(years)) {
    years = Math.min(18, Math.max(0, years));
    ageYearsInput.value = years;
  } else if (ageYearsInput.value) { ageYearsInput.value = ''; }

  if (!isNaN(months)) {
    months = Math.min(11, Math.max(0, months));
    if (years === 18) months = 0;
    ageMonthsInput.value = months;
  } else if (ageMonthsInput.value) { ageMonthsInput.value = ''; }

  calculateAll();
}
/**
   * Gets the current effective dose for a given route, prioritizing custom values.
   */
function getDoseByRoute(drug, route) {
  const initialDrug = initialDrugs.find(d => d.name === drug.name);
  if (!initialDrug) return 0;

  switch (route) {
    case 'IV':
      return drug.customDoseIV !== null ? drug.customDoseIV : initialDrug.defaultDose;
    case 'IM':
      const defaultIM = initialDrug.imDose !== undefined ? initialDrug.imDose : initialDrug.defaultDose;
      return drug.customDoseIM !== null ? drug.customDoseIM : defaultIM;
    case 'Oral':
      const defaultOral = initialDrug.oralDose !== undefined ? initialDrug.oralDose : initialDrug.defaultDose;
      return drug.customDoseOral !== null ? drug.customDoseOral : defaultOral;
    default:
      return drug.customDoseIV !== null ? drug.customDoseIV : initialDrug.defaultDose;
  }
}

/**
 * Gets the current effective concentration, prioritizing custom values.
 */
function getConcentration(drug) {
  const initialDrug = initialDrugs.find(d => d.name === drug.name);
  if (!initialDrug) return 0;
  return drug.customConcentration !== null ? drug.customConcentration : initialDrug.concentration;
}

/**
 * Checks if a drug has any custom values set that differ from the default.
 */
function hasCustomValues(drug) {
  const initialDrug = initialDrugs.find(d => d.name === drug.name);
  if (!initialDrug) return false;

  const isIvDoseMod = drug.customDoseIV !== null;
  const isImDoseMod = drug.customDoseIM !== null;
  const isOralDoseMod = drug.customDoseOral !== null;
  const isConcMod = drug.customConcentration !== null;

  return isIvDoseMod || isImDoseMod || isOralDoseMod || isConcMod;
}


function countModifiedDrugs() {
  return drugs.filter(hasCustomValues).length;
}
/**
 * Selects a route for a drug and recalculates.
 */
function selectRoute(index, route) {
  const drug = drugs[index];
  if (drug) {
    drug.currentRoute = route;
    activeEditIndex = index;
    calculateDrugs();
  }
}


function selectAntibioticRoute(index, route) {
  const antibiotic = antibiotics[index];
  if (antibiotic) {
    antibiotic.currentRoute = route;
    if (antibiotic.indications && antibiotic.indications.length > 0) { antibiotic.currentIndication = antibiotic.indications[0].name; }
    calculateAntibiotics();
  }
}

function selectAntibioticIndication(index, indication) {
  const antibiotic = antibiotics[index];
  if (antibiotic) { antibiotic.currentIndication = indication; calculateAntibiotics(); }
}

function calculateAntibiotics() {
  const patient = getPatientData();
  const antibioticsDiv = document.getElementById('antibiotics-results');

  if (!patient.weight) {
    antibioticsDiv.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center;">Enter patient weight to calculate antibiotic doses</p>';
    document.getElementById('toggleAllAntibioticsBtn').style.display = 'none';
    return;
  }
  document.getElementById('toggleAllAntibioticsBtn').style.display = 'block';

  let html = '';

  antibiotics.forEach((antibiotic, index) => {
    const weight = patient.weight;
    const currentIndication = antibiotic.indications.find(ind => ind.name === antibiotic.currentIndication) || { dose: antibiotic.defaultDose, frequency: 'Q6H' };

    const dosePerKg = currentIndication.dose;
    const frequency = currentIndication.frequency;
    let totalDose = weight * dosePerKg;
    let limitApplied = false;

    if (currentIndication.maxPerDose && totalDose > currentIndication.maxPerDose) {
      totalDose = currentIndication.maxPerDose;
      limitApplied = true;
    }

    let volumeDisplay = 'N/A';
    let concentrationDisplay = '';
    if (antibiotic.currentRoute === 'IV') {
      const volume = totalDose / antibiotic.concentration;
      volumeDisplay = volume.toFixed(2);
      concentrationDisplay = `${antibiotic.concentration} ${antibiotic.concentrationUnit}`;
    }

    let isContraindicated = false;
    let contraindicationText = '';
    if (antibiotic.ageMin && patient.age < antibiotic.ageMin) {
      isContraindicated = true;
      contraindicationText = `Not recommended for age < ${antibiotic.ageMin * 12} months.`;
    }
    if (antibiotic.name.includes('Ceftriaxone') && patient.age < 0.077) {
      isContraindicated = true;
      contraindicationText = antibiotic.caution;
    }

    let isCautionNeeded = Boolean(antibiotic.caution || isContraindicated);
    let cautionIconHtml = isCautionNeeded ? `<span class="caution-icon" id="antibiotic-caution-icon-${index}" onclick="event.stopPropagation(); toggleAntibioticCautionPopup(${index})">i</span>` : '';
    let cautionMsg = isContraindicated
      ? `<strong>CONTRAINDICATION:</strong> ${contraindicationText}${antibiotic.caution && !contraindicationText.includes(antibiotic.caution) ? `<br><br><strong>Also:</strong> ${antibiotic.caution}` : ''}`
      : `<strong>CAUTION:</strong> ${antibiotic.caution}`;
    let cautionPopupHtml = isCautionNeeded ? `<div id="antibiotic-caution-popup-${index}" class="caution-popup">${cautionMsg}</div>` : '';
    const haloClass = isContraindicated ? 'dose-limit-exceeded' : '';

    let infoText = currentIndication.note ? currentIndication.note : (antibiotic.info ? antibiotic.info : '');
    let infoBoxHtml = infoText ? `<div class="info-box ketorolac-specific" style="border-left-color: var(--antibiotic);">${infoText}</div>` : '';


    let routeSelectorHTML = antibiotic.routes.length > 1 ? '<div class="route-selector">' + antibiotic.routes.map(route => `<input type="radio" id="antibiotic-route-${index}-${route}" name="antibiotic-route-${index}" value="${route}" ${antibiotic.currentRoute === route ? 'checked' : ''} onclick="event.stopPropagation(); selectAntibioticRoute(${index}, '${route}')"><label for="antibiotic-route-${index}-${route}">${route === 'Oral' ? 'Oral' : 'Intravenous (IV)'}</label>`).join('') + '</div>' : '';

    let indicationSelectorHTML = antibiotic.indications.length > 1 ? '<div class="indication-selector">' + antibiotic.indications.map(indication => `<input type="radio" id="antibiotic-indication-${index}-${indication.name.replace(/\s+/g, '-')}" name="antibiotic-indication-${index}" value="${indication.name}" ${antibiotic.currentIndication === indication.name ? 'checked' : ''} onclick="event.stopPropagation(); selectAntibioticIndication(${index}, '${indication.name}')"><label for="antibiotic-indication-${index}-${indication.name.replace(/\s+/g, '-')}">${indication.name}</label>`).join('') + '</div>' : '';

    let limitInfoHtml = limitApplied ? `<span class="dose-limit-applied">(MAX Limit Applied)</span>` : '';

    const volumeDetail = (antibiotic.currentRoute === 'IV') ?
      `<div class="volume-result">Volume: ${volumeDisplay} mL (@ ${concentrationDisplay})</div>` :
      `<div class="volume-result" style="font-style:normal;">Concentration/Volume Not Applicable for Oral Dose</div>`;

    const isExpanded = Boolean(allAntibioticsExpanded || antibioticExpanded[index]);
    const isExpandedClass = isExpanded ? 'expanded' : '';

    html += `<div class="drug-card antibiotic ${isExpandedClass} ${haloClass}" id="antibiotic-card-${index}">
        ${cautionPopupHtml}
        <div class="drug-header" role="button" tabindex="0" aria-expanded="${isExpanded}" onclick="toggleAntibioticCard(${index})">
          <div class="drug-name"><span class="toggle-icon"><i class="fas fa-chevron-right"></i></span>${antibiotic.name}</div>
          <div class="drug-category antibiotic">${antibiotic.categoryLabel}</div>
          ${cautionIconHtml}
        </div>
        <div class="antibiotic-details" id="antibiotic-details-${index}">
          <div class="details-wrapper">
            ${routeSelectorHTML}${indicationSelectorHTML}${infoBoxHtml}
            
            <div class="antibiotic-detail-row"><div class="antibiotic-label">Frequency:</div><div class="antibiotic-value">${frequency}</div></div>
            <div class="calculation">
              <div class="dose-info" style="margin-top: 0; padding-bottom: 4px; border-bottom: 1px dotted var(--border-color); margin-bottom: 5px;">Recommended: ${antibiotic.range}</div>
              <div class="calculation-result" style="color: var(--antibiotic);">${totalDose.toFixed(2)} mg ${limitInfoHtml}</div>
              ${volumeDetail}
              <div class="dose-info">Calculated: ${dosePerKg} ${antibiotic.unit}</div>
            </div>
          </div>
        </div>
      </div>`;
  });

  antibioticsDiv.innerHTML = html;
  document.getElementById('toggleAllAntibioticsBtn').textContent = allAntibioticsExpanded ? 'Collapse All' : 'Expand All / Collapse All';
}

function calculateEquipment() {
  const patient = getPatientData();
  const uncuffedSize = calculateETTSize(patient.age, patient.weight);
  const cuffedSize = calculateCuffedETTSize(patient.age, patient.weight);
  const depth = calculateETTDepth(patient.age, patient.weight);
  const blade = calculateLaryngoscopeBlade(patient.age);
  const proSealLMA = calculateProSealLMASize(patient.weight);
  const igelSize = patient.weight === 0 ? 'N/A' : calculateIGelSize(patient.weight);
  const centralLineSize = calculateCentralLineSize(patient.weight);

  const guedel = calculateGuedelAirway(patient.weight, patient.age);
  const mask = calculateFaceMask(patient.weight, patient.age);
  const ryles = calculateRylesTube(patient.weight, patient.age);

  let uncuffedValueClass = 'equipment-value';
  if (uncuffedSize.includes('Enter')) { uncuffedValueClass += ' error'; }

  const equipmentHTML = `
    <div class="equipment-card">
      <div class="equipment-title">ETT Size (Uncuffed)</div>
      <div class="${uncuffedValueClass}">${uncuffedSize}</div>
      <div class="equipment-detail">Depth: ${depth} cm at lips</div>
    </div>
    <div class="equipment-card">
      <div class="equipment-title">ETT Size (Cuffed)</div>
      <div class="equipment-value">${cuffedSize}</div>
      <div class="equipment-detail">Depth: ${depth} cm at lips</div>
    </div>
    
    <div class="equipment-card">
      <div class="equipment-title">Nasal ETT Depth</div>
      <div class="equipment-value">${(patient.age < 1 && patient.weight > 0) ? (patient.weight + 7).toFixed(1) :
      (patient.age >= 1) ? (15 + (patient.age / 2)).toFixed(1) : 'N/A'
    }</div>
      <div class="equipment-detail">cm at nares</div>
    </div>
    <div class="equipment-card">
      <div class="equipment-title">Laryngoscope Blade</div>
      <div class="equipment-value">${blade}</div>
      <div class="equipment-detail">Based on age</div>
    </div>
    <div class="equipment-card">
      <div class="equipment-title">ProSeal LMA Size</div>
      <div class="equipment-value">${proSealLMA.size}</div>
      <div class="equipment-detail">Cuff: ${proSealLMA.cuffVolume}</div>
    </div>
    <div class="equipment-card">
      <div class="equipment-title">i-gel Size</div>
      <div class="equipment-value">${igelSize}</div>
      <div class="equipment-detail">Based on weight</div>
    </div>
    <div class="equipment-card">
      <div class="equipment-title">Central Line Catheter</div>
      <div class="equipment-value">${centralLineSize}</div>
      <div class="equipment-detail">French size based on weight</div>
    </div>
    
    <div class="equipment-card" style="border: 3px solid ${mask.color};">
      <div class="equipment-title">Anesthesia Face Mask</div>
      <div class="equipment-value">${mask.size}</div>
      <div class="equipment-detail">Size (0-5)</div>
    </div>
    <div class="equipment-card" style="border: 3px solid ${guedel.color};">
      <div class="equipment-title">Guedel's Airway (OPA)</div>
      <div class="equipment-value">${guedel.size}</div>
      <div class="equipment-detail">${guedel.length}</div>
    </div>
    <div class="equipment-card" style="border: 3px solid ${ryles.color};">
      <div class="equipment-title">Ryle's Tube (NG)</div>
      <div class="equipment-value">${ryles.size}</div>
      <div class="equipment-detail">Diameter (for feeding)</div>
    </div>
    `;

  const infoBoxHTML = `
    <div class="info-box" style="grid-column: 1/-1; margin-top: 10px;">
      <strong><i class="fas fa-ruler-combined"></i> Sizing Confirmation:</strong>
      <ul style="margin-left: 20px; margin-top: 5px; list-style-type: disc; padding-left: 15px;">
        <li><strong>Face Mask:</strong> Visually fit from <strong>bridge of nose</strong> to <strong>groove of chin</strong>.</li>
        <li><strong>Guedel's Airway (OPA):</strong> Measure from <strong>corner of mouth</strong> to <strong>angle of the mandible</strong>.</li>
        <li><strong>Ryle's Tube (NG) Length:</strong> Measure using the <strong>NEX method</strong> (Tip of <strong>N</strong>ose &rarr; <strong>E</strong>arlobe &rarr; <strong>X</strong>iphoid process).</li>
      </ul>
    </div>
  `;

  document.getElementById('equipment-results').innerHTML = equipmentHTML + infoBoxHTML;
}

function calculateFluids() {
  const patient = getPatientData();
  const fluidResultsEl = document.getElementById('fluid-results');

  if (!patient.weight) {
    fluidResultsEl.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center;">Enter patient weight to calculate fluids and drug doses</p>';
    return;
  }

  const maintenance = calculateMaintenanceFluid(patient.weight);
  const bolus = patient.weight * 10;
  const EBV = calculateEBV(patient.weight, patient.age);
  const perioperativeBolus = calculatePerioperativeBolus(patient.weight);
  const postopMaintenance = calculatePostopMaintenance(patient.weight);

  let MABL_Result = "N/A";
  let MABL_Detail = "Requires Current & Target Hb";

  if (patient.currentHb > 0 && patient.targetHb > 0) {
    const calculatedMABL = calculateMABL(EBV, patient.currentHb, patient.targetHb);
    MABL_Result = `${calculatedMABL.toFixed(0)} mL`;
    MABL_Detail = `Hb Drop: ${patient.currentHb.toFixed(1)} → ${patient.targetHb.toFixed(1)} g/dL`;
  } else {
    MABL_Result = `${(EBV * 0.15).toFixed(0)} - ${(EBV * 0.3).toFixed(0)} mL`;
    MABL_Detail = `Estimated Max (15-30% of EBV)`;
  }

  const effectiveNpoHours = patient.npoHours !== null ? patient.npoHours : 6;
  const npo = calculateNPODeficit(patient.weight, effectiveNpoHours);
  const npoLabel = patient.npoHours !== null ? 'Custom' : 'Default 6h';

  const fluidHTML = `
    <div class="equipment-card"><div class="equipment-title">Maintenance Fluid</div><div class="equipment-value">${maintenance.toFixed(0)} mL/hr</div><div class="equipment-detail">4-2-1 rule</div></div>
    <div class="equipment-card"><div class="equipment-title">Fluid Bolus</div><div class="equipment-value">${bolus.toFixed(0)} mL</div><div class="equipment-detail">10 mL/kg</div></div>
    <div class="equipment-card"><div class="equipment-title">NPO Fluid Deficit (${effectiveNpoHours}h)</div><div class="equipment-value">${npo.totalDeficit.toFixed(0)} mL</div><div class="equipment-detail">1st hr: ${npo.firstHour.toFixed(0)} mL &bull; 2nd/3rd: ${npo.secondHour.toFixed(0)} mL (${npoLabel})</div></div>
    <div class="equipment-card"><div class="equipment-title">Est. Blood Volume (EBV)</div><div class="equipment-value">${EBV.toFixed(0)} mL</div><div class="equipment-detail">Age-based mL/kg used</div></div>
    <div class="equipment-card"><div class="equipment-title">Max Allowable Blood Loss (MABL)</div><div class="equipment-value">${MABL_Result}</div><div class="equipment-detail">${MABL_Detail}</div></div>
    <div class="equipment-card"><div class="equipment-title">Perioperative Bolus</div><div class="equipment-value">${perioperativeBolus}</div><div class="equipment-detail">20-40 mL/kg (Alternative)</div></div>
    <div class="equipment-card"><div class="equipment-title">Postop Maintenance</div><div class="equipment-value">${postopMaintenance}</div><div class="equipment-detail">2-1-0.5 rule (12 hrs)</div></div>
  `;

  fluidResultsEl.innerHTML = `${fluidHTML}<div class="info-box" style="grid-column: 1/-1; margin-top: 10px;">
      <strong>Perioperative Fluid Note:</strong> For children with marginal to moderate hypovolemia (e.g., fasting for surgery), administer 20-40 mL/kg of isotonic fluids during surgery and in PACU. Postoperatively, use the 2-1-0.5 rule for the first 12 hours or until patient starts drinking.
      <a href="https://www.openanesthesia.org/keywords/perioperative-fluid-administration-in-children/" target="_blank" style="color: var(--primary-accent);">Source</a>
    </div>`;
}

function calculateIntralipid() {
  const patient = getPatientData();
  const intralipidDiv = document.getElementById('intralipid-results');

  if (!patient.weight) {
    intralipidDiv.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">Enter patient weight to calculate LAST rescue doses</p>';
    return;
  }

  const weight = patient.weight;
  const { bolusMl, bolusMg, infusionMlPerMin, maxCumulativeMl } = calculateIntralipidDoses(weight);

  const bolusMlDisplay = bolusMl.toFixed(1);
  const bolusMgDisplay = bolusMg.toFixed(0);
  const infusionMlPerMinDisplay = infusionMlPerMin.toFixed(1);
  const maxCumulativeMlDisplay = maxCumulativeMl.toFixed(0);

  const intralipidHtml = `
    <div class="drug-card reversal expanded" style="border-color: var(--reversal);">
      <div class="drug-header" style="cursor: default; padding-bottom: 0;">
        <div class="drug-name">20% Intralipid Dosing Protocol</div>
        <div class="drug-category reversal">LAST Rescue</div>
      </div>
      <div class="la-results-container" style="gap: 12px; margin-top: 15px;">
        <div class="la-result-row" style="grid-template-columns: 1fr; border-bottom: 2px solid var(--border-color); padding-bottom: 12px;">
          <div style="font-size: 1.1em; line-height: 1.6; color: var(--text-primary);">
            Give bolus of <strong>${bolusMgDisplay} mg</strong> (<strong>${bolusMlDisplay} mL</strong>) over 1-2 mins.
          </div>
        </div>
        <div class="la-result-row" style="grid-template-columns: 1fr; border: none;">
          <div style="font-size: 1em; line-height: 1.6; color: var(--text-primary);">
            Start infusion immediately after bolus at <strong>${infusionMlPerMinDisplay} mL/min</strong>.
            <br>Bolus can be repeated 1-2 times at 5 min interval if HD instability present.
            <br>If HD stability not restored after 5-10 min, double infusion rate to <strong>${(infusionMlPerMinDisplay * 2).toFixed(1)} mL/min</strong>.
            <br>Max cumulative dose is <strong>${maxCumulativeMlDisplay} mL</strong>.
          </div>
        </div>
      </div>
      <div class="dose-info" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-color); font-style:normal;">
          Doses are for <strong>20% Intralipid (200 mg/mL)</strong> based on patient weight of ${weight.toFixed(1)} kg.
      </div>
    </div>
  `;

  intralipidDiv.innerHTML = intralipidHtml;
}

function calculateLocalAnesthetics() {
  const patient = getPatientData();
  const localAnestheticsDiv = document.getElementById('local-anesthetics-results');

  if (!patient.weight) {
    localAnestheticsDiv.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center;">Enter patient weight to calculate maximum doses</p>';
    return;
  }

  let resultsListHtml = '';

  localAnesthetics.forEach((la) => {
    const maxDose = patient.weight * la.maxDose;
    const maxDoseDisplay = maxDose.toFixed(1);
    resultsListHtml += `<div class="la-result-row">
        <div class="la-name">${la.name}</div>
        <div class="la-max-dose">
          ${maxDoseDisplay} ${la.unit.split('/')[0]}
          <span class="la-detail">${la.maxDose} ${la.unit} | ${la.caution}</span>
        </div>
      </div>`;
  });

  const singleCardHtml = `
    <div class="drug-card local-anesthetic expanded" style="border-color: var(--local-anesthetic);">
      <div class="drug-header" style="cursor: default; padding-bottom: 0;">
        <div class="drug-name">Maximum Safe Doses</div>
        <div class="drug-category local-anesthetic">Local Anesthetics</div>
      </div>
      <div class="la-results-container">${resultsListHtml}</div>
      <div class="dose-info" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed var(--border-color); font-style:normal;">
          Doses are based on patient weight of ${patient.weight.toFixed(1)} kg.
      </div>
    </div>
  `;

  localAnestheticsDiv.innerHTML = singleCardHtml;

  calculateIntralipid();
}

function calculateBicarbDeficit() {
  const baseDeficitInput = document.getElementById('base-deficit-input');
  const baseDeficit = baseDeficitInput ? (parseFloat(baseDeficitInput.value) || 0) : 0;

  currentBaseDeficit = baseDeficit;

  calculateDrugs();
}

function calculateDrugs() {
  const patient = getPatientData();
  const drugResultsDiv = document.getElementById('drug-results');

  const baseDeficit = currentBaseDeficit;

  if (!patient.weight) {
    drugResultsDiv.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center;">Enter patient weight to calculate drug doses</p>';
    document.getElementById('toggleAllBtn').style.display = 'none';
    return;
  }

  // Sanity check: warn if weight is implausible for a pediatric patient
  const weightWarning = document.getElementById('weight-sanity-warning');
  if (weightWarning) {
    if (patient.weight > 100) {
      weightWarning.style.display = 'flex';
    } else {
      weightWarning.style.display = 'none';
    }
  }

  document.getElementById('toggleAllBtn').style.display = 'block';

  // Show skeleton loading state while yielding to main thread
  drugResultsDiv.innerHTML = Array(6).fill('<div class="skeleton-card"></div>').join('');

  setTimeout(() => {
    let html = '';
    let currentCategoryLabel = null;

    const sortedDrugs = [...drugs].sort((a, b) => a.categoryLabel.localeCompare(b.categoryLabel));

    sortedDrugs.forEach((drug) => {

      const originalIndex = drugs.findIndex(d => d.name === drug.name);

      const currentSortedIndex = sortedDrugs.findIndex(d => d.name === drug.name);
      const prevSortedDrug = (currentSortedIndex > 0) ? sortedDrugs[currentSortedIndex - 1] : null;

      if (!prevSortedDrug || drug.categoryLabel !== prevSortedDrug.categoryLabel) {
        currentCategoryLabel = drug.categoryLabel;
        html += `<h3 class="category-heading">${currentCategoryLabel}</h3>`;
      }

      const paramValue = patient[drug.useParam];

      let dosePerKg;
      let concentration;
      let totalDose = 0;
      let limitApplied = false;
      let doseAdjusted = false;
      let concentrationDisplay = '';
      let volumeDisplay = 'N/A';
      let totalDoseUnit = drug.unit.includes('mcg') ? 'mcg' : 'mg';
      if (drug.unit.toLowerCase().includes('joules')) totalDoseUnit = 'Joules';
      let isInjectable = drug.currentRoute === 'IV' || drug.currentRoute === 'IM';

      let ketorolacInfoBox = '';
      let descriptionBox = '';
      let notesBox = '';
      let bicarbInputHtml = '';
      let bicarbInfoBox = '';

      let calculationHtml = '';
      let doseDisplay = 'N/A';
      let limitInfoHtml = '';
      let adjustedInfoHtml = '';

      if (drug.notes) {
        notesBox = `<div class="info-box ketorolac-specific" style="border-left-color: var(--${drug.category}); margin-top: 8px;">${drug.notes}</div>`;
      }
      if (drug.description) {
        descriptionBox = `<div class="info-box ketorolac-specific" style="border-left-color: var(--${drug.category});">${drug.description}</div>`;
      }

      let resultColorStyle = '';
      if (drug.category) {
        resultColorStyle = `style="color: var(--${drug.category});"`;
        if (drug.category === 'induction' || drug.category === 'antiemetic' || (drug.category === 'emergency' && document.body.classList.contains('dark-mode'))) {
          resultColorStyle = `style="color: var(--${drug.category}); text-shadow: 0 0 5px rgba(0,0,0,0.2);"`;
        }
      } else {
        resultColorStyle = `style="color: var(--primary-accent);"`;
      }

      if (drug.specialHandling === 'bicarbonate') {
        isInjectable = true;
        totalDoseUnit = 'mEq';
        concentration = getConcentration(drug);
        concentrationDisplay = `${concentration} ${drug.concentrationUnit}`;

        // Use currentBaseDeficit variable to ensure value persists during re-renders
        bicarbInputHtml = `
        <div class="edit-input-field" style="margin-bottom: 10px; padding: 10px; background: var(--bg-primary); border-radius: var(--radius-input); border: 1px dashed var(--border-color);">
          <label for="base-deficit-input" style="font-weight: 600;">Base Deficit (mEq/L)</label>
          <div style="display: flex; gap: 10px;">
            <input type="number" id="base-deficit-input" value="${currentBaseDeficit !== 0 ? currentBaseDeficit : ''}" onchange="currentBaseDeficit = parseFloat(this.value) || 0;" placeholder="Enter base deficit (if known)" style="flex: 1;">
            <button class="edit-btn" onclick="calculateBicarbDeficit()" style="margin-top: 0; padding: 6px 12px; font-size: 0.8em;">Calculate</button>
          </div>
        </div>
      `;

        if (baseDeficit > 0) {
          totalDose = 0.3 * paramValue * baseDeficit;
          const halfDose = totalDose / 2;
          doseDisplay = `${totalDose.toFixed(2)} mEq`;
          dosePerKg = 'N/A (Deficit)';
          volumeDisplay = (halfDose / concentration).toFixed(2);

          bicarbInfoBox = `<div class="info-box ketorolac-specific" style="border-left-color: var(--${drug.category});">
                          <strong>Calculated Total Deficit:</strong> ${totalDose.toFixed(2)} mEq<br>
                          <strong>Recommended Initial Dose:</strong> Give <strong>${halfDose.toFixed(2)} mEq</strong> (${volumeDisplay} mL) slowly, then reassess.
                        </div>`;

          calculationHtml = `
          <div class="calculation-result" ${resultColorStyle}>${doseDisplay} (Total Deficit)</div>
          <div class="volume-result">Initial Dose Volume: ${volumeDisplay} mL (@ ${concentrationDisplay})</div>
          <div class="dose-info">Calculated: 0.3 x ${paramValue} kg x ${baseDeficit} BE</div>
        `;

        } else {
          dosePerKg = getDoseByRoute(drug, drug.currentRoute);
          totalDose = paramValue * dosePerKg;
          if (drug.maxDose && totalDose > drug.maxDose) { totalDose = drug.maxDose; limitApplied = true; }
          if (drug.minDose && totalDose < drug.minDose) { totalDose = drug.minDose; limitApplied = true; }

          doseDisplay = `${totalDose.toFixed(2)} ${totalDoseUnit}`;
          volumeDisplay = (totalDose / concentration).toFixed(2);

          if (limitApplied) limitInfoHtml = `<span class="dose-limit-applied">(MAX Limit Applied)</span>`;

          bicarbInfoBox = `<div class="info-box ketorolac-specific" style="border-left-color: var(--${drug.category});">
                          <strong>Emergency Bolus:</strong> No base deficit entered. Using standard bolus dose.
                        </div>`;

          calculationHtml = `
          <div class="calculation-result" ${resultColorStyle}>${doseDisplay} ${limitInfoHtml}</div>
          <div class="volume-result">Volume: ${volumeDisplay} mL (@ ${concentrationDisplay})</div>
          <div class="dose-info">Calculated: ${dosePerKg} ${drug.unit}</div>
        `;
        }

      } else if (drug.name === 'Ketorolac') {
        const ketorolacCalc = calculateKetorolacDoseAndInfo(patient, drug);
        let customDose = null;
        if (drug.currentRoute === 'IV') customDose = drug.customDoseIV;
        else if (drug.currentRoute === 'IM') customDose = drug.customDoseIM;
        else if (drug.currentRoute === 'Oral') customDose = drug.customDoseOral;

        dosePerKg = (customDose !== null) ? customDose : ketorolacCalc.dosePerKg;
        totalDose = (customDose !== null) ? (paramValue * customDose) : ketorolacCalc.totalDose;
        totalDoseUnit = ketorolacCalc.doseUnit;
        doseDisplay = (customDose !== null) ? `${totalDose.toFixed(2)} ${totalDoseUnit}` : ketorolacCalc.displayDoseString;

        ketorolacInfoBox = `<div class="info-box ketorolac-specific"><strong>Ketorolac Dosing for ${patient.weight.toFixed(1)} kg (${patient.ageYears} Y, ${patient.ageMonths} M):</strong><div>${ketorolacCalc.doseInfo}</div><div>${ketorolacCalc.duration}</div>${ketorolacCalc.specialNote ? `<div><strong>Note:</strong> ${ketorolacCalc.specialNote}</div>` : ''}</div>`;

        concentration = getConcentration(drug);
        if (isInjectable && typeof totalDose === 'number' && totalDose > 0) {
          volumeDisplay = (totalDose / concentration).toFixed(2);
          concentrationDisplay = `${concentration} ${drug.concentrationUnit}`;
        }

        calculationHtml = `
        <div class="calculation-result" ${resultColorStyle}>${doseDisplay}</div>
        ${isInjectable ? `<div class="volume-result">Volume: ${volumeDisplay} mL (@ ${concentrationDisplay})</div>` : ''}
        ${drug.name !== 'Ketorolac' ? `<div class="dose-info">Calculated: ${dosePerKg} ${drug.unit}</div>` : ''}
      `;

      } else {
        const initialDrug = initialDrugs.find(d => d.name === drug.name);
        concentration = getConcentration(drug);
        const doseCalc = calculateStandardDrugDose({
          weight: paramValue,
          drugName: drug.name,
          dosePerKg: getDoseByRoute(drug, drug.currentRoute),
          defaultDose: initialDrug ? initialDrug.defaultDose : drug.defaultDose,
          unit: drug.unit,
          maxDose: drug.maxDose,
          minDose: drug.minDose,
          concentration,
          concentrationUnit: drug.concentrationUnit,
          isInjectable,
          dilutionTiersMap: dilutionTiers
        });

        dosePerKg = doseCalc.dosePerKg;
        totalDose = doseCalc.totalDose;
        limitApplied = doseCalc.limitApplied;
        doseAdjusted = doseCalc.doseAdjusted;
        doseDisplay = formatDrugDoseDisplay(totalDose, drug.unit);

        if (doseCalc.volume !== null) {
          volumeDisplay = doseCalc.volume.toFixed(2);
          concentrationDisplay = `${doseCalc.concentrationUsed} ${drug.concentrationUnit}${doseCalc.diluted ? ' (Diluted)' : ''}`;
        }

        if (limitApplied) limitInfoHtml = `<span class="dose-limit-applied">(MAX Limit Applied)</span>`;
        if (doseAdjusted) adjustedInfoHtml = `<span class="dose-limit-applied">(Adjusted for weight < 10 kg)</span>`;

        calculationHtml = `
        <div class="calculation-result" ${resultColorStyle}>${doseDisplay} ${limitInfoHtml} ${adjustedInfoHtml}</div>
        ${isInjectable ? `<div class="volume-result">Volume: ${volumeDisplay} mL (@ ${concentrationDisplay})</div>` : ''}
        <div class="dose-info">Calculated: ${dosePerKg} ${drug.unit}</div>
      `;
      }

      let isCustomDoseHigh = drug.isCustomDoseHigh || false;
      const currentDoseForRangeCheck = getDoseByRoute(drug, drug.currentRoute);
      const rangeMax = parseMaxDoseFromRange(drug.range, drug.unit);
      if (rangeMax && currentDoseForRangeCheck > rangeMax) {
        isCustomDoseHigh = true;
      }

      let isContraindicated = false;
      let contraindicationText = '';

      if (drug.ageMin && patient.age < drug.ageMin) {
        isContraindicated = true;
        contraindicationText = `Contraindicated for age < ${drug.ageMin} years.`;
      }
      if (drug.ageMinMonths && (patient.age * 12) < drug.ageMinMonths) {
        isContraindicated = true;
        contraindicationText = `Contraindicated for age < ${drug.ageMinMonths} months.`;
      }
      if (drug.name.includes('Calcium Gluconate') && patient.age < 0.077) {
        isContraindicated = true;
        contraindicationText = drug.caution;
      }

      let cautionActive = drug.caution || isCustomDoseHigh || isContraindicated;
      let cautionIconHtml = '';
      let cautionPopupHtml = '';

      if (cautionActive) {
        cautionIconHtml = `<span class="caution-icon" id="caution-icon-${originalIndex}" onclick="event.stopPropagation(); toggleCautionPopup(${originalIndex})">i</span>`;

        let popupMessage = '';
        if (isContraindicated) {
          popupMessage = `<strong>CONTRAINDICATION:</strong> ${contraindicationText} ${drug.caution ? ` <br><br><strong>Also:</strong> ${drug.caution.replace(/<strong>CONTRAINDICATION:<\/strong>\s*/i, '')}` : ''}`;
        } else if (isCustomDoseHigh) {
          popupMessage = `<strong>CAUTION:</strong> Custom dose (${currentDoseForRangeCheck} ${drug.unit}) exceeds recommended range (${drug.range}). ${drug.caution ? ` <br><br><strong>Also:</strong> ${drug.caution}` : ''}`;
        } else {
          popupMessage = `<strong>CAUTION:</strong> ${drug.caution}`;
        }
        cautionPopupHtml = `<div id="caution-popup-${originalIndex}" class="caution-popup">${popupMessage}</div>`;
      }

      const haloClass = (isContraindicated || isCustomDoseHigh) ? 'dose-limit-exceeded' : '';
      const hasCustom = hasCustomValues(drug);
      const customIndicator = hasCustom ? ' has-custom' : '';

      let routeSelectorHTML = '';
      if (drug.routes && drug.routes.length > 1) {
        routeSelectorHTML = '<div class="route-selector">' + drug.routes.map(route => {
          const checked = drug.currentRoute === route ? 'checked' : '';
          const routeName = (route === 'IV' ? 'Intravenous (IV)' : (route === 'IM' ? 'Intramuscular (IM)' : 'Oral'));
          return `<input type="radio" id="route-${originalIndex}-${route}" name="route-${originalIndex}" value="${route}" ${checked} onclick="event.stopPropagation(); selectRoute(${originalIndex}, '${route}')"><label for="route-${originalIndex}-${route}">${routeName}</label>`;
        }).join('') + '</div>';
      }

      const isEditing = activeEditIndex === originalIndex;
      const isModified = hasCustomValues(drug);

      const editInputsHtml = `
      <div class="edit-inputs ${isEditing ? 'active' : ''}" id="edit-inputs-${originalIndex}">
        <div class="edit-inputs-wrapper">
            <div class="edit-inputs-content">
                <div class="edit-input-grid">
                  <div class="edit-input-field">
                    <label for="dose-${originalIndex}">Dose (${drug.unit})</label>
                    <input type="number" id="dose-${originalIndex}" value="${dosePerKg}" step="0.01" min="0">
                  </div>
                  ${isInjectable ? `<div class="edit-input-field">
                                      <label for="conc-${originalIndex}">Concentration (${drug.concentrationUnit})</label>
                                      <input type="number" id="conc-${originalIndex}" value="${concentration}" step="0.01" min="0">
                                   </div>` : ''}
                </div>
                <div class="edit-actions">
                  <button class="edit-btn" onclick="updateDrug(${originalIndex})">Update</button>
                  ${isModified ? `<button class="edit-btn reset-btn" onclick="resetDrugToDefault(${originalIndex})">Reset</button>` : ''}
                </div>
            </div>
        </div>
      </div>`;

      const isDrugExpanded = Boolean(allExpanded || drug.isExpanded);
      const isExpandedClass = isDrugExpanded ? 'expanded' : '';

      // Logic for Delete Button on Custom Drugs
      let deleteActionHtml = '';
      if (drug.isCustomAdded) {
        deleteActionHtml = `<span class="favorite-toggle-btn" style="color: var(--reversal); margin-right: 5px;" onclick="event.stopPropagation(); deleteCustomDrug('${drug.id}')"><i class="fas fa-trash"></i></span>`;
      }

      html += `<div class="drug-card ${drug.category} ${isExpandedClass} ${haloClass}" id="drug-card-${originalIndex}">

        ${cautionPopupHtml}
        <div class="drug-header" role="button" tabindex="0" aria-expanded="${isDrugExpanded}" onclick="toggleDrugCard(${originalIndex})">
          <div class="drug-name${customIndicator}">
            ${deleteActionHtml}
            <span class="favorite-toggle-btn ${drug.isFavorite ? 'favorited' : ''}" id="fav-btn-${originalIndex}" onclick="event.stopPropagation(); toggleFavorite(${originalIndex})">
                <i class="fas fa-star"></i>
            </span>
            <span class="toggle-icon"><i class="fas fa-chevron-right"></i></span>${drug.name}
          </div>

          <div class="drug-header-right-group">
            <div class="drug-dose-preview" ${resultColorStyle}>
                ${doseDisplay}
            </div>
            <div class="drug-category ${drug.category}">${drug.categoryLabel}</div>
            ${cautionIconHtml}
          </div>
        </div>
        <div class="drug-details" id="drug-details-${originalIndex}">
          <div class="details-wrapper">
              ${bicarbInputHtml}
              ${bicarbInfoBox}
              ${ketorolacInfoBox}${descriptionBox}${notesBox}${routeSelectorHTML}
              
              <div class="calculation">
                <div class="dose-info" style="margin-top: 0; padding-bottom: 4px; border-bottom: 1px dotted var(--border-color); margin-bottom: 5px;">Recommended: ${drug.range}</div>
                ${calculationHtml} 
              </div>
              
              ${(drug.specialHandling === 'bicarbonate' && baseDeficit > 0) ? '' : `
                <button class="edit-btn" onclick="toggleEdit(${originalIndex})">${isEditing ? 'Close Edit' : 'Edit Dose/Concentration'}</button>
                ${editInputsHtml}
              `}
          </div>
        </div>
      </div>`;

    });

    drugResultsDiv.innerHTML = html;
    filterDrugs();

    document.getElementById('toggleAllBtn').textContent = allExpanded ? 'Collapse All' : 'Expand All / Collapse All';
  }, 0);
}

/**
 * Checks if a custom infusion differs from its default.
 */
function isInfusionModified(infusion) {
  return infusion.currentDose !== infusion.defaultDose ||
    infusion.currentDilutionAmount !== infusion.defaultDilutionAmount ||
    infusion.currentDilutionUnit !== infusion.defaultDilutionUnit ||
    infusion.currentDilutionVol !== infusion.defaultDilutionVol;
}
/**
 * Resets a single infusion's custom values to default.
 */
function resetInfusion(index) {
  const infusion = infusionDrugs[index];
  if (!infusion) return;

  infusion.currentDose = infusion.defaultDose;
  infusion.currentDilutionAmount = infusion.defaultDilutionAmount;
  infusion.currentDilutionUnit = infusion.defaultDilutionUnit;
  infusion.currentDilutionVol = infusion.defaultDilutionVol;

  calculateInfusions();
}

window.toggleVasoUnit = function (index) {
  const infusion = infusionDrugs[index];
  if (!infusion) return;

  if (infusion.name.includes('Vasopressin')) {
    if (infusion.infusionDoseRange.unit === 'units/kg/hr') {
      infusion.infusionDoseRange.unit = 'units/kg/min';
      infusion.infusionDoseRange.min = 0.0002; infusion.infusionDoseRange.max = 0.008; infusion.currentDose = 0.0002;
    } else {
      infusion.infusionDoseRange.unit = 'units/kg/hr';
      infusion.infusionDoseRange.min = 0.01; infusion.infusionDoseRange.max = 0.48; infusion.currentDose = 0.01;
    }
  } else if (infusion.name.includes('Propofol')) {
    if (infusion.infusionDoseRange.unit === 'mcg/kg/min') {
      infusion.infusionDoseRange.unit = 'mg/kg/hr';
      infusion.infusionDoseRange.min = 6; infusion.infusionDoseRange.max = 12; infusion.currentDose = 9;
    } else {
      infusion.infusionDoseRange.unit = 'mcg/kg/min';
      infusion.infusionDoseRange.min = 100; infusion.infusionDoseRange.max = 300; infusion.currentDose = 150;
    }
  }
  calculateInfusions();
};
/**
 * Updates an infusion's custom values based on input fields.
 */
function updateInfusion(index) {
  const infusion = infusionDrugs[index];
  if (!infusion) return;

  requestAnimationFrame(() => {
    const doseInput = document.getElementById(`infusion-dose-${index}`);
    const amountInput = document.getElementById(`infusion-dilution-amount-${index}`);
    const unitInput = document.getElementById(`infusion-dilution-unit-${index}`);
    const volInput = document.getElementById(`infusion-dilution-vol-${index}`);

    if (doseInput) {
      const dose = parseFloat(doseInput.value);
      if (!isNaN(dose) && dose >= 0) infusion.currentDose = dose;
    }
    if (amountInput) {
      const amount = parseFloat(amountInput.value);
      if (!isNaN(amount) && amount > 0) infusion.currentDilutionAmount = amount;
    }
    if (unitInput) {
      infusion.currentDilutionUnit = unitInput.value;
    }
    if (volInput) {
      const vol = parseFloat(volInput.value);
      if (!isNaN(vol) && vol > 0) infusion.currentDilutionVol = vol;
    }

    calculateInfusions();
  });
}

function calculateInfusions() {
  const patient = getPatientData();
  const infusionResultsDiv = document.getElementById('infusion-results');

  if (!patient.weight) {
    infusionResultsDiv.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center;">Enter patient weight to calculate infusion rates</p>';
    document.getElementById('toggleAllInfusionsBtn').style.display = 'none';
    return;
  }
  document.getElementById('toggleAllInfusionsBtn').style.display = 'block';

  let html = '';

  infusionDrugs.forEach((infusion, index) => {
    const weight = patient.weight;
    const { concentrationInMcgOrUnits, rate } = calculateInfusionPumpRate({
      weight,
      dose: infusion.currentDose,
      doseUnit: infusion.infusionDoseRange.unit,
      dilutionAmount: infusion.currentDilutionAmount,
      dilutionUnit: infusion.currentDilutionUnit,
      dilutionVol: infusion.currentDilutionVol
    });

    const concUnit = (infusion.currentDilutionUnit === 'units') ? 'units/mL' : 'mcg/mL';
    const concDisplay = `${concentrationInMcgOrUnits.toFixed(2)} ${concUnit}`;

    const isModified = isInfusionModified(infusion);
    let isCautionNeeded = infusion.caution ? true : false;
    let cautionIconHtml = isCautionNeeded ? `<span class="caution-icon" id="infusion-caution-icon-${index}" onclick="event.stopPropagation(); toggleInfusionCautionPopup(${index})">i</span>` : '';
    let cautionPopupHtml = isCautionNeeded ? `<div id="infusion-caution-popup-${index}" class="caution-popup"><strong>CAUTION:</strong> ${infusion.caution}</div>` : '';

    let loadingDoseHtml = '';
    if (infusion.loadingDose && infusion.loadingDose.dose > 0) {
      if (infusion.specialHandling === 'dexmed' && weight > 0) {
        const currentBolusDose = infusion.loadingDose.dose;
        const bTime = infusion.bolusTime || 10;
        const bolusDoseTotal = currentBolusDose * weight;
        const bolusVol = bolusDoseTotal / concentrationInMcgOrUnits;
        const bolusPumpRate = bolusVol * (60 / bTime);

        loadingDoseHtml = `
          <div class="infusion-detail-row"><div class="infusion-label">Standard Bolus Range:</div><div class="infusion-value">0.5 - 1 mcg/kg</div></div>
          <div class="edit-input-grid" style="margin: 10px 0; display: flex; gap: 8px;">
            <div class="edit-input-field" style="flex: 1;">
              <label style="font-size:0.75em;">Bolus Dose (mcg/kg)</label>
              <input type="number" value="${currentBolusDose}" step="0.1" onchange="infusionDrugs[${index}].loadingDose.dose = parseFloat(this.value) || 0.5; calculateInfusions();" style="width:100%; padding:4px;">
            </div>
            <div class="edit-input-field" style="flex: 1;">
              <label style="font-size:0.75em;">Bolus Time (mins)</label>
              <input type="number" value="${bTime}" onchange="infusionDrugs[${index}].bolusTime = parseFloat(this.value) || 10; calculateInfusions();" style="width:100%; padding:4px;">
            </div>
          </div>
          <div class="info-box ketorolac-specific" style="border-left-color: var(--infusion); margin-top:5px;">
            <strong>Bolus Calculation:</strong><br>
            Give <b>${bolusDoseTotal.toFixed(1)} mcg (${bolusVol.toFixed(1)} mL)</b> over ${bTime} mins.<br>
            Run infusion pump at <b>${bolusPumpRate.toFixed(1)} mL/hr</b> for ${bTime} minutes.
          </div>`;
      } else {
        loadingDoseHtml = `<div class="infusion-detail-row"><div class="infusion-label">Loading Dose:</div><div class="infusion-value">${infusion.loadingDose.dose} ${infusion.loadingDose.unit}</div></div><div class="infusion-note">${infusion.loadingDose.note}</div>`;
      }
    }

    let vasoToggleHtml = '';
    if (infusion.name.includes('Vasopressin')) {
      const isMin = infusion.infusionDoseRange.unit.includes('min');
      vasoToggleHtml = `<div style="text-align:center; margin-bottom: 5px;"><button class="saved-item-btn" style="width:100%;" onclick="event.stopPropagation(); toggleVasoUnit(${index})"><i class="fas fa-exchange-alt"></i> Use ${isMin ? 'units/kg/hr' : 'units/kg/min'}</button></div>`;
    } else if (infusion.name.includes('Propofol')) {
      const isMcg = infusion.infusionDoseRange.unit.includes('mcg');
      vasoToggleHtml = `<div style="text-align:center; margin-bottom: 5px;"><button class="saved-item-btn" style="width:100%;" onclick="event.stopPropagation(); toggleVasoUnit(${index})"><i class="fas fa-exchange-alt"></i> Switch to ${isMcg ? 'mg/kg/hr' : 'mcg/kg/min'}</button></div>`;
    }

    const isInfusionExpanded = Boolean(allInfusionsExpanded || infusion.isExpanded);
    const isExpandedClass = isInfusionExpanded ? 'expanded' : '';

    let unitOptions = `
      <option value="mcg" ${infusion.currentDilutionUnit === 'mcg' ? 'selected' : ''}>mcg</option>
      <option value="mg" ${infusion.currentDilutionUnit === 'mg' ? 'selected' : ''}>mg</option>
    `;
    if (infusion.defaultDilutionUnit === 'units') {
      unitOptions = `<option value="units" ${infusion.currentDilutionUnit === 'units' ? 'selected' : ''}>units</option>`;
    }

    html += `<div class="drug-card infusion ${isExpandedClass}" id="infusion-card-${index}">
        ${cautionPopupHtml}
        <div class="drug-header" role="button" tabindex="0" aria-expanded="${isInfusionExpanded}" onclick="toggleInfusionCard(${index})">
          <div class="drug-name"><span class="toggle-icon"><i class="fas fa-chevron-right"></i></span>${infusion.name}</div>
          <div class="drug-header-right-group">
              <div class="drug-dose-preview" style="color: var(--infusion);">${rate.toFixed(2)} mL/hr</div>
              <div class="drug-category infusion">${infusion.categoryLabel}</div>
              ${cautionIconHtml}
          </div>
        </div>
        <div class="infusion-details" id="infusion-details-${index}">
          <div class="details-wrapper">
            <div class="infusion-detail-row">
              <div class="infusion-label">Dose Range:</div>
              <div class="infusion-value">${infusion.infusionDoseRange.min}-${infusion.infusionDoseRange.max} ${infusion.infusionDoseRange.unit}</div>
            </div>
            ${vasoToggleHtml}
            ${loadingDoseHtml}

            <div class="infusion-edit-pane">
              <div class="edit-input-field">
                <label for="infusion-dose-${index}">Dose (${infusion.infusionDoseRange.unit})</label>
                <input type="number" id="infusion-dose-${index}" value="${infusion.currentDose}" step="${infusion.name.includes('Vasopressin') && infusion.infusionDoseRange.unit.includes('min') ? '0.0001' : (infusion.name.includes('Propofol') && infusion.infusionDoseRange.unit.includes('mcg') ? '5' : '0.01')}" min="0">
              </div>
              <div class="infusion-dilution-input">
                <label>Dilution</label>
                <div class="input-wrapper">
                  <input type="number" id="infusion-dilution-amount-${index}" value="${infusion.currentDilutionAmount}">
                </div>
                <select id="infusion-dilution-unit-${index}">
                  ${unitOptions}
                </select>
                <span class="separator">in</span>
                <div class="input-wrapper">
                  <input type="number" id="infusion-dilution-vol-${index}" value="${infusion.currentDilutionVol}">
                </div>
                <span class="separator">mL</span>
              </div>
              <div class="edit-actions">
                <button class="edit-btn" onclick="updateInfusion(${index})">Update</button>
                ${isModified ? `<button class="edit-btn reset-btn" onclick="resetInfusion(${index})">Reset</button>` : ''}
              </div>
            </div>

            <div class="calculation">
              <div class="calculation-result" style="color: var(--infusion);">${rate.toFixed(2)} mL/hr</div>
              <div class="volume-result">For ${weight.toFixed(1)} kg @ ${Number(infusion.currentDose.toFixed(4))} ${infusion.infusionDoseRange.unit}</div>
              <div class="dose-info">Dilution: ${infusion.currentDilutionAmount} ${infusion.currentDilutionUnit} in ${infusion.currentDilutionVol} mL (${concDisplay})</div>
            </div>
            ${infusion.notes ? `<div class="infusion-note" style="font-style: normal; border-top: 1px dashed var(--border-color); padding-top: 8px;">${infusion.notes}</div>` : ''}
          </div>
        </div>
      </div>`;
  });

  infusionResultsDiv.innerHTML = html;
  document.getElementById('toggleAllInfusionsBtn').textContent = allInfusionsExpanded ? 'Collapse All' : 'Expand All / Collapse All';
}

function toggleDrugCard(index) {
  const drug = drugs[index];
  if (!drug) return;

  drug.isExpanded = !drug.isExpanded;

  if (!drug.isExpanded && activeEditIndex === index) {
    activeEditIndex = null;
    calculateDrugs();
  } else {
    requestAnimationFrame(() => {
      const card = document.getElementById(`drug-card-${index}`);
      if (card) {
        card.classList.toggle('expanded', drug.isExpanded);
        const header = card.querySelector('.drug-header');
        if (header) header.setAttribute('aria-expanded', String(drug.isExpanded));
      }
    });
  }
}
function toggleInfusionCard(index) {
  requestAnimationFrame(() => {
    const card = document.getElementById(`infusion-card-${index}`);
    if (card) {
      card.classList.toggle('expanded');
      const expanded = card.classList.contains('expanded');
      infusionDrugs[index].isExpanded = expanded;
      const header = card.querySelector('.drug-header');
      if (header) header.setAttribute('aria-expanded', String(expanded));
    }
  });
}

function toggleAntibioticCard(index) {
  const card = document.getElementById(`antibiotic-card-${index}`);
  if (!card) return;
  requestAnimationFrame(() => {
    card.classList.toggle('expanded');
    const expanded = card.classList.contains('expanded');
    antibioticExpanded[index] = expanded;
    const header = card.querySelector('.drug-header');
    if (header) header.setAttribute('aria-expanded', String(expanded));
  });
}

function toggleAllDrugs() {
  allExpanded = !allExpanded;
  drugs.forEach(drug => { drug.isExpanded = allExpanded; });

  requestAnimationFrame(() => {
    drugs.forEach((_, index) => {
      const card = document.getElementById(`drug-card-${index}`);
      if (card) {
        card.classList.toggle('expanded', allExpanded);
        const header = card.querySelector('.drug-header');
        if (header) header.setAttribute('aria-expanded', String(allExpanded));
      }
    });
    setTimeout(() => { document.getElementById('toggleAllBtn').textContent = allExpanded ? 'Collapse All' : 'Expand All / Collapse All'; }, 300);
  });
}

function toggleAllInfusions() {
  allInfusionsExpanded = !allInfusionsExpanded;
  requestAnimationFrame(() => {
    infusionDrugs.forEach((infusion, index) => {
      infusion.isExpanded = allInfusionsExpanded;
      const card = document.getElementById(`infusion-card-${index}`);
      if (card) { card.classList.toggle('expanded', allInfusionsExpanded); }
    });
    calculateInfusions();
    setTimeout(() => { document.getElementById('toggleAllInfusionsBtn').textContent = allInfusionsExpanded ? 'Collapse All' : 'Expand All / Collapse All'; }, 300);
  });
}

function toggleAllAntibiotics() {
  allAntibioticsExpanded = !allAntibioticsExpanded;
  requestAnimationFrame(() => {
    antibioticExpanded.fill(allAntibioticsExpanded);
    calculateAntibiotics();
    setTimeout(() => { document.getElementById('toggleAllAntibioticsBtn').textContent = allAntibioticsExpanded ? 'Collapse All' : 'Expand All / Collapse All'; }, 300);
  });
}

function toggleEdit(index) {
  const drug = drugs[index];
  if (!drug) return;

  if (activeEditIndex === index) {
    activeEditIndex = null;
  } else {
    activeEditIndex = index;
    drug.isExpanded = true;
  }

  calculateDrugs();
}

/**
 * Resets a single drug's custom values to default (null).
 */
function resetDrugToDefault(index) {
  const drug = drugs[index];
  if (drug) {
    drug.customDoseIV = null;
    drug.customDoseIM = null;
    drug.customDoseOral = null;
    drug.customConcentration = null;
    drug.isCustomDoseHigh = false;

    saveLastUsedDrugValues();
    calculateDrugs();
    checkForCustomDrugValues();
  }
}

/**
 * Updates a drug's custom values based on input fields.
 */
function updateDrug(index) {
  const drug = drugs[index];
  const initialDrug = initialDrugs.find(d => d.name === drug.name);
  if (!initialDrug) return;

  const newDoseInput = document.getElementById(`dose-${index}`);
  const newDose = parseFloat(newDoseInput.value);

  const isInjectable = drug.currentRoute === 'IV' || drug.currentRoute === 'IM';
  let newConc = null;
  let newConcInput = null;

  if (isInjectable) {
    newConcInput = document.getElementById(`conc-${index}`);
    if (newConcInput) {
      newConc = parseFloat(newConcInput.value);
    }
  }

  if (!isNaN(newDose) && newDose > 0) {
    switch (drug.currentRoute) {
      case 'IV':
        const defaultIVDose = (drug.name === 'Ketorolac') ? calculateKetorolacDoseAndInfo(getPatientData(), drug).dosePerKg : initialDrug.defaultDose;
        drug.customDoseIV = (newDose !== defaultIVDose) ? newDose : null;
        break;
      case 'IM':
        const defaultIMDose = (drug.name === 'Ketorolac') ? calculateKetorolacDoseAndInfo(getPatientData(), drug).dosePerKg : (initialDrug.imDose !== undefined ? initialDrug.imDose : initialDrug.defaultDose);
        drug.customDoseIM = (newDose !== defaultIMDose) ? newDose : null;
        break;
      case 'Oral':
        const defaultOralDose = (drug.name === 'Ketorolac') ? calculateKetorolacDoseAndInfo(getPatientData(), drug).dosePerKg : (initialDrug.oralDose !== undefined ? initialDrug.oralDose : initialDrug.defaultDose);
        drug.customDoseOral = (newDose !== defaultOralDose) ? newDose : null;
        break;
    }
  }

  if (newConc !== null && !isNaN(newConc) && newConc > 0) {
    const defaultConc = initialDrug.concentration;
    drug.customConcentration = (newConc !== defaultConc) ? newConc : null;
  } else if (newConcInput && newConcInput.value === '') {
    drug.customConcentration = null;
  }

  drug.isCustomDoseHigh = false;
  const currentDose = getDoseByRoute(drug, drug.currentRoute);
  const rangeMax = parseMaxDoseFromRange(drug.range, drug.unit);
  if (rangeMax && currentDose > rangeMax) {
    drug.isCustomDoseHigh = true;
  }

  saveLastUsedDrugValues();
  calculateDrugs();
  checkForCustomDrugValues();
}


function toggleCautionPopup(index) {
  const popup = document.getElementById(`caution-popup-${index}`);
  if (popup) { popup.style.display = popup.style.display === 'block' ? 'none' : 'block'; }
}

function toggleInfusionCautionPopup(index) {
  const popup = document.getElementById(`infusion-caution-popup-${index}`);
  if (popup) { popup.style.display = popup.style.display === 'block' ? 'none' : 'block'; }
}
function toggleAntibioticCautionPopup(index) {
  const popup = document.getElementById(`antibiotic-caution-popup-${index}`);
  if (popup) { popup.style.display = popup.style.display === 'block' ? 'none' : 'block'; }
}

document.addEventListener('click', function (e) {
  if (!e.target.classList.contains('caution-icon')) {
    document.querySelectorAll('.caution-popup').forEach(popup => { popup.style.display = 'none'; });
  }
});

const bmi_percentiles_boys = [
  { minAge: 24, label: "2 Yrs", p5: 14.8, p85: 18.0, p95: 18.9 }, // 24-35 mos
  { minAge: 36, label: "3 Yrs", p5: 14.5, p85: 17.8, p95: 18.6 }, // 36-47 mos
  { minAge: 48, label: "4-5 Yrs", p5: 14.1, p85: 17.8, p95: 19.1 }, // 48-71 mos
  { minAge: 72, label: "6-7 Yrs", p5: 14.0, p85: 18.4, p95: 20.2 }, // 72-95 mos
  { minAge: 96, label: "8-9 Yrs", p5: 14.4, p85: 19.6, p95: 21.9 }, // 96-119 mos
  { minAge: 120, label: "10-11 Yrs", p5: 15.0, p85: 21.1, p95: 23.9 }, // 120-143 mos
  { minAge: 144, label: "12-13 Yrs", p5: 15.8, p85: 22.8, p95: 25.9 }, // 144-167 mos
  { minAge: 168, label: "14-15 Yrs", p5: 16.8, p85: 24.5, p95: 27.6 }, // 168-191 mos
  { minAge: 192, label: "16-20 Yrs", p5: 17.8, p85: 25.9, p95: 30.6 }  // 192-240 mos
];

const bmi_percentiles_girls = [
  { minAge: 24, label: "2 Yrs", p5: 14.4, p85: 17.8, p95: 18.7 }, // 24-35 mos
  { minAge: 36, label: "3 Yrs", p5: 14.0, p85: 17.5, p95: 18.4 }, // 36-47 mos
  { minAge: 48, label: "4-5 Yrs", p5: 13.8, p85: 17.6, p95: 19.0 }, // 48-71 mos
  { minAge: 72, label: "6-7 Yrs", p5: 13.8, p85: 18.3, p95: 20.2 }, // 72-95 mos
  { minAge: 96, label: "8-9 Yrs", p5: 14.2, p85: 19.6, p95: 22.1 }, // 96-119 mos
  { minAge: 120, label: "10-11 Yrs", p5: 14.8, p85: 21.2, p95: 24.3 }, // 120-143 mos
  { minAge: 144, label: "12-13 Yrs", p5: 15.7, p85: 23.1, p95: 26.5 }, // 144-167 mos
  { minAge: 168, label: "14-15 Yrs", p5: 16.5, p85: 24.6, p95: 28.3 }, // 168-191 mos
  { minAge: 192, label: "16-20 Yrs", p5: 17.3, p85: 25.7, p95: 30.8 }  // 192-240 mos
];

function calculateBMIForAge(patient, bmi) {
  if (patient.totalAgeInMonths < 24 || patient.totalAgeInMonths > 240) {
    return { percentile: 'N/A', status: 'Age out of range (2-20y)' };
  }

  const dataSet = patient.sex === 'male' ? bmi_percentiles_boys : bmi_percentiles_girls;

  const ageGroupData = dataSet.slice().reverse().find(d => patient.totalAgeInMonths >= d.minAge);

  if (!ageGroupData) {
    return { percentile: 'N/A', status: 'Data not found' };
  }

  if (bmi < ageGroupData.p5) {
    return { percentile: '< 5th', status: 'Underweight' };
  } else if (bmi >= ageGroupData.p95) {
    return { percentile: '≥ 95th', status: 'Obese' };
  } else if (bmi >= ageGroupData.p85) {
    return { percentile: '85th-94th', status: 'Overweight' };
  } else {
    return { percentile: '5th-84th', status: 'Healthy Weight' };
  }
}

function calculateAll() {
  const patient = getPatientData();

  // Auto-reset LA Calculator if weight changes
  if (patient.weight !== lastProcessedWeight) {
    if (typeof laDosesGiven !== 'undefined' && laDosesGiven.length > 0) {
      resetLACalculator();
    }
    lastProcessedWeight = patient.weight;
  }

  // Auto-reset LA Calculator if weight is cleared/reset to 0
  if (patient.weight === 0 && typeof laDosesGiven !== 'undefined' && laDosesGiven.length > 0) {
    resetLACalculator();
  }

  const weightInput = document.getElementById('weight');
  const weightBmiStatus = document.getElementById('weight-bmi-status');
  const obesityWarning = document.getElementById('obesity-warning-box');
  const defaultPlaceholderKg = 'Enter weight in kg';
  const defaultPlaceholderLbs = 'Enter weight in lbs';

  const safetyHeader = document.getElementById('patient-safety-header');
  const safetyAge = document.getElementById('safety-header-age');
  const safetyWeight = document.getElementById('safety-header-weight');
  const safetyBmi = document.getElementById('safety-header-bmi');
  const safetyBmiPercentile = document.getElementById('safety-header-bmi-percentile');
  const safetyBsa = document.getElementById('safety-header-bsa');

  if (patient.weight > 0 || (patient.ageYears > 0 || patient.ageMonths > 0) || patient.height > 0) {
    safetyHeader.style.display = 'flex';
    safetyAge.textContent = `AGE: ${patient.ageYears} Y, ${patient.ageMonths} M`;

    let displayWeight = patient.weight;
    let displayUnit = 'kg';
    if (currentWeightUnit === 'lbs') {
      displayWeight = patient.weight * KG_TO_LBS;
      displayUnit = 'lbs';
    }
    safetyWeight.textContent = `WEIGHT: ${displayWeight.toFixed(1)} ${displayUnit}`;

    let bmi = 0;
    if (patient.weight > 0 && patient.height > 0) {
      const heightInM = patient.height / 100;
      bmi = patient.weight / (heightInM * heightInM);
    }

    if (bmi > 0) {
      safetyBmi.textContent = `BMI: ${bmi.toFixed(1)}`;
      safetyBmi.style.display = 'inline-block';
    } else {
      safetyBmi.style.display = 'none';
    }

    if (bmi > 0 && patient.totalAgeInMonths >= 24) {
      const bmiData = calculateBMIForAge(patient, bmi);
      safetyBmiPercentile.style.display = 'none';

      if (bmiData.status === 'Underweight') {
        safetyBmiPercentile.style.background = 'var(--induction)';
        safetyBmiPercentile.style.color = '#fff';
      } else if (bmiData.status === 'Overweight' || bmiData.status === 'Obese') {
        safetyBmiPercentile.style.background = 'var(--reversal)';
        safetyBmiPercentile.style.color = '#fff';
      } else {
        safetyBmiPercentile.style.background = 'var(--primary-accent-light)';
        safetyBmiPercentile.style.color = 'var(--primary-accent-dark)';
      }

      weightBmiStatus.textContent = `${bmiData.status} *`;
      weightBmiStatus.style.display = 'inline-block';

      if (bmiData.status === 'Overweight' || bmiData.status === 'Obese') {
        weightBmiStatus.style.color = 'var(--reversal)';
        if (obesityWarning) obesityWarning.style.display = 'block';
      } else if (bmiData.status === 'Underweight') {
        weightBmiStatus.style.color = 'var(--induction)';
        if (obesityWarning) obesityWarning.style.display = 'none';
      } else {
        weightBmiStatus.style.color = 'var(--primary-accent-dark)';
        if (obesityWarning) obesityWarning.style.display = 'none';
      }

      weightInput.placeholder = (currentWeightUnit === 'lbs') ? defaultPlaceholderLbs : defaultPlaceholderKg;

    } else {
      safetyBmiPercentile.style.display = 'none';
      weightInput.placeholder = (currentWeightUnit === 'lbs') ? defaultPlaceholderLbs : defaultPlaceholderKg;
      if (weightBmiStatus) weightBmiStatus.style.display = 'none';
      if (obesityWarning) obesityWarning.style.display = 'none';
    }

    let bsa = 0;
    if (patient.weight > 0 && patient.height > 0) {
      bsa = Math.sqrt((patient.height * patient.weight) / 3600);
    }

    if (bsa > 0) {
      safetyBsa.textContent = `BSA: ${bsa.toFixed(2)} m²`;
      safetyBsa.style.display = 'inline-block';
    } else {
      safetyBsa.style.display = 'none';
    }

  } else {
    safetyHeader.style.display = 'none';
    if (weightBmiStatus) weightBmiStatus.style.display = 'none';
  }

  calculateEquipment();
  calculateFluids();
  calculateDrugs();
  calculateLocalAnesthetics(); // Calculates the static table
  calculateLAToxicity();       // Calculates the dynamic progress bar
  calculateInfusions();
  calculateAntibiotics();
  calculateNormalValues();
}



function resetAllDrugsToDefault() {
  drugs.forEach(drug => {
    drug.customDoseIV = null;
    drug.customDoseIM = null;
    drug.customDoseOral = null;
    drug.customConcentration = null;
    drug.isCustomDoseHigh = false;
    drug.currentRoute = drug.defaultRoute;
  });
  localStorage.removeItem('pediatricAnesthesiaLastUsedDrugValues');
  calculateDrugs();
  document.getElementById('custom-drugs-indicator').style.display = 'none';
}

function savePatientProfile() {
  const profileName = document.getElementById('patient-profile-name').value.trim();
  if (!profileName) { console.error('Please enter a profile name'); return; }

  let weightToSave = parseFloat(document.getElementById('weight').value) || 0;
  if (currentWeightUnit === 'lbs' && weightToSave > 0) {
    weightToSave = (weightToSave / KG_TO_LBS).toFixed(2);
  }

  const currentPatientData = getPatientData();
  const heightToSave = currentPatientData.height > 0 ? currentPatientData.height.toFixed(1) : '';

  const patientData = { name: profileName, ageYears: document.getElementById('age-years').value, ageMonths: document.getElementById('age-months').value, weight: weightToSave, height: heightToSave, currentHb: document.getElementById('currentHb').value, targetHb: document.getElementById('targetHb').value, npoHours: document.getElementById('npo-hours') ? document.getElementById('npo-hours').value : '', timestamp: new Date().toISOString() };
  let savedProfiles = JSON.parse(localStorage.getItem('pediatricAnesthesiaPatientProfiles') || '[]');
  const existingIndex = savedProfiles.findIndex(p => p.name === profileName);

  if (existingIndex !== -1) {
    console.log(`Profile "${profileName}" already exists. Overwriting.`);
    savedProfiles[existingIndex] = patientData;
  } else { savedProfiles.push(patientData); }

  localStorage.setItem('pediatricAnesthesiaPatientProfiles', JSON.stringify(savedProfiles));
  document.getElementById('patient-profile-name').value = '';
  loadPatientProfiles();
}

function loadPatientProfiles() {
  const savedProfiles = JSON.parse(localStorage.getItem('pediatricAnesthesiaPatientProfiles') || '[]');
  const container = document.getElementById('patient-profiles-list');

  if (savedProfiles.length === 0) { container.innerHTML = '<div class="no-saved-items">No saved patient profiles</div>'; return; }

  savedProfiles.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  container.innerHTML = savedProfiles.map(profile => {
    let heightDetail = profile.height ? ` | ${profile.height} cm` : '';
    return `
    <div class="saved-item">
      <div>
        <div class="saved-item-name">${profile.name}</div>
        <div class="saved-item-details">
          ${profile.ageYears || 0}Y ${profile.ageMonths || 0}M | ${profile.weight || 0} kg${heightDetail} |
          Hb: ${profile.currentHb || 'N/A'} → ${profile.targetHb || 'N/A'}
        </div>
      </div>
      <div class="saved-item-actions">
        <button class="saved-item-btn" onclick="applyPatientProfile('${profile.name}')" title="Apply"><i class="fas fa-play"></i></button>
        <button class="saved-item-btn delete" onclick="deletePatientProfile('${profile.name}')" title="Delete"><i class="fas fa-trash"></i></button>
      </div>
    </div>
    `;
  }).join('');
}

function applyPatientProfile(profileName) {
  const profile = JSON.parse(localStorage.getItem('pediatricAnesthesiaPatientProfiles') || '[]').find(p => p.name === profileName);
  if (profile) {
    document.getElementById('age-years').value = profile.ageYears || '';
    document.getElementById('age-months').value = profile.ageMonths || '';

    let weightToDisplay = parseFloat(profile.weight) || 0;
    if (currentWeightUnit === 'lbs' && weightToDisplay > 0) {
      weightToDisplay = (weightToDisplay * KG_TO_LBS).toFixed(1);
    }
    document.getElementById('weight').value = weightToDisplay || '';

    document.getElementById('currentHb').value = profile.currentHb || '';
    document.getElementById('targetHb').value = profile.targetHb || '';
    syncNpoInput(profile.npoHours !== undefined ? profile.npoHours : '');

    const heightInCm = parseFloat(profile.height) || 0;
    if (heightInCm > 0) {
      if (currentHeightUnit === 'cm') {
        document.getElementById('height-cm').value = heightInCm.toFixed(1);
        document.getElementById('height-ft').value = '';
        document.getElementById('height-in').value = '';
      } else {
        const totalInches = heightInCm * CM_TO_IN;
        const feet = Math.floor(totalInches / 12);
        const inches = (totalInches % 12).toFixed(1);
        document.getElementById('height-cm').value = '';
        document.getElementById('height-ft').value = feet;
        document.getElementById('height-in').value = inches;
      }
    } else {
      document.getElementById('height-cm').value = '';
      document.getElementById('height-ft').value = '';
      document.getElementById('height-in').value = '';
    }

    calculateAll();
  }
}

function deletePatientProfile(profileName) {
  console.log(`Deleting profile "${profileName}".`);
  let savedProfiles = JSON.parse(localStorage.getItem('pediatricAnesthesiaPatientProfiles') || '[]');
  savedProfiles = savedProfiles.filter(p => p.name !== profileName);
  localStorage.setItem('pediatricAnesthesiaPatientProfiles', JSON.stringify(savedProfiles));
  loadPatientProfiles();
}

function clearAllPatientProfiles() {
  console.log('Deleting ALL saved patient profiles.');
  localStorage.removeItem('pediatricAnesthesiaPatientProfiles');
  loadPatientProfiles();
}

function saveDrugSet() {
  const setName = document.getElementById('drug-set-name').value.trim();
  if (!setName) { console.error('Please enter a drug set name'); return; }
  const modifiedCount = countModifiedDrugs();

  const drugSet = {
    name: setName,
    drugs: drugs.map(drug => ({
      name: drug.name,
      customDoseIV: drug.customDoseIV,
      customDoseIM: drug.customDoseIM,
      customDoseOral: drug.customDoseOral,
      customConcentration: drug.customConcentration,
      currentRoute: drug.currentRoute,
      isCustomDoseHigh: drug.isCustomDoseHigh
    })),
    modifiedCount,
    timestamp: new Date().toISOString()
  };

  let savedSets = JSON.parse(localStorage.getItem('pediatricAnesthesiaDrugSets') || '[]');
  const existingIndex = savedSets.findIndex(s => s.name === setName);

  if (existingIndex !== -1) {
    console.log(`Drug set "${setName}" already exists. Overwriting.`);
    savedSets[existingIndex] = drugSet;
  } else { savedSets.push(drugSet); }

  localStorage.setItem('pediatricAnesthesiaDrugSets', JSON.stringify(savedSets));
  document.getElementById('drug-set-name').value = '';
  loadDrugSets();
}

function loadDrugSets() {
  const savedSets = JSON.parse(localStorage.getItem('pediatricAnesthesiaDrugSets') || '[]');
  const container = document.getElementById('drug-sets-list');

  if (savedSets.length === 0) { container.innerHTML = '<div class="no-saved-items">No saved drug sets</div>'; return; }

  savedSets.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  container.innerHTML = savedSets.map(set => `
    <div class="saved-item">
      <div>
        <div class="saved-item-name">${set.name}</div>
        <div class="saved-item-details">
          ${set.modifiedCount || 0} drugs modified | ${new Date(set.timestamp).toLocaleDateString()}
        </div>
      </div>
      <div class="saved-item-actions">
        <button class="saved-item-btn" onclick="applyDrugSet('${set.name}')" title="Apply"><i class="fas fa-play"></i></button>
        <button class="saved-item-btn delete" onclick="deleteDrugSet('${set.name}')" title="Delete"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

function applyDrugSet(setName) {
  const set = JSON.parse(localStorage.getItem('pediatricAnesthesiaDrugSets') || '[]').find(s => s.name === setName);
  if (set) {
    set.drugs.forEach(savedDrug => {
      const drug = drugs.find(d => d.name === savedDrug.name);
      if (!drug) return;

      if (savedDrug.customDoseIV !== undefined) {
        drug.customDoseIV = savedDrug.customDoseIV;
        drug.customDoseIM = savedDrug.customDoseIM;
        drug.customDoseOral = savedDrug.customDoseOral;
        drug.customConcentration = savedDrug.customConcentration;
      } else {
        const initialDrug = initialDrugs.find(d => d.name === savedDrug.name);
        if (initialDrug) {
          drug.customDoseIV = (savedDrug.defaultDose !== initialDrug.defaultDose) ? savedDrug.defaultDose : null;
          drug.customConcentration = (savedDrug.concentration !== initialDrug.concentration) ? savedDrug.concentration : null;
          drug.customDoseIM = null;
          drug.customDoseOral = null;
        }
      }
      drug.currentRoute = savedDrug.currentRoute || drug.defaultRoute;
      drug.isCustomDoseHigh = savedDrug.isCustomDoseHigh;
    });

    saveLastUsedDrugValues();
    calculateDrugs();
    document.getElementById('custom-drugs-indicator').style.display = 'flex';
    document.getElementById('current-drug-set-name').textContent = setName;
    document.getElementById('modified-drugs-count').textContent = countModifiedDrugs();
  }
}

function deleteDrugSet(setName) {
  console.log(`Deleting drug set "${setName}".`);
  let savedSets = JSON.parse(localStorage.getItem('pediatricAnesthesiaDrugSets') || '[]');
  savedSets = savedSets.filter(s => s.name !== setName);
  localStorage.setItem('pediatricAnesthesiaDrugSets', JSON.stringify(savedSets));
  loadDrugSets();
}

function clearAllDrugSets() {
  console.log('Deleting ALL saved drug sets.');
  localStorage.removeItem('pediatricAnesthesiaDrugSets');
  loadDrugSets();
}

function saveLastUsedDrugValues() {
  const drugValues = drugs.map(drug => ({
    name: drug.name,
    customDoseIV: drug.customDoseIV,
    customDoseIM: drug.customDoseIM,
    customDoseOral: drug.customDoseOral,
    customConcentration: drug.customConcentration,
    currentRoute: drug.currentRoute,
    isCustomDoseHigh: drug.isCustomDoseHigh
  }));
  localStorage.setItem('pediatricAnesthesiaLastUsedDrugValues', JSON.stringify({ drugs: drugValues, timestamp: new Date().toISOString() }));
}

function loadLastUsedDrugValues() {
  const savedData = localStorage.getItem('pediatricAnesthesiaLastUsedDrugValues');
  if (savedData) {
    try {
      const data = JSON.parse(savedData);
      if (data.drugs && Array.isArray(data.drugs)) {
        data.drugs.forEach(savedDrug => {
          const drug = drugs.find(d => d.name === savedDrug.name);
          if (drug) {
            drug.customDoseIV = savedDrug.customDoseIV;
            drug.customDoseIM = savedDrug.customDoseIM;
            drug.customDoseOral = savedDrug.customDoseOral;
            drug.customConcentration = savedDrug.customConcentration;
            drug.currentRoute = savedDrug.currentRoute || drug.defaultRoute;
            drug.isCustomDoseHigh = savedDrug.isCustomDoseHigh;
          }
        });
        checkForCustomDrugValues();
      }
    } catch (e) {
      console.error('Error loading last used drug values:', e);
    }
  }
}


function checkForCustomDrugValues() {
  const modifiedCount = countModifiedDrugs();
  const indicator = document.getElementById('custom-drugs-indicator');

  if (modifiedCount > 0) {
    indicator.style.display = 'flex';
    document.getElementById('modified-drugs-count').textContent = modifiedCount;
    const savedSets = JSON.parse(localStorage.getItem('pediatricAnesthesiaDrugSets') || '[]');
    let currentSetName = 'Custom';
    const currentValues = JSON.stringify(drugs.map(d => d.customDoseIV + d.customDoseIM + d.customDoseOral + d.customConcentration));

    for (const set of savedSets) {
      const setValues = JSON.stringify(set.drugs.map(d => d.customDoseIV + d.customDoseIM + d.customDoseOral + d.customConcentration));
      if (currentValues === setValues) {
        currentSetName = set.name;
        break;
      }
    }
    document.getElementById('current-drug-set-name').textContent = currentSetName;

  } else {
    indicator.style.display = 'none';
  }
}

function toggleDisclaimer() {
  const content = document.getElementById('disclaimer-content');
  const arrow = document.getElementById('disclaimer-arrow');
  content.classList.toggle('expanded');
  arrow.classList.toggle('fa-chevron-down');
  arrow.classList.toggle('fa-chevron-up');
}

function updateWeightUnitUI() {
  const weightInput = document.getElementById('weight');
  const weightLabel = document.getElementById('weight-label');
  const unitToggleBtn = document.getElementById('unit-toggle');
  const unitOptionKg = unitToggleBtn.querySelector('.unit-option[data-unit="kg"]');
  const unitOptionLbs = unitToggleBtn.querySelector('.unit-option[data-unit="lbs"]');

  unitToggleBtn.classList.remove('lbs-active');
  unitOptionKg.classList.remove('active');
  unitOptionLbs.classList.remove('active');

  if (currentWeightUnit === 'lbs') {
    weightLabel.textContent = 'Weight (lbs)';
    weightInput.placeholder = 'Enter weight in lbs';
    unitToggleBtn.classList.add('lbs-active');
    unitOptionLbs.classList.add('active');
  } else {
    weightLabel.textContent = 'Weight (kg)';
    weightInput.placeholder = 'Enter weight in kg';
    unitOptionKg.classList.add('active');
  }
}

function toggleWeightUnit() {
  const weightInput = document.getElementById('weight');
  let currentWeight = parseFloat(weightInput.value) || 0;

  if (currentWeightUnit === 'kg') {
    currentWeightUnit = 'lbs';
    if (currentWeight > 0) {
      weightInput.value = (currentWeight * KG_TO_LBS).toFixed(1);
    }
  } else {
    currentWeightUnit = 'kg';
    if (currentWeight > 0) {
      weightInput.value = (currentWeight / KG_TO_LBS).toFixed(1);
    }
  }

  localStorage.setItem('weightUnit', currentWeightUnit);
  updateWeightUnitUI();

  calculateAll();
}

function updateHeightUnitUI() {
  const heightInputContainer = document.getElementById('height-input-container');
  const heightLabel = document.getElementById('height-label');
  const unitToggleBtn = document.getElementById('height-unit-toggle');
  const unitOptionCm = unitToggleBtn.querySelector('.unit-option[data-unit="cm"]');
  const unitOptionFt = unitToggleBtn.querySelector('.unit-option[data-unit="ft"]');

  unitToggleBtn.classList.remove('lbs-active');
  unitOptionCm.classList.remove('active');
  unitOptionFt.classList.remove('active');
  heightInputContainer.classList.remove('ft-active');

  if (currentHeightUnit === 'ft') {
    heightLabel.textContent = 'Height (ft/in)';
    unitToggleBtn.classList.add('lbs-active');
    unitOptionFt.classList.add('active');
    heightInputContainer.classList.add('ft-active');
  } else {
    heightLabel.textContent = 'Height (cm)';
    unitOptionCm.classList.add('active');
  }
}

function toggleHeightUnit() {
  const cmInput = document.getElementById('height-cm');
  const ftInput = document.getElementById('height-ft');
  const inInput = document.getElementById('height-in');

  const heightCm = parseFloat(cmInput.value) || 0;
  const heightFt = parseFloat(ftInput.value) || 0;
  const heightIn = parseFloat(inInput.value) || 0;

  if (currentHeightUnit === 'cm') {
    currentHeightUnit = 'ft';
    if (heightCm > 0) {
      const totalInches = heightCm * CM_TO_IN;
      const feet = Math.floor(totalInches / 12);
      const inches = (totalInches % 12);
      ftInput.value = feet;
      inInput.value = inches > 0 ? inches.toFixed(1) : '';
      cmInput.value = '';
    }
  } else {
    currentHeightUnit = 'cm';
    const totalCm = (heightFt * FT_TO_CM) + (heightIn * IN_TO_CM);
    if (totalCm > 0) {
      cmInput.value = totalCm.toFixed(1);
      ftInput.value = '';
      inInput.value = '';
    }
  }

  localStorage.setItem('heightUnit', currentHeightUnit);
  updateHeightUnitUI();

  calculateAll();
}

function clearPatientInfo() {
  document.getElementById('age-years').value = '';
  document.getElementById('age-months').value = '';
  document.getElementById('weight').value = '';
  document.getElementById('height-cm').value = '';
  document.getElementById('height-ft').value = '';
  document.getElementById('height-in').value = '';
  document.getElementById('currentHb').value = '';
  document.getElementById('targetHb').value = '';
  syncNpoInput('');
  document.getElementById('sex-male').checked = true;

  document.getElementById('patient-profile-name').value = '';

  // CRITICAL: Clear LA Toxicity Calculator Memory
  if (typeof resetLACalculator === 'function') {
    resetLACalculator();
  }

  calculateAll();
}

document.addEventListener('DOMContentLoaded', function () {

  try {
    const container = document.querySelector('.container');
    const header = document.querySelector('header');
    const disclaimer = document.querySelector('.disclaimer-container');
    const safetyBar = document.getElementById('patient-safety-header');
    const tabNav = document.querySelector('.tab-navigation');

    if (container && header && disclaimer && safetyBar && tabNav) {
      const stickyWrapper = document.createElement('div');
      stickyWrapper.className = 'sticky-header-wrapper';

      stickyWrapper.appendChild(safetyBar);
      stickyWrapper.appendChild(tabNav);

      disclaimer.parentNode.insertBefore(stickyWrapper, disclaimer.nextSibling);
    }
  } catch (e) {
    console.error("Failed to create sticky wrapper:", e);
  }

  const tabButtons = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');

  const activateTab = (button) => {
    tabButtons.forEach(btn => {
      btn.classList.remove('active');
      btn.setAttribute('aria-selected', 'false');
    });
    tabContents.forEach(content => content.classList.remove('active'));

    button.classList.add('active');
    button.setAttribute('aria-selected', 'true');
    const targetTab = document.getElementById(button.getAttribute('data-tab'));
    if (targetTab) {
      targetTab.classList.add('active');
    }

    button.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  tabButtons.forEach((button, idx) => {
    button.addEventListener('click', () => activateTab(button));
    button.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateTab(button);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = tabButtons[(idx + 1) % tabButtons.length];
        next.focus();
        activateTab(next);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length];
        prev.focus();
        activateTab(prev);
      }
    });
  });

  // Allow Enter/Space to toggle dynamically rendered accordion card headers
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('drug-header')) {
      if (e.target.getAttribute('role') === 'button') {
        e.preventDefault();
        e.target.click();
      }
    }
  });

  initDarkMode({ respectSystemPreference: true });

  const savedWeightUnit = localStorage.getItem('weightUnit');
  if (savedWeightUnit === 'lbs') {
    currentWeightUnit = 'lbs';
  }
  updateWeightUnitUI();

  document.getElementById('unit-toggle').addEventListener('click', toggleWeightUnit);

  const savedHeightUnit = localStorage.getItem('heightUnit');
  if (savedHeightUnit === 'ft') {
    currentHeightUnit = 'ft';
  }
  updateHeightUnitUI();
  document.getElementById('height-unit-toggle').addEventListener('click', toggleHeightUnit);

  initFontSize();

  loadFavorites();
  loadLastUsedDrugValues();
  calculateAll();
  toggleLAConcInputs(); // Initialize LA inputs visibility
  loadPatientProfiles();
  loadDrugSets();
  checkForCustomDrugValues();
  antibioticExpanded = new Array(antibiotics.length).fill(false);
});

function calculateNormalValues() {
  const patient = getPatientData();
  const resultsDiv = document.getElementById('normal-values-results');

  // 1. Get Age Bracket
  const ageBracket = getAgeBracket(patient.totalAgeInMonths, patient.age);

  if (!ageBracket) {
    resultsDiv.innerHTML = '<p style="color: var(--text-secondary); grid-column: 1/-1; text-align: center;">Enter patient age to display normal values</p>';
    return;
  }

  // 2. Calculate PALS Hypotension Limit (Lower Limit SBP)
  let lowerLimitSBP = 0;
  let lowerLimitNote = "";
  if (patient.totalAgeInMonths < 1) {
    lowerLimitSBP = 60;
    lowerLimitNote = "< 1 month";
  } else if (patient.totalAgeInMonths < 12) {
    lowerLimitSBP = 70;
    lowerLimitNote = "1m - 1y";
  } else if (patient.ageYears <= 10) {
    lowerLimitSBP = 70 + (2 * patient.ageYears);
    lowerLimitNote = `70 + (2 × ${patient.ageYears})`;
  } else {
    lowerLimitSBP = 90;
    lowerLimitNote = "> 10 years";
  }

  // 3. Calculate Tidal Volume (6-8 mL/kg)
  let tvDisplay = "N/A";
  if (patient.weight > 0) {
    const tvMin = (patient.weight * 6).toFixed(0);
    const tvMax = (patient.weight * 8).toFixed(0);
    tvDisplay = `${tvMin} - ${tvMax}`;
  }

  // 4. Calculate Absolute Urine Output (mL/hr)
  let uoDisplay = "Enter Weight";
  let uoDetail = `${ageBracket.uo} mL/kg/hr`;

  if (patient.weight > 0) {
    if (ageBracket.uo.includes('-')) {
      const parts = ageBracket.uo.split('-');
      const min = parseFloat(parts[0]);
      const max = parseFloat(parts[1]);
      // ParseFloat(toFixed) removes unnecessary trailing zeros (e.g., "10.0" becomes "10")
      const minAbs = parseFloat((min * patient.weight).toFixed(1));
      const maxAbs = parseFloat((max * patient.weight).toFixed(1));
      uoDisplay = `${minAbs} - ${maxAbs}`;
    } else {
      const val = parseFloat(ageBracket.uo);
      const abs = parseFloat((val * patient.weight).toFixed(1));
      uoDisplay = `> ${abs}`;
    }
    uoDetail = `mL/hr (Ref: ${ageBracket.uo} mL/kg/hr)`;
  }

  // 5. Generate HTML with Grouping
  const html = `
    <div class="category-heading" style="margin-top:0;"><i class="fas fa-heartbeat"></i> Hemodynamics</div>
    
    <div class="equipment-card hypotension-alert-card">
      <div class="equipment-title" style="color: var(--reversal);"> Hypotension Limit (SBP)</div>
      <div class="equipment-value" style="color: var(--reversal);">< ${lowerLimitSBP}</div>
      <div class="equipment-detail">PALS Definition (${lowerLimitNote})</div>
    </div>

    <div class="equipment-card">
      <div class="equipment-title">Heart Rate</div>
      <div class="equipment-value">${ageBracket.hr}</div>
      <div class="equipment-detail">beats/min</div>
    </div>
    
    <div class="equipment-card">
      <div class="equipment-title">Systolic BP</div>
      <div class="equipment-value">${ageBracket.sbp}</div>
      <div class="equipment-detail">mmHg</div>
    </div>

    <div class="equipment-card">
      <div class="equipment-title">Mean Arterial (MAP)</div>
      <div class="equipment-value">${ageBracket.map}</div>
      <div class="equipment-detail">mmHg (Target)</div>
    </div>

    <div class="category-heading"><i class="fas fa-lungs"></i> Respiratory</div>

    <div class="equipment-card">
      <div class="equipment-title">Respiratory Rate</div>
      <div class="equipment-value">${ageBracket.rr}</div>
      <div class="equipment-detail">breaths/min</div>
    </div>

    <div class="equipment-card">
      <div class="equipment-title">Tidal Volume</div>
      <div class="equipment-value">${tvDisplay}</div>
      <div class="equipment-detail">mL (Target 6-8 mL/kg)</div>
    </div>

    <div class="category-heading"><i class="fas fa-flask"></i> Metabolic & Labs</div>

    <div class="equipment-card">
      <div class="equipment-title">Urine Output Goal</div>
      <div class="equipment-value">${uoDisplay}</div>
      <div class="equipment-detail">${uoDetail}</div>
    </div>

    <div class="equipment-card">
      <div class="equipment-title">Hypoglycemia Limit</div>
      <div class="equipment-value" style="color: var(--caution-color);">${ageBracket.glucose}</div>
      <div class="equipment-detail">mg/dL</div>
    </div>

    <div class="equipment-card">
      <div class="equipment-title">Hemoglobin</div>
      <div class="equipment-value">${ageBracket.hgb}</div>
      <div class="equipment-detail">g/dL</div>
    </div>
`;

  resultsDiv.innerHTML = html;
}

  registerServiceWorker();
// --- Android PWA Install Logic ---

let deferredPrompt; // To store the event
const installBtn = document.getElementById('pwa-install-btn');

// 1. Listen for the 'beforeinstallprompt' event
window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent the mini-infobar from appearing on mobile
  e.preventDefault();
  // Stash the event so it can be triggered later.
  deferredPrompt = e;
  // Update UI notify the user they can install the PWA
  if (installBtn) {
    installBtn.style.display = 'flex';
    // Optional: Add a pulse animation to draw attention
    installBtn.classList.add('pulse');
  }
  console.log('PWA Install event captured');
});

// 2. The function triggered by the button click
async function installPWA() {
  // Check if the user is on Android
  const ua = navigator.userAgent.toLowerCase();
  const isAndroid = ua.indexOf("android") > -1;

  if (isAndroid) {
    // Redirect to Play Store
    window.open('https://play.google.com/store/apps/details?id=com.kiran.pedicalc', '_blank');
    return;
  }

  // Standard PWA install for Desktop/Other
  if (!deferredPrompt) {
    return;
  }
  // Show the install prompt
  deferredPrompt.prompt();
  // Wait for the user to respond to the prompt
  const { outcome } = await deferredPrompt.userChoice;
  console.log(`User response to the install prompt: ${outcome}`);

  // We've used the prompt, and can't use it again, discard it
  deferredPrompt = null;

  // Hide the button
  if (installBtn) {
    installBtn.style.display = 'none';
  }
}

// 3. Check if app was installed successfully
window.addEventListener('appinstalled', () => {
  // Hide the app-provided install promotion
  if (installBtn) {
    installBtn.style.display = 'none';
  }
  // Clear the deferredPrompt so it can be garbage collected
  deferredPrompt = null;
  console.log('PWA was installed');
});

function isIOS() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function isInStandaloneMode() {
  return ('standalone' in window.navigator) && (window.navigator.standalone);
}

function dismissIOSPrompt() {
  const checkbox = document.getElementById('ios-dont-show');
  const prompt = document.getElementById('ios-install-prompt');

  // Save preference if checked
  if (checkbox && checkbox.checked) {
    localStorage.setItem('iosInstallPromptDismissed', 'true');
  }

  prompt.style.display = 'none';
}

// Check if previously dismissed
const alreadyDismissed = localStorage.getItem('iosInstallPromptDismissed') === 'true';

// Show logic
if (isIOS() && !isInStandaloneMode() && !alreadyDismissed) {
  setTimeout(function () {
    document.getElementById('ios-install-prompt').style.display = 'block';
  }, 2500);
}

// --- Print Logic ---
function openPrintModal() {
  const patient = getPatientData();
  if (!patient.weight) {
    showToast('Please enter patient weight before printing.');
    const weightEl = document.getElementById('weight');
    if (weightEl) weightEl.focus();
    return;
  }
  document.getElementById('print-modal').style.display = 'flex';
}

function closePrintModal() {
  document.getElementById('print-modal').style.display = 'none';
}

function generatePrintSheet(onlyFavorites) {
  closePrintModal();
  window.scrollTo(0, 0);

  const patient = getPatientData();
  const date = new Date().toLocaleDateString();
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // --- 1. PREPARE DATA ---
  let weightDisplay = `${patient.weight} kg`;
  if (currentWeightUnit === 'lbs') {
    weightDisplay = `${(patient.weight * 2.20462).toFixed(1)} lbs <span style="font-size:0.6em">(${patient.weight} kg)</span>`;
  }

  let heightDisplay = patient.height > 0 ? `${patient.height} cm` : '-';
  if (currentHeightUnit === 'ft' && patient.height > 0) {
    const totalInches = patient.height * 0.393701;
    const feet = Math.floor(totalInches / 12);
    const inches = (totalInches % 12).toFixed(1);
    heightDisplay = `${feet}' ${inches}"`;
  }

  const effectiveNpoHours = patient.npoHours !== null ? patient.npoHours : 6;
  const calculations = {
    ettUncuffed: calculateETTSize(patient.age, patient.weight),
    ettCuffed: calculateCuffedETTSize(patient.age, patient.weight),
    depth: calculateETTDepth(patient.age, patient.weight),
    blade: calculateLaryngoscopeBlade(patient.age),
    lma: calculateProSealLMASize(patient.weight),
    igel: (patient.weight > 0) ? calculateIGelSize(patient.weight) : '-',
    fluidMaint: calculateMaintenanceFluid(patient.weight),
    fluidBolus: patient.weight * 10,
    ebv: calculateEBV(patient.weight, patient.age),
    npoHours: effectiveNpoHours,
    npoDeficit: calculateMaintenanceFluid(patient.weight) * effectiveNpoHours
  };

  let mablDisplay = '-';
  if (patient.currentHb > 0 && patient.targetHb > 0) {
    const mabl = calculateMABL(calculations.ebv, patient.currentHb, patient.targetHb);
    mablDisplay = `<strong>${mabl.toFixed(0)} mL</strong>`;
  } else {
    mablDisplay = `${(calculations.ebv * 0.2).toFixed(0)} mL (20%)`;
  }

  // --- STATS FOR HEADER CENTER ---
  let centerHeaderHtml = '';
  if (patient.height > 0 && patient.weight > 0) {
    const heightM = patient.height / 100;
    const bmi = patient.weight / (heightM * heightM);
    const bsa = Math.sqrt((patient.height * patient.weight) / 3600);
    let bmiStatus = '';
    let alertHtml = '';

    if (patient.totalAgeInMonths >= 24 && patient.totalAgeInMonths <= 240) {
      const bmiData = calculateBMIForAge(patient, bmi);
      bmiStatus = `(${bmiData.status})`;
      if (bmiData.status === 'Obese' || bmiData.status === 'Overweight') {
        alertHtml = `<div style="color:#dc2626; font-weight:800; font-size:0.9em; margin-top:2px; text-transform:uppercase;">⚠️ ${bmiData.status} - Consider IBW</div>`;
      }
    }

    centerHeaderHtml = `
        <div style="line-height:1.3; font-size:0.9em; color:#444;">
            <div>Ht: <strong>${heightDisplay}</strong> &bull; BSA: <strong>${bsa.toFixed(2)} m²</strong></div>
            <div>BMI: <strong>${bmi.toFixed(1)}</strong> <small>${bmiStatus}</small></div>
            ${alertHtml}
        </div>
    `;
  }

  // --- 2. DRUG LIST PREPARATION ---
  const printList = drugs.filter(d => !onlyFavorites || d.isFavorite);
  const count = printList.length;

  const createRow = (drug) => {
    const isCustom = hasCustomValues(drug);
    const initialDrug = initialDrugs.find(d => d.name === drug.name);
    let dosePerKg = getDoseByRoute(drug, drug.currentRoute);
    const rangeMax = parseMaxDoseFromRange(drug.range, drug.unit);
    const isInjectable = drug.currentRoute === 'IV' || drug.currentRoute === 'IM';
    const concentration = getConcentration(drug);

    const isContraindicated =
      (drug.ageMin && patient.age < drug.ageMin) ||
      (drug.ageMinMonths && (patient.age * 12) < drug.ageMinMonths) ||
      (drug.name.includes('Calcium Gluconate') && patient.age < 0.077);

    // Remove (Epinephrine) redundancy
    const displayName = drug.name.replace(/\(Epinephrine\)/i, '').trim();

    // Logic: Exclamation (!) supersedes Star (*)
    let statusMark = '';
    if (isContraindicated || (rangeMax && dosePerKg > rangeMax)) {
      statusMark = '<span style="color:#dc2626; font-weight:bold; margin-left:2px;">!</span>';
    } else if (isCustom) {
      statusMark = '<span style="color:#059669; font-weight:bold; margin-left:2px;">*</span>';
    }

    let totalDose = 0;
    let limitMsg = '';
    let prepStr = '-';
    let doseDisplay = '';
    let refDoseDisplay = `${dosePerKg} ${drug.unit}`;

    if (drug.specialHandling === 'bicarbonate') {
      if (currentBaseDeficit > 0) {
        totalDose = 0.3 * patient.weight * currentBaseDeficit;
        const halfDose = totalDose / 2;
        refDoseDisplay = `0.3 × Wt × ${currentBaseDeficit} BE`;
        doseDisplay = `<strong>${totalDose.toFixed(2)}</strong> <small>mEq</small>`;
        limitMsg = '<small>(Deficit)</small>';
        if (concentration) {
          prepStr = `<b>${(halfDose / concentration).toFixed(2)} mL</b> <small class="conc-ref">(Init 1/2)</small>`;
        }
      } else {
        totalDose = patient.weight * dosePerKg;
        if (drug.maxDose && totalDose > drug.maxDose) { totalDose = drug.maxDose; limitMsg = '<small style="color:#dc2626">(Max)</small>'; }
        if (drug.minDose && totalDose < drug.minDose) { totalDose = drug.minDose; limitMsg = '<small style="color:#dc2626">(Min)</small>'; }
        doseDisplay = `<strong>${totalDose.toFixed(2)}</strong> <small>mEq</small>`;
        if (concentration) {
          prepStr = `<b>${(totalDose / concentration).toFixed(2)} mL</b> <small class="conc-ref">(${concentration} ${drug.concentrationUnit})</small>`;
        }
      }
    } else if (drug.name === 'Ketorolac') {
      const ketorolacCalc = calculateKetorolacDoseAndInfo(patient, drug);
      let customDose = null;
      if (drug.currentRoute === 'IV') customDose = drug.customDoseIV;
      else if (drug.currentRoute === 'IM') customDose = drug.customDoseIM;
      else if (drug.currentRoute === 'Oral') customDose = drug.customDoseOral;

      dosePerKg = (customDose !== null) ? customDose : ketorolacCalc.dosePerKg;
      totalDose = (customDose !== null) ? (patient.weight * customDose) : ketorolacCalc.totalDose;
      refDoseDisplay = typeof totalDose === 'number' ? `${dosePerKg.toFixed(2)} ${drug.unit}` : drug.currentRoute;

      if (typeof totalDose === 'number') {
        doseDisplay = `<strong>${totalDose.toFixed(2)}</strong> <small>mg</small>`;
        if (isInjectable && concentration) {
          prepStr = `<b>${(totalDose / concentration).toFixed(2)} mL</b> <small class="conc-ref">(${concentration} ${drug.concentrationUnit})</small>`;
        }
      } else {
        doseDisplay = `<strong style="color:#dc2626">${totalDose}</strong>`;
      }
    } else {
      const doseCalc = calculateStandardDrugDose({
        weight: patient.weight,
        drugName: drug.name,
        dosePerKg,
        defaultDose: initialDrug ? initialDrug.defaultDose : drug.defaultDose,
        unit: drug.unit,
        maxDose: drug.maxDose,
        minDose: drug.minDose,
        concentration,
        concentrationUnit: drug.concentrationUnit,
        isInjectable,
        dilutionTiersMap: dilutionTiers
      });

      dosePerKg = doseCalc.dosePerKg;
      totalDose = doseCalc.totalDose;
      refDoseDisplay = `${dosePerKg} ${drug.unit}`;

      if (drug.maxDose && patient.weight * dosePerKg > drug.maxDose) limitMsg = '<small style="color:#dc2626">(Max)</small>';
      else if (drug.minDose && patient.weight * dosePerKg < drug.minDose) limitMsg = '<small style="color:#dc2626">(Min)</small>';
      if (doseCalc.doseAdjusted) limitMsg += ' <small style="color:#059669">(&lt;10kg)</small>';

      if (doseCalc.volume !== null) {
        prepStr = `<b>${doseCalc.volume.toFixed(2)} mL</b> <small class="conc-ref">(${doseCalc.concentrationUsed} ${drug.concentrationUnit})</small>`;
      } else if (drug.unit.toLowerCase().includes('joules')) {
        prepStr = 'Shock';
      }

      const displayUnit = getDisplayDoseUnit(drug.unit);
      doseDisplay = displayUnit === 'Joules'
        ? `<strong>${totalDose.toFixed(0)} J</strong>`
        : `<strong>${totalDose.toFixed(2)}</strong> <small>${displayUnit}</small>`;
    }

    return `
        <tr>
            <td class="td-name">
                <div class="d-name">${displayName}${statusMark}</div>
                <div class="d-ref-dose">${refDoseDisplay}</div>
            </td>
            <td class="td-dose">${doseDisplay} ${limitMsg}</td>
            <td class="td-prep">${prepStr}</td>
        </tr>`;
  };

  // --- 3. HTML GENERATION ---

  // A. MOBILE PREVIEW HTML (Single Column)
  const mobileRows = printList.map(createRow).join('');
  const mobileHTML = `
    <div class="mobile-paper">
        <div class="header">
            <div><h1 style="font-size:1.4em; margin:0; color:#059669;">Anesthesia Plan</h1><div class="meta">${date}</div></div>
            <div class="pt-box"><div class="pt-weight" style="font-size:1.5em; font-weight:800;">${weightDisplay}</div><div>${patient.ageYears}y ${patient.ageMonths}m</div></div>
        </div>
        <div style="background:#f3f4f6; padding:10px; border-radius:8px; margin-bottom:15px; text-align:center;">
            ${centerHeaderHtml || '<span style="color:#666;">No Height Data</span>'}
        </div>
        
        <div class="card-stack">
             <div class="card">
                <div class="card-h">Airway</div>
                <div class="card-b">
                    <div class="row-item"><span class="lbl">ETT Uncuff</span> <span class="val">${calculations.ettUncuffed}</span></div>
                    <div class="row-item"><span class="lbl">ETT Cuffed</span> <span class="val">${calculations.ettCuffed}</span></div>
                    <div class="row-item"><span class="lbl">Depth</span> <span class="val">${calculations.depth} cm</span></div>
                    <div class="row-item"><span class="lbl">LMA / i-gel</span> <span class="val">#${calculations.lma.size} / #${calculations.igel}</span></div>
                </div>
            </div>
            <div class="card">
                <div class="card-h">Fluids</div>
                <div class="card-b">
                    <div class="row-item"><span class="lbl">Maint</span> <span class="val">${calculations.fluidMaint.toFixed(0)} mL/hr</span></div>
                    <div class="row-item"><span class="lbl">Bolus</span> <span class="val">${calculations.fluidBolus.toFixed(0)} mL</span></div>
                    <div class="row-item"><span class="lbl">EBV</span> <span class="val">${calculations.ebv.toFixed(0)} mL</span></div>
                    <div class="row-item"><span class="lbl">MABL</span> <span class="val">${mablDisplay}</span></div>
                    <div class="row-item"><span class="lbl">NPO (${calculations.npoHours}h)</span> <span class="val">${calculations.npoDeficit.toFixed(0)} mL</span></div>
                </div>
            </div>
        </div>

        <table class="mobile-table">
            <thead><tr><th style="text-align:left;">Drug</th><th style="text-align:left;">Dose</th><th style="text-align:right;">Vol/Prep</th></tr></thead>
            <tbody>${mobileRows}</tbody>
        </table>
        
        <div class="footer">
            <div style="font-weight:600; color:#dc2626; margin-bottom:4px;">! Verify all calculations independently</div>
            Dr. Kiranraj &bull; PediCalc
        </div>
    </div>
`;

  // B. PRINT HTML (Fixed Width Table Layout)
  const midPoint = Math.ceil(count / 2);
  const leftRows = printList.slice(0, midPoint).map(createRow).join('');
  const rightRows = printList.slice(midPoint).map(createRow).join('');

  let printDensityClass = 'layout-standard';
  if (count > 20) printDensityClass = 'layout-compact';
  if (count > 32) printDensityClass = 'layout-dense';

  const printHTML = `
    <div class="print-paper ${printDensityClass}">
        <table style="width:100%; border-bottom: 2px solid #059669; margin-bottom: 8px; border-collapse: collapse;">
            <tr>
                <td style="width:30%; vertical-align:bottom; padding-bottom:4px;">
                    <h1 style="margin:0; font-size:1.5em; color:#059669; text-transform:uppercase; line-height:1.1;">Anesthesia<br>Plan</h1>
                    <div class="meta" style="font-size:0.8em; color:#555; margin-top:2px;">${date} &bull; ${time}</div>
                </td>
                <td style="width:40%; vertical-align:bottom; text-align:center; padding-bottom:6px;">
                    ${centerHeaderHtml}
                </td>
                <td style="width:30%; text-align:right; vertical-align:bottom; padding-bottom:4px;">
                    <div style="font-size:1.8em; font-weight:900; line-height:1;">${weightDisplay}</div>
                    <div style="font-size:0.95em; font-weight:700; color:#333; margin-top:2px;">${patient.ageYears}y ${patient.ageMonths}m &bull; ${patient.sex.toUpperCase()}</div>
                </td>
            </tr>
        </table>

        <table style="width:100%; border-collapse:separate; border-spacing: 0 0; margin-bottom: 12px;">
            <tr>
                <td style="width:49%; vertical-align:top; border:1px solid #ccc; border-radius:6px;">
                    <div class="card-h">Airway</div>
                    <div class="card-b">
                        <div class="row-item"><span class="lbl">ETT Uncuff</span> <span class="val">${calculations.ettUncuffed}</span></div>
                        <div class="row-item"><span class="lbl">ETT Cuffed</span> <span class="val">${calculations.ettCuffed}</span></div>
                        <div class="row-item"><span class="lbl">Depth</span> <span class="val">${calculations.depth} cm</span></div>
                        <div class="row-item"><span class="lbl">Blade</span> <span class="val">${calculations.blade}</span></div>
                        <div class="row-item"><span class="lbl">LMA / i-gel</span> <span class="val">#${calculations.lma.size} / #${calculations.igel}</span></div>
                    </div>
                </td>
                <td style="width:2%;"></td>
                <td style="width:49%; vertical-align:top; border:1px solid #ccc; border-radius:6px;">
                    <div class="card-h">Fluids & Blood</div>
                    <div class="card-b">
                        <div class="row-item"><span class="lbl">Maint</span> <span class="val">${calculations.fluidMaint.toFixed(0)} mL/hr</span></div>
                        <div class="row-item"><span class="lbl">Bolus</span> <span class="val">${calculations.fluidBolus.toFixed(0)} mL</span></div>
                        <div class="row-item"><span class="lbl">EBV</span> <span class="val">${calculations.ebv.toFixed(0)} mL</span></div>
                        <div class="row-item"><span class="lbl">MABL</span> <span class="val">${mablDisplay}</span></div>
                        <div class="row-item"><span class="lbl">NPO Deficit (${calculations.npoHours}h)</span> <span class="val">${calculations.npoDeficit.toFixed(0)} mL</span></div>
                    </div>
                </td>
            </tr>
        </table>

        <table style="width:100%; table-layout:fixed;">
            <tr>
                <td style="width:49%; vertical-align:top;">
                    <table class="drug-table">
                        <thead><tr><th style="width:38%">Drug</th><th style="width:32%">Dose</th><th style="text-align:right">Vol/Prep</th></tr></thead>
                        <tbody>${leftRows}</tbody>
                    </table>
                </td>
                <td style="width:2%;"></td>
                <td style="width:49%; vertical-align:top;">
                    <table class="drug-table">
                        <thead><tr><th style="width:38%">Drug</th><th style="width:32%">Dose</th><th style="text-align:right">Vol/Prep</th></tr></thead>
                        <tbody>${rightRows}</tbody>
                    </table>
                </td>
            </tr>
        </table>

        <div class="footer">
            <div class="disclaimer-box">
                <strong><i class="fas fa-exclamation-circle"></i> CLINICAL DISCLAIMER:</strong> 
                This document is a computer-generated aid. Use clinical judgment. 
                Double-check all doses, concentrations, and equipment sizes before administration.
            </div>
            <div style="margin-top:6px;">
                <span style="margin-right:10px;"><strong style="color:#059669;">*</strong> Custom</span>
                <span style="margin-right:10px;"><strong style="color:#dc2626;">!</strong> High Dose</span>
                <span>&bull; Dr. Kiranraj &bull; PediCalc</span>
            </div>
        </div>
    </div>
`;

  // --- 4. CSS STYLES ---

  const previewCSS = `
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: transparent; }
    .mobile-paper { 
        font-family: -apple-system, sans-serif; 
        background: #fff; 
        color: #111; 
        padding: 25px; 
        width: 100%;
        box-sizing: border-box;
    }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 10px; margin-bottom: 15px; }
    .pt-weight { color: #000; }
    .card-stack { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
    .card { border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
    .card-h { background: #f3f4f6; padding: 8px; font-weight: 700; border-bottom: 1px solid #ddd; }
    .card-b { padding: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .row-item { display: flex; justify-content: space-between; }
    .lbl { color: #666; } .val { font-weight: 700; }
    .mobile-table { width: 100%; border-collapse: collapse; }
    .mobile-table td { padding: 10px 5px; border-bottom: 1px solid #eee; }
    .mobile-table th { padding: 5px; }
    .td-dose { color: #059669; font-weight: 700; font-size: 1.1em; }
    .td-prep { text-align: right; }
    .d-ref-dose { font-size: 0.8em; color: #666; margin-top: 2px; }
    .footer { margin-top: 20px; text-align: center; font-size: 0.8em; color: #666; border-top: 1px solid #ddd; padding-top: 10px; }
`;

  const printCSS = `
    :root { --p: #059669; --text: #000; --border: #ccc; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, Roboto, sans-serif; margin: 0; padding: 0; background: white; }
    
    /* FIXED WIDTH CONTAINER FIXES LAPTOP PRINT ISSUES */
    .print-paper { 
        width: 780px; /* Fixed A4 width */
        margin: 0 auto;
        padding: 15px 25px; 
        min-height: 100vh; 
        display: flex; 
        flex-direction: column; 
    }
    
    .layout-standard { font-size: 13px; }
    .layout-compact { font-size: 12px; }
    .layout-dense { font-size: 10.5px; }

    .card-h { background: #f3f4f6; padding: 4px 8px; font-weight: 700; border-bottom: 1px solid #ccc; font-size: 1.05em; }
    .card-b { padding: 6px 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 2px 15px; }
    .row-item { display: flex; justify-content: space-between; font-size: 1.05em; }
    .lbl { color: #555; font-weight: 500; } .val { font-weight: 700; }

    .drug-table { width: 100%; border-collapse: collapse; }
    .drug-table th { text-align: left; border-bottom: 2px solid #000; font-size: 0.9em; text-transform: uppercase; color: #555; padding-bottom: 4px; }
    
    /* Vertical Spacing */
    .drug-table td { border-bottom: 1px solid #eee; vertical-align: top; }
    .layout-standard .drug-table td { padding: 5px 0; font-size: 1.1em; }
    .layout-compact .drug-table td { padding: 4px 0; font-size: 1.05em; }
    .layout-dense .drug-table td { padding: 2px 0; }

    .d-name { 
        font-weight: 700; 
        font-size: 1em; 
        line-height: 1.2; 
        padding-right: 4px;
        white-space: normal; 
    }
    .d-ref-dose {
        font-size: 0.75em; 
        color: #666; 
        margin-top: 1px;
        font-weight: 400;
    }
    
    .td-dose { color: var(--p); font-weight: 800; font-size: 1.15em; }
    .td-prep { font-size: 1em; text-align: right; line-height: 1.2; }
    .conc-ref { display: block; color: #555; font-size: 0.85em; margin-top: 1px; }

    .footer { margin-top: auto; padding-top: 10px; border-top: 2px solid #eee; font-size: 0.85em; text-align: center; color: #666; }
    .disclaimer-box { background: #f9fafb; padding: 6px; border: 1px solid #eee; font-size: 0.9em; margin-bottom: 4px; color: #444; }
`;

  // --- 5. EXECUTION ---

  const previewContainer = document.createElement('div');
  previewContainer.innerHTML = `<style>${previewCSS}</style>${mobileHTML}`;

  window.executeMobilePrint = function () {
    const btn = document.querySelector('.btn-print');
    if (btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';

    const printContainer = document.createElement('div');
    printContainer.innerHTML = `<style>${printCSS}</style>${printHTML}`;

    window.scrollTo(0, 0);

    const opt = {
      margin: 0,
      filename: `PediCalc_${patient.weight}kg_${date.replace(/\//g, '-')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        scrollY: 0,
        windowWidth: 800,
        width: 800
      },
      jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };

    // Lazy-load html2pdf only when actually needed
    function runHtml2Pdf() {
      html2pdf().set(opt).from(printContainer).save().then(() => {
        if (btn) btn.innerHTML = '<i class="fas fa-check"></i> Saved';
        setTimeout(() => window.closePrintPreview(), 1500);
      }).catch(err => {
        console.error(err);
        showToast('PDF generation failed. Please try again.');
        if (btn) btn.innerHTML = 'Error';
      });
    }

    if (typeof html2pdf !== 'undefined') {
      runHtml2Pdf();
    } else {
      const script = document.createElement('script');
      script.src = './html2pdf.bundle.min.js';
      script.onload = runHtml2Pdf;
      script.onerror = () => {
        showToast('Could not load PDF library. Check your connection.');
        if (btn) btn.innerHTML = 'Error';
      };
      document.head.appendChild(script);
    }
  };

  if (document.getElementById('print-preview-overlay')) {
    document.body.removeChild(document.getElementById('print-preview-overlay'));
  }

  const overlay = document.createElement('div');
  overlay.id = 'print-preview-overlay';
  overlay.innerHTML = `
   <div class="print-toolbar">
       <button class="btn-back" onclick="closePrintPreview()"><i class="fas fa-arrow-left"></i> Edit</button>
       <button class="btn-print" onclick="executeMobilePrint()"><i class="fas fa-file-pdf"></i> Save PDF</button>
   </div>
   <div style="background: #e5e7eb; padding: 15px; min-height: 100%; display: flex; justify-content: center;">
       <div style="background: white; width: 100%; max-width: 600px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); overflow: hidden;">
           ${previewContainer.innerHTML}
       </div>
   </div>
   `;

  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100%';
  overlay.style.height = '100%';
  overlay.style.zIndex = '99999';
  overlay.style.overflowY = 'auto';
  overlay.style.background = '#f3f4f6';

  const styleTag = document.createElement('style');
  styleTag.innerHTML = `
   .print-toolbar { position: sticky; top: 0; left: 0; right: 0; background: #fff; padding: 12px 15px; padding-top: calc(12px + env(safe-area-inset-top)); box-shadow: 0 2px 10px rgba(0,0,0,0.1); display: flex; gap: 10px; z-index: 100; }
   .btn-back, .btn-print { flex: 1; padding: 12px; border-radius: 8px; font-weight: 700; cursor: pointer; border: none; font-size: 1rem; display: flex; align-items: center; justify-content: center; gap: 8px; }
   .btn-back { background: #f3f4f6; color: #333; border: 1px solid #ccc; }
   .btn-print { background: #059669; color: white; box-shadow: 0 4px 6px rgba(5, 150, 105, 0.3); }
   `;
  overlay.appendChild(styleTag);
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  window.closePrintPreview = function () {
    document.body.removeChild(overlay);
    document.body.style.overflow = '';
  };
}

// --- Custom Drug Logic ---
function openAddDrugModal() {
  document.getElementById('add-drug-modal').style.display = 'flex';
}

function closeAddDrugModal() {
  document.getElementById('add-drug-modal').style.display = 'none';
  // Clear inputs
  document.getElementById('new-drug-name').value = '';
  document.getElementById('new-drug-dose').value = '';
  document.getElementById('new-drug-conc').value = '';
  document.getElementById('new-drug-range').value = '';
  document.getElementById('new-drug-custom-cat').value = '';
  document.getElementById('new-drug-custom-cat').style.display = 'none';
  document.getElementById('new-drug-category').value = 'custom';
}

function toggleCustomCategoryInput() {
  const catSelect = document.getElementById('new-drug-category');
  const customInput = document.getElementById('new-drug-custom-cat');
  if (catSelect.value === 'other') {
    customInput.style.display = 'block';
    customInput.focus();
  } else {
    customInput.style.display = 'none';
  }
}

function saveNewDrug() {
  const name = document.getElementById('new-drug-name').value.trim();
  const dose = parseFloat(document.getElementById('new-drug-dose').value);
  const unit = document.getElementById('new-drug-unit').value;
  const concInput = document.getElementById('new-drug-conc').value;
  const concentration = concInput ? parseFloat(concInput) : null;
  const concUnit = document.getElementById('new-drug-conc-unit').value;
  const categoryKey = document.getElementById('new-drug-category').value;
  const customCategoryName = document.getElementById('new-drug-custom-cat').value.trim();
  const range = document.getElementById('new-drug-range').value.trim();

  if (!name || isNaN(dose)) {
    showToast('Please enter at least a Name and a Dose.');
    const targetInput = document.getElementById(!name ? 'new-drug-name' : 'new-drug-dose');
    if (targetInput) targetInput.focus();
    return;
  }

  // Determine Label based on key
  let catLabel = 'Custom Drugs';
  let catStyleClass = categoryKey;

  if (categoryKey === 'induction') catLabel = 'Induction Agent';
  else if (categoryKey === 'analgesic') catLabel = 'Analgesic';
  else if (categoryKey === 'antibiotic') catLabel = 'Antibiotic';
  else if (categoryKey === 'emergency') catLabel = 'Emergency';
  else if (categoryKey === 'adjunct') catLabel = 'Adjunct';
  else if (categoryKey === 'custom') { catLabel = 'Custom Drugs'; catStyleClass = 'adjunct'; }
  else if (categoryKey === 'other') {
    catLabel = customCategoryName || 'Custom Category';
    catStyleClass = 'adjunct'; // Use generic styling for custom categories
  }

  const newDrug = {
    id: 'custom_' + new Date().getTime(), // Unique ID for deletion
    name: name,
    category: catStyleClass,
    categoryLabel: catLabel,
    defaultDose: dose,
    unit: unit,
    concentration: concentration || 1, // Prevent division by zero if omitted
    concentrationUnit: concUnit,
    useParam: 'weight',
    range: range || `${dose} ${unit}`,
    defaultRoute: 'IV',
    routes: ['IV'],
    isCustomAdded: true
  };

  // 1. Save to Local Storage
  const currentCustoms = JSON.parse(localStorage.getItem('pediatricAnesthesiaCustomDrugs') || '[]');
  currentCustoms.push(newDrug);
  localStorage.setItem('pediatricAnesthesiaCustomDrugs', JSON.stringify(currentCustoms));

  // 2. Add to Runtime Array
  // We need to set the runtime properties that are usually set in the initialization loop
  newDrug.customDoseIV = null;
  newDrug.customDoseIM = null;
  newDrug.customDoseOral = null;
  newDrug.customConcentration = null;
  newDrug.isExpanded = false;
  newDrug.isFavorite = false;
  newDrug.currentRoute = 'IV';

  drugs.push(newDrug);

  // 3. Update InitialDrugs reference (for reset logic)
  initialDrugs.push({
    name: newDrug.name,
    defaultDose: newDrug.defaultDose,
    imDose: undefined,
    oralDose: undefined,
    concentration: newDrug.concentration
  });

  // 4. Refresh UI
  closeAddDrugModal();
  calculateDrugs();
  showToast(`${name} added successfully.`);
}

function deleteCustomDrug(id) {
  showConfirmModal("Remove custom drug?", "Are you sure you want to remove this custom drug? This cannot be undone.", () => _doDeleteCustomDrug(id));
}

/* --- Toast Notification --- */
function showToast(message, duration) {
  duration = duration || 3000;
  let toast = document.getElementById('pedicalc-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'pedicalc-toast';
    toast.style.cssText = 'position:fixed;bottom:30px;left:50%;transform:translateX(-50%) translateY(20px);background:#292524;color:#f5f5f4;padding:12px 20px;border-radius:50px;font-size:0.85em;font-weight:600;z-index:99999;opacity:0;transition:all 0.3s ease;pointer-events:none;max-width:90vw;text-align:center;box-shadow:0 4px 15px rgba(0,0,0,0.3);';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
  }, duration);
}

/* --- Custom Confirm Modal --- */
function showConfirmModal(title, message, onConfirm) {
  let overlay = document.getElementById('pedicalc-confirm-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'pedicalc-confirm-overlay';
    overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:99998;justify-content:center;align-items:center;backdrop-filter:blur(3px);';
    overlay.innerHTML = `
      <div style="background:var(--bg-card);border:1px solid var(--border-color);border-radius:16px;padding:24px;width:90%;max-width:360px;box-shadow:0 20px 40px rgba(0,0,0,0.3);animation:popIn 0.3s var(--anim-bezier);">
        <div id="confirm-modal-title" style="font-size:1.1em;font-weight:700;color:var(--text-primary);margin-bottom:8px;"></div>
        <div id="confirm-modal-msg" style="font-size:0.85em;color:var(--text-secondary);margin-bottom:20px;line-height:1.6;"></div>
        <div style="display:flex;gap:10px;">
          <button id="confirm-modal-cancel" style="flex:1;padding:10px;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-primary);color:var(--text-secondary);font-weight:600;cursor:pointer;font-size:0.9em;">Cancel</button>
          <button id="confirm-modal-ok" style="flex:1;padding:10px;border-radius:10px;border:none;background:var(--reset-color);color:#fff;font-weight:700;cursor:pointer;font-size:0.9em;">Remove</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    document.getElementById('confirm-modal-cancel').addEventListener('click', () => overlay.style.display = 'none');
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });
  }
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-msg').textContent = message;
  overlay.style.display = 'flex';
  const okBtn = document.getElementById('confirm-modal-ok');
  const newOk = okBtn.cloneNode(true); // Remove old listener
  okBtn.parentNode.replaceChild(newOk, okBtn);
  newOk.addEventListener('click', () => {
    overlay.style.display = 'none';
    onConfirm();
  });
}

function _doDeleteCustomDrug(id) {

  // 1. Remove from Local Storage
  let currentCustoms = JSON.parse(localStorage.getItem('pediatricAnesthesiaCustomDrugs') || '[]');
  currentCustoms = currentCustoms.filter(d => d.id !== id);
  localStorage.setItem('pediatricAnesthesiaCustomDrugs', JSON.stringify(currentCustoms));

  // 2. Remove from Runtime Arrays
  const drugIndex = drugs.findIndex(d => d.id === id);
  if (drugIndex > -1) {
    // Remove from drugs array
    drugs.splice(drugIndex, 1);
    // Remove from initialDrugs (needs match by name usually, but we need to be careful with index alignment)
    // Re-creating initialDrugs is safer
    initialDrugs.length = 0; // Clear
    drugs.forEach(d => {
      initialDrugs.push({
        name: d.name,
        defaultDose: d.defaultDose,
        imDose: d.imDose,
        oralDose: d.oralDose,
        concentration: d.concentration
      });
    });
  }

  calculateDrugs();
}

// Check for Android and show prompt
window.addEventListener('load', function () {
  const ua = navigator.userAgent.toLowerCase();
  const isAndroid = ua.indexOf("android") > -1;
  const hasDismissed = localStorage.getItem('pedicalc_android_prompt_dismissed');

  // Only show if Android and NOT dismissed previously
  if (isAndroid && !hasDismissed) {
    setTimeout(function () {
      document.getElementById('android-install-modal').style.display = 'flex';
    }, 3000); // Show after 3 seconds
  }
});

function closeAndroidPrompt() {
  document.getElementById('android-install-modal').style.display = 'none';
}

function dismissAndroidPromptForever() {
  localStorage.setItem('pedicalc_android_prompt_dismissed', 'true');
  closeAndroidPrompt();
}
