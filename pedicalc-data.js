/**
 * Clinical reference datasets for PediCalc.
 */

const drugs = [
  { name: 'Propofol', category: 'induction', categoryLabel: 'Induction Agent', defaultDose: 2, unit: 'mg/kg', concentration: 10, concentrationUnit: 'mg/mL', useParam: 'weight', range: '2-3 mg/kg', defaultRoute: 'IV' },
  { name: 'Thiopentone', category: 'induction', categoryLabel: 'Induction Agent', defaultDose: 5, unit: 'mg/kg', concentration: 25, concentrationUnit: 'mg/mL', useParam: 'weight', range: '4-6 mg/kg', defaultRoute: 'IV' },
  { name: 'Ketamine', category: 'induction', categoryLabel: 'Induction Agent', defaultDose: 2, imDose: 4, oralDose: 6, unit: 'mg/kg', concentration: 50, concentrationUnit: 'mg/mL', useParam: 'weight', range: '1-2 mg/kg IV, 4-6 mg/kg IM, 6-10 mg/kg Oral', defaultRoute: 'IV' },
  { name: 'Etomidate', category: 'induction', categoryLabel: 'Induction Agent', defaultDose: 0.3, unit: 'mg/kg', concentration: 2, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.2-0.3 mg/kg', caution: 'Avoid in sepsis or adrenal suppression risk.', defaultRoute: 'IV' },
  { name: 'Vecuronium', category: 'muscle-relaxant', categoryLabel: 'Muscle Relaxant', defaultDose: 0.1, unit: 'mg/kg', concentration: 1, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.08-0.1 mg/kg', defaultRoute: 'IV' },
  { name: 'Rocuronium', category: 'muscle-relaxant', categoryLabel: 'Muscle Relaxant', defaultDose: 0.6, unit: 'mg/kg', concentration: 10, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.6-1.2 mg/kg', defaultRoute: 'IV' },
  { name: 'Atracurium', category: 'muscle-relaxant', categoryLabel: 'Muscle Relaxant', defaultDose: 0.5, unit: 'mg/kg', concentration: 10, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.4-0.5 mg/kg', defaultRoute: 'IV' },
  { name: 'Cisatracurium', category: 'muscle-relaxant', categoryLabel: 'Muscle Relaxant', defaultDose: 0.1, unit: 'mg/kg', concentration: 2, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.1-0.2 mg/kg', defaultRoute: 'IV' },
  { name: 'Succinylcholine', category: 'muscle-relaxant', categoryLabel: 'Muscle Relaxant', defaultDose: 1.5, imDose: 3, unit: 'mg/kg', concentration: 20, concentrationUnit: 'mg/mL', useParam: 'weight', range: '1-2 mg/kg IV, 3-4 mg/kg IM', caution: 'FDA Black Box Warning: Reserved for emergent use in children (<50kg) due to risk of hyperkalemia/cardiac arrest in undiagnosed myopathies.', defaultRoute: 'IV' },
  { name: 'Fentanyl', category: 'analgesic', categoryLabel: 'Opioid Analgesic', defaultDose: 2, unit: 'mcg/kg', concentration: 50, concentrationUnit: 'mcg/mL', useParam: 'weight', range: '1-3 mcg/kg', defaultRoute: 'IV' },
  { name: 'Morphine', category: 'analgesic', categoryLabel: 'Opioid Analgesic', defaultDose: 0.1, unit: 'mg/kg', concentration: 1, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.05-0.2 mg/kg', defaultRoute: 'IV' },
  { name: 'Tramadol', category: 'analgesic', categoryLabel: 'Analgesic', defaultDose: 1, unit: 'mg/kg', concentration: 50, concentrationUnit: 'mg/mL', useParam: 'weight', range: '1-2 mg/kg', defaultRoute: 'IV' },
  { name: 'Paracetamol', category: 'analgesic', categoryLabel: 'Analgesic', defaultDose: 15, unit: 'mg/kg', concentration: 10, concentrationUnit: 'mg/mL', useParam: 'weight', range: '10-15 mg/kg (max 1g)', maxDose: 1000, caution: 'Dose must be reduced to 7.5 mg/kg for patients <10 kg. Risk of hepatotoxicity in small infants/neonates.', defaultRoute: 'IV' },
  { name: 'Ketorolac', category: 'analgesic', categoryLabel: 'NSAID Analgesic', defaultDose: 0.5, oralDose: 1.0, unit: 'mg/kg', concentration: 30, concentrationUnit: 'mg/mL', useParam: 'weight', range: 'Dose varies significantly by Age/Weight/Route (See Info)', defaultRoute: 'IV' },
  { name: 'Midazolam', category: 'adjunct', categoryLabel: 'Sedative', defaultDose: 0.1, oralDose: 0.5, unit: 'mg/kg', concentration: 1, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.05-0.2 mg/kg IV, 0.5-1 mg/kg Oral', caution: 'Reduced dose or slow titration recommended for infants <10 kg due to prolonged effect/lower clearance.', defaultRoute: 'IV' },
  { name: 'Diazepam', category: 'adjunct', categoryLabel: 'Sedative', defaultDose: 0.2, oralDose: 0.3, unit: 'mg/kg', concentration: 5, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.1-0.3 mg/kg IV, 0.2-0.5 mg/kg Oral', maxDose: 10, caution: 'Max 10mg. Slow IV. Not recommended for neonates.', defaultRoute: 'IV' },
  { name: 'Lorazepam', category: 'adjunct', categoryLabel: 'Sedative', defaultDose: 0.1, oralDose: 0.05, unit: 'mg/kg', concentration: 2, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.05-0.1 mg/kg IV, 0.05 mg/kg Oral', maxDose: 4, caution: 'Max 4mg/dose. Slow IV.', defaultRoute: 'IV' },
  { name: 'Lidocaine (Xylocard)', category: 'adjunct', categoryLabel: 'Local Anesthetic', defaultDose: 1.5, unit: 'mg/kg', concentration: 20, concentrationUnit: 'mg/mL', useParam: 'weight', range: '1-1.5 mg/kg IV', caution: 'Strict total dose of 5 mg/kg. Higher risk of systemic toxicity in neonates/infants <10 kg.', defaultRoute: 'IV' },
  { name: 'Neostigmine', category: 'reversal', categoryLabel: 'Reversal Agent', defaultDose: 0.05, unit: 'mg/kg', concentration: 0.5, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.04-0.08 mg/kg (max 5mg)', maxDose: 5, defaultRoute: 'IV', description: 'Cholinesterase Inhibitor (Muscle Relaxant Reversal)' },
  { name: 'Glycopyrrolate', category: 'adjunct', categoryLabel: 'Anticholinergic', defaultDose: 0.01, unit: 'mg/kg', concentration: 0.2, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.008-0.01 mg/kg', defaultRoute: 'IV', description: 'Muscarinic Antagonist (used with Neostigmine)' },
  { name: 'Sugammadex', category: 'reversal', categoryLabel: 'Reversal Agent', defaultDose: 2, unit: 'mg/kg', concentration: 20, concentrationUnit: 'mg/mL', useParam: 'weight', range: '2-4 mg/kg (routine reversal)', defaultRoute: 'IV', description: 'Selective Relaxant Binding Agent (Rocuronium/Vecuronium Reversal)' },
  { name: 'Naloxone', category: 'reversal', categoryLabel: 'Reversal Agent', defaultDose: 0.1, unit: 'mg/kg', concentration: 0.4, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.1mg/kg (titrate)', maxDose: 2, defaultRoute: 'IV', description: 'Opioid Antagonist (Opioid Reversal)' },
  { name: 'Flumazenil', category: 'reversal', categoryLabel: 'Reversal Agent', defaultDose: 0.01, unit: 'mg/kg', concentration: 0.1, concentrationUnit: 'mg/mL', useParam: 'weight', range: '10 mcg/kg (titrate, max 200mcg)', maxDose: 0.2, defaultRoute: 'IV', description: 'Benzodiazepine Antagonist (Benzodiazepine Reversal)' },
  { name: 'Adrenaline (Epinephrine) Arrest', category: 'emergency', categoryLabel: 'Cardiac Arrest', defaultDose: 10, unit: 'mcg/kg', concentration: 100, concentrationUnit: 'mcg/mL', useParam: 'weight', range: '10 mcg/kg IV (0.1 mL/kg of 1:10,000 = 100 mcg/mL, max 1 mg)', maxDose: 1000, defaultRoute: 'IV' },
  { name: 'Adrenaline (Epinephrine) Anaphylaxis', category: 'emergency', categoryLabel: 'Anaphylaxis (IV)', defaultDose: 1, unit: 'mcg/kg', concentration: 100, concentrationUnit: 'mcg/mL', useParam: 'weight', range: '1 mcg/kg IV (1:10,000 diluted to 10 or 5 mcg/mL)', defaultRoute: 'IV' },
  { name: 'Defibrillation (First Shock)', category: 'emergency', categoryLabel: 'Resuscitation Energy', defaultDose: 2, unit: 'Joules', concentration: 1, concentrationUnit: 'N/A', useParam: 'weight', range: '2 J/kg', defaultRoute: 'External' },
  { name: 'Defibrillation (Subsequent)', category: 'emergency', categoryLabel: 'Resuscitation Energy', defaultDose: 4, unit: 'Joules', concentration: 1, concentrationUnit: 'N/A', useParam: 'weight', range: '4-10 J/kg', defaultRoute: 'External' },
  { name: 'Cardioversion (Sync)', category: 'emergency', categoryLabel: 'Resuscitation Energy', defaultDose: 1, unit: 'Joules', concentration: 1, concentrationUnit: 'N/A', useParam: 'weight', range: '0.5-1 J/kg', defaultRoute: 'External' },
  { name: 'Atropine', category: 'emergency', categoryLabel: 'Bradycardia', defaultDose: 0.02, unit: 'mg/kg', concentration: 0.6, concentrationUnit: 'mg/mL', useParam: 'weight', range: '20 mcg/kg (min 100mcg, max 600mcg)', minDose: 0.1, maxDose: 0.6, defaultRoute: 'IV' },
  { name: 'Lignocaine (Anti-Arrhythmic)', category: 'emergency', categoryLabel: 'Anti-Arrhythmic', defaultDose: 1, unit: 'mg/kg', concentration: 10, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.5-1 mg/kg', defaultRoute: 'IV' },
  { name: 'Magnesium Sulphate', category: 'emergency', categoryLabel: 'Asthma/Torsades', defaultDose: 50, unit: 'mg/kg', concentration: 500, concentrationUnit: 'mg/mL', useParam: 'weight', range: '25-50 mg/kg', caution: 'Infuse over 10-20 minutes.', defaultRoute: 'IV' },
  { name: 'Adenosine 1st Dose', category: 'emergency', categoryLabel: 'SVT', defaultDose: 0.1, unit: 'mg/kg', concentration: 3, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.1 mg/kg (max 6mg)', maxDose: 6, defaultRoute: 'IV' },
  { name: 'Adenosine 2nd Dose', category: 'emergency', categoryLabel: 'SVT', defaultDose: 0.2, unit: 'mg/kg', concentration: 3, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.2 mg/kg (max 12mg)', maxDose: 12, defaultRoute: 'IV' },
  { name: 'Phenylephrine', category: 'emergency', categoryLabel: 'Vasopressor', defaultDose: 5, unit: 'mcg/kg', concentration: 50, concentrationUnit: 'mcg/mL', useParam: 'weight', range: '5-20 mcg/kg', caution: 'Bolus doses of 50-100 mcg can be given. Use for acute hypotension. Titrate dose according to response. Can cause BRADYCARDIA', maxDose: 500, defaultRoute: 'IV' },
  { name: 'Dexamethasone', category: 'steroid', categoryLabel: 'Steroid', defaultDose: 0.15, unit: 'mg/kg', concentration: 4, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.1-0.2 mg/kg (max 8mg)', maxDose: 8, defaultRoute: 'IV' },
  { name: 'Hydrocortisone', category: 'steroid', categoryLabel: 'Steroid', defaultDose: 1, unit: 'mg/kg', concentration: 50, concentrationUnit: 'mg/mL', useParam: 'weight', range: '1-2 mg/kg', defaultRoute: 'IV' },
  { name: 'Ondansetron', category: 'antiemetic', categoryLabel: 'Antiemetic', defaultDose: 0.1, unit: 'mg/kg', concentration: 2, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.05-0.15 mg/kg (max 8mg)', maxDose: 8, defaultRoute: 'IV' },
  { name: 'Metoclopramide', category: 'antiemetic', categoryLabel: 'Antiemetic', defaultDose: 0.15, unit: 'mg/kg', concentration: 5, concentrationUnit: 'mg/mL', useParam: 'weight', range: '0.1-0.2 mg/kg (max 10mg)', maxDose: 10, defaultRoute: 'IV' },
  {
    name: 'Ibuprofen',
    category: 'analgesic',
    categoryLabel: 'NSAID Analgesic',
    defaultDose: 10,
    unit: 'mg/kg',
    concentration: 20,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '5-10 mg/kg/dose Q6-8H',
    caution: 'Contraindicated < 3 months. Risk of renal impairment in dehydrated children. Give with food/milk.',
    routes: ['Oral'],
    defaultRoute: 'Oral',
    ageMinMonths: 3,
    notes: 'Common preparation: 100mg/5mL (20mg/mL). A 10 mg/kg dose is 0.5 mL/kg.'
  },
  {
    name: 'Diclofenac',
    category: 'analgesic',
    categoryLabel: 'NSAID Analgesic',
    defaultDose: 1,
    unit: 'mg/kg',
    concentration: 1,
    concentrationUnit: 'N/A',
    useParam: 'weight',
    range: '1-3 mg/kg/day in 2-3 divided doses (max 75mg)',
    maxDose: 75,
    caution: 'Contraindicated in NSAID hypersensitivity, active GI bleed, or severe renal impairment.',
    routes: ['Rectal'],
    defaultRoute: 'Rectal',
    notes: 'For rectal (suppository) use. Dose is per administration (e.g., 1 mg/kg). Common suppository strengths: 12.5mg, 25mg.'
  },
  {
    name: 'Triclofos',
    category: 'adjunct',
    categoryLabel: 'Sedative',
    defaultDose: 30,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '25-75 mg/kg single dose for sedation',
    caution: 'Use with caution in obstructive sleep apnea or severe hepatic/renal impairment. Monitor cardiorespiratory status.',
    routes: ['Oral'],
    defaultRoute: 'Oral',
    notes: 'Common preparation: Syrup 500mg/5mL (100mg/mL). A 30 mg/kg dose is 0.3 mL/kg. Onset 30-60 min.'
  },
  {
    name: 'Granisetron',
    category: 'antiemetic',
    categoryLabel: 'Antiemetic',
    defaultDose: 20,
    unit: 'mcg/kg',
    concentration: 1000,
    concentrationUnit: 'mcg/mL',
    useParam: 'weight',
    range: '10-40 mcg/kg (IV) for CINV/PONV',
    caution: 'Risk of QT prolongation. Use with caution in patients with pre-existing arrhythmias or electrolyte imbalance.',
    routes: ['IV'],
    defaultRoute: 'IV',
    notes: 'Common preparation: 1mg/1mL ampoule.'
  },
  {
    name: 'Domperidone',
    category: 'antiemetic',
    categoryLabel: 'Prokinetic',
    defaultDose: 0.3,
    unit: 'mg/kg',
    concentration: 1,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '0.2-0.4 mg/kg/dose Q8H',
    maxDose: 10,
    caution: 'BLACK BOX WARNING: Risk of serious cardiac arrhythmias (QT prolongation). Use is heavily discouraged in children (especially < 12 years). Contraindicated in cardiac disease.',
    routes: ['Oral'],
    defaultRoute: 'Oral',
    ageMin: 12,
    notes: 'Dosing for >12 years: 10mg (10mL) Q8H. Common prep: 1mg/mL.'
  },
  {
    name: 'Calcium Gluconate (10%)',
    category: 'emergency',
    categoryLabel: 'Electrolyte',
    defaultDose: 100,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '60-100 mg/kg/dose (0.6-1 mL/kg) (max 2000mg)',
    maxDose: 2000,
    caution: 'Vesicant - risk of tissue necrosis. Administer slowly (5-10 min) via large vein or central line. <strong>CONTRAINDICATION:</strong> Do NOT co-administer with Ceftriaxone in neonates (<28 days).',
    routes: ['IV'],
    defaultRoute: 'IV',
    notes: 'For hyperkalemia (with ECG changes) or symptomatic hypocalcemia.'
  },
  {
    name: 'Sodium Bicarbonate',
    category: 'emergency',
    categoryLabel: 'Alkalinizer',
    defaultDose: 1,
    unit: 'mEq/kg',
    concentration: 1,
    concentrationUnit: 'mEq/mL',
    useParam: 'weight',
    range: '1-2 mEq/kg/dose (Emergency Bolus)',
    caution: 'Ensure adequate ventilation to blow off CO2. Can cause hypernatremia/hyperosmolality. Incompatible with catecholamines & calcium.',
    routes: ['IV'],
    defaultRoute: 'IV',
    description: '<b>Concentrations:</b> 8.4% = 1 mEq/mL; 7.5% ≈ 0.9 mEq/mL.',
    notes: 'Emergency Bolus (no deficit): 1-2 mEq/kg. Calculated Dose (with deficit): 0.3 x Wt(kg) x Base Deficit.',
    specialHandling: 'bicarbonate'
  },
  {
    name: 'Furosemide',
    category: 'adjunct',
    categoryLabel: 'Diuretic',
    defaultDose: 1,
    imDose: 1,
    oralDose: 2,
    unit: 'mg/kg',
    concentration: 10,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '0.5-2 mg/kg/dose (IV/IM), 1-3 mg/kg/dose (Oral)',
    caution: 'Monitor electrolytes (esp. K+) and volume status. Risk of ototoxicity with rapid infusion.',
    routes: ['IV', 'IM', 'Oral'],
    defaultRoute: 'IV'
  },
  {
    name: 'Mannitol (20%)',
    category: 'adjunct',
    categoryLabel: 'Osmotic Diuretic',
    defaultDose: 500,
    unit: 'mg/kg',
    concentration: 200,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '250-1000 mg/kg/dose (1.25-5 mL/kg)',
    caution: 'Must use an IV line filter. Monitor serum osmolality (<320) & electrolytes. Contraindicated in active intracranial bleed.',
    routes: ['IV'],
    defaultRoute: 'IV',
    notes: 'For raised intracranial pressure. Give over 15-30 min.'
  },
  {
    name: 'Pantoprazole',
    category: 'adjunct',
    categoryLabel: 'Proton Pump Inhibitor',
    defaultDose: 1,
    unit: 'mg/kg',
    concentration: 4,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '0.5-2 mg/kg/dose (Max 40mg)',
    maxDose: 40,
    caution: 'Not approved for children < 5 years. Dosing in younger children is off-label and not well-established.',
    routes: ['IV'],
    defaultRoute: 'IV',
    ageMin: 5,
    notes: 'For GERD or stress ulcer prophylaxis. Reconstitute 40mg vial with 10mL NS to get 4mg/mL.'
  },
  {
    name: 'Phenytoin (Loading Dose)',
    category: 'emergency',
    categoryLabel: 'Anticonvulsant',
    defaultDose: 20,
    unit: 'mg/kg',
    concentration: 50,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '15-20 mg/kg (Loading Dose, max 1500mg)',
    maxDose: 1500,
    caution: 'Vesicant. <strong>Dilute in NORMAL SALINE only.</strong> Infuse slowly (1-3 mg/kg/min, max 50/min) with continuous ECG/BP monitoring.',
    routes: ['IV'],
    defaultRoute: 'IV',
    notes: 'For Status Epilepticus (second-line). Do not administer via IM route for loading.'
  },
  {
    name: 'Dantrolene (Ryanodex)',
    category: 'emergency',
    categoryLabel: 'MH Antidote',
    defaultDose: 2.5,
    unit: 'mg/kg',
    concentration: 50,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '2.5 mg/kg IV bolus, repeat as needed (Max 10 mg/kg)',
    caution: 'For Malignant Hyperthermia (Ryanodex). Reconstitute 250mg vial with 5mL sterile water (without bacteriostatic agent). Repeat bolus as needed up to 10 mg/kg total dose. VESICANT.',
    routes: ['IV'],
    defaultRoute: 'IV',
    notes: 'Ryanodex Reconstitution: 250mg vial + 5mL sterile water = 50 mg/mL.'
  }

];

const antibiotics = [
  {
    name: 'Ampicillin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 50,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '50-100 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Mild/Moderate Infection', dose: 50, frequency: 'Q6H', maxPerDose: 2000, note: 'Max daily dose: 12g/day.' },
      { name: 'Severe Infection/Meningitis', dose: 100, frequency: 'Q6H', maxPerDose: 2000, note: 'Max daily dose: 12g/day.' },
      { name: 'Surgical Prophylaxis', dose: 50, frequency: 'Single dose', maxPerDose: 2000 }
    ],
    caution: 'High rate of rash. Not effective against beta-lactamase producing bacteria.',
    info: 'Common indications: Meningitis, severe sepsis, UTIs, intra-abdominal infections. Often used for Listeria in neonates.'
  },
  {
    name: 'Amoxicillin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 15,
    unit: 'mg/kg',
    concentration: 50,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '25-90 mg/kg/day',
    defaultRoute: 'Oral',
    routes: ['Oral'],
    indications: [
      { name: 'Mild/Moderate Infection', dose: 15, frequency: 'Q8H', maxPerDose: 500, note: '45 mg/kg/day divided Q8H.' },
      { name: 'Otitis Media/Sinusitis', dose: 45, frequency: 'Q12H', maxPerDose: 1000, note: 'High-dose 90 mg/kg/day divided Q12H.' },
      { name: 'Severe Infection', dose: 45, frequency: 'Q12H', maxPerDose: 1000, note: 'High-dose 90 mg/kg/day divided Q12H. Max 1g/dose (4g/day).' }
    ],
    caution: 'High incidence of rash, especially with concurrent viral infections.',
    info: 'Common indications: Otitis media, sinusitis, community-acquired pneumonia, streptococcal pharyngitis.'
  },
  {
    name: 'Amoxicillin/Clavulanate',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 15,
    unit: 'mg/kg',
    concentration: 50,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '25-90 mg/kg/day (amox component)',
    defaultRoute: 'Oral',
    routes: ['Oral'],
    indications: [
      { name: 'Standard Dose', dose: 15, frequency: 'Q8H', maxPerDose: 875, note: '45 mg/kg/day divided Q8H (amox component).' },
      { name: 'Higher Dose (Recurrent Otitis)', dose: 45, frequency: 'Q12H', maxPerDose: 875, note: 'High-dose 90 mg/kg/day divided Q12H.' }
    ],
    caution: 'Diarrhea and GI upset are more common due to clavulanate.',
    info: 'Dosing based on amoxicillin component.'
  },
  {
    name: 'Cefazolin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 25,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '25-50 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Surgical Prophylaxis', dose: 25, frequency: 'Single dose', maxPerDose: 2000 },
      { name: 'Treatment', dose: 50, frequency: 'Q8H', maxPerDose: 2000, note: 'Max daily dose 6g/day.' }
    ],
    caution: 'Cross-hypersensitivity with penicillins (approx. 5-10% risk).',
    info: 'Common indications: Surgical prophylaxis, skin and soft tissue infections caused by MSSA.'
  },
  {
    name: 'Cefotaxime',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 50,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '50-75 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Mild/Moderate Infection', dose: 50, frequency: 'Q8H', maxPerDose: 2000 },
      { name: 'Severe Infection/Meningitis', dose: 75, frequency: 'Q6H', maxPerDose: 2000, note: 'Max daily dose 12g/day.' },
      { name: 'Surgical Prophylaxis', dose: 50, frequency: 'Single dose', maxPerDose: 2000 }
    ],
    caution: 'Excellent CNS penetration.',
    info: 'Common indications: Meningitis, serious Gram-negative infections, gonorrhea, sepsis in neonates.'
  },
  {
    name: 'Cefoxitin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 40,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '40-80 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Mild/Moderate Infection', dose: 40, frequency: 'Q6H', maxPerDose: 2000 },
      { name: 'Severe Infection', dose: 80, frequency: 'Q4H', maxPerDose: 2000, note: 'Max daily dose 12g/day.' },
      { name: 'Surgical Prophylaxis', dose: 40, frequency: 'Single dose', maxPerDose: 2000 }
    ],
    caution: 'Good anaerobic coverage. Considered a "cephamycin".',
    info: 'Common indications: Intra-abdominal infections, pelvic inflammatory disease (PID), surgical prophylaxis for colorectal procedures.'
  },
  {
    name: 'Clindamycin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 10,
    unit: 'mg/kg',
    concentration: 150,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '10-40 mg/kg/day',
    defaultRoute: 'IV',
    routes: ['IV', 'Oral'],
    indications: [
      { name: 'Mild/Moderate Infection', dose: 10, frequency: 'Q8H', maxPerDose: 900 },
      { name: 'Severe Infection/MRSA', dose: 10, frequency: 'Q6H', maxPerDose: 900, note: 'Dose is 10mg/kg Q6H (40mg/kg/day). Max 2.7g/day.' },
      { name: 'Surgical Prophylaxis', dose: 10, frequency: 'Single dose', maxPerDose: 900 }
    ],
    caution: 'High risk of causing C. difficile colitis. Not reliable for CNS infections.',
    info: 'Common indications: Anaerobic infections, MRSA skin/soft tissue infections, bone/joint infections.'
  },
  {
    name: 'Gentamicin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 7.5,
    unit: 'mg/kg',
    concentration: 10,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '5-7.5 mg/kg/day',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Standard Dose (Once Daily)', dose: 7.5, frequency: 'Q24H' },
      { name: 'Divided Dosing (Meningitis)', dose: 2.5, frequency: 'Q8H' }
    ],
    caution: 'NEPHROTOXIC and OTOTOXIC. Therapeutic drug monitoring (troughs) required, especially with divided dosing or impaired renal function.',
    info: 'Common indications: Severe Gram-negative infections, sepsis, synergistic therapy for endocarditis.'
  },
  {
    name: 'Metronidazole',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 7.5,
    unit: 'mg/kg',
    concentration: 5,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '7.5-10 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV', 'Oral'],
    indications: [
      { name: 'Anaerobic Infections', dose: 7.5, frequency: 'Q8H', maxPerDose: 500 },
      { name: 'C. difficile Colitis', dose: 10, frequency: 'Q8H (Oral)', maxPerDose: 500 },
      { name: 'Surgical Prophylaxis', dose: 7.5, frequency: 'Single dose', maxPerDose: 500, note: 'Max daily 4g.' }
    ],
    caution: 'Causes disulfiram-like reaction with alcohol. Metallic taste common.',
    info: 'Common indications: Anaerobic infections (intra-abdominal, brain abscess), C. difficile colitis.'
  },
  {
    name: 'Vancomycin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 15,
    unit: 'mg/kg',
    concentration: 5,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '15-20 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Standard Dose', dose: 15, frequency: 'Q6-8H', maxPerDose: 1000 },
      { name: 'Severe Infection/Meningitis', dose: 20, frequency: 'Q6-8H', maxPerDose: 1000, note: 'Dosing should be guided by serum troughs or AUC/MIC.' }
    ],
    caution: 'NEPHROTOXIC and OTOTOXIC. Requires therapeutic drug monitoring.',
    info: 'Common indications: MRSA infections, serious infections in penicillin-allergic patients.'
  },
  {
    name: 'Piperacillin/Tazobactam (Zosyn)',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 100,
    unit: 'mg/kg',
    concentration: 40,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '80-100 mg/kg/dose',
    defaultRoute: 'IV',
    routes: ['IV'],
    indications: [
      { name: 'Standard Dose', dose: 80, frequency: 'Q8H', maxPerDose: 4000 },
      { name: 'Severe Infection', dose: 100, frequency: 'Q6H', maxPerDose: 4000, note: 'Max 4g (pip) per dose. Max daily 16g (pip).' },
      { name: 'Surgical Prophylaxis', dose: 80, frequency: 'Single dose', maxPerDose: 4000 }
    ],
    caution: 'Broad-spectrum use can lead to C. diff and fungal superinfections. Contains significant sodium load.',
    info: 'Common indications: Broad-spectrum coverage for hospital-acquired pneumonia, intra-abdominal infections, febrile neutropenia.'
  },
  {
    name: 'Ceftriaxone',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 75,
    unit: 'mg/kg',
    concentration: 100,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '50-100 mg/kg/day',
    defaultRoute: 'IV',
    routes: ['IV', 'IM'],
    indications: [
      { name: 'Sepsis/Severe Infection', dose: 75, frequency: 'Q24H', maxPerDose: 4000, note: 'Max daily dose: 4000mg/day.' },
      { name: 'Meningitis', dose: 50, frequency: 'Q12H', maxPerDose: 2000, note: '100 mg/kg/day divided Q12H (or 100 mg/kg Q24H). Max 2g/dose, 4g/day.' }
    ],
    caution: '<strong>CONTRAINDICATION:</strong> Do NOT co-administer with IV calcium in neonates (<28 days) due to risk of fatal precipitate. Avoid in hyperbilirubinemic neonates.',
    info: 'Commonly reconstituted 1g vial with 9.6mL sterile water to get 100mg/mL.'
  },
  {
    name: 'Amikacin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 15,
    unit: 'mg/kg',
    concentration: 50,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '15-22.5 mg/kg/day',
    defaultRoute: 'IV',
    routes: ['IV', 'IM'],
    indications: [
      { name: 'Standard Dose (Once Daily)', dose: 15, frequency: 'Q24H' },
      { name: 'Neonatal Sepsis (Term)', dose: 15, frequency: 'Q24H' }
    ],
    caution: '<strong>NEPHROTOXIC and OTOTOXIC.</strong> Requires therapeutic drug monitoring (TDM). Adjust dose in renal impairment.',
    info: 'Aminoglycoside. Common preps: 100mg/2mL (50mg/mL) or 500mg/2mL (250mg/mL). Neonatal dosing varies significantly by gestational/postnatal age.'
  },
  {
    name: 'Azithromycin',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 10,
    unit: 'mg/kg',
    concentration: 40,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '10-12 mg/kg/day',
    defaultRoute: 'Oral',
    routes: ['Oral'],
    indications: [
      { name: 'Pneumonia / Otitis Media', dose: 10, frequency: 'Q24H (for 3-5 days)', maxPerDose: 500, note: 'Max daily dose: 500mg/day.' },
      { name: 'Pharyngitis', dose: 12, frequency: 'Q24H (for 5 days)', maxPerDose: 500, note: 'Max daily dose: 500mg/day.' }
    ],
    caution: 'Risk of QT prolongation. Use with caution in patients with cardiac arrhythmias.',
    info: 'Macrolide. Common preps: 100mg/5mL or 200mg/5mL (40mg/mL). A 10mg/kg dose from 200mg/5mL prep is 0.25 mL/kg.'
  },
  {
    name: 'Cefixime',
    category: 'antibiotic',
    categoryLabel: 'Antibiotic',
    defaultDose: 8,
    unit: 'mg/kg',
    concentration: 20,
    concentrationUnit: 'mg/mL',
    useParam: 'weight',
    range: '8-20 mg/kg/day',
    defaultRoute: 'Oral',
    routes: ['Oral'],
    indications: [
      { name: 'Standard Dose (UTI/Otitis)', dose: 8, frequency: 'Q24H', maxPerDose: 400, note: 'Max daily dose: 400mg/day.' },
      { name: 'Typhoid Fever', dose: 10, frequency: 'Q12H', maxPerDose: 200, note: 'Max daily dose: 400mg/day.' }
    ],
    caution: 'Hypersensitivity risk in penicillin-allergic patients. Not recommended for children < 6 months.',
    ageMin: 0.5,
    info: 'Oral 3rd-gen cephalosporin. Common preps: 50mg/5mL or 100mg/5mL (20mg/mL). An 8mg/kg dose from 100mg/5mL prep is 0.4 mL/kg.'
  }
];

const normalValuesData = [
  {
    key: 'preterm',
    name: 'Preterm Neonate (<1kg)',
    ageMinMonths: 0,
    ageMaxMonths: 0,
    hr: '100-205',
    rr: '30-53',
    sbp: '39-59',
    dbp: '16-36',
    map: '28-42',
    hgb: '13.5-20.5', plt: '150-450', glucose: '< 45', uo: '1-2'
  },
  {
    key: 'term',
    name: 'Term Neonate',
    // FIXED: Changed 0.9 to 1 to close the gap with Infant group
    ageMinMonths: 0,
    ageMaxMonths: 1,
    hr: '100-205',
    rr: '30-53',
    sbp: '67-84',
    dbp: '35-53',
    map: '45-60',
    hgb: '14.0-22.0', plt: '150-450', glucose: '< 60', uo: '1-2'
  },
  {
    key: 'infant',
    name: 'Infant (1-12m)',
    ageMinMonths: 1,
    ageMaxMonths: 12,
    hr: '100-180',
    rr: '30-53',
    sbp: '72-104',
    dbp: '37-56',
    map: '50-62',
    hgb: '10.5-13.5', plt: '200-475', glucose: '< 60', uo: '1-2'
  },
  {
    key: 'toddler',
    name: 'Toddler (1-2y)',
    ageMinMonths: 12,
    ageMaxMonths: 36,
    hr: '98-140',
    rr: '22-37',
    sbp: '86-106',
    dbp: '42-63',
    map: '49-62',
    hgb: '11.0-13.0', plt: '180-450', glucose: '< 60', uo: '1.0'
  },
  {
    key: 'preschool',
    name: 'Preschool (3-5y)',
    ageMinMonths: 36,
    ageMaxMonths: 72,
    hr: '80-120',
    rr: '20-37',
    sbp: '89-112',
    dbp: '46-72',
    map: '58-69',
    hgb: '11.5-14.5', plt: '180-450', glucose: '< 60', uo: '1.0'
  },
  {
    key: 'school_6_7',
    name: 'School-age (6-9y)',
    ageMinMonths: 72,
    ageMaxMonths: 120,
    hr: '75-118',
    rr: '18-25',
    sbp: '97-115',
    dbp: '57-76',
    map: '66-72',
    hgb: '11.5-15.5', plt: '150-400', glucose: '< 60', uo: '0.5-1'
  },
  {
    key: 'school_10_12',
    name: 'School-age (10-12y)',
    ageMinMonths: 120,
    ageMaxMonths: 156,
    hr: '75-118',
    rr: '18-25',
    sbp: '102-120',
    dbp: '61-80',
    map: '71-79',
    hgb: '11.5-15.5', plt: '150-400', glucose: '< 60', uo: '0.5-1'
  },
  {
    key: 'adolescent',
    name: 'Adolescent (12-15y)',
    ageMinMonths: 156,
    ageMaxMonths: 240,
    hr: '60-100',
    rr: '12-20',
    sbp: '110-131',
    dbp: '64-83',
    map: '73-84',
    hgb: '12.0-16.0', plt: '150-400', glucose: '< 70', uo: '0.5'
  }
];

const infusionDrugs = [
  {
    name: 'Adrenaline (Epinephrine) Infusion', category: 'infusion', categoryLabel: 'Vasopressor Infusion', isExpanded: false,
    loadingDose: { dose: 0, unit: 'mcg/kg', note: 'Not typically used as a loading dose for infusions' },
    infusionDoseRange: { min: 0.1, max: 1, unit: 'mcg/kg/min' },
    defaultDose: 0.1, currentDose: 0.1,
    defaultDilutionAmount: 4, defaultDilutionUnit: 'mg', defaultDilutionVol: 50,
    currentDilutionAmount: 4, currentDilutionUnit: 'mg', currentDilutionVol: 50,
    caution: 'VESICANT - High risk of tissue necrosis if extravasation occurs. Use central line if possible. Have phentolamine ready for infiltration management.',
    notes: 'Standard prep: 4 mg in 50 mL (80 mcg/mL). 1 mL/h = 1.33 mcg/kg/min for 1 kg pt.'
  },
  {
    name: 'Noradrenaline (Norepinephrine) Infusion', category: 'infusion', categoryLabel: 'Vasopressor Infusion', isExpanded: false,
    loadingDose: { dose: 0, unit: 'mcg/kg', note: 'Not typically used as a loading dose' },
    infusionDoseRange: { min: 0.05, max: 2, unit: 'mcg/kg/min' },
    defaultDose: 0.05, currentDose: 0.05,
    defaultDilutionAmount: 4, defaultDilutionUnit: 'mg', defaultDilutionVol: 50,
    currentDilutionAmount: 4, currentDilutionUnit: 'mg', currentDilutionVol: 50,
    caution: 'POTENT VESICANT - Must be administered through a central line if possible. If peripheral, use large proximal vein with frequent monitoring.',
    notes: 'Standard prep: 4 mg in 50 mL (80 mcg/mL). 1 mL/h = 1.33 mcg/kg/min for 1 kg pt.'
  },
  {
    name: 'Dexmedetomidine (Precedex) Infusion', category: 'infusion', categoryLabel: 'Sedative Infusion', isExpanded: false,
    loadingDose: { dose: 0.5, unit: 'mcg/kg', note: 'Bolus: 0.5-1 mcg/kg over 10 mins' },
    infusionDoseRange: { min: 0.2, max: 1, unit: 'mcg/kg/hr' },
    defaultDose: 0.5, currentDose: 0.5,
    defaultDilutionAmount: 100, defaultDilutionUnit: 'mcg', defaultDilutionVol: 50,
    currentDilutionAmount: 100, currentDilutionUnit: 'mcg', currentDilutionVol: 50,
    caution: 'Causes bradycardia. Monitor hemodynamics closely. Withdrawal symptoms possible after prolonged use (>24 hours).',
    notes: 'Standard prep: 100 mcg in 50 mL (2 mcg/mL). Does not cause significant respiratory depression.',
    specialHandling: 'dexmed',
    bolusTime: 10
  },
  {
    name: 'Fentanyl Infusion', category: 'infusion', categoryLabel: 'Opioid Analgesic Infusion', isExpanded: false,
    loadingDose: { dose: 1, unit: 'mcg/kg', note: '1-2 mcg/kg bolus before starting infusion' },
    infusionDoseRange: { min: 1, max: 5, unit: 'mcg/kg/hr' },
    defaultDose: 1, currentDose: 1,
    defaultDilutionAmount: 500, defaultDilutionUnit: 'mcg', defaultDilutionVol: 50,
    currentDilutionAmount: 500, currentDilutionUnit: 'mcg', currentDilutionVol: 50,
    caution: 'Respiratory depression risk. Monitor respiratory status continuously. Have naloxone available. Chest wall rigidity possible with rapid bolus.',
    notes: 'Standard prep: 500 mcg in 50 mL (10 mcg/mL). For non-intubated patients, use lowest effective dose and monitor closely.'
  },
  {
    name: 'Dopamine Infusion', category: 'infusion', categoryLabel: 'Inotrope/Vasopressor', isExpanded: false,
    loadingDose: { dose: 0, unit: 'mcg/kg', note: 'Loading dose not typically used.' },
    infusionDoseRange: { min: 2, max: 20, unit: 'mcg/kg/min' },
    defaultDose: 5, currentDose: 5,
    defaultDilutionAmount: 200, defaultDilutionUnit: 'mg', defaultDilutionVol: 50,
    currentDilutionAmount: 200, currentDilutionUnit: 'mg', currentDilutionVol: 50,
    caution: 'POTENT VESICANT - Must be administered through a central line. Can cause tachycardia and arrhythmias.',
    notes: 'Standard prep: 200 mg in 50 mL (4000 mcg/mL). Dose-dependent effects: 2-5 (renal), 5-10 (inotropic), >10 (vasopressor).'
  },
  {
    name: 'Dobutamine Infusion', category: 'infusion', categoryLabel: 'Inotrope Infusion', isExpanded: false,
    loadingDose: { dose: 0, unit: 'mcg/kg', note: 'Loading dose not typically used.' },
    infusionDoseRange: { min: 2, max: 20, unit: 'mcg/kg/min' },
    defaultDose: 5, currentDose: 5,
    defaultDilutionAmount: 250, defaultDilutionUnit: 'mg', defaultDilutionVol: 50,
    currentDilutionAmount: 250, currentDilutionUnit: 'mg', currentDilutionVol: 50,
    caution: 'Can cause tachycardia, arrhythmias, and hypotension. Monitor HR and BP closely.',
    notes: 'Standard prep: 250 mg in 50 mL (5000 mcg/mL). Primarily a beta-1 agonist.'
  },
  {
    name: 'Vasopressin Infusion', category: 'infusion', categoryLabel: 'Vasopressor Infusion', isExpanded: false,
    loadingDose: { dose: 0, unit: 'units/kg', note: 'Loading dose not typically used for shock.' },
    infusionDoseRange: { min: 0.01, max: 0.48, unit: 'units/kg/hr' }, // This is 0.2 - 8 mU/kg/min
    defaultDose: 0.01, currentDose: 0.01,
    defaultDilutionAmount: 5, defaultDilutionUnit: 'units', defaultDilutionVol: 50,
    currentDilutionAmount: 5, currentDilutionUnit: 'units', currentDilutionVol: 50,
    caution: 'POTENT VESICANT - Must use central line. Risk of peripheral and splanchnic ischemia. Monitor for limb perfusion and urine output.',
    notes: 'Standard prep: 5 units in 50 mL (0.1 units/mL). Dose range corresponds to 0.2 - 8 milliunits/kg/min. Not standard to use "mg" or "mcg" for dilution unit.'
  },
  {
    name: 'Salbutamol Infusion',
    category: 'infusion',
    categoryLabel: 'Bronchodilator Infusion',
    isExpanded: false,
    loadingDose: {
      dose: 15,
      unit: 'mcg/kg',
      note: 'Optional: 15 mcg/kg over 10 minutes'
    },
    infusionDoseRange: {
      min: 0.1,
      max: 1,
      unit: 'mcg/kg/min'
    },
    defaultDose: 0.1,
    currentDose: 0.1,
    defaultDilutionAmount: 5,
    defaultDilutionUnit: 'mg',
    defaultDilutionVol: 50,
    currentDilutionAmount: 5,
    currentDilutionUnit: 'mg',
    currentDilutionVol: 50,
    caution: 'Requires continuous cardiac monitoring. Causes significant tachycardia and hypokalemia. Use with caution in cardiac disease.',
    notes: 'Standard prep: 5 mg in 50 mL (100 mcg/mL). For severe status asthmaticus unresponsive to nebulizers or for hyperkalemia.'
  },
  {
    name: 'Propofol Infusion', category: 'infusion', categoryLabel: 'TIVA / Sedation', isExpanded: false,
    loadingDose: { dose: 1, unit: 'mg/kg', note: 'Induction: 1-2.5 mg/kg. Titrate to effect.' },
    infusionDoseRange: { min: 100, max: 300, unit: 'mcg/kg/min' },
    defaultDose: 150, currentDose: 150,
    defaultDilutionAmount: 500, defaultDilutionUnit: 'mg', defaultDilutionVol: 50,
    currentDilutionAmount: 500, currentDilutionUnit: 'mg', currentDilutionVol: 50,
    caution: 'Strict asepsis required. Monitor for respiratory depression and hypotension. Pain on injection.',
    notes: 'Standard 1% Propofol = 10 mg/mL (500mg in 50mL). Usually administered undiluted (Neat).'
  }

];
const localAnesthetics = [
  { name: 'Lignocaine (Plain)', maxDose: 4.5, unit: 'mg/kg', caution: 'Without epinephrine' },
  { name: 'Lignocaine (With Epinephrine)', maxDose: 7, unit: 'mg/kg', caution: 'With epinephrine 1:200,000' },
  { name: 'Bupivacaine (Plain)', maxDose: 2, unit: 'mg/kg', caution: 'Without epinephrine' },
  { name: 'Bupivacaine (With Epinephrine)', maxDose: 3, unit: 'mg/kg', caution: 'With epinephrine 1:200,000' },
  { name: 'Levobupivacaine', maxDose: 2, unit: 'mg/kg', caution: 'Maximum recommended dose' },
  { name: 'Ropivacaine', maxDose: 3, unit: 'mg/kg', caution: 'Maximum recommended dose' }
];

// Data for Real-Time Calculator (ID mapping)
const laCalcData = {
  // Custom Agents
  'ropivacaine-custom': { name: 'Ropivacaine', type: 'custom', maxMgPerKg: 3.0, defaultConc: 0.2, defaultUnit: '%' },
  'bupivacaine-custom': { name: 'Bupivacaine (Plain)', type: 'custom', maxMgPerKg: 2.0, defaultConc: 0.25, defaultUnit: '%' },
  'levobupivacaine-custom': { name: 'Levobupivacaine', type: 'custom', maxMgPerKg: 2.0, defaultConc: 0.25, defaultUnit: '%' },
  'lidocaine-custom': { name: 'Lidocaine (Plain)', type: 'custom', maxMgPerKg: 4.5, defaultConc: 1.0, defaultUnit: '%' },

  // Fixed Combinations (Adrenaline)
  'lidocaine-epi-0.5': { name: 'Lidocaine 0.5% + Adr', type: 'fixed', maxMgPerKg: 7.0, mgPerMl: 5 },
  'lidocaine-epi-1': { name: 'Lidocaine 1% + Adr', type: 'fixed', maxMgPerKg: 7.0, mgPerMl: 10 },
  'lidocaine-epi-2': { name: 'Lidocaine 2% + Adr', type: 'fixed', maxMgPerKg: 7.0, mgPerMl: 20 },
  'bupivacaine-epi-0.25': { name: 'Bupi 0.25% + Adr', type: 'fixed', maxMgPerKg: 3.0, mgPerMl: 2.5 }
};

const dilutionTiers = {
  'Fentanyl': [50, 10, 5], 'Atropine': [0.6, 0.1], 'Glycopyrrolate': [0.2, 0.04],
  'Ondansetron': [2, 1], 'Vecuronium': [1, 0.5], 'Atracurium': [10, 5, 2.5],
  'Cisatracurium': [2, 1, 0.5],
  'Adrenaline (Epinephrine) Arrest': [100, 10],
  'Adrenaline (Epinephrine) Anaphylaxis': [100, 10, 5]
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    drugs,
    antibiotics,
    normalValuesData,
    infusionDrugs,
    localAnesthetics,
    laCalcData,
    dilutionTiers
  };
}
