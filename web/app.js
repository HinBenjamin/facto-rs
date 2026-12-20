import init, { ca, mca, pca } from "./pkg/facto_rs.js";
import { completeRows, crosstab, DataError, parseCsv, summarize, toVariables } from "./data.js";
import { EXAMPLES } from "./examples.js";

const STRINGS = {
  en: {
    title: "facto-rs · studio",
    subtitle: "· studio",
    lede: "Import a table and explore it with a principal component analysis, a correspondence analysis or a multiple correspondence analysis. Everything runs in your browser, in Rust compiled to WebAssembly: your data never leaves this page.",
    computedIn: "Computed in",
    matches: "Matches <b>FactoMineR</b> to 1e-8",
    yourData: "Your data", csvLabel: "Data as CSV",
    hint: "First row: variable names. A first column of unique labels names the rows. Comma, semicolon or tab separated; empty cells and NA are missing values.",
    analyse: "Analyse", upload: "Upload CSV",
    examples: "Examples…", exDecathlon: "Decathlon (PCA)", exPoison: "Food poisoning (MCA)", exChildren: "Children's answers (CA)",
    analysis: "Analysis", pca: "PCA", ca: "CA", mca: "MCA",
    hintMca: "Multiple correspondence analysis of the qualitative variables marked Active in Variables. Supplementary ones are placed on the plots without shaping the axes.",
    hintPca: "Principal component analysis of the numeric variables marked Active in Variables. Supplementary ones are placed on the plots without shaping the axes.",
    hintCaTable: "Correspondence analysis of the numeric columns marked Active in Variables, read as a table of counts. Supplementary columns are placed without shaping the axes.",
    hintCaCross: "Correspondence analysis of the table that crosses two qualitative variables.",
    scale: "Standardise the variables",
    caSource: "Table", caTable: "Active numeric columns", caCross: "Cross two qualitative variables",
    summary: "Summary", variance: "Variance explained",
    inertia: "Total inertia", chi2: "χ² (df)", individuals: "Individuals", variablesStat: "Variables",
    ignored: (n) => `${n} ignored (missing values)`,
    exportEig: "Eigenvalues (CSV)", exportResults: "All results (CSV)",
    variables: "Variables",
    dataTable: "Data",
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
    details: "Details", github: "facto-rs on GitHub",
    footerNote: "Same results as FactoMineR's <code>PCA()</code>, <code>CA()</code> and <code>MCA()</code>. The sign of an axis is arbitrary.",
    one_row: "Row", one_col: "Column", one_ind: "Individual", one_var: "Variable", one_cat: "Category", categories: "Categories",
    one_quanti: "Supplementary variable", one_qualisup: "Supplementary category", one_colsup: "Supplementary column",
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
    errSingle: (name) => `Variable “${name}” has a single category here: set its role to —.`,
    errCaVars: "Mark at least two numeric columns as Active.",
    errRows: "At least two rows without missing values are needed.",
    errMissingCount: (row, col) => `Row “${row}” has no value for “${col}”: a table of counts cannot have gaps.`,
    errNoQual: "This data has fewer than two qualitative variables to cross.",
    errSameVar: "Pick two different variables for rows and columns.",
    errIndependent: "All rows have the same profile here: there is nothing for a correspondence analysis to show.",
  },
  fr: {
    title: "facto-rs · studio",
    subtitle: "· studio",
    lede: "Importez un tableau et explorez-le avec une analyse en composantes principales, une analyse des correspondances ou une analyse des correspondances multiples. Tout tourne dans votre navigateur, en Rust compilé en WebAssembly : vos données ne quittent jamais cette page.",
    computedIn: "Calculé en",
    matches: "Identique à <b>FactoMineR</b> à 1e-8 près",
    yourData: "Vos données", csvLabel: "Données au format CSV",
    hint: "Première ligne : noms des variables. Une première colonne d'étiquettes uniques nomme les lignes. Séparateur : virgule, point-virgule ou tabulation ; cases vides et NA = valeurs manquantes.",
    analyse: "Analyser", upload: "Importer CSV",
    examples: "Exemples…", exDecathlon: "Décathlon (ACP)", exPoison: "Intoxication alimentaire (ACM)", exChildren: "Réponses d'enfants (AFC)",
    analysis: "Analyse", pca: "ACP", ca: "AFC", mca: "ACM",
    hintMca: "Analyse des correspondances multiples des variables qualitatives actives dans Variables. Les supplémentaires sont placées sur les graphiques sans participer aux axes.",
    hintPca: "Analyse en composantes principales des variables numériques actives dans Variables. Les supplémentaires sont placées sur les graphiques sans participer aux axes.",
    hintCaTable: "Analyse des correspondances des colonnes numériques actives dans Variables, lues comme un tableau d'effectifs. Les colonnes supplémentaires sont placées sans participer aux axes.",
    hintCaCross: "Analyse des correspondances du tableau qui croise deux variables qualitatives.",
    scale: "Centrer-réduire les variables",
    caSource: "Tableau", caTable: "Colonnes numériques actives", caCross: "Croiser deux variables qualitatives",
    summary: "Résumé", variance: "Variance expliquée",
    inertia: "Inertie totale", chi2: "χ² (ddl)", individuals: "Individus", variablesStat: "Variables",
    ignored: (n) => `${n} ignoré${n > 1 ? "s" : ""} (valeurs manquantes)`,
    exportEig: "Valeurs propres (CSV)", exportResults: "Tous les résultats (CSV)",
    variables: "Variables",
    dataTable: "Données",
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
    details: "Détails", github: "facto-rs sur GitHub",
    footerNote: "Mêmes résultats que <code>PCA()</code>, <code>CA()</code> et <code>MCA()</code> de FactoMineR. Le signe d'un axe est arbitraire.",
    one_row: "Ligne", one_col: "Colonne", one_ind: "Individu", one_var: "Variable", one_cat: "Modalité", categories: "Modalités",
    one_quanti: "Variable supplémentaire", one_qualisup: "Modalité supplémentaire", one_colsup: "Colonne supplémentaire",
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
const CIRCLE = { id: "circle", tip: "circle-tip", w: 560, h: 560 };
const PAD = { l: 24, r: 24, t: 24, b: 44 };
// No teal here: it marks supplementary elements.
const PALETTE = ["#4338ca", "#e2553b", "#d4a017", "#8e44ad", "#1f8fd6", "#c2416b", "#6b7a2f", "#3d3d3d"];
const MAX_COLOUR_LEVELS = 12;

let lang = localStorage.getItem("facto-rs-lang") || (navigator.language.startsWith("fr") ? "fr" : "en");
let data = null; // { names, vars, summaries }
const MAX_MCA_LEVELS = 30; // more levels than this is rarely a questionnaire answer: not ticked by default
// roles[method] maps a variable's index to "active", "sup" or "off" (missing means "off").
const settings = { method: "pca", roles: { pca: new Map(), ca: new Map(), mca: new Map() }, scale: true, colour: -1, caSource: "table", caRow: -1, caCol: -1 };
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
  // Only our own strings go through innerHTML; data from the user never does.
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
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
  };
  if (preset) {
    const roles = settings.roles[preset.method];
    if (preset.active) roles.clear();
    const set = (names, role) => (names ?? []).map(index).filter((j) => j >= 0).forEach((j) => roles.set(j, role));
    set(preset.active, "active");
    set(preset.sup, "sup");
  }
  settings.colour = preset?.colour ? index(preset.colour) : -1;
  if (preset?.method) settings.method = preset.method;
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
  return settings.caSource === "table" && v.type === "num" ? ["active", "sup", "off"] : [];
}
function roleOf(j) {
  const role = settings.roles[settings.method].get(j) ?? "off";
  return roleChoices(data.vars[j]).includes(role) ? role : "off";
}
/** Indices of the variables of `type` with `role`, in table order. */
const withRole = (role, type) => data.vars.flatMap((v, j) => (v.type === type && roleOf(j) === role ? [j] : []));
const nameOf = (j) => data.vars[j].name;

