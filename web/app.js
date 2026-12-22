import init, { ca, mca, mfa, pca } from "./pkg/facto_rs.js";
import { completeRows, crosstab, DataError, parseCsv, summarize, toVariables } from "./data.js";
import { EXAMPLES } from "./examples.js";

const STRINGS = {
  en: {
    title: "facto-rs studio",
    computedIn: "Computed in",
    yourData: "Data", csvLabel: "Data as CSV",
    hint: "First row: variable names. A first column of unique labels names the rows. Comma, semicolon or tab separated; empty cells and NA are missing values.",
    analyse: "Analyse", upload: "Import a CSV file",
    examples: "Open an example", exDecathlon: "Decathlon (PCA)", exPoison: "Food poisoning (MCA)", exChildren: "Children's answers (CA)", exWine: "Loire wines (MFA)",
    analysis: "Analysis", pca: "PCA", ca: "CA", mca: "MCA", mfa: "MFA", settings: "Settings", plots: "Plots", contents: "On this page",
    name_pca: "Principal component analysis", name_ca: "Correspondence analysis", name_mca: "Multiple correspondence analysis", name_mfa: "Multiple factor analysis",
    editCsv: "Paste or edit the data", privacy: "Your data stays in this browser: nothing is uploaded.",
    hintMfa: "Variables are arranged in groups that all weigh the same. A group holds either numeric or qualitative variables; choose the groups in Variables.",
    groupNames: "Group names", groupN: (n) => `Group ${n}`,
    hintMca: "The active qualitative variables build the axes. Supplementary ones are placed on the plots without shaping them; choose the roles in Variables.",
    hintPca: "The active numeric variables build the axes. Supplementary ones are placed on the plots without shaping them; choose the roles in Variables.",
    hintCaTable: "The active numeric columns are read as a table of counts. Supplementary columns are placed without shaping the axes; choose the roles in Variables.",
    hintCaCross: "The table analysed crosses two qualitative variables.",
    scale: "Standardise the variables",
    caSource: "Table", caTable: "Active numeric columns", caCross: "Cross two qualitative variables",
    summary: "Summary", variance: "Variance explained",
    inertia: "Total inertia", chi2: "χ² (df)", individuals: "Individuals", variablesStat: "Variables",
    ignored: (n) => `${n} ignored (missing values)`,
    exportEig: "Eigenvalues (CSV)", exportResults: "All results (CSV)",
    variables: "Variables",
    dataTable: "Data table",
    varsHint: (n, p) => `${n} rows, ${p} variables.`,
    use: "Role", role_active: "Active", role_sup: "Supp.", role_off: "—", supTag: "supp.", variable: "Variable", type: "Type", missingCol: "Missing",
    mean: "Mean", sd: "SD", min: "Min", median: "Median", max: "Max",
    num: "numeric", qual: "qualitative",
    levels: (k) => `${k} levels: `,
    mapCa: "Map", mapPca: "Individuals",
    horizontal: "Horizontal", vertical: "Vertical", rows: "Rows", columns: "Columns",
    colourBy: "Colour by", none: "None", missing: "missing",
    legendCa: "Faded points are poorly represented on this plane (low cos²). Both axes use the same scale.",
    legendPca: "Faded individuals are poorly represented on this plane (low cos²). Both axes use the same scale.",
    legendSup: " Hollow and in italics: supplementary elements, placed without shaping the axes.",
    circle: "Correlation circle",
    circleHint: "One arrow per variable: the closer to the circle, the better this plane shows it.",
    partial: "Partial points",
    legendPartial: " Small points: each individual as seen by one group alone; the individual is at their centre.",
    groups: "Groups",
    groupsHint: "The closer a group is to 1 on an axis, the more it is linked to that axis.",
    axes: "Partial axes",
    axesHint: "The first two axes of each group analysed alone, placed by their correlations with the axes of the whole analysis.",
    axisOf: (group, d) => `${group}, dim ${d}`,
    within: "Within", rv: "RV coefficients", lg: "Lg coefficients", whole: "Whole analysis",
    rvHint: "RV: from 0, no common structure, to 1, the same configuration of individuals. Lg grows with the number of dimensions two groups share.",
    ratio: (values) => `Between inertia over total inertia of the partial points: ${values}. Near 1, the groups agree on the axis.`,
    exportRv: "RV and Lg (CSV)", caRows: (n) => `Supplementary rows (${n})`,
    formulas: "How each method is computed",
    details: "Results", github: "facto-rs on GitHub",
    conventions: "Conventions: rows with a missing value in an active variable are left out; a missing value in a supplementary numeric variable takes the mean. Variables are standardised with the standard deviation in n, while the Variables table gives the one in n − 1. The sign of an axis is arbitrary.",
    one_row: "Row", one_col: "Column", one_ind: "Individual", one_var: "Variable", one_cat: "Category", categories: "Categories",
    one_quanti: "Supplementary variable", one_qualisup: "Supplementary category", one_colsup: "Supplementary column", one_rowsup: "Supplementary row", one_axis: "Partial axis", one_group: "Group",
    cos2Plane: "cos² (plane)", cos2OnPlane: "cos² on this plane",
    errShort: "Paste a header line and at least two rows.",
    errDelim: "Separate the values with commas, semicolons or tabs.",
    errLength: (line, n, h) => `Line ${line} has ${n} values, the header has ${h}.`,
    errSize: (r, c) => `The table must be at least 2 × 2 (here ${r} × ${c}).`,
    errValues: "The counts must be non-negative numbers.",
    errEmptyRow: (name) => `Row “${name}” is empty: remove it.`,
    errEmptyCol: (name) => `Column “${name}” is empty: set its role to —.`,
    errConstant: (name) => `Variable “${name}” is constant: set its role to —.`,
    errPcaVars: "Mark at least two numeric variables as Active.",
    errMcaVars: "Mark at least two qualitative variables as Active.",
    errMfaGroups: "Put the variables in at least two groups.",
    errMixedGroup: (name) => `“${name}” mixes numeric and qualitative variables: split it into two groups.`,
    errSingle: (name) => `Variable “${name}” has a single category here: set its role to —.`,
    errCaVars: "Mark at least two numeric columns as Active.",
    errRows: "At least two rows without missing values are needed.",
    errMissingCount: (row, col) => `Row “${row}” has no value for “${col}”: a table of counts cannot have gaps.`,
    errNoQual: "This data has fewer than two qualitative variables to cross.",
    errSameVar: "Pick two different variables for rows and columns.",
    errIndependent: "All rows have the same profile here: there is nothing for a correspondence analysis to show.",
  },
  fr: {
    title: "facto-rs studio",
    computedIn: "Calculé en",
    yourData: "Données", csvLabel: "Données au format CSV",
    hint: "Première ligne : noms des variables. Une première colonne d'étiquettes uniques nomme les lignes. Séparateur : virgule, point-virgule ou tabulation ; cases vides et NA = valeurs manquantes.",
    analyse: "Analyser", upload: "Importer un fichier CSV",
    examples: "Ouvrir un exemple", exDecathlon: "Décathlon (ACP)", exPoison: "Intoxication alimentaire (ACM)", exChildren: "Réponses d'enfants (AFC)", exWine: "Vins de Loire (AFM)",
    analysis: "Analyse", pca: "ACP", ca: "AFC", mca: "ACM", mfa: "AFM", settings: "Réglages", plots: "Graphiques", contents: "Sur cette page",
    name_pca: "Analyse en composantes principales", name_ca: "Analyse factorielle des correspondances", name_mca: "Analyse des correspondances multiples", name_mfa: "Analyse factorielle multiple",
    editCsv: "Coller ou modifier les données", privacy: "Vos données restent dans ce navigateur : rien n'est envoyé.",
    hintMfa: "Les variables sont réparties en groupes de même poids. Un groupe contient soit des variables numériques, soit des qualitatives ; choisissez les groupes dans Variables.",
    groupNames: "Noms des groupes", groupN: (n) => `Groupe ${n}`,
    hintMca: "Les variables qualitatives actives construisent les axes. Les supplémentaires sont placées sur les graphiques sans y participer ; choisissez les rôles dans Variables.",
    hintPca: "Les variables numériques actives construisent les axes. Les supplémentaires sont placées sur les graphiques sans y participer ; choisissez les rôles dans Variables.",
    hintCaTable: "Les colonnes numériques actives sont lues comme un tableau d'effectifs. Les colonnes supplémentaires sont placées sans participer aux axes ; choisissez les rôles dans Variables.",
    hintCaCross: "Le tableau analysé croise deux variables qualitatives.",
    scale: "Centrer-réduire les variables",
    caSource: "Tableau", caTable: "Colonnes numériques actives", caCross: "Croiser deux variables qualitatives",
    summary: "Résumé", variance: "Variance expliquée",
    inertia: "Inertie totale", chi2: "χ² (ddl)", individuals: "Individus", variablesStat: "Variables",
    ignored: (n) => `${n} ignoré${n > 1 ? "s" : ""} (valeurs manquantes)`,
    exportEig: "Valeurs propres (CSV)", exportResults: "Tous les résultats (CSV)",
    variables: "Variables",
    dataTable: "Tableau de données",
    varsHint: (n, p) => `${n} lignes, ${p} variables.`,
    use: "Rôle", role_active: "Active", role_sup: "Suppl.", role_off: "—", supTag: "suppl.", variable: "Variable", type: "Type", missingCol: "Manquants",
    mean: "Moyenne", sd: "Écart-type", min: "Min", median: "Médiane", max: "Max",
    num: "numérique", qual: "qualitative",
    levels: (k) => `${k} modalités : `,
    mapCa: "Carte", mapPca: "Individus",
    horizontal: "Horizontal", vertical: "Vertical", rows: "Lignes", columns: "Colonnes",
    colourBy: "Couleur", none: "Aucune", missing: "manquant",
    legendCa: "Les points estompés sont mal représentés sur ce plan (cos² faible). Les deux axes ont la même échelle.",
    legendPca: "Les individus estompés sont mal représentés sur ce plan (cos² faible). Les deux axes ont la même échelle.",
    legendSup: " En creux et en italique : les éléments supplémentaires, placés sans participer aux axes.",
    circle: "Cercle des corrélations",
    circleHint: "Une flèche par variable : plus elle approche du cercle, mieux ce plan la représente.",
    partial: "Points partiels",
    legendPartial: " Petits points : chaque individu vu par un seul groupe ; l'individu est en leur centre.",
    groups: "Groupes",
    groupsHint: "Plus un groupe est proche de 1 sur un axe, plus il est lié à cet axe.",
    axes: "Axes partiels",
    axesHint: "Les deux premiers axes de chaque groupe analysé seul, placés par leurs corrélations avec les axes de l'analyse globale.",
    axisOf: (group, d) => `${group}, dim ${d}`,
    within: "Intra", rv: "Coefficients RV", lg: "Coefficients Lg", whole: "Analyse globale",
    rvHint: "RV : de 0, aucune structure commune, à 1, même configuration des individus. Lg augmente avec le nombre de dimensions partagées par deux groupes.",
    ratio: (values) => `Inertie inter sur inertie totale des points partiels : ${values}. Proche de 1, les groupes s'accordent sur l'axe.`,
    exportRv: "RV et Lg (CSV)", caRows: (n) => `Lignes supplémentaires (${n})`,
    formulas: "Comment chaque méthode est calculée (en anglais)",
    details: "Résultats", github: "facto-rs sur GitHub",
    conventions: "Conventions : les lignes ayant une valeur manquante sur une variable active sont écartées ; une valeur manquante d'une variable numérique supplémentaire est remplacée par la moyenne. La réduction utilise l'écart-type en n, le tableau Variables donne celui en n − 1. Le signe d'un axe est arbitraire.",
    one_row: "Ligne", one_col: "Colonne", one_ind: "Individu", one_var: "Variable", one_cat: "Modalité", categories: "Modalités",
    one_quanti: "Variable supplémentaire", one_qualisup: "Modalité supplémentaire", one_colsup: "Colonne supplémentaire", one_rowsup: "Ligne supplémentaire", one_axis: "Axe partiel", one_group: "Groupe",
    cos2Plane: "cos² (plan)", cos2OnPlane: "cos² sur ce plan",
    errShort: "Collez une ligne d'en-tête et au moins deux lignes de données.",
    errDelim: "Séparez les valeurs par des virgules, des points-virgules ou des tabulations.",
    errLength: (line, n, h) => `La ligne ${line} a ${n} valeurs, l'en-tête en a ${h}.`,
    errSize: (r, c) => `Le tableau doit faire au moins 2 × 2 (ici ${r} × ${c}).`,
    errValues: "Les effectifs doivent être des nombres positifs ou nuls.",
    errEmptyRow: (name) => `La ligne « ${name} » est vide : supprimez-la.`,
    errEmptyCol: (name) => `La colonne « ${name} » est vide : mettez son rôle à —.`,
    errConstant: (name) => `La variable « ${name} » est constante : mettez son rôle à —.`,
    errPcaVars: "Mettez au moins deux variables numériques en Active.",
    errMcaVars: "Mettez au moins deux variables qualitatives en Active.",
    errMfaGroups: "Répartissez les variables dans au moins deux groupes.",
    errMixedGroup: (name) => `« ${name} » mélange des variables numériques et qualitatives : séparez-les en deux groupes.`,
    errSingle: (name) => `La variable « ${name} » n'a ici qu'une modalité : mettez son rôle à —.`,
    errCaVars: "Mettez au moins deux colonnes numériques en Active.",
    errRows: "Il faut au moins deux lignes sans valeur manquante.",
    errMissingCount: (row, col) => `La ligne « ${row} » n'a pas de valeur pour « ${col} » : un tableau d'effectifs ne peut pas avoir de trou.`,
    errNoQual: "Ces données ont moins de deux variables qualitatives à croiser.",
    errSameVar: "Choisissez deux variables différentes pour les lignes et les colonnes.",
    errIndependent: "Toutes les lignes ont ici le même profil : une analyse des correspondances n'a rien à montrer.",
  },
};

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const MAP = { id: "map", tip: "tip", w: 760, h: 560 };
const CIRCLE = { id: "circle", tip: "circle-tip", w: 760, h: 560 }; // wide: room for the labels on both sides
const AXES = { id: "axes", tip: "axes-tip", w: 760, h: 560 };
const GROUPS = { id: "groups", tip: "groups-tip", w: 560, h: 560 };
const PAD = { l: 44, r: 16, t: 16, b: 52 };
// No teal here: it marks supplementary elements.
// Light values of --c0 … --c6 in index.html, for the exports; checked for colour-blind readers.
const PALETTE = ["#2456c7", "#d1432c", "#d19a00", "#d46ab0", "#1a9bc7", "#7a3fa8", "#6f8a12"];
const COLOURS = PALETTE.map((_, k) => `var(--c${k})`);
const NEUTRAL = "#7b8694"; // missing values, and individuals when the colours tell groups apart
const MAX_COLOUR_LEVELS = 12;

