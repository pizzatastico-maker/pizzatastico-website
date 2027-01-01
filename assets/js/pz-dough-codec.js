/**
 * Pizzatastico Pure-JS Display Math, Schedule Builder & Compact Share Codec (v2.7.0)
 *
 * Security & IP boundaries:
 *  - ZERO PDE physics, ZERO Rosso/Schoolfield kinetics, ZERO Fermi-Dirac flour kernels.
 *  - Uses strictly linear Baker's percentage mass balance + pre-computed calc* values
 *    already persisted in Firestore SavedRecipe / ActiveSession documents.
 *  - Strict input clamping, bounded hash size (<= 8192 chars), and streaming
 *    decompression guard (<= 32768 bytes) against zip bombs.
 */

const MAX_HASH_LENGTH = 8192;
const MAX_DECOMPRESSED_BYTES = 32768;
const GRAMS_PER_OZ = 28.349523125;

const I18N = {
  de: {
    yeast_cy: 'Frischhefe',
    yeast_idy: 'Trockenhefe (IDY)',
    yeast_ady: 'Aktive Trockenhefe (ADY)',
    yeast_licoli: 'Licoli (100% Sauerteig)',
    yeast_lm: 'Lievito Madre (50% Sauerteig)',
    pref_none: 'Direktteig',
    pref_poolish: 'Poolish (100%)',
    pref_biga: 'Biga (45%)',
    style_neapolitan: 'Napoletana',
    style_teglia: 'Teglia / Blechpizza',
    style_ny: 'New York Style',
    style_classic: 'Klassische Pizza',
    ing_flour: 'Mehl gesamt',
    ing_water: 'Wasser gesamt',
    ing_salt: 'Salz',
    ing_yeast: 'Hefe',
    ing_oil: 'Olivenöl',
    ing_sugar: 'Zucker / Honig',
    ing_malt: 'Enzymaktives Backmalz',
    ing_pref_flour: 'Vorteig-Mehl',
    ing_pref_water: 'Vorteig-Wasser',
    ing_pref_yeast: 'Vorteig-Hefe',
    ing_main_flour: 'Restmehl',
    ing_main_water: 'Restwasser',
    ing_main_yeast: 'Auffrisch-Hefe',
    ing_ripe_pref: 'Reifer Vorteig',
    ing_via_pref: 'über Vorteig',
    ing_starter: 'Aktiver Starter',
    ing_fresh_flour: 'Frisches Mehl',
    ing_fresh_water: 'Frisches Schüttwasser',
    ing_refresh_seed: 'Anstellgut (Starter)',
    ing_refresh_flour: 'Auffrisch-Mehl',
    ing_refresh_water: 'Auffrisch-Wasser',
    stage_refresh: 'Stufe 0 · Starter auffrischen',
    stage_pref: 'Stufe 1 · Vorteig ({type})',
    stage_sourdough_main: 'Stufe 2 · Hauptteig (mit aktivem Starter)',
    stage_main: 'Stufe 2 · Hauptteig',
    stage_direct: 'Zutaten (Direktteig)',
    stage_blend: 'Mehlmischung (Gesamtanteil)',
    flour_t00: 'Tipo 00',
    flour_t0: 'Tipo 0',
    flour_t1: 'Tipo 1',
    flour_t2: 'Tipo 2',
    flour_int: 'Vollkorn (Integrale)',
    flour_sem: 'Semola Rimacinata',
    ph_pref_mix: '{type} ansetzen',
    ph_pref_mix_poolish: 'Vorteig-Mehl, Vorteig-Wasser und Vorteig-Hefe für {type} verrühren und abgedeckt reifen lassen.',
    ph_pref_mix_biga: 'Vorteig-Mehl, Vorteig-Wasser und Vorteig-Hefe für {type} nur kurz locker-flockig vermengen und abgedeckt reifen lassen.',
    ph_pref_ferment: '{type}-Reife',
    ph_pref_ferment_desc: 'Der Vorteig reift {hours} Std. bei {temp} für maximale Aromatik und Triebkraft.',
    ph_starter_feed: 'Starter auffrischen',
    ph_starter_feed_desc: 'Anstellgut mit Mehl und Wasser verrühren ({total} → {active} für den Teig + {reserve} Reserve zurück ins Glas).',
    ph_starter_rise: 'Starter reift am Peak',
    ph_starter_rise_desc: 'Der aufgefrischte Starter reift {hours} Std. bei {temp} bis zum Triebkraft-Peak.',
    ph_knead_main: 'Hauptteig kneten',
    ph_knead_direct: 'Teig kneten & ansetzen',
    ph_knead_desc_pref: 'Reifen Vorteig mit Restmehl, Restwasser, Salz und ggf. weiteren Zutaten glatt verkneten.',
    ph_knead_desc_sd: 'Aktiven Sauerteig mit frischem Mehl, Schüttwasser und Salz geschmeidig verkneten.',
    ph_knead_desc_direct: 'Alle Zutaten nach Plan abwiegen und zu einem glatten, elastischen Teig verkneten.',
    ph_bulk: 'Stockgare (Raumtemperatur)',
    ph_bulk_desc: 'Der Teig ruht luftdicht verschlossen als Ganzes.',
    ph_shape_fridge: 'Ballen formen & kaltstellen',
    ph_shape_fridge_desc: 'Teig abstechen, straff zu {balls} Ballen schleifen und luftdicht in der Ballenbox in den Kühlschrank ({temp}) stellen.',
    ph_fridge_balls: 'Ballen-Kaltgare im Kühlschrank',
    ph_fridge_balls_desc: 'Die geformten Ballen reifen bei {temp} ruhig in der geschlossenen Ballenbox.',
    ph_fridge_out_balls: 'Ballenbox aus dem Kühlschrank holen',
    ph_fridge_out_balls_desc: 'Ballenbox geschlossen aus dem Kühlschrank nehmen und bei {temp} stehen lassen (nicht mehr neu schleifen!).',
    ph_ball_appretto: 'Aufwärmen & Stückgare in der Box',
    ph_ball_appretto_desc: 'Die Ballen wärmen in der geschlossenen Box schonend auf {temp} auf und vollenden ihre Stückgare.',
    ph_fridge_in: 'In den Kühlschrank stellen',
    ph_fridge_in_desc: 'Luftdicht verschließen und in den Kühlschrank stellen.',
    ph_cold: 'Kühlschrankgare',
    ph_cold_desc: 'Reifeprozess bei niedriger Temperatur zur Aroma- und Kleberentwicklung.',
    ph_fridge_out: 'Aus dem Kühlschrank holen',
    ph_fridge_out_desc: 'Teig vor dem Formen auf Raumtemperatur kommen lassen.',
    ph_acclimation: 'Akklimatisierung (Raumtemperatur)',
    ph_acclimation_desc: 'Teig vor dem Formen auf Raumtemperatur kommen lassen.',
    ph_shape: 'Ballen formen',
    ph_shape_desc: 'Teiglinge abwiegen, schonend rundschleifen und luftdicht in die Ballenbox setzen.',
    ph_appretto: 'Stückgare (Ballenbox)',
    ph_appretto_desc: 'Die Teigballen ruhen luftdicht verschlossen bis zum Backen.',
    ph_bake: 'Pizza backen',
    ph_bake_desc: 'Ofen rechtzeitig vorheizen, Teiglinge vorsichtig öffnen und backen!',
    p_temp: 'Temperatur',
    p_room_temp: 'Raumtemperatur',
    p_dur: 'Dauer',
    p_count: 'Anzahl',
    p_weight: 'Gewicht',
    p_target: 'Ziel-Uhrzeit',
    p_heat: 'Backhitze',
    p_preheat: 'Ofen vorheizen',
    p_preheat_val: '45 Min. vorher',
    p_baketime: 'Backzeit je Pizza',
    unit_hrs: 'Std.',
    unit_pcs: 'Stk.',
    bake_7_9: 'ca. 7–9 Min.',
    bake_5_7: 'ca. 5–7 Min.',
    bake_4_5: 'ca. 4–5 Min.',
    bake_3_4: 'ca. 3–4 Min.',
    bake_2_3: 'ca. 2–3 Min.',
    bake_90_120: 'ca. 90–120 Sek.',
    bake_60_90: 'ca. 60–90 Sek.'
  },
  en: {
    yeast_cy: 'Fresh Yeast',
    yeast_idy: 'Instant Dry Yeast (IDY)',
    yeast_ady: 'Active Dry Yeast (ADY)',
    yeast_licoli: 'Licoli (100% Sourdough)',
    yeast_lm: 'Lievito Madre (50% Sourdough)',
    pref_none: 'Direct Dough',
    pref_poolish: 'Poolish (100%)',
    pref_biga: 'Biga (45%)',
    style_neapolitan: 'Neapolitan',
    style_teglia: 'Teglia / Pan Pizza',
    style_ny: 'New York Style',
    style_classic: 'Classic Pizza',
    ing_flour: 'Total Flour',
    ing_water: 'Total Water',
    ing_salt: 'Salt',
    ing_yeast: 'Yeast',
    ing_oil: 'Olive Oil',
    ing_sugar: 'Sugar / Honey',
    ing_malt: 'Diastatic Malt',
    ing_pref_flour: 'Preferment Flour',
    ing_pref_water: 'Preferment Water',
    ing_pref_yeast: 'Preferment Yeast',
    ing_main_flour: 'Remaining Flour',
    ing_main_water: 'Remaining Water',
    ing_main_yeast: 'Main Dough Yeast',
    ing_ripe_pref: 'Ripe Preferment',
    ing_via_pref: 'via preferment',
    ing_starter: 'Active Starter',
    ing_fresh_flour: 'Fresh Flour',
    ing_fresh_water: 'Fresh Water',
    ing_refresh_seed: 'Seed Starter',
    ing_refresh_flour: 'Refresh Flour',
    ing_refresh_water: 'Refresh Water',
    stage_refresh: 'Stage 0 · Starter Refreshment',
    stage_pref: 'Stage 1 · Preferment ({type})',
    stage_sourdough_main: 'Stage 2 · Main Dough (with Active Starter)',
    stage_main: 'Stage 2 · Main Dough',
    stage_direct: 'Ingredients (Direct Dough)',
    stage_blend: 'Flour Blend (Total Share)',
    flour_t00: 'Tipo 00',
    flour_t0: 'Tipo 0',
    flour_t1: 'Tipo 1',
    flour_t2: 'Tipo 2',
    flour_int: 'Whole Wheat (Integrale)',
    flour_sem: 'Semola Rimacinata',
    ph_pref_mix: 'Mix {type}',
    ph_pref_mix_poolish: 'Stir preferment flour, water, and yeast for {type} and ferment covered.',
    ph_pref_mix_biga: 'Lightly toss preferment flour, water, and yeast for {type} until shaggy (do not knead) and ferment covered.',
    ph_pref_ferment: '{type} Fermentation',
    ph_pref_ferment_desc: 'Preferment matures for {hours} h at {temp} for flavor and strength.',
    ph_starter_feed: 'Refresh Starter',
    ph_starter_feed_desc: 'Mix seed starter, flour, and water ({total} → {active} for dough + {reserve} jar reserve).',
    ph_starter_rise: 'Starter Peak Rise',
    ph_starter_rise_desc: 'Refreshed starter rises for {hours} h at {temp} until peak activity.',
    ph_knead_main: 'Knead Main Dough',
    ph_knead_direct: 'Knead & Mix Dough',
    ph_knead_desc_pref: 'Knead ripe preferment with remaining flour, water, salt, and extras until smooth.',
    ph_knead_desc_sd: 'Knead active sourdough starter with fresh flour, water, and salt until smooth.',
    ph_knead_desc_direct: 'Weigh all ingredients accurately and knead into a smooth, elastic dough.',
    ph_bulk: 'Bulk Fermentation (Room Temp)',
    ph_bulk_desc: 'Bulk dough rests airtight as a single mass.',
    ph_shape_fridge: 'Ball & Refrigerate',
    ph_shape_fridge_desc: 'Divide and shape {balls} tight dough balls into an airtight box and refrigerate ({temp}).',
    ph_fridge_balls: 'Cold Ball Proof (Fridge)',
    ph_fridge_balls_desc: 'Shaped dough balls mature calmly at {temp} inside the sealed box.',
    ph_fridge_out_balls: 'Remove Ball Box from Fridge',
    ph_fridge_out_balls_desc: 'Take the sealed ball box out of the fridge at {temp} (do not re-ball!).',
    ph_ball_appretto: 'Warm-Up & Final Ball Proof',
    ph_ball_appretto_desc: 'Balls gently warm up to {temp} in the closed box and finish proofing.',
    ph_fridge_in: 'Place in Refrigerator',
    ph_fridge_in_desc: 'Seal airtight and transfer bulk dough into the refrigerator.',
    ph_cold: 'Cold Fermentation',
    ph_cold_desc: 'Slow cold maturation for complex flavor and extensible gluten.',
    ph_fridge_out: 'Remove from Refrigerator',
    ph_fridge_out_desc: 'Let dough block warm up before shaping balls.',
    ph_acclimation: 'Acclimation (Room Temp)',
    ph_acclimation_desc: 'Dough block warms toward room temperature prior to balling.',
    ph_shape: 'Shape Dough Balls',
    ph_shape_desc: 'Divide dough, gently round into tight balls without over-kneading, and place in box.',
    ph_appretto: 'Final Proof (Ball Box)',
    ph_appretto_desc: 'Dough balls rest airtight until baking.',
    ph_bake: 'Bake Pizza',
    ph_bake_desc: 'Preheat oven early, gently stretch dough balls, and bake!',
    p_temp: 'Temperature',
    p_room_temp: 'Room Temp',
    p_dur: 'Duration',
    p_count: 'Count',
    p_weight: 'Ball Weight',
    p_target: 'Target Time',
    p_heat: 'Baking Heat',
    p_preheat: 'Preheat Oven',
    p_preheat_val: '45 min prior',
    p_baketime: 'Bake Time / Pizza',
    unit_hrs: 'h',
    unit_pcs: 'pcs',
    bake_7_9: 'approx. 7–9 min',
    bake_5_7: 'approx. 5–7 min',
    bake_4_5: 'approx. 4–5 min',
    bake_3_4: 'approx. 3–4 min',
    bake_2_3: 'approx. 2–3 min',
    bake_90_120: 'approx. 90–120 sec',
    bake_60_90: 'approx. 60–90 sec'
  }
};