// --- Analysis ---------------------------------------------------------------------

function analyse() {
  error = null;
  showError();
  if (!data) return;
  try {
    const start = performance.now();
    const res = { pca: runPca, ca: runCa, mca: runMca }[settings.method]();
    const ms = performance.now() - start;
    // Keep the chosen axes when they still exist.
    const x = view && view.x < res.ncp ? view.x : 0;
    const y = res.ncp < 2 ? -1 : view && view.y >= 0 && view.y < res.ncp && view.y !== x ? view.y : x === 0 ? 1 : 0;
    view = { res, x, y, tab: view?.tab ?? "a" };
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

/** Supplementary numeric variables on `rows`; a missing value takes the mean, as in FactoMineR. */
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
 * when several variables share that level, as FactoMineR does.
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
      [t("individuals") + (ignored ? ` · ${t("ignored", ignored)}` : ""), String(rows.length)],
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
      [t("individuals") + (ignored ? ` · ${t("ignored", ignored)}` : ""), String(rows.length)],
      [t("variablesStat"), String(vars.length)],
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
  data.names.forEach((name, i) => {
    const gap = [...vars, ...supVars].find((v) => v.values[i] === null);
    if (gap) throw new DataError("errMissingCount", name, gap.name);
  });
  const rows = data.names.map((_, i) => i);
  return caOf(matrix(vars, rows), data.names, vars.map((v) => v.name), { values: matrix(supVars, rows), names: supVars.map((v) => v.name) });
}

function caOf(values, rowNames, colNames, colSup = { values: new Float64Array(0), names: [] }) {
  const r = core(() => ca(Float64Array.from(values), rowNames.length, colNames.length, 1000,
    new Float64Array(0), 0, colSup.values, colSup.names.length), rowNames, colNames, colSup.names);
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
    sup: colSup.names.length ? [{ kind: "colsup", side: "b", plot: "map", names: colSup.names, coord: r.colSupCoord, cos2: r.colSupCos2 }] : [],
    stats: [
      [t("inertia"), num(inertia, 4)],
      [t("chi2"), `${num(inertia * total, 1)} (${(rowNames.length - 1) * (colNames.length - 1)})`],
    ],
  };
  r.free();
  return res;
}