let lang = localStorage.getItem("facto-rs-lang") || (navigator.language.startsWith("fr") ? "fr" : "en");
let data = null; // { names, vars, summaries }
const MAX_MCA_LEVELS = 30; // more levels than this is rarely a questionnaire answer: not ticked by default
// roles[method] maps a variable's index to "active", "sup" or "off" (missing means "off"); in an MFA,
// "g0", "g1"… instead of "active". groupNames[g]: what the user typed, or { en, fr } from an example.
const settings = { method: "pca", roles: { pca: new Map(), ca: new Map(), mca: new Map(), mfa: new Map() }, groupNames: [], scale: true, colour: -1, caSource: "table", caRow: -1, caCol: -1, supRows: new Set() }; // supRows: names, CA only
let view = null; // { res, x, y, tab }: the last successful analysis
let error = null; // [key, ...args] (or [null, message]) so a language switch re-translates it

const t = (key, ...args) => {
  const s = STRINGS[lang][key];
  return typeof s === "function" ? s(...args) : s;
};
const num = (v, digits) => v.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const fmt = (v) => {
  if (!Number.isFinite(v)) return "–";
  const a = Math.abs(v);
  return num(v, a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : 3);
};
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function el(tag, attrs, parent, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text; // textContent: labels from a CSV are never parsed as markup
  parent.appendChild(e);
  return e;
}

// --- Language -----------------------------------------------------------------

function setLang(next) {
  lang = next;
  localStorage.setItem("facto-rs-lang", lang);
  document.documentElement.lang = lang;
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-label]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.i18nLabel)); });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  renderControls();
  renderVariables();
  if (data && !error) analyse(); // re-renders numbers and labels in the new language
  else { renderAll(); showError(); }
}

function fail(e) {
  error = e instanceof DataError ? [e.key, ...e.args] : [null, e instanceof Error ? e.message : String(e)];
  showError();
}
const showError = () => { $("error").textContent = !error ? "" : error[0] ? t(...error) : error[1]; };

// --- Data -----------------------------------------------------------------------

function load(text, preset) {
  error = null;
  let next;
  try {
    next = toVariables(parseCsv(text));
  } catch (e) {
    data = view = null;
    renderControls();
    renderVariables();
    renderAll();
    return fail(e);
  }
  const names = (d) => d.vars.map((v) => v.name).join("\n");
  // Re-analysing the same columns (edited values, new language) keeps the user's choices.
  const keep = data && !preset && names(data) === names(next);
  data = { ...next, summaries: next.vars.map(summarize) };
  if (!keep) resetSettings(preset);
  renderControls();
  renderVariables();
  analyse();
}

function resetSettings(preset) {
  const index = (name) => data.vars.findIndex((v) => v.name === name);
  const of = (type) => data.vars.flatMap((v, j) => (v.type === type ? [j] : []));
  const nums = of("num"), quals = of("qual");
  const answers = quals.filter((j) => data.summaries[j].levels.length >= 2 && data.summaries[j].levels.length <= MAX_MCA_LEVELS);
  settings.roles = {
    pca: new Map(nums.map((j) => [j, "active"])),
    ca: new Map(nums.map((j) => [j, "active"])),
    mca: new Map(answers.map((j) => [j, "active"])),
    mfa: new Map(),
  };
  // First guess for an MFA: neighbouring variables of the same type go together.
  let g = -1, type = null;
  for (const j of [...nums, ...answers].sort((a, b) => a - b)) {
    if (data.vars[j].type !== type) { g++; type = data.vars[j].type; }
    settings.roles.mfa.set(j, `g${g}`);
  }
  settings.groupNames = [];
  if (preset) {
    const roles = settings.roles[preset.method];
    if (preset.active || preset.groups) roles.clear();
    const set = (names, role) => (names ?? []).map(index).filter((j) => j >= 0).forEach((j) => roles.set(j, role));
    set(preset.active, "active");
    preset.groups?.forEach(({ name, vars }, k) => { set(vars, `g${k}`); settings.groupNames[k] = name; });
    set(preset.sup, "sup");
  }
  settings.colour = preset?.colour ? index(preset.colour) : -1;
  if (preset?.method) settings.method = preset.method;
  settings.supRows = new Set(preset?.supRows);
  settings.caRow = quals[0] ?? -1;
  settings.caCol = quals[1] ?? -1;
  settings.caSource = nums.length < 2 && quals.length >= 2 ? "cross" : "table";
  view = null;
}