function tr(lang, key, vars = {}) {
  const dict = I18N[lang === 'en' ? 'en' : 'de'];
  let s = dict[key] || I18N.de[key] || key;
  for (const [k, v] of Object.entries(vars)) {
    s = s.replaceAll(`{${k}}`, String(v));
  }
  return s;
}

function num(val, fallback) {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(val, minVal, maxVal) {
  return Math.min(maxVal, Math.max(minVal, val));
}

function sanitizeStr(val, maxLen, fallback = '') {
  if (val == null) return fallback;
  return String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

function parseTimestampMs(val) {
  if (val == null) return null;
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  const parsed = Date.parse(String(val));
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatWeight(grams, weightUnit = 'metric', lang = 'de', decimals = null) {
  const g = Math.max(0, num(grams, 0));
  if (weightUnit === 'imperial') {
    const oz = g / GRAMS_PER_OZ;
    const dec = decimals != null ? decimals : (oz < 1 ? 2 : 1);
    const str = oz.toFixed(dec);
    return (lang === 'en' ? str : str.replace('.', ',')) + ' oz';
  }
  let dec = decimals;
  if (dec == null) {
    dec = g >= 100 ? 0 : (g >= 10 ? 1 : 2);
  }
  const str = g.toFixed(dec);
  return (lang === 'en' ? str : str.replace('.', ',')) + ' g';
}

export function formatTemp(celsius, tempUnit = 'C', decimals = null) {
  const c = num(celsius, 20);
  if (tempUnit === 'F') {
    const f = (c * 9) / 5 + 32;
    const dec = decimals != null ? decimals : 0;
    return `${dec === 0 ? Math.round(f) : f.toFixed(dec)} °F`;
  }
  const dec = decimals != null ? decimals : (Math.abs(c - Math.round(c)) < 0.05 ? 0 : 1);
  return `${c.toFixed(dec)} °C`;
}

export function formatTimeShort(ms, lang = 'de') {
  const locale = lang === 'en' ? 'en-US' : 'de-DE';
  return new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTimeShort(ms, lang = 'de') {
  const locale = lang === 'en' ? 'en-US' : 'de-DE';
  return new Date(ms).toLocaleString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function estimateBakeTime(ovenTemp, lang = 'de') {
  if (ovenTemp <= 250) return tr(lang, 'bake_7_9');
  if (ovenTemp <= 280) return tr(lang, 'bake_5_7');
  if (ovenTemp <= 320) return tr(lang, 'bake_4_5');
  if (ovenTemp <= 370) return tr(lang, 'bake_3_4');
  if (ovenTemp <= 420) return tr(lang, 'bake_2_3');
  if (ovenTemp <= 450) return tr(lang, 'bake_90_120');
  return tr(lang, 'bake_60_90');
}

export function detectStyleLabel(recipe, lang = 'de') {
  if (recipe.ovenTemp >= 420 && recipe.hydrationPercent <= 70 && recipe.oilPercent <= 1.0) {
    return tr(lang, 'style_neapolitan');
  }
  if (recipe.hydrationPercent >= 70 && recipe.oilPercent >= 1.5) {
    return tr(lang, 'style_teglia');
  }
  if (recipe.ovenTemp <= 330 && (recipe.oilPercent > 0.5 || recipe.sugarPercent > 0.5)) {
    return tr(lang, 'style_ny');
  }
  return tr(lang, 'style_classic');
}

/**
 * Normalizes either a SavedRecipe or an ActiveSession document from Firestore
 * into a canonical, clamped, safe DoughModel object.
 */
export function normalizeToModel(rawInput, opts = {}) {
  const isSession = rawInput && typeof rawInput === 'object' && rawInput.recipeSnapshot && typeof rawInput.recipeSnapshot === 'object';
  const raw = isSession ? rawInput.recipeSnapshot : (rawInput || {});

  const isExpert = raw.isExpert === true;
  const isAvpn = raw.isAvpnLockedStyle === true;
  const rawYeast = Math.round(clamp(num(raw.yeastType, 1), 1, 5));
  const yeastType = (!isExpert || isAvpn) ? (rawYeast >= 4 ? 1 : rawYeast) : rawYeast;
  const hasSourdough = yeastType === 4 || yeastType === 5;
  const rawPref = Math.round(clamp(num(raw.prefermentType, 0), 0, 2));
  const prefermentType = (isExpert && !isAvpn && !hasSourdough && (rawPref === 1 || rawPref === 2)) ? rawPref : 0;
  const hasPreferment = prefermentType > 0;

  const doughBalls = Math.round(clamp(num(raw.doughBalls, 4), 1, 1000));
  const ballWeight = clamp(num(raw.ballWeight, 250), 30, 5000);
  const hydrationPercent = clamp(num(raw.hydrationPercent, 62), 40, 120);
  const saltPercent = clamp(num(raw.saltPercent, 2.8), 0, 10);
  const oilPercent = clamp(num(raw.oilPercent, 0), 0, 30);
  const sugarPercent = clamp(num(raw.sugarPercent, 0), 0, 30);
  const isDiastaticMaltActive = isExpert && raw.isDiastaticMaltActive === true;
  const diastaticMaltPercent = isDiastaticMaltActive ? clamp(num(raw.diastaticMaltPercent, 1.0), 0.2, 2.5) : 0;

  const roomTemp = clamp(num(raw.roomTemp, 21), 5, 45);
  const coldTemp = clamp(num(raw.coldTemp, 4), -5, 25);
  const coldHours = clamp(num(raw.coldHours, 0), 0, 240);
  const ovenType = Math.round(clamp(num(raw.ovenType, 3), 1, 3));
  const ovenTemp = Math.round(clamp(num(raw.ovenTemp, ovenType === 1 ? 250 : (ovenType === 2 ? 350 : 450)), 120, 650));
  const ovenMaxTemp = Math.round(clamp(num(raw.ovenMaxTemp, ovenTemp), 120, 650));

  const isFlourBlendActive = raw.isFlourBlendActive === true;
  const isProFlourMatrixActive = isExpert && isFlourBlendActive && raw.isProFlourMatrixActive === true;
  const flourProtein = clamp(num(raw.flourProtein, 12.5), 7, 25);

  const tipo0Percent = isFlourBlendActive ? clamp(num(raw.tipo0Percent, 0), 0, 100) : 0;
  const tipo1Percent = isFlourBlendActive ? clamp(num(raw.tipo1Percent, 0), 0, 100 - tipo0Percent) : 0;
  const tipo2Percent = isProFlourMatrixActive ? clamp(num(raw.tipo2Percent, 0), 0, 100 - tipo0Percent - tipo1Percent) : 0;
  const integralePercent = isProFlourMatrixActive ? clamp(num(raw.integralePercent, 0), 0, 100 - tipo0Percent - tipo1Percent - tipo2Percent) : 0;
  const semolaPercent = isProFlourMatrixActive ? clamp(num(raw.semolaPercent, 0), 0, 100 - tipo0Percent - tipo1Percent - tipo2Percent - integralePercent) : 0;
  const tipo00Percent = clamp(100 - tipo0Percent - tipo1Percent - tipo2Percent - integralePercent - semolaPercent, 0, 100);
  const hasActiveFlourBlend = isFlourBlendActive && (tipo0Percent > 0 || tipo1Percent > 0 || tipo2Percent > 0 || integralePercent > 0 || semolaPercent > 0);

  const calcBulk = Math.max(0, num(raw.calcBulk, 0));
  const calcCold = Math.max(0, num(raw.calcCold, 0));
  const calcWarmup = Math.max(0, num(raw.calcWarmup, 0));
  const calcAppretto = Math.max(0, num(raw.calcAppretto, 0));
  const calcTotal = Math.max(0, num(raw.calcTotal, 0));

  const hasColdProof = raw.isColdProofActive === true && ((calcTotal > 0 ? calcCold : coldHours) > 0);
  const isBallCold = isExpert && hasColdProof && raw.ballBeforeFridge === true;

  const prefermentSharePercent = clamp(num(raw.prefermentSharePercent, 30), 0, 100);
  const prefermentTemp = clamp(num(raw.prefermentTemp, 18), 4, 26);
  const rawPrefHours = clamp(num(raw.prefermentHours, 16), 0, 48);
  const calcPrefermentHours = Math.max(0, num(raw.calcPrefermentHours, 0));
  const prefermentHours = hasPreferment ? (calcPrefermentHours > 0 ? calcPrefermentHours : clamp(rawPrefHours, 8, 24)) : 0;

  const starterCharacter = Math.round(clamp(num(raw.starterCharacter, 0), 0, 5));
  const planStarterRefreshment = hasSourdough && (raw.planStarterRefreshment !== false);
  const starterRefreshTemp = hasSourdough ? clamp(num(raw.starterRefreshTemp, 25), 20, 30) : 25;
  const calcStarterRefreshHours = Math.max(0, num(raw.calcStarterRefreshHours, 0));
  const starterRefreshHours = planStarterRefreshment
    ? (calcStarterRefreshHours > 0 ? calcStarterRefreshHours : clamp(num(raw.starterRefreshHours, 4.5), 3, 8))
    : 0;

  const rawCalcYeast = raw.calcYeastGrams != null ? Number(raw.calcYeastGrams) : null;
  const calcYeastGrams = (rawCalcYeast != null && Number.isFinite(rawCalcYeast) && rawCalcYeast >= 0) ? rawCalcYeast : null;
  const calcPrefermentYeastGrams = Math.max(0, num(raw.calcPrefermentYeastGrams, 0));
  const calcMainDoughYeastGrams = Math.max(0, num(raw.calcMainDoughYeastGrams, 0));
  const calcActiveStarterGrams = Math.max(0, num(raw.calcActiveStarterGrams, 0));

  const legacyMissingCalc =
    (!hasPreferment && !hasSourdough && calcYeastGrams == null) ||
    (hasPreferment && calcPrefermentYeastGrams <= 0 && calcMainDoughYeastGrams <= 0 && calcYeastGrams == null) ||
    (hasSourdough && calcActiveStarterGrams <= 0 && calcYeastGrams == null);

  let startTimeMs = parseTimestampMs(raw.startTime);
  let targetTimeMs = parseTimestampMs(raw.targetTime);
  if (opts.overrideTargetTimeMs != null && Number.isFinite(opts.overrideTargetTimeMs)) {
    targetTimeMs = opts.overrideTargetTimeMs;
    startTimeMs = null;
  }
  const startedAtMs = isSession
    ? (parseTimestampMs(rawInput.startedAt) || Date.now())
    : (startTimeMs || Date.now());

  const actionLogs = isSession && rawInput.actionLogs && typeof rawInput.actionLogs === 'object'
    ? rawInput.actionLogs
    : {};
  const temperatureLogs = isSession && Array.isArray(rawInput.temperatureLogs)
    ? rawInput.temperatureLogs.slice(0, 100)
    : [];

  return {
    id: isSession ? String(rawInput.id || '') : sanitizeStr(raw.dnaHash, 64, ''),
    dnaHash: sanitizeStr(raw.dnaHash, 64, ''),
    recipeName: sanitizeStr(raw.recipeName, 120, 'Pizzatastico Teig'),
    notes: sanitizeStr(raw.notes, 2000, ''),
    sessionStatus: isSession ? sanitizeStr(rawInput.sessionStatus, 24, 'active') : 'recipe',
    rating: isSession ? Math.round(clamp(num(rawInput.rating, 0), 0, 5)) : 0,
    timingScore: isSession && rawInput.timingScore != null ? Math.round(clamp(num(rawInput.timingScore, 0), 0, 100)) : null,
    preFlightAlarmMinutes: isSession && rawInput.preFlightAlarmMinutes != null
      ? Math.round(clamp(num(rawInput.preFlightAlarmMinutes, 15), 0, 180))
      : 15,
    doughBalls,
    ballWeight,
    hydrationPercent,
    saltPercent,
    oilPercent,
    sugarPercent,
    isDiastaticMaltActive,
    diastaticMaltPercent,
    yeastType,
    hasSourdough,
    prefermentType,
    hasPreferment,
    prefermentSharePercent,
    prefermentHours,
    prefermentTemp,
    starterCharacter,
    planStarterRefreshment,
    starterRefreshHours,
    starterRefreshTemp,
    roomTemp,
    coldTemp,
    coldHours,
    ovenType,
    ovenTemp,
    ovenMaxTemp,
    isExpert,
    isAvpn,
    hasColdProof,
    isBallCold,
    isFlourBlendActive,
    isProFlourMatrixActive,
    hasActiveFlourBlend,
    flourProtein,
    tipo00Percent,
    tipo0Percent,
    tipo1Percent,
    tipo2Percent,
    integralePercent,
    semolaPercent,
    tipo0Protein: clamp(num(raw.tipo0Protein, 13.0), 7, 25),
    tipo1Protein: clamp(num(raw.tipo1Protein, 12.5), 7, 25),
    tipo2Protein: clamp(num(raw.tipo2Protein, 13.0), 7, 25),
    integraleProtein: clamp(num(raw.integraleProtein, 13.5), 7, 25),
    semolaProtein: clamp(num(raw.semolaProtein, 12.5), 7, 25),
    calcBulk,
    calcCold,
    calcWarmup,
    calcAppretto,
    calcTotal,
    calcYeastGrams,
    calcPrefermentHours,
    calcPrefermentYeastGrams,
    calcMainDoughYeastGrams,
    calcStarterRefreshHours,
    calcActiveStarterGrams,
    legacyMissingCalc,
    startTimeMs,
    targetTimeMs,
    startedAtMs,
    actionLogs,
    temperatureLogs
  };
}

/**
 * Pure Baker's percentage mass balance (mirroring SessionScheduleCalculator).
 */
export function computeIngredients(model) {
  const totalDoughG = model.doughBalls * model.ballWeight;
  const maltFrac = model.diastaticMaltPercent > 0 ? model.diastaticMaltPercent / 100.0 : 0.0;
  const denom =
    1.0 +
    model.hydrationPercent / 100.0 +
    model.saltPercent / 100.0 +
    model.oilPercent / 100.0 +
    model.sugarPercent / 100.0 +
    maltFrac;
  const flourG = totalDoughG / denom;
  const waterG = flourG * (model.hydrationPercent / 100.0);
  const saltG = flourG * (model.saltPercent / 100.0);
  const oilG = flourG * (model.oilPercent / 100.0);
  const sugarG = flourG * (model.sugarPercent / 100.0);
  const maltG = flourG * maltFrac;
  const yeastG = model.calcYeastGrams != null ? model.calcYeastGrams : 0.0;

  let preferment = null;
  if (model.hasPreferment) {
    const isPoolish = model.prefermentType === 1;
    const maxShare = isPoolish
      ? Math.min(50.0, Math.max(15.0, model.hydrationPercent - 3.0))
      : Math.min(100.0, Math.max(20.0, (model.hydrationPercent - 3.0) / 0.45));
    const effShare = clamp(model.prefermentSharePercent, isPoolish ? 15.0 : 20.0, maxShare);
    const prefFlourG = flourG * (effShare * 0.01);
    const mainFlourG = Math.max(0.0, flourG - prefFlourG);
    const prefHyd = isPoolish ? 1.0 : 0.45;
    const prefWaterG = Math.min(waterG, prefFlourG * prefHyd);
    const mainWaterG = Math.max(0.0, waterG - prefWaterG);
    const prefYeastG = model.calcPrefermentYeastGrams > 0 ? model.calcPrefermentYeastGrams : yeastG;
    const mainYeastG = model.calcMainDoughYeastGrams;
    preferment = {
      isPoolish,
      effShare,
      prefFlourG,
      prefWaterG,
      prefYeastG,
      mainFlourG,
      mainWaterG,
      mainYeastG,
      ripePrefermentG: prefFlourG + prefWaterG
    };
  }

  let sourdough = null;
  if (model.hasSourdough) {
    const isLicoli = model.yeastType === 4;
    const wF = isLicoli ? 0.5 : 2.0 / 3.0;
    const wW = isLicoli ? 0.5 : 1.0 / 3.0;
    const rawStarter = model.calcActiveStarterGrams > 0 ? model.calcActiveStarterGrams : yeastG;
    const minMainWaterG = flourG * 0.03;
    const availWater = Math.max(0.0, waterG - minMainWaterG);
    const sMax = Math.min(flourG / wF, availWater / wW);
    const activeStarterG = clamp(rawStarter, 0.0, sMax);
    const starterFlourG = activeStarterG * wF;
    const starterWaterG = activeStarterG * wW;
    const mainFreshFlourG = Math.max(0.0, flourG - starterFlourG);
    const mainFreshWaterG = Math.max(0.0, waterG - starterWaterG);

    let refresh = null;
    if (model.planStarterRefreshment && activeStarterG > 0) {
      const reserveG = 20.0;
      const totalRefreshedG = activeStarterG + reserveG;
      const seedG = isLicoli ? totalRefreshedG / 3.0 : totalRefreshedG / 2.5;
      const feedFlourG = isLicoli ? totalRefreshedG / 3.0 : totalRefreshedG / 2.5;
      const feedWaterG = isLicoli ? totalRefreshedG / 3.0 : totalRefreshedG * 0.2;
      refresh = { reserveG, totalRefreshedG, seedG, feedFlourG, feedWaterG };
    }
    sourdough = {
      isLicoli,
      activeStarterG,
      starterPercentOnFlour: flourG > 0 ? (activeStarterG / flourG) * 100.0 : 0.0,
      mainFreshFlourG,
      mainFreshWaterG,
      refresh
    };
  }

  const flourBlend = model.hasActiveFlourBlend
    ? [
        { key: 'flour_t00', pct: model.tipo00Percent, grams: flourG * (model.tipo00Percent / 100.0) },
        { key: 'flour_t0', pct: model.tipo0Percent, grams: flourG * (model.tipo0Percent / 100.0) },
        { key: 'flour_t1', pct: model.tipo1Percent, grams: flourG * (model.tipo1Percent / 100.0) },
        { key: 'flour_t2', pct: model.tipo2Percent, grams: flourG * (model.tipo2Percent / 100.0) },
        { key: 'flour_int', pct: model.integralePercent, grams: flourG * (model.integralePercent / 100.0) },
        { key: 'flour_sem', pct: model.semolaPercent, grams: flourG * (model.semolaPercent / 100.0) }
      ].filter((f) => f.pct > 0.05 && f.grams > 0.05)
    : [];

  return {
    totalDoughG,
    flourG,
    waterG,
    saltG,
    oilG,
    sugarG,
    maltG,
    yeastG,
    preferment,
    sourdough,
    flourBlend
  };
}

/**
 * Computes minute-exact phase timeline matching SessionScheduleCalculator.calculatePhases.
 */
export function buildSchedule(model, opts = {}) {
  const lang = opts.lang === 'en' ? 'en' : 'de';
  const weightUnit = opts.weightUnit === 'imperial' ? 'imperial' : 'metric';
  const tempUnit = opts.tempUnit === 'F' ? 'F' : 'C';
  const ing = computeIngredients(model);

  const prefMins = model.hasPreferment ? Math.round(model.prefermentHours * 60) : 0;
  const starterRefreshMins = model.planStarterRefreshment ? Math.round(model.starterRefreshHours * 60) : 0;
  const preStageMins = prefMins + starterRefreshMins;

  let appMins = Math.round(model.calcAppretto * 60);
  let accMins = (model.hasColdProof && !model.isBallCold) ? Math.round(model.calcWarmup * 60) : 0;
  let coldMins = model.hasColdProof ? Math.round(model.calcCold * 60) : 0;
  const nominalBulkMins = Math.round(model.calcBulk * 60);
  const sumExplicitMins = preStageMins + nominalBulkMins + coldMins + accMins + appMins;

  const hasExplicitWindow = model.targetTimeMs != null && model.startTimeMs != null && model.startTimeMs < model.targetTimeMs;
  const rawTotalMins = hasExplicitWindow
    ? Math.floor((model.targetTimeMs - model.startTimeMs) / 60000)
    : Math.round(model.calcTotal * 60);
  const shouldReconcileTotal = hasExplicitWindow || Math.abs(sumExplicitMins - rawTotalMins) <= 2;

  const mainTotalMins = rawTotalMins - preStageMins;
  const enforceBulkFloor = preStageMins > 0 || model.hasColdProof || mainTotalMins >= 90;
  const minBulkMins = enforceBulkFloor
    ? Math.min(30, Math.max(0, mainTotalMins - Math.min(appMins, 30)))
    : 0;

  let bulkMins;
  if (!shouldReconcileTotal) {
    bulkMins = nominalBulkMins < minBulkMins ? minBulkMins : Math.max(0, nominalBulkMins);
  } else if (model.hasColdProof) {
    const remForBulk = mainTotalMins - appMins - accMins - coldMins;
    if (remForBulk >= minBulkMins) {
      bulkMins = remForBulk;
    } else {
      let deficit = minBulkMins - remForBulk;
      const cutCold = Math.min(coldMins, deficit);
      coldMins -= cutCold;
      deficit -= cutCold;
      if (deficit > 0) {
        const cutAcc = Math.min(accMins, deficit);
        accMins -= cutAcc;
        deficit -= cutAcc;
      }
      if (deficit > 0) {
        const cutApp = Math.min(Math.max(0, appMins - 30), deficit);
        appMins -= cutApp;
        deficit -= cutApp;
      }
      bulkMins = Math.max(0, mainTotalMins - appMins - accMins - coldMins);
    }
  } else {
    const remForBulk = mainTotalMins - appMins;
    if (remForBulk >= minBulkMins) {
      bulkMins = remForBulk;
    } else {
      const cutApp = Math.min(Math.max(0, appMins - 30), minBulkMins - remForBulk);
      appMins -= cutApp;
      bulkMins = Math.max(0, mainTotalMins - appMins);
    }
  }

  const minMs = 60000;
  const totalMins = preStageMins + bulkMins + coldMins + accMins + appMins;
  const targetMs = model.targetTimeMs != null ? model.targetTimeMs : (model.startedAtMs + totalMins * minMs);
  const tBake = targetMs;
  const tShape = tBake - appMins * minMs;

  const phases = [];
  let phaseId = 1;
  const fmtHrs = (mins) => (mins / 60.0).toFixed(1);

  const addPreStages = (tPreStart, tMainKnead) => {
    if (model.hasPreferment && ing.preferment) {
      const prefLabel = ing.preferment.isPoolish ? 'Poolish' : 'Biga';
      phases.push({
        id: phaseId++,
        type: 'pref_mix',
        title: tr(lang, 'ph_pref_mix', { type: prefLabel }),
        description: tr(lang, ing.preferment.isPoolish ? 'ph_pref_mix_poolish' : 'ph_pref_mix_biga', { type: prefLabel }),
        startMs: tPreStart,
        endMs: tPreStart,
        isProcess: false,
        params: [
          [tr(lang, 'ing_pref_flour'), formatWeight(ing.preferment.prefFlourG, weightUnit, lang)],
          [tr(lang, 'ing_pref_water'), formatWeight(ing.preferment.prefWaterG, weightUnit, lang)],
          [tr(lang, 'ing_pref_yeast'), formatWeight(ing.preferment.prefYeastG, weightUnit, lang, 2)]
        ]
      });
      phases.push({
        id: phaseId++,
        type: 'pref_ferment',
        title: tr(lang, 'ph_pref_ferment', { type: prefLabel }),
        description: tr(lang, 'ph_pref_ferment_desc', {
          hours: fmtHrs(prefMins),
          temp: formatTemp(model.prefermentTemp, tempUnit)
        }),
        startMs: tPreStart,
        endMs: tMainKnead,
        isProcess: true,
        params: [
          [tr(lang, 'p_temp'), formatTemp(model.prefermentTemp, tempUnit)],
          [tr(lang, 'p_dur'), `${fmtHrs(prefMins)} ${tr(lang, 'unit_hrs')}`]
        ]
      });
    }
    if (model.planStarterRefreshment && ing.sourdough && ing.sourdough.refresh) {
      const r = ing.sourdough.refresh;
      phases.push({
        id: phaseId++,
        type: 'starter_feed',
        title: tr(lang, 'ph_starter_feed'),
        description: tr(lang, 'ph_starter_feed_desc', {
          total: formatWeight(r.totalRefreshedG, weightUnit, lang),
          active: formatWeight(ing.sourdough.activeStarterG, weightUnit, lang),
          reserve: formatWeight(r.reserveG, weightUnit, lang)
        }),
        startMs: tPreStart,
        endMs: tPreStart,
        isProcess: false,
        params: [
          [tr(lang, 'ing_refresh_seed'), formatWeight(r.seedG, weightUnit, lang)],
          [tr(lang, 'ing_refresh_flour'), formatWeight(r.feedFlourG, weightUnit, lang)],
          [tr(lang, 'ing_refresh_water'), formatWeight(r.feedWaterG, weightUnit, lang)]
        ]
      });
      phases.push({
        id: phaseId++,
        type: 'starter_rise',
        title: tr(lang, 'ph_starter_rise'),
        description: tr(lang, 'ph_starter_rise_desc', {
          hours: fmtHrs(starterRefreshMins),
          temp: formatTemp(model.starterRefreshTemp, tempUnit)
        }),
        startMs: tPreStart,
        endMs: tMainKnead,
        isProcess: true,
        params: [
          [tr(lang, 'p_temp'), formatTemp(model.starterRefreshTemp, tempUnit)],
          [tr(lang, 'p_dur'), `${fmtHrs(starterRefreshMins)} ${tr(lang, 'unit_hrs')}`]
        ]
      });
    }
  };

  const buildKneadParams = () => {
    const p = [];
    if (model.hasPreferment && ing.preferment) {
      p.push([tr(lang, 'ing_ripe_pref'), formatWeight(ing.preferment.ripePrefermentG, weightUnit, lang)]);
      if (ing.preferment.mainFlourG > 0.5) p.push([tr(lang, 'ing_main_flour'), formatWeight(ing.preferment.mainFlourG, weightUnit, lang)]);
      p.push([tr(lang, 'ing_main_water'), formatWeight(ing.preferment.mainWaterG, weightUnit, lang)]);
      p.push([tr(lang, 'ing_salt'), formatWeight(ing.saltG, weightUnit, lang, 1)]);
      p.push([
        tr(lang, 'ing_main_yeast'),
        ing.preferment.mainYeastG > 0.001
          ? formatWeight(ing.preferment.mainYeastG, weightUnit, lang, 2)
          : tr(lang, 'ing_via_pref')
      ]);
    } else if (model.hasSourdough && ing.sourdough) {
      p.push([tr(lang, 'ing_starter'), formatWeight(ing.sourdough.activeStarterG, weightUnit, lang, 1)]);
      p.push([tr(lang, 'ing_fresh_flour'), formatWeight(ing.sourdough.mainFreshFlourG, weightUnit, lang)]);
      p.push([tr(lang, 'ing_fresh_water'), formatWeight(ing.sourdough.mainFreshWaterG, weightUnit, lang)]);
      p.push([tr(lang, 'ing_salt'), formatWeight(ing.saltG, weightUnit, lang, 1)]);
    } else {
      p.push([tr(lang, 'ing_flour'), formatWeight(ing.flourG, weightUnit, lang)]);
      p.push([tr(lang, 'ing_water'), formatWeight(ing.waterG, weightUnit, lang)]);
      p.push([tr(lang, 'ing_salt'), formatWeight(ing.saltG, weightUnit, lang, 1)]);
      p.push([tr(lang, 'ing_yeast'), formatWeight(ing.yeastG, weightUnit, lang, 2)]);
    }
    if (ing.oilG > 0.05) p.push([tr(lang, 'ing_oil'), formatWeight(ing.oilG, weightUnit, lang, 1)]);
    if (ing.sugarG > 0.05) p.push([tr(lang, 'ing_sugar'), formatWeight(ing.sugarG, weightUnit, lang, 1)]);
    if (ing.maltG > 0.05) p.push([tr(lang, 'ing_malt'), formatWeight(ing.maltG, weightUnit, lang, 1)]);
    return p;
  };

  const hasPreStage = model.hasPreferment || model.planStarterRefreshment;
  const kneadDesc = model.hasPreferment
    ? tr(lang, 'ph_knead_desc_pref')
    : (model.hasSourdough ? tr(lang, 'ph_knead_desc_sd') : tr(lang, 'ph_knead_desc_direct'));

  if (model.hasColdProof && model.isBallCold) {
    const tBoxOut = tShape;
    const tFridgeIn = tBoxOut - coldMins * minMs;
    const tBulkStart = tFridgeIn - bulkMins * minMs;
    const tPreStart = tBulkStart - preStageMins * minMs;
    addPreStages(tPreStart, tBulkStart);

    phases.push({
      id: phaseId++, type: 'knead',
      title: tr(lang, hasPreStage ? 'ph_knead_main' : 'ph_knead_direct'),
      description: kneadDesc, startMs: tBulkStart, endMs: tBulkStart, isProcess: false, params: buildKneadParams()
    });
    phases.push({
      id: phaseId++, type: 'bulk',
      title: tr(lang, 'ph_bulk'), description: tr(lang, 'ph_bulk_desc'),
      startMs: tBulkStart, endMs: tFridgeIn, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(bulkMins)} ${tr(lang, 'unit_hrs')}`]]
    });
    phases.push({
      id: phaseId++, type: 'shape',
      title: tr(lang, 'ph_shape_fridge'),
      description: tr(lang, 'ph_shape_fridge_desc', { balls: model.doughBalls, temp: formatTemp(model.coldTemp, tempUnit) }),
      startMs: tFridgeIn, endMs: tFridgeIn, isProcess: false,
      params: [
        [tr(lang, 'p_count'), `${model.doughBalls} ${tr(lang, 'unit_pcs')}`],
        [tr(lang, 'p_weight'), formatWeight(model.ballWeight, weightUnit, lang)],
        [tr(lang, 'p_temp'), formatTemp(model.coldTemp, tempUnit)]
      ]
    });
    phases.push({
      id: phaseId++, type: 'fridge_rest',
      title: tr(lang, 'ph_fridge_balls'),
      description: tr(lang, 'ph_fridge_balls_desc', { temp: formatTemp(model.coldTemp, tempUnit) }),
      startMs: tFridgeIn, endMs: tBoxOut, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.coldTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(coldMins)} ${tr(lang, 'unit_hrs')}`]]
    });
    phases.push({
      id: phaseId++, type: 'fridge_out',
      title: tr(lang, 'ph_fridge_out_balls'),
      description: tr(lang, 'ph_fridge_out_balls_desc', { temp: formatTemp(model.roomTemp, tempUnit) }),
      startMs: tBoxOut, endMs: tBoxOut, isProcess: false,
      params: [[tr(lang, 'p_room_temp'), formatTemp(model.roomTemp, tempUnit)]]
    });
    phases.push({
      id: phaseId++, type: 'appretto',
      title: tr(lang, 'ph_ball_appretto'),
      description: tr(lang, 'ph_ball_appretto_desc', { temp: formatTemp(model.roomTemp, tempUnit) }),
      startMs: tBoxOut, endMs: tBake, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(appMins)} ${tr(lang, 'unit_hrs')}`]]
    });
  } else if (model.hasColdProof) {
    const tFridgeOut = tShape - accMins * minMs;
    const tFridgeIn = tFridgeOut - coldMins * minMs;
    const tBulkStart = tFridgeIn - bulkMins * minMs;
    const tPreStart = tBulkStart - preStageMins * minMs;
    addPreStages(tPreStart, tBulkStart);

    phases.push({
      id: phaseId++, type: 'knead',
      title: tr(lang, hasPreStage ? 'ph_knead_main' : 'ph_knead_direct'),
      description: kneadDesc, startMs: tBulkStart, endMs: tBulkStart, isProcess: false, params: buildKneadParams()
    });
    phases.push({
      id: phaseId++, type: 'bulk',
      title: tr(lang, 'ph_bulk'), description: tr(lang, 'ph_bulk_desc'),
      startMs: tBulkStart, endMs: tFridgeIn, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(bulkMins)} ${tr(lang, 'unit_hrs')}`]]
    });
    phases.push({
      id: phaseId++, type: 'fridge_in',
      title: tr(lang, 'ph_fridge_in'), description: tr(lang, 'ph_fridge_in_desc'),
      startMs: tFridgeIn, endMs: tFridgeIn, isProcess: false,
      params: [[tr(lang, 'p_temp'), formatTemp(model.coldTemp, tempUnit)]]
    });
    phases.push({
      id: phaseId++, type: 'fridge_rest',
      title: tr(lang, 'ph_cold'), description: tr(lang, 'ph_cold_desc'),
      startMs: tFridgeIn, endMs: tFridgeOut, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.coldTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(coldMins)} ${tr(lang, 'unit_hrs')}`]]
    });
    phases.push({
      id: phaseId++, type: 'fridge_out',
      title: tr(lang, 'ph_fridge_out'), description: tr(lang, 'ph_fridge_out_desc'),
      startMs: tFridgeOut, endMs: tFridgeOut, isProcess: false,
      params: [[tr(lang, 'p_room_temp'), formatTemp(model.roomTemp, tempUnit)]]
    });
    phases.push({
      id: phaseId++, type: 'acclimation',
      title: tr(lang, 'ph_acclimation'), description: tr(lang, 'ph_acclimation_desc'),
      startMs: tFridgeOut, endMs: tShape, isProcess: true,
      params: [[tr(lang, 'p_room_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(accMins)} ${tr(lang, 'unit_hrs')}`]]
    });
    phases.push({
      id: phaseId++, type: 'shape',
      title: tr(lang, 'ph_shape'), description: tr(lang, 'ph_shape_desc'),
      startMs: tShape, endMs: tShape, isProcess: false,
      params: [[tr(lang, 'p_count'), `${model.doughBalls} ${tr(lang, 'unit_pcs')}`], [tr(lang, 'p_weight'), formatWeight(model.ballWeight, weightUnit, lang)]]
    });
    phases.push({
      id: phaseId++, type: 'appretto',
      title: tr(lang, 'ph_appretto'), description: tr(lang, 'ph_appretto_desc'),
      startMs: tShape, endMs: tBake, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(appMins)} ${tr(lang, 'unit_hrs')}`]]
    });
  } else {
    const tBulkStart = tShape - bulkMins * minMs;
    const tPreStart = tBulkStart - preStageMins * minMs;
    addPreStages(tPreStart, tBulkStart);

    phases.push({
      id: phaseId++, type: 'knead',
      title: tr(lang, hasPreStage ? 'ph_knead_main' : 'ph_knead_direct'),
      description: kneadDesc, startMs: tBulkStart, endMs: tBulkStart, isProcess: false, params: buildKneadParams()
    });
    phases.push({
      id: phaseId++, type: 'bulk',
      title: tr(lang, 'ph_bulk'), description: tr(lang, 'ph_bulk_desc'),
      startMs: tBulkStart, endMs: tShape, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(bulkMins)} ${tr(lang, 'unit_hrs')}`]]
    });
    phases.push({
      id: phaseId++, type: 'shape',
      title: tr(lang, 'ph_shape'), description: tr(lang, 'ph_shape_desc'),
      startMs: tShape, endMs: tShape, isProcess: false,
      params: [[tr(lang, 'p_count'), `${model.doughBalls} ${tr(lang, 'unit_pcs')}`], [tr(lang, 'p_weight'), formatWeight(model.ballWeight, weightUnit, lang)]]
    });
    phases.push({
      id: phaseId++, type: 'appretto',
      title: tr(lang, 'ph_appretto'), description: tr(lang, 'ph_appretto_desc'),
      startMs: tShape, endMs: tBake, isProcess: true,
      params: [[tr(lang, 'p_temp'), formatTemp(model.roomTemp, tempUnit)], [tr(lang, 'p_dur'), `${fmtHrs(appMins)} ${tr(lang, 'unit_hrs')}`]]
    });
  }

  phases.push({
    id: phaseId++,
    type: 'bake',
    title: tr(lang, 'ph_bake'),
    description: tr(lang, 'ph_bake_desc'),
    startMs: tBake,
    endMs: tBake,
    isProcess: false,
    params: [
      [tr(lang, 'p_target'), formatTimeShort(tBake, lang)],
      [tr(lang, 'p_heat'), formatTemp(model.ovenTemp, tempUnit, 0)],
      [tr(lang, 'p_preheat'), tr(lang, 'p_preheat_val')],
      [tr(lang, 'p_baketime'), estimateBakeTime(model.ovenTemp, lang)]
    ]
  });

  // Apply forward cascade from real actionLogs if present
  const logs = model.actionLogs || {};
  const readCompletedMs = (id) => {
    const entry = logs[String(id)];
    if (!entry) return null;
    if (typeof entry === 'string') return parseTimestampMs(entry);
    if (typeof entry === 'object' && entry.completedAt) return parseTimestampMs(entry.completedAt);
    return null;
  };

  const keepFixed = logs.keep_bake_time_fixed === true && model.targetTimeMs != null;
  const step1AnchorMs = phases.length > 0
    ? (readCompletedMs(phases[0].id) || parseTimestampMs(logs[`${phases[0].id}_started_at`]))
    : null;

  if (keepFixed && step1AnchorMs != null && phases.length >= 2) {
    const fixedTarget = model.targetTimeMs;
    const bakeIdx = phases.length - 1;
    let anchorIdx = 0;
    let anchorTime = step1AnchorMs;
    for (let i = 1; i < bakeIdx; i++) {
      if (!phases[i].isProcess) {
        const cMs = readCompletedMs(phases[i].id);
        if (cMs != null) {
          anchorIdx = i;
          anchorTime = cMs;
        }
      }
    }
    let cascadeAnchor = null;
    for (let i = 0; i <= anchorIdx; i++) {
      const p = phases[i];
      const dur = p.endMs - p.startMs;
      const cMs = readCompletedMs(p.id);
      if (!p.isProcess) {
        if (cascadeAnchor != null) { p.startMs = cascadeAnchor; p.endMs = cascadeAnchor; }
        if (cMs != null) cascadeAnchor = cMs;
      } else if (cascadeAnchor != null) {
        p.startMs = cascadeAnchor;
        p.endMs = cascadeAnchor + dur;
        cascadeAnchor = p.endMs;
      }
    }
    const availableMs = Math.max(0, fixedTarget - anchorTime);
    let origTotalMs = 0;
    for (let j = anchorIdx + 1; j < bakeIdx; j++) {
      if (phases[j].isProcess) origTotalMs += Math.max(0, phases[j].endMs - phases[j].startMs);
    }
    let cumOrigMs = 0;
    let prevOffMs = 0;
    for (let j = anchorIdx + 1; j <= bakeIdx; j++) {
      const p = phases[j];
      const dur = Math.max(0, p.endMs - p.startMs);
      if (j === bakeIdx) {
        p.startMs = fixedTarget;
        p.endMs = fixedTarget;
      } else if (!p.isProcess) {
        p.startMs = anchorTime + prevOffMs;
        p.endMs = p.startMs;
      } else {
        cumOrigMs += dur;
        const nextOffMs = origTotalMs > 0 ? Math.round((availableMs * cumOrigMs) / origTotalMs) : availableMs;
        p.startMs = anchorTime + prevOffMs;
        p.endMs = anchorTime + nextOffMs;
        prevOffMs = nextOffMs;
      }
    }
  } else {
    let cascadeAnchor = null;
    for (let i = 0; i < phases.length; i++) {
      const p = phases[i];
      const dur = p.endMs - p.startMs;
      const cMs = readCompletedMs(p.id);
      if (!p.isProcess) {
        if (cascadeAnchor != null) { p.startMs = cascadeAnchor; p.endMs = cascadeAnchor; }
        if (cMs != null) cascadeAnchor = cMs;
      } else if (cascadeAnchor != null) {
        p.startMs = cascadeAnchor;
        p.endMs = cascadeAnchor + dur;
        cascadeAnchor = p.endMs;
      }
    }
  }

  for (const p of phases) {
    const cMs = readCompletedMs(p.id);
    p.appDone = cMs != null;
    p.completedMs = cMs;
    if (p.type === 'bake' && p.params.length > 0) {
      p.params[0][1] = formatTimeShort(p.startMs, lang);
    }
  }

  return {
    ingredients: ing,
    phases,
    durationsMins: { preStageMins, prefMins, starterRefreshMins, bulkMins, coldMins, accMins, appMins, totalMins },
    firstStartMs: phases.length > 0 ? phases[0].startMs : model.startedAtMs,
    bakeTargetMs: phases.length > 0 ? phases[phases.length - 1].startMs : tBake
  };
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64u) {
  const padded = b64u.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64u.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function streamTransformWithCap(inputBytes, streamCtor, maxOutBytes) {
  const ds = new streamCtor('deflate-raw');
  const writer = ds.writable.getWriter();
  const writePromise = writer.write(inputBytes).then(() => writer.close());
  const reader = ds.readable.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxOutBytes) {
          await reader.cancel();
          throw new Error('Decompressed payload exceeds safety limit');
        }
        chunks.push(value);
      }
    }
    await writePromise;
  } catch (err) {
    try { await reader.cancel(); } catch (_) {}
    throw err;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function encodeSharePayload(model) {
  const compact = {
    v: 1,
    n: model.recipeName,
    b: model.doughBalls,
    w: Number(model.ballWeight.toFixed(1)),
    h: Number(model.hydrationPercent.toFixed(1)),
    sa: Number(model.saltPercent.toFixed(2)),
    rt: Number(model.roomTemp.toFixed(1)),
    ct: Number(model.coldTemp.toFixed(1)),
    ch: Number(model.coldHours.toFixed(2)),
    ot: model.ovenTemp,
    om: model.ovenMaxTemp,
    ov: model.ovenType,
    y: model.yeastType,
    cb: Number(model.calcBulk.toFixed(3)),
    cc: Number(model.calcCold.toFixed(3)),
    cw: Number(model.calcWarmup.toFixed(3)),
    ca: Number(model.calcAppretto.toFixed(3)),
    ctot: Number(model.calcTotal.toFixed(3))
  };
  if (model.oilPercent > 0) compact.o = Number(model.oilPercent.toFixed(2));
  if (model.sugarPercent > 0) compact.su = Number(model.sugarPercent.toFixed(2));
  if (model.isDiastaticMaltActive && model.diastaticMaltPercent > 0) compact.ma = Number(model.diastaticMaltPercent.toFixed(2));
  if (model.hasColdProof) compact.cp = 1;
  if (model.isBallCold) compact.bf = 1;
  if (model.isExpert) compact.ex = 1;
  if (model.isAvpn) compact.av = 1;
  if (model.calcYeastGrams != null) compact.cy = Number(model.calcYeastGrams.toFixed(3));
  if (model.hasActiveFlourBlend) {
    compact.fb = [
      Number(model.flourProtein.toFixed(1)),
      Number(model.tipo0Percent.toFixed(1)),
      Number(model.tipo1Percent.toFixed(1)),
      Number(model.tipo2Percent.toFixed(1)),
      Number(model.integralePercent.toFixed(1)),
      Number(model.semolaPercent.toFixed(1))
    ];
  }
  if (model.hasPreferment) {
    compact.pr = [
      model.prefermentType,
      Number(model.prefermentSharePercent.toFixed(1)),
      Number(model.prefermentTemp.toFixed(1)),
      Number(model.prefermentHours.toFixed(2)),
      Number(model.calcPrefermentYeastGrams.toFixed(3)),
      Number(model.calcMainDoughYeastGrams.toFixed(3))
    ];
  }
  if (model.hasSourdough) {
    compact.sd = [
      model.starterCharacter,
      model.planStarterRefreshment ? 1 : 0,
      Number(model.starterRefreshHours.toFixed(2)),
      Number(model.starterRefreshTemp.toFixed(1)),
      Number(model.calcActiveStarterGrams.toFixed(2))
    ];
  }
  if (model.startTimeMs) compact.st = Math.round(model.startTimeMs);
  if (model.targetTimeMs) compact.tt = Math.round(model.targetTimeMs);
  if (model.startedAtMs) compact.sa0 = Math.round(model.startedAtMs);
  if (model.notes) compact.no = model.notes;
  if (model.preFlightAlarmMinutes != null && model.preFlightAlarmMinutes !== 15) compact.pa = model.preFlightAlarmMinutes;

  const compactLogs = {};
  if (model.actionLogs && typeof model.actionLogs === 'object') {
    if (model.actionLogs.keep_bake_time_fixed === true) compactLogs.k = 1;
    for (const [k, v] of Object.entries(model.actionLogs)) {
      if (/^\d+$/.test(k) && v && typeof v === 'object' && v.completedAt) {
        const ms = parseTimestampMs(v.completedAt);
        if (ms != null) compactLogs[k] = Math.round(ms);
      }
    }
  }
  if (Object.keys(compactLogs).length > 0) compact.al = compactLogs;

  const jsonBytes = new TextEncoder().encode(JSON.stringify(compact));
  if (typeof CompressionStream === 'function') {
    const compressed = await streamTransformWithCap(jsonBytes, CompressionStream, MAX_DECOMPRESSED_BYTES);
    return 'v1.' + bytesToBase64Url(compressed);
  }
  return 'v1u.' + bytesToBase64Url(jsonBytes);
}

export async function decodeSharePayload(rawHash) {
  const cleaned = String(rawHash || '').replace(/^#/, '').trim();
  if (!cleaned) throw new Error('Empty share hash');
  if (cleaned.length > MAX_HASH_LENGTH) {
    throw new Error('Share link exceeds maximum safe length');
  }

  let jsonBytes;
  if (cleaned.startsWith('v1.')) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('Browser does not support DecompressionStream');
    }
    const rawBytes = base64UrlToBytes(cleaned.slice(3));
    jsonBytes = await streamTransformWithCap(rawBytes, DecompressionStream, MAX_DECOMPRESSED_BYTES);
  } else if (cleaned.startsWith('v1u.')) {
    const rawBytes = base64UrlToBytes(cleaned.slice(4));
    if (rawBytes.byteLength > MAX_DECOMPRESSED_BYTES) {
      throw new Error('Payload exceeds safety limit');
    }
    jsonBytes = rawBytes;
  } else {
    throw new Error('Unsupported share format');
  }

  const parsed = JSON.parse(new TextDecoder().decode(jsonBytes));
  if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) {
    throw new Error('Invalid share payload version');
  }

  const actionLogs = {};
  if (parsed.al && typeof parsed.al === 'object') {
    if (parsed.al.k === 1) actionLogs.keep_bake_time_fixed = true;
    for (const [k, v] of Object.entries(parsed.al)) {
      if (/^\d+$/.test(k) && typeof v === 'number' && Number.isFinite(v)) {
        actionLogs[k] = { completedAt: new Date(v).toISOString() };
      }
    }
  }

  const fb = Array.isArray(parsed.fb) ? parsed.fb : null;
  const pr = Array.isArray(parsed.pr) ? parsed.pr : null;
  const sd = Array.isArray(parsed.sd) ? parsed.sd : null;

  const syntheticSession = {
    id: 'shared',
    startedAt: parsed.sa0 ? new Date(parsed.sa0).toISOString() : new Date().toISOString(),
    sessionStatus: 'active',
    preFlightAlarmMinutes: parsed.pa != null ? parsed.pa : 15,
    actionLogs,
    recipeSnapshot: {
      recipeName: parsed.n,
      doughBalls: parsed.b,
      ballWeight: parsed.w,
      hydrationPercent: parsed.h,
      saltPercent: parsed.sa,
      oilPercent: parsed.o || 0,
      sugarPercent: parsed.su || 0,
      isDiastaticMaltActive: (parsed.ma || 0) > 0,
      diastaticMaltPercent: parsed.ma || 0,
      roomTemp: parsed.rt,
      coldTemp: parsed.ct,
      coldHours: parsed.ch,
      ovenTemp: parsed.ot,
      ovenMaxTemp: parsed.om,
      ovenType: parsed.ov,
      yeastType: parsed.y,
      isColdProofActive: parsed.cp === 1,
      ballBeforeFridge: parsed.bf === 1,
      isExpert: parsed.ex === 1,
      isAvpnLockedStyle: parsed.av === 1,
      isFlourBlendActive: fb != null,
      isProFlourMatrixActive: fb != null && parsed.ex === 1,
      flourProtein: fb ? fb[0] : 12.5,
      tipo0Percent: fb ? fb[1] : 0,
      tipo1Percent: fb ? fb[2] : 0,
      tipo2Percent: fb ? fb[3] : 0,
      integralePercent: fb ? fb[4] : 0,
      semolaPercent: fb ? fb[5] : 0,
      prefermentType: pr ? pr[0] : 0,
      prefermentSharePercent: pr ? pr[1] : 30,
      prefermentTemp: pr ? pr[2] : 18,
      prefermentHours: pr ? pr[3] : 16,
      calcPrefermentHours: pr ? pr[3] : 0,
      calcPrefermentYeastGrams: pr ? pr[4] : 0,
      calcMainDoughYeastGrams: pr ? pr[5] : 0,
      starterCharacter: sd ? sd[0] : 0,
      planStarterRefreshment: sd ? sd[1] === 1 : true,
      starterRefreshHours: sd ? sd[2] : 4.5,
      calcStarterRefreshHours: sd ? sd[2] : 0,
      starterRefreshTemp: sd ? sd[3] : 25,
      calcActiveStarterGrams: sd ? sd[4] : 0,
      calcYeastGrams: parsed.cy,
      calcBulk: parsed.cb,
      calcCold: parsed.cc,
      calcWarmup: parsed.cw,
      calcAppretto: parsed.ca,
      calcTotal: parsed.ctot,
      startTime: parsed.st ? new Date(parsed.st).toISOString() : null,
      targetTime: parsed.tt ? new Date(parsed.tt).toISOString() : null,
      notes: parsed.no || ''
    }
  };

  return normalizeToModel(syntheticSession);
}