/** Runs a call into the Rust core, turning its English, 0-based errors into translated ones. */
function core(call, rowNames, colNames, supQuanti = [], supQuali = []) {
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
    // Supplementary columns of a CA are numbered among themselves, like supplementary numeric variables.
    if ((m = msg.match(/^supplementary variable (\d+) is constant$/))) throw new DataError("errConstant", supQuanti[m[1]]);
    if ((m = msg.match(/^supplementary variable (\d+) has a single category$/))) throw new DataError("errSingle", supQuali[m[1]]);
    if ((m = msg.match(/^supplementary column (\d+) is empty$/))) throw new DataError("errEmptyCol", supQuanti[m[1]]);
    throw new Error(msg);
  }
}

// --- Controls and variables -------------------------------------------------------

function renderControls() {
  document.body.className = settings.method;
  document.querySelectorAll("[data-method]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.method === settings.method));
  const cross = settings.caSource === "cross";
  $("method-hint").textContent = t({ pca: "hintPca", mca: "hintMca", ca: cross ? "hintCaCross" : "hintCaTable" }[settings.method]);
  $("scale").checked = settings.scale;
  $("ca-source").value = settings.caSource;
  $("ca-cross").hidden = !cross;
  if (!data) return;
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
      ? `<select data-var="${j}" aria-label="${escapeHtml(`${t("use")} · ${v.name}`)}">${
        choices.map((c) => `<option value="${c}" ${c === role ? "selected" : ""}>${t(`role_${c}`)}</option>`).join("")}</select>`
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

/** The imported data as a table, easier to read than the CSV; supplementary columns in teal. */
function renderData() {
  const sup = data.vars.map((_, j) => roleOf(j) === "sup");
  const head = `<tr><th></th>${data.vars.map((v, j) => `<th class="${sup[j] ? "sup" : ""}">${escapeHtml(v.name)}</th>`).join("")}</tr>`;
  const cell = (v, i) => {
    const x = v.values[i];
    if (x === null) return `<td class="na">NA</td>`;
    // Every digit the file had: this is the data, not a summary.
    return v.type === "num" ? `<td>${x.toLocaleString(lang, { maximumFractionDigits: 12 })}</td>` : `<td class="txt">${escapeHtml(x)}</td>`;
  };
  const body = data.names.map((name, i) => `<tr><th>${escapeHtml(name)}</th>${data.vars.map((v) => cell(v, i)).join("")}</tr>`).join("");
  $("data-table").innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

function levelsText(levels) {
  const shown = levels.slice(0, 4).map(([level, n]) => `${level} (${n})`).join(", ");
  return t("levels", levels.length) + shown + (levels.length > 4 ? ", …" : "");
}

// --- Results ------------------------------------------------------------------------

const pct = (d) => (100 * view.res.eig[d]) / view.res.eig.reduce((a, b) => a + b, 0);
const dimName = (d) => `Dim ${d + 1} · ${num(pct(d), 1)} %`;
/** Value of `field` for item `i` of a source (res.a, res.b or a supplementary entry) on dimension `d`. */
const at = (src, field, i, d) => (d < 0 ? 0 : src[field][i * view.res.ncp + d]);
const get = (side, field, i, d) => at(view.res[side], field, i, d);
const sideName = (side) => t(`one_${view.res[side].kind}`);
const hasCircle = (res) => res.method === "pca" || res.sup.some((s) => s.plot === "circle");

function renderAll() {
  const pcaView = settings.method === "pca";
  $("map-title").textContent = t(pcaView ? "mapPca" : "mapCa");
  const caView = settings.method === "ca";
  $("toggle-a").textContent = t(caView ? "rows" : "individuals");
  $("toggle-b").textContent = t(caView ? "columns" : "categories");
  $("legend").textContent = t(pcaView ? "legendPca" : "legendCa") + (view?.res.sup.length ? t("legendSup") : "");
  $("circle-card").hidden = !view || !hasCircle(view.res);
  if (!view) {
    for (const id of ["map", "circle", "details", "scree", "dimx", "dimy"]) $(id).replaceChildren();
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
  $("tab-b").textContent = t({ pca: "variablesStat", mca: "categories", ca: "columns" }[res.method]);
  renderPlots();
}

function renderPlots() {
  renderScree();
  drawMap();
  if (hasCircle(view.res)) drawCircle();
  renderTable();
}

function renderScree() {
  const scree = $("scree");
  scree.replaceChildren();
  Array.from(view.res.eig, (_, d) => {
    const item = document.createElement("div");
    item.className = d === view.x || d === view.y ? "on" : "";
    item.innerHTML = `<span>Dim ${d + 1}</span><span class="bar"><i style="width:${(pct(d) / pct(0)) * 100}%"></i></span><span class="pct">${num(pct(d), 1)} %</span>`;
    scree.appendChild(item);
  });
}

/** Colour of each individual by the chosen qualitative variable, or null. */
function colourGroups() {
  if (view.res.method === "ca" || settings.colour < 0) return null;
  const v = data.vars[settings.colour];
  const levels = data.summaries[settings.colour].levels.map(([level]) => level)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  // In an MCA the categories are drawn in the column red: keep that colour for them.
  const palette = view.res.method === "mca" ? PALETTE.filter((c) => c !== "#e2553b") : PALETTE;
  const fill = new Map(levels.map((level, k) => [level, palette[k % palette.length]]));
  const entries = levels.map((level) => [level, fill.get(level)]);
  if (v.values.includes(null)) entries.push([t("missing"), "#9b978e"]);
  return {
    entries,
    of: (i) => {
      const level = v.values[view.res.a.rows[i]];
      return level === null ? [t("missing"), "#9b978e"] : [level, fill.get(level)];
    },
  };
}

function frame(svg, { w, h }) {
  const plotW = w - PAD.l - PAD.r, plotH = h - PAD.t - PAD.b;
  el("rect", { x: PAD.l, y: PAD.t, width: plotW, height: plotH, rx: 10, fill: "none", class: "axis" }, svg);
  return { plotW, plotH };
}

function drawMap() {
  const svg = $("map");
  svg.replaceChildren();
  const { res } = view;
  const pts = [];
  const add = (src, shape, sup = false) => src.names.forEach((name, i) => pts.push({
    src, name, i, shape, sup,
    cls: `lbl ${src === res.a ? "row" : "col"}${sup ? " sup" : ""}`,
    x: at(src, "coord", i, view.x), y: at(src, "coord", i, view.y),
    q: at(src, "cos2", i, view.x) + at(src, "cos2", i, view.y),
  }));
  if (res.method === "pca" || $("show-a").checked) add(res.a, "circle");
  if (res.method !== "pca" && $("show-b").checked) add(res.b, "square");
  // Supplementary categories and columns go with the categories or columns (always, in a PCA).
  for (const s of res.sup) if (s.plot === "map" && (res.method === "pca" || $("show-b").checked)) add(s, "square", true);
  const groups = colourGroups();

  const xs = [0, ...pts.map((p) => p.x)], ys = [0, ...pts.map((p) => p.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { plotW, plotH } = frame(svg, MAP);
  // Same scale on both axes: distances on a factor map are only meaningful that way.
  const s = 0.86 * Math.min(plotW / (x1 - x0 || 1), plotH / (y1 - y0 || 1));
  const X = (v) => PAD.l + plotW / 2 + (v - (x0 + x1) / 2) * s;
  const Y = (v) => PAD.t + plotH / 2 - (v - (y0 + y1) / 2) * s;
  el("line", { x1: PAD.l, x2: PAD.l + plotW, y1: Y(0), y2: Y(0), class: "zero" }, svg);
  el("line", { x1: X(0), x2: X(0), y1: PAD.t, y2: PAD.t + plotH, class: "zero" }, svg);

  const placed = []; // boxes already taken, so labels avoid points, axis labels, the key and each other
  el("text", { x: PAD.l + plotW, y: MAP.h - 16, "text-anchor": "end", class: "axis-label" }, svg, dimName(view.x));
  if (view.y >= 0) placed.push(el("text", { x: PAD.l + 12, y: PAD.t + 22, class: "axis-label" }, svg, dimName(view.y)).getBBox());
  groups?.entries.forEach(([label, fill], k) => {
    const y = PAD.t + 20 + k * 18, x = PAD.l + plotW - 14;
    el("circle", { cx: x, cy: y - 4, r: 4.5, style: `fill:${fill}` }, svg);
    placed.push(el("text", { x: x - 10, y, "text-anchor": "end", class: "key" }, svg, label).getBBox());
  });

  for (const p of pts) {
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${p.name}: ${num(p.x, 3)} ; ${num(p.y, 3)}` }, svg);
    g.style.opacity = 0.28 + 0.72 * Math.min(1, p.q);
    const cx = X(p.x), cy = Y(p.y);
    const group = p.src === res.a ? groups?.of(p.i) : null;
    if (p.shape === "circle") {
      const c = el("circle", { cx, cy, r: res.method === "mca" ? 3.5 : 5, class: "pt row-pt" }, g);
      if (group) c.setAttribute("style", `fill:${group[1]}`);
    } else el("rect", { x: cx - 5, y: cy - 5, width: 10, height: 10, rx: 2, class: `pt ${p.sup ? "sup-pt" : "col-pt"}` }, g);
    Object.assign(p, { g, cx, cy });
    placed.push({ x: cx - 6, y: cy - 6, width: 12, height: 12 });
    hover(g, MAP, tipLines(p.src, p.i, p.name, p.q, group, "coord"), cx, cy);
  }
  // Best-represented points get the first pick of label positions; past 100 points, only the top 30 get one.
  // In an MCA the categories carry the meaning: individuals stay unlabelled.
  // Supplementary elements, the reason they were added, are labelled first.
  const byQuality = pts.filter((p) => res.method !== "mca" || p.src !== res.a).sort((a, b) => b.sup - a.sup || b.q - a.q);
  for (const p of byQuality.length <= 100 ? byQuality : byQuality.slice(0, 30)) placeLabel(p, placed);
}

function drawCircle() {
  const svg = $("circle");
  svg.replaceChildren();
  const { w } = CIRCLE, c = w / 2, R = c - 64;
  const defs = el("defs", {}, svg);
  for (const [id, cls] of [["head", "arrow-head"], ["head-sup", "arrow-head sup"]]) {
    const marker = el("marker", { id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", class: cls }, marker);
  }
  el("line", { x1: c - R - 16, x2: c + R + 16, y1: c, y2: c, class: "zero" }, svg);
  el("line", { x1: c, x2: c, y1: c - R - 16, y2: c + R + 16, class: "zero" }, svg);
  el("circle", { cx: c, cy: c, r: R, class: "unit" }, svg);
  el("text", { x: w - 16, y: w - 16, "text-anchor": "end", class: "axis-label" }, svg, dimName(view.x));
  if (view.y >= 0) el("text", { x: 16, y: 24, class: "axis-label" }, svg, dimName(view.y));
  const placed = [];

  // Active variables (PCA), then supplementary numeric ones, dashed.
  const sources = [...(view.res.method === "pca" ? [view.res.b] : []), ...view.res.sup.filter((s) => s.plot === "circle")];
  for (const src of sources) src.names.forEach((name, i) => {
    const sup = src !== view.res.b;
    const x = at(src, "cor", i, view.x), y = at(src, "cor", i, view.y);
    const q = at(src, "cos2", i, view.x) + at(src, "cos2", i, view.y);
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${name}: ${num(x, 2)} ; ${num(y, 2)}` }, svg);
    g.style.opacity = 0.28 + 0.72 * Math.min(1, q);
    const tx = c + x * R, ty = c - y * R, len = Math.hypot(x, y) || 1;
    el("line", { x1: c, y1: c, x2: tx, y2: ty, class: sup ? "arrow sup" : "arrow", "marker-end": sup ? "url(#head-sup)" : "url(#head)" }, g);
    el("circle", { cx: tx, cy: ty, r: 9, fill: "transparent" }, g); // easier to hover than the arrow
    const label = el("text", { x: tx + (x / len) * 8, y: ty - (y / len) * 8 + 4, "text-anchor": x >= 0 ? "start" : "end", class: sup ? "lbl col sup" : "lbl col" }, g, name);
    // Labels of close arrows would overlap: push this one away from the centre until it is free.
    for (let k = 0; k < 6 && placed.some((b) => overlaps(label.getBBox(), b)); k++) {
      label.setAttribute("y", Number(label.getAttribute("y")) + (y < 0 ? 13 : -13));
    }
    placed.push(label.getBBox());
    hover(g, CIRCLE, tipLines(src, i, name, q, null, "cor"), tx, ty);
  });
}

/** Tooltip of item `i` of `src`: its kind, its `field` value and contribution (or test value) per axis, its cos². */
function tipLines(src, i, name, q, group, field) {
  const kind = t(`one_${src.kind}`).toLocaleLowerCase(lang);
  const extra = (d) => (src.contrib ? ` · contrib ${num(at(src, "contrib", i, d), 1)} %` : src.v_test ? ` · v-test ${num(at(src, "v_test", i, d), 2)}` : "");
  return [
    `<b>${escapeHtml(name)}</b> <span style="opacity:.7">${kind}${group ? ` · ${escapeHtml(group[0])}` : ""}</span>`,
    ...[view.x, view.y].filter((d) => d >= 0).map((d) =>
      `Dim ${d + 1} : ${field === "cor" ? "cor. " : ""}${num(at(src, field, i, d), 3)}${extra(d)}`),
    `${t("cos2OnPlane")} : ${num(q, 2)}`,
  ].join("<br>");
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

function placeLabel(p, placed) {
  const text = el("text", { class: p.cls }, p.g, p.name);
  const spots = [
    [p.cx + 9, p.cy + 4, "start"], [p.cx - 9, p.cy + 4, "end"],
    [p.cx, p.cy - 10, "middle"], [p.cx, p.cy + 18, "middle"],
  ];
  for (const [x, y, anchor] of spots) {
    text.setAttribute("x", x);
    text.setAttribute("y", y);
    text.setAttribute("text-anchor", anchor);
    const box = text.getBBox();
    if (!placed.some((b) => overlaps(box, b))) {
      placed.push(box);
      return;
    }
  }
  // Nowhere free: an overlapping label is unreadable, so leave this point (one of the less well
  // represented, as they are placed last) to its tooltip. Supplementary labels go first, so they can
  // only cover points: they stay, at the first spot, as they are what the user asked to see.
  if (p.sup) {
    const [x, y, anchor] = spots[0];
    Object.entries({ x, y, "text-anchor": anchor }).forEach(([k, v]) => text.setAttribute(k, v));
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
  const src = view.res[side];
  const dims = view.y >= 0 ? [view.x, view.y] : [view.x];
  const plane = (s, i) => dims.reduce((a, d) => a + at(s, "cos2", i, d), 0);
  const maxContrib = dims.map((d) => Math.max(...src.names.map((_, i) => at(src, "contrib", i, d))));
  const bar = (v, max, text) => `<span class="cell"><span class="mini"><i style="width:${(v / max) * 100}%"></i></span>${text}</span>`;
  // Active items by contribution, then the supplementary ones (no contribution) by quality.
  const items = src.names.map((_, i) => ({ s: src, i })).sort((a, b) => at(src, "contrib", b.i, view.x) - at(src, "contrib", a.i, view.x));
  for (const s of view.res.sup.filter((e) => e.side === side)) {
    items.push(...s.names.map((_, i) => ({ s, i })).sort((a, b) => plane(s, b.i) - plane(s, a.i)));
  }

  const head = `<tr><th>${sideName(side)}</th>${dims.map((d) => `<th>Coord ${d + 1}</th>`).join("")}${dims
    .map((d) => `<th>Contrib ${d + 1}</th>`).join("")}<th>${t("cos2Plane")}</th></tr>`;
  const body = items.map(({ s, i }) => {
    const q = plane(s, i);
    const name = s === src ? escapeHtml(s.names[i]) : `${escapeHtml(s.names[i])}<span class="tag">${t("supTag")}</span>`;
    const contrib = (d, k) => (s.contrib ? bar(at(s, "contrib", i, d), maxContrib[k], `${num(at(s, "contrib", i, d), 1)} %`) : "–");
    return `<tr><td>${name}</td>${dims.map((d) => `<td>${num(at(s, "coord", i, d), 3)}</td>`).join("")}${dims
      .map((d, k) => `<td>${contrib(d, k)}</td>`).join("")}<td>${bar(q, 1, num(q, 2))}</td></tr>`;
  }).join("");
  $("details").innerHTML = `<table class="${side === "a" ? "rows" : "cols"}-tab"><thead>${head}</thead><tbody>${body}</tbody></table>`;
  $("tab-a").setAttribute("aria-selected", side === "a");
  $("tab-b").setAttribute("aria-selected", side === "b");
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

const EXPORT_CSS = `text{font:12px system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;fill:#1c1b19}
.axis{stroke:#e4e1d9;fill:none}.zero{stroke:#6d6a63;stroke-dasharray:3 4;opacity:.6}.axis-label,.key{fill:#6d6a63}
.row-pt{fill:#4338ca}.col-pt{fill:#e2553b}.lbl.col{font-weight:600}
.lbl{paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
.unit{fill:none;stroke:#6d6a63;opacity:.6}.arrow{stroke:#e2553b;stroke-width:1.6}.arrow-head{fill:#e2553b}
.sup-pt{fill:#fff;stroke:#0f9d77;stroke-width:2}.lbl.sup{fill:#0f9d77;font-style:italic}
.arrow.sup{stroke:#0f9d77;stroke-dasharray:5 4}.arrow-head.sup{fill:#0f9d77}`;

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
  return new XMLSerializer().serializeToString(svg);
}

const fileName = (plot) => (plot === CIRCLE ? "facto-rs-variables" : { pca: "facto-rs-individuals", mca: "facto-rs-mca-map", ca: "facto-rs-map" }[view.res.method]);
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
};

function exportResults() {
  const { res } = view;
  const dims = Array.from({ length: res.ncp }, (_, d) => d);
  // PCA variables also get their correlations, which differ from coordinates when not standardised.
  // MCA categories get their test values.
  const fields = ["coord", "contrib", "cos2", ...({ pca: ["cor", "v_test"], mca: ["cor", "v_test"] }[res.method] ?? [])];
  const lines = [["type", "name", ...fields.flatMap((f) => dims.map((d) => `${f}_${d + 1}`))].join(",")];
  for (const src of [res.a, res.b, ...res.sup]) {
    src.names.forEach((name, i) => lines.push([TYPE[src.kind], csvCell(name),
      ...fields.flatMap((f) => dims.map((d) => (src[f] ? at(src, f, i, d) : "")))].join(",")));
  }
  download(csvBlob(lines), "facto-rs-results.csv");
}

function exportEig() {
  let cumulative = 0;
  // Array.from: eig is a Float64Array, whose .map() would turn each line into NaN.
  const lines = ["dimension,eigenvalue,percent,cumulative_percent", ...Array.from(view.res.eig, (v, d) => {
    cumulative += pct(d);
    return [d + 1, v, pct(d), cumulative].join(",");
  })];
  download(csvBlob(lines), "facto-rs-eigenvalues.csv");
}

// --- Wiring --------------------------------------------------------------------------

await init();
const loadExample = (name) => {
  $("csv").value = EXAMPLES[name].csv;
  load(EXAMPLES[name].csv, EXAMPLES[name]);
};
$("run").addEventListener("click", () => load($("csv").value));
$("csv").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) load($("csv").value); });
$("example").addEventListener("change", (e) => {
  if (e.target.value) loadExample(e.target.value);
  e.target.value = "";
});
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (file) { $("csv").value = await file.text(); load($("csv").value); }
});
const changeSettings = (fn) => () => { fn(); renderControls(); renderVariables(); analyse(); };
document.querySelectorAll("[data-method]").forEach((b) => b.addEventListener("click", changeSettings(() => { settings.method = b.dataset.method; })));
$("scale").addEventListener("change", changeSettings(() => { settings.scale = $("scale").checked; }));
$("ca-source").addEventListener("change", changeSettings(() => { settings.caSource = $("ca-source").value; }));
$("ca-row").addEventListener("change", changeSettings(() => { settings.caRow = Number($("ca-row").value); }));
$("ca-col").addEventListener("change", changeSettings(() => { settings.caCol = Number($("ca-col").value); }));
$("vars").addEventListener("change", (e) => {
  settings.roles[settings.method].set(Number(e.target.dataset.var), e.target.value);
  changeSettings(() => {})();
});
$("colour").addEventListener("change", () => { settings.colour = Number($("colour").value); if (view) drawMap(); });
$("dimx").addEventListener("change", onDims);
$("dimy").addEventListener("change", onDims);
$("show-a").addEventListener("change", () => view && drawMap());
$("show-b").addEventListener("change", () => view && drawMap());
$("tab-a").addEventListener("click", () => { if (view) { view.tab = "a"; renderTable(); } });
$("tab-b").addEventListener("click", () => { if (view) { view.tab = "b"; renderTable(); } });
// Exports need a successful analysis; with an error on screen there is nothing to export.
const ifResults = (fn) => () => { if (view) fn(); };
$("export-svg").addEventListener("click", ifResults(() => exportSvg(MAP)));
$("export-png").addEventListener("click", ifResults(() => exportPng(MAP)));
$("export-circle-svg").addEventListener("click", ifResults(() => exportSvg(CIRCLE)));
$("export-circle-png").addEventListener("click", ifResults(() => exportPng(CIRCLE)));
$("export-results").addEventListener("click", ifResults(exportResults));
$("export-eig").addEventListener("click", ifResults(exportEig));
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

$("csv").value = EXAMPLES.decathlon.csv;
setLang(lang); // translates the page
loadExample("decathlon");