const qualitative = () => data.vars.flatMap((v, j) => (v.type === "qual" ? [j] : []));

/** The roles a variable can take in the current analysis; none when it plays no part. */
function roleChoices(v) {
  if (settings.method === "pca") return v.type === "num" ? ["active", "sup", "off"] : ["sup", "off"];
  if (settings.method === "mca") return v.type === "qual" ? ["active", "sup", "off"] : ["sup", "off"];
  if (settings.method === "mfa") {
    const used = [...settings.roles.mfa.values()].map((r) => (r[0] === "g" ? Number(r.slice(1)) : -1));
    // Every group so far, and one more to start a new one.
    return [...Array.from({ length: Math.max(-1, ...used) + 2 }, (_, g) => `g${g}`), "sup", "off"];
  }
  return settings.caSource === "table" && v.type === "num" ? ["active", "sup", "off"] : [];
}
function roleOf(j) {
  const role = settings.roles[settings.method].get(j) ?? "off";
  return roleChoices(data.vars[j]).includes(role) ? role : "off";
}
/** Indices of the variables of `type` with `role`, in table order. */
const withRole = (role, type) => data.vars.flatMap((v, j) => (v.type === type && roleOf(j) === role ? [j] : []));
const nameOf = (j) => data.vars[j].name;
const groupName = (g) => {
  const name = settings.groupNames[g];
  return (typeof name === "object" ? name[lang] : name) || t("groupN", g + 1);
};
const groupColour = (g) => COLOURS[g % COLOURS.length];
/** The MFA groups in use, in order: `{ g, js }`, js being the indices of their variables. */
function mfaGroups() {
  const groups = new Map();
  data.vars.forEach((_, j) => {
    const role = settings.roles.mfa.get(j) ?? "off";
    if (role[0] === "g") groups.set(role, [...(groups.get(role) ?? []), j]);
  });
  return [...groups].map(([role, js]) => ({ g: Number(role.slice(1)), js })).sort((a, b) => a.g - b.g);
}

// --- Analysis ---------------------------------------------------------------------

function analyse() {
  error = null;
  showError();
  if (!data) return;
  try {
    const start = performance.now();
    const res = { pca: runPca, ca: runCa, mca: runMca, mfa: runMfa }[settings.method]();
    const ms = performance.now() - start;
    // Keep the chosen axes when they still exist.
    const x = view && view.x < res.ncp ? view.x : 0;
    const y = res.ncp < 2 ? -1 : view && view.y >= 0 && view.y < res.ncp && view.y !== x ? view.y : x === 0 ? 1 : 0;
    view = { res, x, y, tab: view && res[view.tab] ? view.tab : "a" };
    $("timing").textContent = ms < 0.1 ? `< ${num(0.1, 1)} ms` : `${num(ms, ms < 10 ? 2 : 0)} ms`;
    renderAll();
  } catch (e) {
    view = null;
    renderAll();
    fail(e);
  }
}

/** Row-major values of `vars` on `rows`, as the WebAssembly core expects. */
function matrix(vars, rows) {
  const out = new Float64Array(rows.length * vars.length);
  rows.forEach((i, r) => vars.forEach((v, c) => { out[r * vars.length + c] = v.values[i]; }));
  return out;
}

const MISSING = "\u0000"; // the level of a missing value in a supplementary qualitative variable

/** Supplementary numeric variables on `rows`; a missing value takes the mean. */
function supNumeric(js, rows) {
  const out = new Float64Array(rows.length * js.length);
  js.forEach((j, c) => {
    const values = rows.map((i) => data.vars[j].values[i]);
    const present = values.filter((x) => x !== null);
    const mean = present.reduce((a, b) => a + b, 0) / present.length;
    values.forEach((x, r) => { out[r * js.length + c] = x ?? mean; });
  });
  return out;
}

/** Supplementary qualitative variables as codes; a missing value is a category of its own. */
function supCodes(js, rows) {
  const value = (j, i) => data.vars[j].values[i] ?? MISSING;
  const levels = js.map((j) => [...new Set(rows.map((i) => value(j, i)))].sort(byLabel));
  const codes = new Uint32Array(rows.length * js.length);
  rows.forEach((i, r) => js.forEach((j, c) => { codes[r * js.length + c] = levels[c].indexOf(value(j, i)); }));
  return { codes, levels };
}

const pairsOf = (flat) => Array.from({ length: flat.length / 2 }, (_, k) => [flat[2 * k], flat[2 * k + 1]]);

/**
 * Category names for each set of `{ pairs, levels, varNames }`: the level, or "variable: level"
 * when several variables share that level.
 */
function nameCategories(sets) {
  const label = (level) => (level === MISSING ? t("missing") : level);
  const count = new Map();
  for (const { pairs, levels } of sets) {
    for (const [v, c] of pairs) count.set(label(levels[v][c]), (count.get(label(levels[v][c])) ?? 0) + 1);
  }
  return sets.map(({ pairs, levels, varNames }) => pairs.map(([v, c]) => {
    const l = label(levels[v][c]);
    return count.get(l) > 1 ? `${varNames[v]}: ${l}` : l;
  }));
}

/** Supplementary variables of a PCA or MCA result, ready to draw; `catNames` names the categories. */
function supEntries(r, quantiJs, catNames) {
  const sup = [];
  if (quantiJs.length) {
    sup.push({ kind: "quanti", side: "b", plot: "circle", names: quantiJs.map(nameOf),
      coord: r.quantiSupCoord, cor: r.quantiSupCor, cos2: r.quantiSupCos2 });
  }
  if (catNames.length) {
    sup.push({ kind: "qualisup", side: "b", plot: "map", names: catNames,
      coord: r.qualiSupCoord, cos2: r.qualiSupCos2, v_test: r.qualiSupVTest });
  }
  return sup;
}

function runPca() {
  const vars = withRole("active", "num").map((j) => data.vars[j]);
  if (vars.length < 2) throw new DataError("errPcaVars");
  const rows = completeRows(vars);
  if (rows.length < 2) throw new DataError("errRows");
  const names = rows.map((i) => data.names[i]), varNames = vars.map((v) => v.name);
  const quantiJs = withRole("sup", "num"), qualiJs = withRole("sup", "qual");
  const quali = supCodes(qualiJs, rows);
  const r = core(() => pca(matrix(vars, rows), rows.length, vars.length, settings.scale, 1000,
    supNumeric(quantiJs, rows), quantiJs.length, quali.codes, qualiJs.length), names, varNames, quantiJs.map(nameOf), qualiJs.map(nameOf));
  const [catNames] = nameCategories([{ pairs: pairsOf(r.qualiSupCategories), levels: quali.levels, varNames: qualiJs.map(nameOf) }]);
  const ignored = data.names.length - rows.length;
  const res = {
    method: "pca", ncp: r.ncp, eig: r.eig,
    a: { kind: "ind", names, rows, coord: r.indCoord, contrib: r.indContrib, cos2: r.indCos2 },
    b: { kind: "var", names: varNames, coord: r.varCoord, contrib: r.varContrib, cos2: r.varCos2, cor: r.varCor },
    sup: supEntries(r, quantiJs, catNames),
    stats: [
      [t("individuals") + (ignored ? `, ${t("ignored", ignored)}` : ""), String(rows.length)],
      [t("variablesStat"), String(vars.length)],
    ],
  };
  r.free();
  return res;
}

function runMca() {
  const vars = withRole("active", "qual").map((j) => data.vars[j]);
  if (vars.length < 2) throw new DataError("errMcaVars");
  const rows = completeRows(vars);
  if (rows.length < 2) throw new DataError("errRows");
  const levels = vars.map((v) => [...new Set(rows.map((i) => v.values[i]))].sort(byLabel));
  const codes = new Uint32Array(rows.length * vars.length);
  rows.forEach((i, r) => vars.forEach((v, c) => { codes[r * vars.length + c] = levels[c].indexOf(v.values[i]); }));
  const names = rows.map((i) => data.names[i]), varNames = vars.map((v) => v.name);
  const quantiJs = withRole("sup", "num"), qualiJs = withRole("sup", "qual");
  const quali = supCodes(qualiJs, rows);
  const r = core(() => mca(codes, rows.length, vars.length, 1000, supNumeric(quantiJs, rows), quantiJs.length, quali.codes, qualiJs.length),
    names, varNames, quantiJs.map(nameOf), qualiJs.map(nameOf));
  const [catNames, supNames] = nameCategories([
    { pairs: pairsOf(r.categories), levels, varNames },
    { pairs: pairsOf(r.qualiSupCategories), levels: quali.levels, varNames: qualiJs.map(nameOf) },
  ]);
  const ignored = data.names.length - rows.length;
  const res = {
    method: "mca", ncp: r.ncp, eig: r.eig,
    a: { kind: "ind", names, rows, coord: r.indCoord, contrib: r.indContrib, cos2: r.indCos2 },
    b: { kind: "cat", names: catNames, coord: r.varCoord, contrib: r.varContrib, cos2: r.varCos2, v_test: r.varVTest },
    sup: supEntries(r, quantiJs, supNames),
    stats: [
      [t("individuals") + (ignored ? `, ${t("ignored", ignored)}` : ""), String(rows.length)],
      [t("variablesStat"), String(vars.length)],
    ],
  };
  r.free();
  return res;
}