function formatIcsUtc(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(s) {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildIcsContent(model, schedule) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pizzatastico//Kitchen Beta//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];
  const alarmMins = Math.max(0, model.preFlightAlarmMinutes || 0);
  const stamp = formatIcsUtc(Date.now());

  for (const p of schedule.phases) {
    if (p.isProcess) continue;
    const startMs = p.startMs;
    const endMs = Math.max(p.endMs, startMs + 15 * 60000);
    const paramText = p.params.map(([k, v]) => `${k}: ${v}`).join(' | ');
    const fullDesc = paramText ? `${p.description}\n\n${paramText}` : p.description;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:pz-${p.id}-${Math.round(startMs)}@pizzatastico.com`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${formatIcsUtc(startMs)}`);
    lines.push(`DTEND:${formatIcsUtc(endMs)}`);
    lines.push(`SUMMARY:${escapeIcsText(`🍕 ${model.recipeName}: ${p.title}`)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(fullDesc)}`);
    if (alarmMins > 0) {
      lines.push('BEGIN:VALARM');
      lines.push(`TRIGGER:-PT${alarmMins}M`);
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(p.title)}`);
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function yeastLabel(yeastType, lang = 'de') {
  switch (yeastType) {
    case 2: return tr(lang, 'yeast_idy');
    case 3: return tr(lang, 'yeast_ady');
    case 4: return tr(lang, 'yeast_licoli');
    case 5: return tr(lang, 'yeast_lm');
    default: return tr(lang, 'yeast_cy');
  }
}

export function prefermentLabel(prefermentType, lang = 'de') {
  if (prefermentType === 1) return tr(lang, 'pref_poolish');
  if (prefermentType === 2) return tr(lang, 'pref_biga');
  return tr(lang, 'pref_none');
}

export function createDemoSessionModel(nowMs = Date.now()) {
  const hourMs = 3600000;
  const startMs = nowMs - 2 * hourMs;
  const targetMs = startMs + 24 * hourMs;
  return normalizeToModel({
    id: 'demo-24h',
    startedAt: new Date(startMs).toISOString(),
    sessionStatus: 'active',
    preFlightAlarmMinutes: 15,
    actionLogs: {
      1: { completedAt: new Date(startMs).toISOString() }
    },
    recipeSnapshot: {
      recipeName: 'Neapolitana 24h Demo (Kaltgare)',
      doughBalls: 6,
      ballWeight: 265,
      hydrationPercent: 65,
      saltPercent: 2.8,
      yeastType: 1,
      roomTemp: 21.5,
      coldTemp: 4.0,
      coldHours: 16.0,
      flourProtein: 13.0,
      isFlourBlendActive: true,
      tipo0Percent: 20,
      ovenType: 3,
      ovenTemp: 450,
      ovenMaxTemp: 480,
      isColdProofActive: true,
      isExpert: true,
      calcBulk: 2.5,
      calcCold: 16.0,
      calcWarmup: 1.5,
      calcAppretto: 4.0,
      calcTotal: 24.0,
      calcYeastGrams: 1.15,
      startTime: new Date(startMs).toISOString(),
      targetTime: new Date(targetMs).toISOString(),
      notes: 'Demo-Teigführung zur Vorschau von Live-Countdown, QR-Code & A4-Küchendruck.'
    }
  });
}

/**
 * Decodes a compact v1 binary TLV `PZ1-...` share code (matching
 * `PizzatasticoShareCodec` in `pizzatastico_kinetics_core` 1:1).
 * Strictly display-only (zero PDE physics).
 */
const PZ1_MASK_KEY = 'Pizzatasticode';
const PZ1_MAX_CODE_LENGTH = 4096;
const PZ1_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? (0xEDB88320 ^ (c >>> 1)) >>> 0 : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function pz1Crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc = (PZ1_CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8)) >>> 0;
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

async function pz1XorKeystream(inputBytes, version) {
  const prefix = new TextEncoder().encode(`${PZ1_MASK_KEY}:v${version}:`);
  const out = new Uint8Array(inputBytes.length);
  let counter = 0;
  let offset = 0;
  while (offset < inputBytes.length) {
    const seed = new Uint8Array(prefix.length + 4);
    seed.set(prefix, 0);
    seed[prefix.length] = (counter >>> 24) & 0xFF;
    seed[prefix.length + 1] = (counter >>> 16) & 0xFF;
    seed[prefix.length + 2] = (counter >>> 8) & 0xFF;
    seed[prefix.length + 3] = counter & 0xFF;
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', seed));
    const take = Math.min(digest.length, inputBytes.length - offset);
    for (let i = 0; i < take; i++) {
      out[offset + i] = inputBytes[offset + i] ^ digest[i];
    }
    offset += take;
    counter++;
  }
  return out;
}

class Pz1Reader {
  constructor(bytes) {
    this.bytes = bytes;
    this.offset = 0;
  }
  get remaining() {
    return this.bytes.length - this.offset;
  }
  readByte() {
    if (this.offset >= this.bytes.length) throw new Error('Unexpected end of payload');
    return this.bytes[this.offset++];
  }
  readBytes(count) {
    if (count < 0 || this.offset + count > this.bytes.length) {
      throw new Error('Unexpected end of payload slice');
    }
    const slice = this.bytes.subarray(this.offset, this.offset + count);
    this.offset += count;
    return slice;
  }
  readUVarint() {
    let result = 0n;
    let shift = 0n;
    while (true) {
      if (shift > 56n) throw new Error('Varint overflow');
      const b = this.readByte();
      result |= BigInt(b & 0x7F) << shift;
      if ((b & 0x80) === 0) return Number(result);
      shift += 7n;
    }
  }
  readSVarint() {
    let zz = 0n;
    let shift = 0n;
    while (true) {
      if (shift > 56n) throw new Error('Varint overflow');
      const b = this.readByte();
      zz |= BigInt(b & 0x7F) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7n;
    }
    const val = (zz & 1n) === 0n ? (zz >> 1n) : -((zz >> 1n) + 1n);
    return Number(val);
  }
}

export async function decodePz1ShareCode(rawInput) {
  const cleaned = String(rawInput || '').trim();
  const match = cleaned.match(/PZ([1-9][0-9]*)-([A-Za-z0-9_-]{8,})/);
  if (!match) throw new Error('No valid PZ1 share code found');
  const fullToken = match[0];
  if (fullToken.length > PZ1_MAX_CODE_LENGTH) {
    throw new Error('Share code exceeds maximum safe length');
  }
  const version = Number(match[1]);
  if (version !== 1) {
    throw new Error(`Unsupported share code version: ${version}`);
  }
  const b64Body = match[2];
  const maskedBytes = base64UrlToBytes(b64Body);
  if (maskedBytes.length < 6) {
    throw new Error('Share code is truncated');
  }

  const body = await pz1XorKeystream(maskedBytes, version);
  const modeByte = body[0];
  const payloadData = body.subarray(1);

  let framed;
  if (modeByte === 0x00) {
    if (payloadData.byteLength > MAX_DECOMPRESSED_BYTES) {
      throw new Error('Payload exceeds safety limit');
    }
    framed = payloadData;
  } else if (modeByte === 0x01) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('Browser does not support DecompressionStream');
    }
    framed = await streamTransformWithCap(payloadData, DecompressionStream, MAX_DECOMPRESSED_BYTES);
  } else {
    throw new Error('Invalid share code compression mode');
  }

  if (framed.length < 7) throw new Error('Decoded frame is too short');
  const rawPayload = framed.subarray(0, framed.length - 4);
  const storedCrc = (
    (framed[framed.length - 4] << 24) |
    (framed[framed.length - 3] << 16) |
    (framed[framed.length - 2] << 8) |
    framed[framed.length - 1]
  ) >>> 0;
  if (storedCrc !== pz1Crc32(rawPayload)) {
    throw new Error('Share code integrity check failed');
  }

  const r = new Pz1Reader(rawPayload);
  const schemaVersion = r.readByte();
  if (schemaVersion !== 1) throw new Error(`Unsupported schema version: ${schemaVersion}`);

  const flags0 = r.readByte();
  const isSession = (flags0 & (1 << 0)) !== 0;
  const isColdProofActive = (flags0 & (1 << 2)) !== 0;
  const isFlourBlendActive = (flags0 & (1 << 4)) !== 0;

  const flags1 = r.readByte();
  const yeastType = clamp(flags1 & 0x07, 1, 5);
  const ovenType = clamp((flags1 >> 3) & 0x03, 1, 3);

  const doughBalls = clamp(r.readUVarint(), 1, 1000);
  const ballWeight = clamp(r.readUVarint() / 10.0, 30, 5000);
  const hydrationPercent = clamp(r.readUVarint() / 10.0, 40, 120);
  const saltPercent = clamp(r.readUVarint() / 100.0, 0, 10);
  const flourProtein = clamp(5.0 + r.readUVarint() / 10.0, 7, 25);
  const roomTemp = clamp(-20.0 + r.readUVarint() / 10.0, 5, 45);
  const ovenTemp = clamp(r.readUVarint(), 120, 650);

  let recipeName = '';
  let notes = '';
  let coldTemp = 4.0;
  let coldHours = 0.0;
  let oilPercent = 0.0;
  let sugarPercent = 0.0;
  let prefermentType = 0;
  let prefermentSharePercent = 30.0;
  let targetTimeMs = null;
  let completedStepsCount = 0;
  const dec = new TextDecoder('utf-8');

  while (r.remaining > 0) {
    const tag = r.readUVarint();
    const len = r.readUVarint();
    if (len > r.remaining) throw new Error('Malformed TLV length');
    const entry = r.readBytes(len);
    const trReader = new Pz1Reader(entry);

    switch (tag) {
      case 0x01:
        recipeName = sanitizeStr(dec.decode(entry), 120, '');
        break;
      case 0x02:
        notes = sanitizeStr(dec.decode(entry), 2000, '');
        break;
      case 0x04:
        coldTemp = clamp(-20.0 + trReader.readUVarint() / 10.0, -5, 25);
        coldHours = clamp(trReader.readUVarint() / 100.0, 0, 240);
        break;
      case 0x06:
        oilPercent = clamp(trReader.readUVarint() / 100.0, 0, 30);
        sugarPercent = clamp(trReader.readUVarint() / 100.0, 0, 30);
        break;
      case 0x08:
        prefermentType = clamp(trReader.readUVarint(), 0, 2);
        prefermentSharePercent = clamp(trReader.readUVarint() / 10.0, 0, 100);
        break;
      case 0x0B: {
        const mask = trReader.readByte();
        if ((mask & 1) !== 0) targetTimeMs = trReader.readSVarint() * 60000;
        break;
      }
      case 0x22: {
        const mask = trReader.readByte();
        if ((mask & 2) !== 0) trReader.readSVarint();
        if ((mask & 4) !== 0) trReader.readSVarint();
        const count = clamp(trReader.readUVarint(), 0, 100);
        for (let i = 0; i < count && trReader.remaining > 0; i++) {
          trReader.readUVarint();
          const eMask = trReader.readByte();
          if ((eMask & 1) !== 0) {
            trReader.readSVarint();
            completedStepsCount++;
          }
          if ((eMask & 2) !== 0) trReader.readSVarint();
        }
        break;
      }
      default:
        // Unknown future TLV tags are skipped safely.
        break;
    }
  }

  return {
    schemaVersion,
    isSession,
    recipeName,
    notes,
    doughBalls,
    ballWeight,
    hydrationPercent,
    saltPercent,
    oilPercent,
    sugarPercent,
    flourProtein,
    yeastType,
    isColdProofActive,
    coldHours,
    coldTemp,
    roomTemp,
    ovenType,
    ovenTemp,
    prefermentType,
    prefermentSharePercent,
    isFlourBlendActive,
    targetTimeMs,
    completedStepsCount
  };
}

export { tr };