function runMfa() {
  const groups = mfaGroups();
  if (groups.length < 2) throw new DataError("errMfaGroups");
  for (const { g, js } of groups) {
    if (new Set(js.map((j) => data.vars[j].type)).size > 1) throw new DataError("errMixedGroup", groupName(g));
  }
  const js = groups.flatMap((group) => group.js); // the table's columns, group by group
  const rows = completeRows(js.map((j) => data.vars[j]));
  if (rows.length < 2) throw new DataError("errRows");
  const isQual = (j) => data.vars[j].type === "qual";
  const levels = js.map((j) => (isQual(j) ? [...new Set(rows.map((i) => data.vars[j].values[i]))].sort(byLabel) : null));
  const values = new Float64Array(rows.length * js.length);
  rows.forEach((i, r) => js.forEach((j, c) => {
    const x = data.vars[j].values[i];
    values[r * js.length + c] = levels[c] ? levels[c].indexOf(x) : x;
  }));
  const quantiJs = withRole("sup", "num"), qualiJs = withRole("sup", "qual");
  const quali = supCodes(qualiJs, rows);
  const names = rows.map((i) => data.names[i]);
  const r = core(() => mfa(values, rows.length, Uint32Array.from(groups, (group) => group.js.length),
    Uint8Array.from(groups, (group) => (isQual(group.js[0]) ? 1 : 0)), settings.scale, 1000,
    supNumeric(quantiJs, rows), quantiJs.length, quali.codes, qualiJs.length),
  names, groups.map((group) => group.js.map(nameOf)), quantiJs.map(nameOf), qualiJs.map(nameOf));

  const start = groups.map((_, k) => groups.slice(0, k).reduce((n, group) => n + group.js.length, 0));
  const triples = r.categories;
  const pairs = Array.from({ length: triples.length / 3 }, (_, k) => [start[triples[3 * k]] + triples[3 * k + 1], triples[3 * k + 2]]);
  const [catNames, supNames] = nameCategories([
    { pairs, levels, varNames: js.map(nameOf) },
    { pairs: pairsOf(r.qualiSupCategories), levels: quali.levels, varNames: qualiJs.map(nameOf) },
  ]);
  const groupNames = groups.map(({ g }) => groupName(g));
  const axisPairs = pairsOf(r.partialAxes); // [group, dimension of its own analysis]
  const colours = groups.map(({ g }) => groupColour(g));
  const numeric = groups.flatMap((group, k) => (isQual(group.js[0]) ? [] : group.js.map((j) => ({ j, k }))));
  const vars = { kind: "var", names: numeric.map(({ j }) => nameOf(j)), groups: numeric.map(({ k }) => k),
    coord: r.varCoord, contrib: r.varContrib, cos2: r.varCos2, cor: r.varCor };
  const cats = { kind: "cat", names: catNames, coord: r.catCoord, contrib: r.catContrib, cos2: r.catCos2, v_test: r.catVTest };
  const active = [vars, cats].filter((src) => src.names.length);
  const ignored = data.names.length - rows.length;
  const res = {
    method: "mfa", ncp: r.ncp, eig: r.eig,
    a: { kind: "ind", names, rows, coord: r.indCoord, contrib: r.indContrib, cos2: r.indCos2, within: r.indWithin },
    b: active[0],
    extra: active.slice(1), // the categories, when there are numeric groups too
    g: { kind: "group", names: groupNames, colours, coord: r.groupCoord, contrib: r.groupContrib, cos2: r.groupCos2 },
    // Every individual as seen by the first group, then by the second…
    partial: { kind: "partial", names: groupNames.flatMap((group) => names.map((name) => `${name} (${group})`)), coord: r.indPartial },
    axes: { kind: "axis", names: axisPairs.map(([k, d]) => t("axisOf", groupNames[k], d + 1)), groups: axisPairs.map(([k]) => k),
      shown: axisPairs.map(([, d]) => d < 2), cor: r.axisCor, coord: r.axisCor, contrib: r.axisContrib, cos2: r.axisCor.map((x) => x * x) },
    rv: r.groupRv, lg: r.groupLg, ratio: r.inertiaRatio,
    sup: supEntries(r, quantiJs, supNames),
    stats: [
      [t("individuals") + (ignored ? `, ${t("ignored", ignored)}` : ""), String(rows.length)],
      [`${t("variablesStat")} (${t("groups").toLocaleLowerCase(lang)})`, `${js.length} (${groups.length})`],
    ],
  };
  r.free();
  return res;
}

const byLabel = (a, b) => a.localeCompare(b, undefined, { numeric: true });

function runCa() {
  if (settings.caSource === "cross") {
    const { caRow, caCol } = settings;
    if (caRow < 0 || caCol < 0) throw new DataError("errNoQual");
    if (caRow === caCol) throw new DataError("errSameVar");
    const ct = crosstab(data.vars[caRow], data.vars[caCol]);
    return caOf(ct.values, ct.rows, ct.cols);
  }
  const vars = withRole("active", "num").map((j) => data.vars[j]);
  if (vars.length < 2) throw new DataError("errCaVars");
  const supVars = withRole("sup", "num").map((j) => data.vars[j]);
  const isSup = (i) => settings.supRows.has(data.names[i]);
  data.names.forEach((name, i) => {
    // Where a supplementary row meets a supplementary column, the count plays no part.
    const gap = [...vars, ...(isSup(i) ? [] : supVars)].find((v) => v.values[i] === null);
    if (gap) throw new DataError("errMissingCount", name, gap.name);
  });
  const all = data.names.map((_, i) => i), rows = all.filter((i) => !isSup(i)), supRows = all.filter(isSup);
  const rowName = (i) => data.names[i], none = new Float64Array(0);
  return caOf(matrix(vars, rows), rows.map(rowName), vars.map((v) => v.name),
    { values: supVars.length ? matrix(supVars, rows) : none, names: supVars.map((v) => v.name) },
    { values: supRows.length ? matrix(vars, supRows) : none, names: supRows.map(rowName) });
}

const NO_SUP = { values: new Float64Array(0), names: [] };
function caOf(values, rowNames, colNames, colSup = NO_SUP, rowSup = NO_SUP) {
  const r = core(() => ca(Float64Array.from(values), rowNames.length, colNames.length, 1000,
    rowSup.values, rowSup.names.length, colSup.values, colSup.names.length), rowNames, colNames, colSup.names, [], rowSup.names);
  const total = values.reduce((a, b) => a + b, 0);
  const inertia = r.eig.reduce((a, b) => a + b, 0);
  if (inertia < 1e-12) {
    r.free();
    throw new DataError("errIndependent"); // every profile is the average one: no axis to show
  }
  const res = {
    method: "ca", ncp: r.ncp, eig: r.eig,
    a: { kind: "row", names: rowNames, coord: r.rowCoord, contrib: r.rowContrib, cos2: r.rowCos2 },
    b: { kind: "col", names: colNames, coord: r.colCoord, contrib: r.colContrib, cos2: r.colCos2 },
    sup: [
      { kind: "rowsup", side: "a", plot: "map", names: rowSup.names, coord: r.rowSupCoord, cos2: r.rowSupCos2 },
      { kind: "colsup", side: "b", plot: "map", names: colSup.names, coord: r.colSupCoord, cos2: r.colSupCos2 },
    ].filter((s) => s.names.length),
    stats: [
      [t("inertia"), num(inertia, 4)],
      [t("chi2"), `${num(inertia * total, 1)} (${(rowNames.length - 1) * (colNames.length - 1)})`],
    ],
  };
  r.free();
  return res;
}

/** Runs a call into the Rust core, turning its English, 0-based errors into translated ones. */
function core(call, rowNames, colNames, supQuanti = [], supQuali = [], supRows = []) {
  try {
    return call();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    let m;
    if ((m = msg.match(/^table must be at least 2x2, got (\d+)x(\d+)$/))) throw new DataError("errSize", m[1], m[2]);
    if (msg.startsWith("table must contain finite")) throw new DataError("errValues");
    if ((m = msg.match(/^row (\d+) is empty$/))) throw new DataError("errEmptyRow", rowNames[m[1]]);
    if ((m = msg.match(/^column (\d+) is empty$/))) throw new DataError("errEmptyCol", colNames[m[1]]);
    if ((m = msg.match(/^column (\d+) is constant$/))) throw new DataError("errConstant", colNames[m[1]]);
    if ((m = msg.match(/^variable (\d+) has a single category$/))) throw new DataError("errSingle", colNames[m[1]]);
    // An MFA gives the names group by group.
    if ((m = msg.match(/^group (\d+): column (\d+) is constant$/))) throw new DataError("errConstant", colNames[m[1]][m[2]]);
    if ((m = msg.match(/^group (\d+): variable (\d+) has a single category$/))) throw new DataError("errSingle", colNames[m[1]][m[2]]);
    // Supplementary columns of a CA are numbered among themselves, like supplementary numeric variables.
    if ((m = msg.match(/^supplementary variable (\d+) is constant$/))) throw new DataError("errConstant", supQuanti[m[1]]);
    if ((m = msg.match(/^supplementary variable (\d+) has a single category$/))) throw new DataError("errSingle", supQuali[m[1]]);
    if ((m = msg.match(/^supplementary row (\d+) is empty$/))) throw new DataError("errEmptyRow", supRows[m[1]]);
    if ((m = msg.match(/^supplementary column (\d+) is empty$/))) throw new DataError("errEmptyCol", supQuanti[m[1]]);
    throw new Error(msg);
  }
}

// --- Controls and variables -------------------------------------------------------

function renderControls() {
  document.body.className = settings.method;
  document.querySelectorAll("[data-method]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.method === settings.method));
  const cross = settings.caSource === "cross";
  $("method-title").textContent = t(`name_${settings.method}`);
  $("method-hint").textContent = t({ pca: "hintPca", mca: "hintMca", mfa: "hintMfa", ca: cross ? "hintCaCross" : "hintCaTable" }[settings.method]);
  $("scale").checked = settings.scale;
  $("ca-source").value = settings.caSource;
  $("ca-cross").hidden = !cross;
  $("ca-rows-box").hidden = cross || !data;
  $("group-names").innerHTML = !data ? "" : mfaGroups().map(({ g }) =>
    `<label><span class="dot" style="background:${groupColour(g)}"></span><input type="text" data-group="${g}" value="${escapeHtml(groupName(g))}" aria-label="${escapeHtml(t("groupN", g + 1))}"></label>`).join("");
  if (!data) return;
  const supCount = data.names.filter((name) => settings.supRows.has(name)).length;
  $("ca-rows-title").textContent = t("caRows", supCount);
  $("ca-rows").innerHTML = data.names.map((name, i) =>
    `<label class="check"><input type="checkbox" data-row="${i}" ${settings.supRows.has(name) ? "checked" : ""}> ${escapeHtml(name)}</label>`).join("");
  const quals = qualitative();
  const options = (list, current, extra = []) =>
    [...extra, ...list.map((j) => new Option(data.vars[j].name, j, false, j === current))];
  $("ca-row").replaceChildren(...options(quals, settings.caRow));
  $("ca-col").replaceChildren(...options(quals, settings.caCol));
  const colourable = quals.filter((j) => data.summaries[j].levels.length <= MAX_COLOUR_LEVELS);
  $("colour").replaceChildren(...options(colourable, settings.colour, [new Option(t("none"), -1, false, settings.colour < 0)]));
}

function renderVariables() {
  if (!data) {
    $("vars").replaceChildren();
    $("vars-hint").textContent = "";
    $("data-table").replaceChildren();
    return;
  }
  const head = `<tr><th>${t("use")}</th><th>${t("variable")}</th><th>${t("type")}</th><th>${t("missingCol")}</th>${
    ["mean", "sd", "min", "median", "max"].map((k) => `<th>${t(k)}</th>`).join("")}</tr>`;
  const body = data.vars.map((v, j) => {
    const s = data.summaries[j];
    const role = roleOf(j), choices = roleChoices(v);
    const box = choices.length
      ? `<select data-var="${j}" aria-label="${escapeHtml(`${t("use")} : ${v.name}`)}">${
        choices.map((c) => `<option value="${c}" ${c === role ? "selected" : ""}>${escapeHtml(c[0] === "g" ? groupName(Number(c.slice(1))) : t(`role_${c}`))}</option>`).join("")}</select>`
      : "";
    const cells = v.type === "num"
      ? [s.mean, s.sd, s.min, s.median, s.max].map((x) => `<td>${fmt(x)}</td>`).join("")
      : `<td colspan="5" class="levels">${escapeHtml(levelsText(s.levels))}</td>`;
    return `<tr class="${role}"><td>${box}</td><td>${escapeHtml(v.name)}</td><td><span class="type ${v.type}">${t(v.type)}</span></td><td>${s.missing}</td>${cells}</tr>`;
  }).join("");
  $("vars").innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
  $("vars-hint").textContent = t("varsHint", data.names.length, data.vars.length);
  renderData();
}

/** The imported data as a table, easier to read than the CSV; supplementary rows and columns in teal. */
function renderData() {
  const supRow = (name) => settings.method === "ca" && settings.caSource === "table" && settings.supRows.has(name);
  const sup = data.vars.map((_, j) => roleOf(j) === "sup");
  const head = `<tr><th></th>${data.vars.map((v, j) => `<th class="${sup[j] ? "sup" : ""}">${escapeHtml(v.name)}</th>`).join("")}</tr>`;
  const cell = (v, i) => {
    const x = v.values[i];
    if (x === null) return `<td class="na">NA</td>`;
    // Every digit the file had: this is the data, not a summary.
    return v.type === "num" ? `<td>${x.toLocaleString(lang, { maximumFractionDigits: 12 })}</td>` : `<td class="txt">${escapeHtml(x)}</td>`;
  };
  const body = data.names.map((name, i) => `<tr><th class="${supRow(name) ? "sup" : ""}">${escapeHtml(name)}</th>${data.vars.map((v) => cell(v, i)).join("")}</tr>`).join("");
  $("data-table").innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

function levelsText(levels) {
  const shown = levels.slice(0, 4).map(([level, n]) => `${level} (${n})`).join(", ");
  return t("levels", levels.length) + shown + (levels.length > 4 ? ", …" : "");
}

// --- Results ------------------------------------------------------------------------

const pct = (d) => (100 * view.res.eig[d]) / view.res.eig.reduce((a, b) => a + b, 0);
const dimName = (d) => `Dim ${d + 1} (${num(pct(d), 1)} %)`;
/** Value of `field` for item `i` of a source (res.a, res.b or a supplementary entry) on dimension `d`. */
const at = (src, field, i, d) => (d < 0 ? 0 : src[field][i * view.res.ncp + d]);
const get = (side, field, i, d) => at(view.res[side], field, i, d);
const sideName = (side) => t(`one_${view.res[side].kind}`);
const hasCircle = (res) => res.b.kind === "var" || res.sup.some((s) => s.plot === "circle");
/** Active and supplementary sources drawn as squares on the map: categories or columns. */
const mapSquares = (res) => [res.b, ...(res.extra ?? [])].filter((src) => src.kind !== "var");

function renderAll() {
  $("results").hidden = !view; // before drawing: labels are measured on screen
  const pcaView = settings.method === "pca";
  $("map-title").textContent = t(pcaView ? "mapPca" : "mapCa");
  const caView = settings.method === "ca";
  $("toggle-a").textContent = t(caView ? "rows" : "individuals");
  $("toggle-b").textContent = t(caView ? "columns" : "categories");
  $("circle-card").hidden = !view || !hasCircle(view.res);
  $("groups-card").hidden = $("axes-card").hidden = !view?.res.g;
  $("tab-g").hidden = !view?.res.g;
  $("show-b").parentElement.hidden = !!view && !mapSquares(view.res).length && !view.res.sup.some((s) => s.plot === "map");
  if (!view) {
    $("legend").textContent = "";
    for (const id of ["map", "circle", "groups", "axes", "details", "rv", "scree", "dimx", "dimy"]) $(id).replaceChildren();
    for (const id of ["stat1k", "stat2k"]) $(id).textContent = "";
    for (const id of ["stat1", "stat2", "timing"]) $(id).textContent = "–";
    return;
  }
  const { res } = view;
  for (const [id, current] of [["dimx", view.x], ["dimy", view.y]]) {
    const select = $(id);
    select.replaceChildren(...Array.from({ length: res.ncp }, (_, d) => new Option(dimName(d), d, false, d === current)));
    select.disabled = res.ncp < 2 && id === "dimy";
  }
  res.stats.forEach(([k, v], n) => {
    $(`stat${n + 1}k`).textContent = k;
    $(`stat${n + 1}`).textContent = v;
  });
  $("tab-a").textContent = t(res.method === "ca" ? "rows" : "individuals");
  $("tab-b").textContent = t({ pca: "variablesStat", mca: "categories", ca: "columns", mfa: res.b.kind === "var" ? "variablesStat" : "categories" }[res.method]);
  renderPlots();
}

function renderPlots() {
  renderScree();
  drawMap();
  if (hasCircle(view.res)) drawCorrelations();
  if (view.res.g) {
    drawGroups();
    drawCircle(AXES, [view.res.axes]);
  }
  renderTable();
}

function renderScree() {
  const scree = $("scree");
  scree.replaceChildren();
  Array.from(view.res.eig, (_, d) => {
    const item = document.createElement("div");
    item.className = d === view.x || d === view.y ? "on" : "";
    item.innerHTML = `<span>Dim ${d + 1}</span><span class="bar-track"><i style="width:${(pct(d) / pct(0)) * 100}%"></i></span><span class="pct">${num(pct(d), 1)} %</span>`;
    scree.appendChild(item);
  });
}

/** Colour of each individual by the chosen qualitative variable, or null. */
function colourGroups() {
  if (view.res.method === "ca" || settings.colour < 0) return null;
  const v = data.vars[settings.colour];
  const levels = data.summaries[settings.colour].levels.map(([level]) => level)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  // In an MCA or MFA the categories are drawn in the column red: keep that colour for them.
  const palette = view.res.method !== "pca" ? COLOURS.filter((_, k) => k !== 1) : COLOURS;
  const fill = new Map(levels.map((level, k) => [level, palette[k % palette.length]]));
  const entries = levels.map((level) => [level, fill.get(level)]);
  if (v.values.includes(null)) entries.push([t("missing"), NEUTRAL]);
  return {
    entries,
    of: (i) => {
      const level = v.values[view.res.a.rows[i]];
      return level === null ? [t("missing"), NEUTRAL] : [level, fill.get(level)];
    },
  };
}

function frame(svg, { w, h }) {
  const plotW = w - PAD.l - PAD.r, plotH = h - PAD.t - PAD.b;
  el("rect", { x: PAD.l, y: PAD.t, width: plotW, height: plotH, fill: "none", class: "axis" }, svg);
  return { plotW, plotH };
}

/** Round graduations covering [lo, hi], at most about `n`, and their number of decimals. */
function ticks(lo, hi, n) {
  const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw));
  const step = p * [1, 2, 5, 10].find((m) => m * p >= raw);
  const first = Math.ceil(lo / step), count = Math.floor(hi / step) - first + 1;
  return { values: Array.from({ length: count }, (_, k) => (first + k) * step), digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}

/** Colour key in the top right corner, `x` being its right edge; returns the boxes it takes. */
const drawKey = (svg, entries, x) => entries.map(([label, fill], k) => {
  const y = PAD.t + 20 + k * 18;
  el("circle", { cx: x, cy: y - 4, r: 4.5, style: `fill:${fill}` }, svg);
  return el("text", { x: x - 10, y, "text-anchor": "end", class: "key" }, svg, label).getBBox();
});
const groupKey = ({ g }) => g.names.map((name, k) => [name, g.colours[k]]);

function drawMap() {
  const svg = $("map");
  svg.replaceChildren();
  const { res } = view;
  const partial = res.partial && $("show-partial").checked && $("show-a").checked;
  $("legend").textContent = t(res.method === "pca" ? "legendPca" : "legendCa") + (res.sup.length ? t("legendSup") : "") + (partial ? t("legendPartial") : "");
  const pts = [];
  const add = (src, shape, sup = false) => src.names.forEach((name, i) => pts.push({
    src, name, i, shape, sup,
    cls: `lbl ${src === res.a ? "row" : "col"}${sup ? " sup" : ""}`,
    x: at(src, "coord", i, view.x), y: at(src, "coord", i, view.y),
    q: at(src, "cos2", i, view.x) + at(src, "cos2", i, view.y),
  }));
  if (res.method === "pca" || $("show-a").checked) add(res.a, "circle");
  if ($("show-b").checked) for (const src of mapSquares(res)) add(src, "square");
  // Supplementary elements go with the active ones of their side (always, in a PCA).
  for (const s of res.sup) {
    if (s.plot === "map" && (res.method === "pca" || $(`show-${s.side}`).checked)) add(s, s.side === "a" ? "circle" : "square", true);
  }
  // With partial points the colours tell the groups of variables apart, not the individuals.
  const groups = partial ? { entries: groupKey(res), of: () => null } : colourGroups();
  const small = !partial ? [] : res.partial.names.map((name, i) => ({
    name, i: i % res.a.names.length, k: Math.floor(i / res.a.names.length),
    x: at(res.partial, "coord", i, view.x), y: at(res.partial, "coord", i, view.y),
  }));

  const xs = [0, ...[...pts, ...small].map((p) => p.x)], ys = [0, ...[...pts, ...small].map((p) => p.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { plotW, plotH } = frame(svg, MAP);
  // Same scale on both axes: distances on a factor map are only meaningful that way.
  const s = 0.86 * Math.min(plotW / (x1 - x0 || 1), plotH / (y1 - y0 || 1));
  const X = (v) => PAD.l + plotW / 2 + (v - (x0 + x1) / 2) * s;
  const Y = (v) => PAD.t + plotH / 2 - (v - (y0 + y1) / 2) * s;
  // Graduations: the same step on both axes, as they share their scale.
  const bottom = PAD.t + plotH, right = PAD.l + plotW;
  const inX = (px) => (px - PAD.l - plotW / 2) / s + (x0 + x1) / 2, inY = (px) => (PAD.t + plotH / 2 - px) / s + (y0 + y1) / 2;
  const { values, digits } = ticks(Math.min(inX(PAD.l), inY(bottom)), Math.max(inX(right), inY(PAD.t)), 10);
  for (const v of values) {
    const x = X(v), y = Y(v);
    if (x > PAD.l && x < right) {
      if (v) el("line", { x1: x, x2: x, y1: PAD.t, y2: bottom, class: "grid" }, svg);
      el("text", { x, y: bottom + 16, "text-anchor": "middle", class: "tick" }, svg, num(v, digits));
    }
    if (y > PAD.t && y < bottom && view.y >= 0) {
      if (v) el("line", { x1: PAD.l, x2: right, y1: y, y2: y, class: "grid" }, svg);
      el("text", { x: PAD.l - 7, y: y + 4, "text-anchor": "end", class: "tick" }, svg, num(v, digits));
    }
  }
  el("line", { x1: PAD.l, x2: PAD.l + plotW, y1: Y(0), y2: Y(0), class: "zero" }, svg);
  el("line", { x1: X(0), x2: X(0), y1: PAD.t, y2: PAD.t + plotH, class: "zero" }, svg);

  const placed = []; // boxes already taken, so labels avoid points, axis labels, the key and each other
  el("text", { x: PAD.l + plotW, y: MAP.h - 12, "text-anchor": "end", class: "axis-label" }, svg, dimName(view.x));
  if (view.y >= 0) placed.push(el("text", { x: PAD.l + 12, y: PAD.t + 22, class: "axis-label" }, svg, dimName(view.y)).getBBox());
  if (groups) placed.push(...drawKey(svg, groups.entries, PAD.l + plotW - 14));

  for (const p of small) {
    const g = el("g", {}, svg);
    const cx = X(p.x), cy = Y(p.y), colour = res.g.colours[p.k];
    el("line", { x1: X(at(res.a, "coord", p.i, view.x)), y1: Y(at(res.a, "coord", p.i, view.y)), x2: cx, y2: cy, style: `stroke:${colour};opacity:.35` }, g);
    el("circle", { cx, cy, r: 2.8, style: `fill:${colour}` }, g);
    hover(g, MAP, [`<b>${escapeHtml(p.name)}</b>`, ...[view.x, view.y].filter((d) => d >= 0).map((d, n) => `Dim ${d + 1} : ${num(n ? p.y : p.x, 3)}`)].join("<br>"), cx, cy);
  }

  for (const p of pts) {
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${p.name}: ${num(p.x, 3)} ; ${num(p.y, 3)}` }, svg);
    g.style.opacity = 0.28 + 0.72 * Math.min(1, p.q);
    const cx = X(p.x), cy = Y(p.y);
    const group = p.src === res.a ? groups?.of(p.i) : null;
    if (p.shape === "circle") {
      const c = el("circle", { cx, cy, r: res.method === "mca" ? 3.5 : 5, class: `pt ${p.sup ? "sup-pt" : "row-pt"}` }, g);
      if (group) c.setAttribute("style", `fill:${group[1]}`);
      else if (partial) c.setAttribute("style", `fill:${NEUTRAL}`); // no group's colour
    } else el("rect", { x: cx - 5, y: cy - 5, width: 10, height: 10, rx: 2, class: `pt ${p.sup ? "sup-pt" : "col-pt"}` }, g);
    Object.assign(p, { g, cx, cy });
    placed.push({ x: cx - 6, y: cy - 6, width: 12, height: 12, point: true });
    hover(g, MAP, tipLines(p.src, p.i, p.name, p.q, group, "coord"), cx, cy);
  }
  // Best-represented points get the first pick of label positions; past 100 points, only the top 30 get one.
  // In an MCA the categories carry the meaning: individuals stay unlabelled.
  // Supplementary elements, the reason they were added, are labelled first.
  const byQuality = pts.filter((p) => res.method !== "mca" || p.src !== res.a).sort((a, b) => b.sup - a.sup || b.q - a.q);
  for (const p of byQuality.length <= 100 ? byQuality : byQuality.slice(0, 30)) placeLabel(p, placed);
}

/** Active variables (PCA, MFA), then supplementary numeric ones, dashed. */
const drawCorrelations = () => drawCircle(CIRCLE,
  [...(view.res.b.kind === "var" ? [view.res.b] : []), ...view.res.sup.filter((s) => s.plot === "circle")]);

/** Arrows in the unit circle: the correlations `cor` of each source's items with the two axes. */
function drawCircle(plot, sources) {
  const svg = $(plot.id);
  svg.replaceChildren();
  const { w, h } = plot, c = w / 2, m = h / 2, R = m - 44;
  const defs = el("defs", {}, svg);
  const { res } = view;
  // In an MFA the arrows take their group's colour, each needing its own arrow head.
  const colours = res.g?.colours ?? [];
  for (const [id, cls, style] of [["head", "arrow-head"], ["head-sup", "arrow-head sup"], ...colours.map((c, k) => [`head-${k}`, "arrow-head", `fill:${c}`])]) {
    const marker = el("marker", { id: `${plot.id}-${id}`, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", class: cls, ...(style && { style }) }, marker);
  }
  el("line", { x1: c - R - 16, x2: c + R + 16, y1: m, y2: m, class: "zero" }, svg);
  el("line", { x1: c, x2: c, y1: m - R - 16, y2: m + R + 16, class: "zero" }, svg);
  el("circle", { cx: c, cy: m, r: R, class: "unit" }, svg);
  el("text", { x: w - 16, y: h - 16, "text-anchor": "end", class: "axis-label" }, svg, dimName(view.x));
  const placed = [];
  if (view.y >= 0) placed.push(el("text", { x: 16, y: 24, class: "axis-label" }, svg, dimName(view.y)).getBBox());
  const used = sources.flatMap((src) => src.groups ?? []);
  if (used.length) placed.push(...drawKey(svg, groupKey(res).filter((_, k) => used.includes(k)), w - 16));

  const labels = [];
  for (const src of sources) src.names.forEach((name, i) => {
    if (src.shown && !src.shown[i]) return;
    const sup = src.kind === "quanti";
    const k = src.groups?.[i]; // its group, in an MFA
    const x = at(src, "cor", i, view.x), y = at(src, "cor", i, view.y);
    const q = at(src, "cos2", i, view.x) + at(src, "cos2", i, view.y);
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${name}: ${num(x, 2)} ; ${num(y, 2)}` }, svg);
    g.style.opacity = 0.28 + 0.72 * Math.min(1, q);
    const tx = c + x * R, ty = m - y * R, len = Math.hypot(x, y) || 1;
    el("line", { x1: c, y1: m, x2: tx, y2: ty, class: sup ? "arrow sup" : "arrow",
      "marker-end": `url(#${plot.id}-head${sup ? "-sup" : k === undefined ? "" : `-${k}`})`, ...(k !== undefined && { style: `stroke:${colours[k]}` }) }, g);
    el("circle", { cx: tx, cy: ty, r: 9, fill: "transparent", class: "hit" }, g); // easier to hover than the arrow
    labels.push({ sup, q, up: y >= 0 ? -13 : 13, y: ty - (y / len) * 8 + 4,
      text: el("text", { x: tx + (x / len) * 8, "text-anchor": x >= 0 ? "start" : "end", class: sup ? "lbl col sup" : "lbl col" }, g, name) });
    hover(g, plot, tipLines(src, i, name, q, k === undefined ? null : [res.g.names[k]], "cor"), tx, ty);
  });
  // Labels of close arrows would overlap: try a little further from the centre, then a little closer.
  // One that fits nowhere is left to the tooltip; supplementary and well represented variables go first.
  labels.sort((a, b) => b.sup - a.sup || b.q - a.q);
  for (const { text, y, up } of labels) {
    const free = [0, up, 2 * up, -up].some((dy) => {
      text.setAttribute("y", y + dy);
      return fits(text, placed);
    });
    if (free) placed.push(text.getBBox()); else text.remove();
  }
}

/** Links of the groups of an MFA with the axes, both from 0 to 1. */
function drawGroups() {
  const svg = $("groups");
  svg.replaceChildren();
  const { g: src } = view.res;
  const side = GROUPS.h - PAD.t - PAD.b;
  const x0 = PAD.l, y0 = PAD.t + side;
  for (const v of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    const cls = v ? "grid" : "zero";
    el("line", { x1: x0, x2: x0 + side, y1: y0 - v * side, y2: y0 - v * side, class: cls }, svg);
    el("line", { x1: x0 + v * side, x2: x0 + v * side, y1: y0, y2: PAD.t, class: cls }, svg);
    el("text", { x: x0 + v * side, y: y0 + 16, "text-anchor": "middle", class: "tick" }, svg, num(v, 1));
    el("text", { x: x0 - 7, y: y0 - v * side + 4, "text-anchor": "end", class: "tick" }, svg, num(v, 1));
  }
  el("text", { x: x0 + side, y: GROUPS.h - 12, "text-anchor": "end", class: "axis-label" }, svg, dimName(view.x));
  const placed = [];
  if (view.y >= 0) placed.push(el("text", { x: PAD.l + 12, y: PAD.t + 22, class: "axis-label" }, svg, dimName(view.y)).getBBox());
  const pts = src.names.map((name, i) => {
    const x = at(src, "coord", i, view.x), y = at(src, "coord", i, view.y);
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${name}: ${num(x, 2)} ; ${num(y, 2)}` }, svg);
    const cx = x0 + x * side, cy = y0 - y * side;
    el("rect", { x: cx - 6, y: cy - 6, width: 12, height: 12, rx: 2, style: `fill:${src.colours[i]}` }, g);
    placed.push({ x: cx - 6, y: cy - 6, width: 12, height: 12, point: true });
    hover(g, GROUPS, tipLines(src, i, name, at(src, "cos2", i, view.x) + at(src, "cos2", i, view.y), null, "coord"), cx, cy);
    return { g, cx, cy, name, cls: "lbl col", keep: true };
  });
  for (const p of pts) placeLabel(p, placed);
}

/** Tooltip of item `i` of `src`: its kind, its `field` value and contribution (or test value) per axis, its cos². */
function tipLines(src, i, name, q, group, field) {
  const kind = t(`one_${src.kind}`).toLocaleLowerCase(lang);
  const extra = (d) => (src.contrib ? `, contrib ${num(at(src, "contrib", i, d), 1)} %` : src.v_test ? `, v-test ${num(at(src, "v_test", i, d), 2)}` : "");
  return [
    `<b>${escapeHtml(name)}</b> <span style="opacity:.7">${kind}${group ? `, ${escapeHtml(group[0])}` : ""}</span>`,
    ...[view.x, view.y].filter((d) => d >= 0).map((d) =>
      `Dim ${d + 1} : ${field === "cor" ? "cor. " : ""}${num(at(src, field, i, d), 3)}${extra(d)}`),
    `${t("cos2OnPlane")} : ${num(q, 2)}`,
  ].join("<br>");
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Whether a label is inside its plot and covers none of the boxes `placed`. */
function fits(text, placed) {
  const box = text.getBBox();
  return inside(text) && !placed.some((b) => overlaps(box, b));
}
function inside(text) {
  const { x, width } = text.getBBox();
  return x >= PAD.l && x + width <= text.ownerSVGElement.viewBox.baseVal.width - PAD.r;
}

function placeLabel(p, placed) {
  const text = el("text", { class: p.cls }, p.g, p.name);
  const spots = [
    [p.cx + 9, p.cy + 4, "start"], [p.cx - 9, p.cy + 4, "end"],
    [p.cx, p.cy - 10, "middle"], [p.cx, p.cy + 18, "middle"],
    [p.cx + 7, p.cy - 7, "start"], [p.cx - 7, p.cy - 7, "end"], [p.cx + 7, p.cy + 15, "start"], [p.cx - 7, p.cy + 15, "end"],
  ];
  const move = ([x, y, anchor]) => Object.entries({ x, y, "text-anchor": anchor }).forEach(([k, v]) => text.setAttribute(k, v));
  const trySpots = (test) => spots.some((spot) => { move(spot); return test(text); });
  if (trySpots(() => fits(text, placed))) {
    placed.push(text.getBBox());
    return;
  }
  // Nowhere free: an overlapping label is unreadable, so leave this point (one of the less well
  // represented, as they are placed last) to its tooltip. Supplementary labels stay, as they
  // are what the user asked to see: over a point if need be, over another label as a last resort.
  if (p.sup || p.keep) {
    if (!trySpots(() => fits(text, placed.filter((b) => !b.point)))) trySpots(() => inside(text));
    placed.push(text.getBBox());
  } else text.remove();
}

function hover(g, plot, html, cx, cy) {
  const show = () => {
    const tip = $(plot.tip);
    const k = $(plot.id).clientWidth / plot.w;
    tip.innerHTML = html; // built from our strings and escaped labels
    tip.style.left = `${cx * k}px`;
    tip.style.top = `${cy * k}px`;
    tip.style.opacity = 1;
  };
  const hide = () => { $(plot.tip).style.opacity = 0; };
  g.addEventListener("mouseenter", show);
  g.addEventListener("focus", show);
  g.addEventListener("mouseleave", hide);
  g.addEventListener("blur", hide);
}

function renderTable() {
  const side = view.tab;
  // Active items: the side's own, and the categories with the numeric variables of a mixed MFA.
  const active = [view.res[side], ...(side === "b" ? view.res.extra ?? [] : [])];
  const dims = view.y >= 0 ? [view.x, view.y] : [view.x];
  const plane = (s, i) => dims.reduce((a, d) => a + at(s, "cos2", i, d), 0);
  const items = active.flatMap((s) => s.names.map((_, i) => ({ s, i })));
  const maxContrib = dims.map((d) => Math.max(...items.map(({ s, i }) => at(s, "contrib", i, d))));
  const bar = (v, max, text) => `<span class="cell"><span class="mini"><i style="width:${(v / max) * 100}%"></i></span>${text}</span>`;
  // Active items by contribution, then the supplementary ones (no contribution) by quality.
  items.sort((a, b) => at(b.s, "contrib", b.i, view.x) - at(a.s, "contrib", a.i, view.x));
  for (const s of view.res.sup.filter((e) => e.side === side)) {
    items.push(...s.names.map((_, i) => ({ s, i })).sort((a, b) => plane(s, b.i) - plane(s, a.i)));
  }

  const within = active[0].within ? dims : []; // individuals of an MFA
  const head = `<tr><th>${sideName(side)}</th>${dims.map((d) => `<th>Coord ${d + 1}</th>`).join("")}${dims
    .map((d) => `<th>Contrib ${d + 1}</th>`).join("")}${within.map((d) => `<th>${t("within")} ${d + 1}</th>`).join("")}<th>${t("cos2Plane")}</th></tr>`;
  const body = items.map(({ s, i }) => {
    const q = plane(s, i);
    const name = active.includes(s) ? escapeHtml(s.names[i]) : `${escapeHtml(s.names[i])}<span class="tag">${t("supTag")}</span>`;
    const contrib = (d, k) => (s.contrib ? bar(at(s, "contrib", i, d), maxContrib[k], `${num(at(s, "contrib", i, d), 1)} %`) : "–");
    return `<tr><td>${name}</td>${dims.map((d) => `<td>${num(at(s, "coord", i, d), 3)}</td>`).join("")}${dims
      .map((d, k) => `<td>${contrib(d, k)}</td>`).join("")}${within.map((d) => `<td>${num(at(s, "within", i, d), 1)} %</td>`).join("")}<td>${bar(q, 1, num(q, 2))}</td></tr>`;
  }).join("");
  $("details").innerHTML = `<table class="${side === "a" ? "rows" : "cols"}-tab"><thead>${head}</thead><tbody>${body}</tbody></table>`;
  $("rv").innerHTML = side === "g" ? rvTables(dims) : "";
  $("tab-a").setAttribute("aria-selected", side === "a");
  $("tab-b").setAttribute("aria-selected", side === "b");
  $("tab-g").setAttribute("aria-selected", side === "g");
}

/** RV and Lg between the groups of an MFA, and how much the groups agree on the axes. */
function rvTables(dims) {
  const { res } = view;
  const names = [...res.g.names, t("whole")], n = names.length;
  const table = (values, digits) => `<div class="table-wrap"><table><thead><tr><th></th>${names.map((name) => `<th>${escapeHtml(name)}</th>`).join("")}</tr></thead><tbody>${
    names.map((name, i) => `<tr><td>${escapeHtml(name)}</td>${names.map((_, j) => `<td>${num(values[i * n + j], digits)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const ratios = dims.map((d) => `Dim ${d + 1} = ${num(res.ratio[d], 2)}`).join(lang === "fr" ? " ; " : "; ");
  return `<p class="hint">${t("ratio", ratios)}</p><h3>${t("rv")}</h3>${table(res.rv, 2)}<h3>${t("lg")}</h3>${table(res.lg, 2)}
    <p class="hint">${t("rvHint")}</p><button id="export-rv">${t("exportRv")}</button>`;
}

function onDims() {
  view.x = Number($("dimx").value);
  view.y = $("dimy").disabled ? -1 : Number($("dimy").value);
  renderPlots();
}

// --- Exports ---------------------------------------------------------------------

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const EXPORT_CSS = `text{font:12px system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;fill:#14202e}
.axis{stroke:#dbe1e8;fill:none}.grid{stroke:#eaeef2}.zero{stroke:#586474;opacity:.7}.axis-label{font-weight:600}.key,.tick{fill:#586474}.tick{font-size:11px}
.row-pt{fill:#2456c7}.col-pt{fill:#d1432c}.lbl.col{font-weight:600}
.lbl{paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
.unit{fill:none;stroke:#586474;opacity:.7}.arrow{stroke:#d1432c;stroke-width:1.6}.arrow-head{fill:#d1432c}
.sup-pt{fill:#fff;stroke:#0a7d62;stroke-width:2}.lbl.sup{fill:#0a7d62;font-style:italic}
.arrow.sup{stroke:#0a7d62;stroke-dasharray:5 4}.arrow-head.sup{fill:#0a7d62}`;

// Exports always use the light palette on white, whatever the screen theme: they go into reports.
function svgString({ id, w, h }) {
  const svg = $(id).cloneNode(true);
  svg.setAttribute("xmlns", NS);
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);
  svg.querySelectorAll("[tabindex]").forEach((g) => { g.removeAttribute("tabindex"); g.removeAttribute("role"); });
  const style = document.createElementNS(NS, "style");
  style.textContent = EXPORT_CSS;
  const bg = document.createElementNS(NS, "rect");
  bg.setAttribute("width", w);
  bg.setAttribute("height", h);
  bg.setAttribute("fill", "#fff");
  svg.prepend(style, bg);
  // Real colours instead of the page's variables, which mean nothing outside it.
  return new XMLSerializer().serializeToString(svg).replace(/var\(--c(\d)\)/g, (_, k) => PALETTE[k]);
}

const fileName = (plot) => (plot === CIRCLE ? "facto-rs-variables" : plot === GROUPS ? "facto-rs-groups" : plot === AXES ? "facto-rs-partial-axes" : { mfa: "facto-rs-mfa-map", pca: "facto-rs-individuals", mca: "facto-rs-mca-map", ca: "facto-rs-map" }[view.res.method]);
const exportSvg = (plot) => download(new Blob([svgString(plot)], { type: "image/svg+xml" }), `${fileName(plot)}.svg`);

async function exportPng(plot) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString(plot))}`;
  await img.decode();
  const scale = 3; // sharp enough for print
  const canvas = document.createElement("canvas");
  canvas.width = plot.w * scale;
  canvas.height = plot.h * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  canvas.toBlob((blob) => download(blob, `${fileName(plot)}.png`), "image/png");
}

// Plain CSV (comma, dot decimals, full precision) so R, Python and spreadsheets all read it.
const csvCell = (s) => (/[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
const csvBlob = (lines) => new Blob([`${lines.join("\n")}\n`], { type: "text/csv" });
const TYPE = {
  row: "row", col: "column", ind: "individual", var: "variable", cat: "category",
  quanti: "supplementary_variable", qualisup: "supplementary_category", colsup: "supplementary_column",
  group: "group", partial: "partial_individual", axis: "partial_axis", rowsup: "supplementary_row",
};

function exportResults() {
  const { res } = view;
  const dims = Array.from({ length: res.ncp }, (_, d) => d);
  // PCA variables also get their correlations, which differ from coordinates when not standardised.
  // MCA categories get their test values.
  const fields = ["coord", "contrib", "cos2", ...(res.method === "ca" ? [] : ["cor", "v_test"]), ...(res.method === "mfa" ? ["within"] : [])];
  const lines = [["type", "name", ...fields.flatMap((f) => dims.map((d) => `${f}_${d + 1}`))].join(",")];
  for (const src of [res.a, res.b, ...(res.extra ?? []), res.g, res.partial, res.axes, ...res.sup].filter(Boolean)) {
    src.names.forEach((name, i) => lines.push([TYPE[src.kind], csvCell(name),
      ...fields.flatMap((f) => dims.map((d) => (src[f] ? at(src, f, i, d) : "")))].join(",")));
  }
  download(csvBlob(lines), "facto-rs-results.csv");
}

function exportEig() {
  let cumulative = 0;
  // Array.from: eig is a Float64Array, whose .map() would turn each line into NaN.
  const { ratio } = view.res; // MFA only
  const lines = [`dimension,eigenvalue,percent,cumulative_percent${ratio ? ",inertia_ratio" : ""}`, ...Array.from(view.res.eig, (v, d) => {
    cumulative += pct(d);
    return [d + 1, v, pct(d), cumulative, ...(ratio ? [ratio[d]] : [])].join(",");
  })];
  download(csvBlob(lines), "facto-rs-eigenvalues.csv");
}

function exportRv() {
  const { g, rv, lg } = view.res;
  const names = [...g.names, t("whole")], n = names.length;
  const lines = [["coefficient", "group", ...names].map(csvCell).join(","), ...[["RV", rv], ["Lg", lg]].flatMap(([label, values]) =>
    names.map((name, i) => [label, csvCell(name), ...values.slice(i * n, (i + 1) * n)].join(",")))];
  download(csvBlob(lines), "facto-rs-rv.csv");
}

// --- Wiring --------------------------------------------------------------------------

await init();
const loadExample = (name) => {
  $("example").value = name;
  $("csv").value = EXAMPLES[name].csv;
  load(EXAMPLES[name].csv, EXAMPLES[name]);
};
const loadCsv = () => { $("example").value = ""; load($("csv").value); };
$("run").addEventListener("click", loadCsv);
$("csv").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) loadCsv(); });
$("example").addEventListener("change", (e) => {
  if (e.target.value) loadExample(e.target.value);
});
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (file) { $("csv").value = await file.text(); loadCsv(); }
});
const changeSettings = (fn) => () => { fn(); renderControls(); renderVariables(); analyse(); };
document.querySelectorAll("[data-method]").forEach((b) => b.addEventListener("click", changeSettings(() => { settings.method = b.dataset.method; })));
$("scale").addEventListener("change", changeSettings(() => { settings.scale = $("scale").checked; }));
$("ca-source").addEventListener("change", changeSettings(() => { settings.caSource = $("ca-source").value; }));
$("ca-row").addEventListener("change", changeSettings(() => { settings.caRow = Number($("ca-row").value); }));
$("ca-col").addEventListener("change", changeSettings(() => { settings.caCol = Number($("ca-col").value); }));
$("vars").addEventListener("change", (e) => {
  const j = e.target.dataset.var;
  settings.roles[settings.method].set(Number(j), e.target.value);
  changeSettings(() => {})();
  $("vars").querySelector(`[data-var="${j}"]`).focus(); // the table was drawn again: keep the keyboard's place
});
$("ca-rows").addEventListener("change", (e) => {
  settings.supRows[e.target.checked ? "add" : "delete"](data.names[e.target.dataset.row]);
  const { scrollTop } = $("ca-rows");
  changeSettings(() => {})();
  $("ca-rows").scrollTop = scrollTop; // the list was drawn again: keep the reader's place
  $("ca-rows").querySelector(`[data-row="${e.target.dataset.row}"]`).focus({ preventScroll: true });
});
$("rv").addEventListener("click", (e) => { if (e.target.id === "export-rv") exportRv(); });
$("group-names").addEventListener("change", (e) => {
  settings.groupNames[e.target.dataset.group] = e.target.value.trim();
  renderVariables(); // not renderControls(): it would replace the name being tabbed to
  analyse();
});
$("colour").addEventListener("change", () => { settings.colour = Number($("colour").value); if (view) drawMap(); });
$("dimx").addEventListener("change", onDims);
$("dimy").addEventListener("change", onDims);
$("show-a").addEventListener("change", () => view && drawMap());
$("show-b").addEventListener("change", () => view && drawMap());
$("show-partial").addEventListener("change", () => view && drawMap());
$("tab-a").addEventListener("click", () => { if (view) { view.tab = "a"; renderTable(); } });
$("tab-b").addEventListener("click", () => { if (view) { view.tab = "b"; renderTable(); } });
$("tab-g").addEventListener("click", () => { if (view) { view.tab = "g"; renderTable(); } });
// Exports need a successful analysis; with an error on screen there is nothing to export.
const ifResults = (fn) => () => { if (view) fn(); };
$("export-svg").addEventListener("click", ifResults(() => exportSvg(MAP)));
$("export-png").addEventListener("click", ifResults(() => exportPng(MAP)));
$("export-circle-svg").addEventListener("click", ifResults(() => exportSvg(CIRCLE)));
$("export-circle-png").addEventListener("click", ifResults(() => exportPng(CIRCLE)));
$("export-groups-svg").addEventListener("click", ifResults(() => exportSvg(GROUPS)));
$("export-groups-png").addEventListener("click", ifResults(() => exportPng(GROUPS)));
$("export-axes-svg").addEventListener("click", ifResults(() => exportSvg(AXES)));
$("export-axes-png").addEventListener("click", ifResults(() => exportPng(AXES)));
$("export-results").addEventListener("click", ifResults(exportResults));
$("export-eig").addEventListener("click", ifResults(exportEig));
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

$("csv").value = EXAMPLES.decathlon.csv;
setLang(lang); // translates the page
loadExample("decathlon");
