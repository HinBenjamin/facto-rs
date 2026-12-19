import init, { ca } from "./pkg/facto_rs.js";

// FactoMineR's `children` data, active part (as in ?CA).
const EXAMPLE = `,unqualified,cep,bepc,high_school_diploma,university
money,51,64,32,29,17
future,53,90,78,75,22
unemployment,71,111,50,40,11
circumstances,1,7,5,5,4
hard,7,11,4,3,2
economic,7,13,12,11,11
egoism,21,37,14,26,9
employment,12,35,19,6,7
finances,10,7,7,3,1
war,4,7,7,6,2
housing,8,22,7,10,5
fear,25,45,38,38,13
health,18,27,20,19,9
work,35,61,29,14,12`;

const STRINGS = {
  en: {
    title: "facto-rs · Correspondence analysis in your browser",
    subtitle: "· correspondence analysis",
    lede: "Paste a contingency table and explore it. The analysis runs in your browser, in Rust compiled to WebAssembly: your data never leaves this page.",
    computedIn: "Computed in",
    matches: "Matches <b>FactoMineR</b> to 1e-8",
    yourTable: "Your table", csvLabel: "Contingency table as CSV",
    hint: "First row: column names. First column: row names. Comma, semicolon or tab separated.",
    analyse: "Analyse", upload: "Upload CSV", example: "Example",
    summary: "Summary", inertia: "Total inertia", chi2: "χ² (df)", variance: "Variance explained",
    exportEig: "Eigenvalues (CSV)", exportResults: "All results (CSV)",
    map: "Map", horizontal: "Horizontal", vertical: "Vertical", rows: "Rows", columns: "Columns",
    legend: "Faded points are poorly represented on this plane (low cos²). Both axes use the same scale.",
    details: "Details", github: "facto-rs on GitHub",
    footerNote: "Same results as FactoMineR's <code>CA()</code>. The sign of an axis is arbitrary.",
    row: "Row", column: "Column", rowLower: "row", columnLower: "column",
    cos2Plane: "cos² (plane)", cos2OnPlane: "cos² on this plane",
    errShort: "Paste a header line and at least two rows.",
    errDelim: "Separate the values with commas, semicolons or tabs.",
    errLength: (line, n, h) => `Line ${line} has ${n} values, the header has ${h}.`,
    errNumber: (line, cell) => `Line ${line}: “${cell}” is not a number.`,
    errSize: (r, c) => `The table must be at least 2 × 2 (here ${r} × ${c}).`,
    errValues: "The table must only contain non-negative numbers.",
    errEmptyRow: (name) => `Row “${name}” is empty: remove it.`,
    errEmptyCol: (name) => `Column “${name}” is empty: remove it.`,
  },
  fr: {
    title: "facto-rs · Analyse des correspondances dans le navigateur",
    subtitle: "· analyse des correspondances",
    lede: "Collez un tableau de contingence et explorez-le. L'analyse tourne dans votre navigateur, en Rust compilé en WebAssembly : vos données ne quittent jamais cette page.",
    computedIn: "Calculé en",
    matches: "Identique à <b>FactoMineR</b> à 1e-8 près",
    yourTable: "Votre tableau", csvLabel: "Tableau de contingence au format CSV",
    hint: "Première ligne : noms des colonnes. Première colonne : noms des lignes. Séparateur : virgule, point-virgule ou tabulation.",
    analyse: "Analyser", upload: "Importer CSV", example: "Exemple",
    summary: "Résumé", inertia: "Inertie totale", chi2: "χ² (ddl)", variance: "Variance expliquée",
    exportEig: "Valeurs propres (CSV)", exportResults: "Tous les résultats (CSV)",
    map: "Carte", horizontal: "Horizontal", vertical: "Vertical", rows: "Lignes", columns: "Colonnes",
    legend: "Les points estompés sont mal représentés sur ce plan (cos² faible). Les deux axes ont la même échelle.",
    details: "Détails", github: "facto-rs sur GitHub",
    footerNote: "Mêmes résultats que <code>CA()</code> de FactoMineR. Le signe d'un axe est arbitraire.",
    row: "Ligne", column: "Colonne", rowLower: "ligne", columnLower: "colonne",
    cos2Plane: "cos² (plan)", cos2OnPlane: "cos² sur ce plan",
    errShort: "Collez une ligne d'en-tête et au moins deux lignes de données.",
    errDelim: "Séparez les valeurs par des virgules, des points-virgules ou des tabulations.",
    errLength: (line, n, h) => `La ligne ${line} a ${n} valeurs, l'en-tête en a ${h}.`,
    errNumber: (line, cell) => `Ligne ${line} : « ${cell} » n'est pas un nombre.`,
    errSize: (r, c) => `Le tableau doit faire au moins 2 × 2 (ici ${r} × ${c}).`,
    errValues: "Le tableau ne doit contenir que des nombres positifs ou nuls.",
    errEmptyRow: (name) => `La ligne « ${name} » est vide : supprimez-la.`,
    errEmptyCol: (name) => `La colonne « ${name} » est vide : supprimez-la.`,
  },
};

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const W = 760, H = 560, PAD = { l: 24, r: 24, t: 24, b: 44 };
let state = null;
let lang = localStorage.getItem("facto-rs-lang") || (navigator.language.startsWith("fr") ? "fr" : "en");

const t = (key, ...args) => {
  const s = STRINGS[lang][key];
  return typeof s === "function" ? s(...args) : s;
};
const num = (v, digits) => v.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });

function setLang(next) {
  lang = next;
  localStorage.setItem("facto-rs-lang", lang);
  document.documentElement.lang = lang;
  document.title = t("title");
  // Only our own strings go through innerHTML; data from the user never does.
  document.querySelectorAll("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  run(); // re-renders numbers, labels and any error message in the new language
}

function el(tag, attrs, parent, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text; // textContent: labels from a CSV are never parsed as markup
  parent.appendChild(e);
  return e;
}

function parse(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 3) throw new Error(t("errShort"));
  const delim = ["\t", ";", ","].find((d) => lines[0].includes(d));
  if (!delim) throw new Error(t("errDelim"));
  // shortcut: quoted fields are not supported; fine for tables of counts, use a CSV parser if labels need commas.
  const split = (line) => line.split(delim).map((s) => s.trim());
  const header = split(lines[0]);
  const rows = [], values = [];
  lines.slice(1).forEach((line, k) => {
    const cells = split(line);
    if (cells.length !== header.length) throw new Error(t("errLength", k + 2, cells.length, header.length));
    rows.push(cells[0]);
    for (const cell of cells.slice(1)) {
      const v = Number(delim === ";" ? cell.replace(",", ".") : cell);
      if (cell === "" || !Number.isFinite(v)) throw new Error(t("errNumber", k + 2, cell));
      values.push(v);
    }
  });
  return { rows, cols: header.slice(1), values };
}

// The Rust core reports errors in English, counting from 0.
function translateCoreError(msg, table) {
  let m;
  if ((m = msg.match(/^table must be at least 2x2, got (\d+)x(\d+)$/))) return t("errSize", m[1], m[2]);
  if (msg.startsWith("table must contain finite, non-negative values")) return t("errValues");
  if ((m = msg.match(/^row (\d+) is empty$/))) return t("errEmptyRow", table.rows[m[1]]);
  if ((m = msg.match(/^column (\d+) is empty$/))) return t("errEmptyCol", table.cols[m[1]]);
  return msg;
}

function run() {
  $("error").textContent = "";
  let table;
  try {
    table = parse($("csv").value);
    const start = performance.now();
    const r = ca(new Float64Array(table.values), table.rows.length, table.cols.length, 1000);
    const ms = performance.now() - start;
    const res = {
      ncp: r.ncp, eig: r.eig,
      row: { coord: r.rowCoord, contrib: r.rowContrib, cos2: r.rowCos2 },
      col: { coord: r.colCoord, contrib: r.colContrib, cos2: r.colCos2 },
    };
    r.free();
    // Keep the chosen axes when they still exist (e.g. after switching language).
    const x = state && state.x < res.ncp ? state.x : 0;
    const y = res.ncp < 2 ? -1 : state && state.y >= 0 && state.y < res.ncp && state.y !== x ? state.y : x === 0 ? 1 : 0;
    state = { ...table, res, total: table.values.reduce((a, b) => a + b, 0), x, y, tab: state?.tab ?? "row" };
    $("timing").textContent = ms < 0.1 ? `< ${num(0.1, 1)} ms` : `${num(ms, ms < 10 ? 2 : 0)} ms`;
    renderAll();
  } catch (e) {
    $("error").textContent = translateCoreError(e instanceof Error ? e.message : String(e), table);
  }
}

const pct = (d) => (100 * state.res.eig[d]) / state.res.eig.reduce((a, b) => a + b, 0);
const dimName = (d) => `Dim ${d + 1} · ${num(pct(d), 1)} %`;
const get = (side, field, i, d) => (d < 0 ? 0 : state.res[side][field][i * state.res.ncp + d]);

function renderAll() {
  const { res, rows, cols, total } = state;
  for (const [id, current] of [["dimx", state.x], ["dimy", state.y]]) {
    const select = $(id);
    select.replaceChildren(...Array.from({ length: res.ncp }, (_, d) => new Option(dimName(d), d, false, d === current)));
    select.disabled = res.ncp < 2 && id === "dimy";
  }
  const inertia = res.eig.reduce((a, b) => a + b, 0);
  $("inertia").textContent = num(inertia, 4);
  $("chi2").textContent = `${num(inertia * total, 1)} (${(rows.length - 1) * (cols.length - 1)})`;
  renderScree();
  drawMap();
  renderTable();
}

function renderScree() {
  const scree = $("scree");
  scree.replaceChildren();
  state.res.eig.forEach((_, d) => {
    const item = document.createElement("div");
    item.className = d === state.x || d === state.y ? "on" : "";
    item.innerHTML = `<span>Dim ${d + 1}</span><span class="bar"><i style="width:${(pct(d) / pct(0)) * 100}%"></i></span><span class="pct">${num(pct(d), 1)} %</span>`;
    scree.appendChild(item);
  });
}

function points() {
  const pts = [];
  const add = (side, names, show) => show && names.forEach((name, i) => pts.push({
    side, name, i,
    x: get(side, "coord", i, state.x), y: get(side, "coord", i, state.y),
    q: get(side, "cos2", i, state.x) + get(side, "cos2", i, state.y),
  }));
  add("row", state.rows, $("show-rows").checked);
  add("col", state.cols, $("show-cols").checked);
  return pts;
}

function drawMap() {
  const svg = $("map");
  svg.replaceChildren();
  const pts = points();
  const xs = [0, ...pts.map((p) => p.x)], ys = [0, ...pts.map((p) => p.y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const plotW = W - PAD.l - PAD.r, plotH = H - PAD.t - PAD.b;
  // Same scale on both axes: distances on a CA map are only meaningful that way.
  const s = 0.86 * Math.min(plotW / (x1 - x0 || 1), plotH / (y1 - y0 || 1));
  const X = (v) => PAD.l + plotW / 2 + (v - (x0 + x1) / 2) * s;
  const Y = (v) => PAD.t + plotH / 2 - (v - (y0 + y1) / 2) * s;

  el("rect", { x: PAD.l, y: PAD.t, width: plotW, height: plotH, rx: 10, fill: "none", class: "axis" }, svg);
  el("line", { x1: PAD.l, x2: PAD.l + plotW, y1: Y(0), y2: Y(0), class: "zero" }, svg);
  el("line", { x1: X(0), x2: X(0), y1: PAD.t, y2: PAD.t + plotH, class: "zero" }, svg);
  const placed = []; // boxes already taken, so labels avoid points, axis labels and each other
  el("text", { x: PAD.l + plotW, y: H - 16, "text-anchor": "end", class: "axis-label" }, svg, dimName(state.x));
  if (state.y >= 0) {
    placed.push(el("text", { x: PAD.l + 12, y: PAD.t + 22, class: "axis-label" }, svg, dimName(state.y)).getBBox());
  }

  for (const p of pts) {
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${p.name}: ${num(p.x, 3)} ; ${num(p.y, 3)}` }, svg);
    g.style.opacity = 0.28 + 0.72 * Math.min(1, p.q);
    const cx = X(p.x), cy = Y(p.y);
    if (p.side === "row") el("circle", { cx, cy, r: 5, class: "pt row-pt" }, g);
    else el("rect", { x: cx - 5, y: cy - 5, width: 10, height: 10, rx: 2, class: "pt col-pt" }, g);
    Object.assign(p, { g, cx, cy });
    placed.push({ x: cx - 6, y: cy - 6, width: 12, height: 12 });
    const show = () => showTip(p, cx, cy);
    g.addEventListener("mouseenter", show);
    g.addEventListener("focus", show);
    g.addEventListener("mouseleave", hideTip);
    g.addEventListener("blur", hideTip);
  }
  // Best-represented points get the first pick of label positions.
  for (const p of [...pts].sort((a, b) => b.q - a.q)) placeLabel(p, placed);
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

function placeLabel(p, placed) {
  const text = el("text", { class: `lbl ${p.side}` }, p.g, p.name);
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
  text.setAttribute("x", spots[0][0]); // nowhere free: keep it to the right of the point
  text.setAttribute("y", spots[0][1]);
  text.setAttribute("text-anchor", "start");
  placed.push(text.getBBox());
}

function showTip(p, cx, cy) {
  const tip = $("tip"), svg = $("map");
  const k = svg.clientWidth / W;
  const lines = [
    `<b>${escapeHtml(p.name)}</b> <span style="opacity:.7">${t(p.side === "row" ? "rowLower" : "columnLower")}</span>`,
    `Dim ${state.x + 1} : ${num(p.x, 3)} · contrib ${num(get(p.side, "contrib", p.i, state.x), 1)} %`,
  ];
  if (state.y >= 0) lines.push(`Dim ${state.y + 1} : ${num(p.y, 3)} · contrib ${num(get(p.side, "contrib", p.i, state.y), 1)} %`);
  lines.push(`${t("cos2OnPlane")} : ${num(p.q, 2)}`);
  tip.innerHTML = lines.join("<br>");
  tip.style.left = `${cx * k}px`;
  tip.style.top = `${cy * k}px`;
  tip.style.opacity = 1;
}

const hideTip = () => { $("tip").style.opacity = 0; };
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function renderTable() {
  const side = state.tab;
  const names = side === "row" ? state.rows : state.cols;
  const dims = state.y >= 0 ? [state.x, state.y] : [state.x];
  const maxContrib = dims.map((d) => Math.max(...names.map((_, i) => get(side, "contrib", i, d))));
  const order = names.map((_, i) => i).sort((a, b) => get(side, "contrib", b, state.x) - get(side, "contrib", a, state.x));
  const bar = (v, max, text) => `<span class="cell"><span class="mini"><i style="width:${(v / max) * 100}%"></i></span>${text}</span>`;

  const head = `<tr><th>${t(side === "row" ? "row" : "column")}</th>${dims.map((d) => `<th>Coord ${d + 1}</th>`).join("")}${dims
    .map((d) => `<th>Contrib ${d + 1}</th>`).join("")}<th>${t("cos2Plane")}</th></tr>`;
  const body = order.map((i) => {
    const q = dims.reduce((a, d) => a + get(side, "cos2", i, d), 0);
    return `<tr><td>${escapeHtml(names[i])}</td>${dims.map((d) => `<td>${num(get(side, "coord", i, d), 3)}</td>`).join("")}${dims
      .map((d, k) => `<td>${bar(get(side, "contrib", i, d), maxContrib[k], `${num(get(side, "contrib", i, d), 1)} %`)}</td>`)
      .join("")}<td>${bar(q, 1, num(q, 2))}</td></tr>`;
  }).join("");
  $("details").innerHTML = `<table class="${side}s-tab"><thead>${head}</thead><tbody>${body}</tbody></table>`;
  $("tab-rows").setAttribute("aria-selected", side === "row");
  $("tab-cols").setAttribute("aria-selected", side === "col");
}

function onDims() {
  state.x = Number($("dimx").value);
  state.y = $("dimy").disabled ? -1 : Number($("dimy").value);
  renderScree();
  drawMap();
  renderTable();
}

// --- Exports ---------------------------------------------------------------

function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Exports always use the light palette on white, whatever the screen theme: they go into reports.
function mapSvg() {
  const svg = $("map").cloneNode(true);
  svg.setAttribute("xmlns", NS);
  svg.setAttribute("width", W);
  svg.setAttribute("height", H);
  svg.querySelectorAll("[tabindex]").forEach((g) => { g.removeAttribute("tabindex"); g.removeAttribute("role"); });
  const style = document.createElementNS(NS, "style");
  style.textContent = `text{font:12px system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;fill:#1c1b19}
.axis{stroke:#e4e1d9;fill:none}.zero{stroke:#6d6a63;stroke-dasharray:3 4;opacity:.6}.axis-label{fill:#6d6a63}
.row-pt{fill:#4338ca}.col-pt{fill:#e2553b}.lbl.col{font-weight:600}
.lbl{paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}`;
  const bg = document.createElementNS(NS, "rect");
  bg.setAttribute("width", W);
  bg.setAttribute("height", H);
  bg.setAttribute("fill", "#fff");
  svg.prepend(style, bg);
  return new XMLSerializer().serializeToString(svg);
}

const exportSvg = () => download(new Blob([mapSvg()], { type: "image/svg+xml" }), "facto-rs-map.svg");

async function exportPng() {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(mapSvg())}`;
  await img.decode();
  const scale = 3; // sharp enough for print
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  canvas.toBlob((blob) => download(blob, "facto-rs-map.png"), "image/png");
}

// Plain CSV (comma, dot decimals, full precision) so R, Python and spreadsheets all read it.
const csvCell = (s) => (/[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
const csvBlob = (lines) => new Blob([`${lines.join("\n")}\n`], { type: "text/csv" });

function exportResults() {
  const dims = Array.from({ length: state.res.ncp }, (_, d) => d);
  const fields = ["coord", "contrib", "cos2"];
  const lines = [["type", "name", ...fields.flatMap((f) => dims.map((d) => `${f}_${d + 1}`))].join(",")];
  for (const [side, names] of [["row", state.rows], ["col", state.cols]]) {
    names.forEach((name, i) => lines.push([side === "row" ? "row" : "column", csvCell(name),
      ...fields.flatMap((f) => dims.map((d) => get(side, f, i, d)))].join(",")));
  }
  download(csvBlob(lines), "facto-rs-results.csv");
}

function exportEig() {
  let cumulative = 0;
  // Array.from: eig is a Float64Array, whose .map() would turn each line into NaN.
  const lines = ["dimension,eigenvalue,percent,cumulative_percent", ...Array.from(state.res.eig, (v, d) => {
    cumulative += pct(d);
    return [d + 1, v, pct(d), cumulative].join(",");
  })];
  download(csvBlob(lines), "facto-rs-eigenvalues.csv");
}

// --- Wiring ------------------------------------------------------------------

await init();
$("csv").value = EXAMPLE;
$("run").addEventListener("click", run);
$("example").addEventListener("click", () => { $("csv").value = EXAMPLE; run(); });
$("csv").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run(); });
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (file) { $("csv").value = await file.text(); run(); }
});
$("dimx").addEventListener("change", onDims);
$("dimy").addEventListener("change", onDims);
$("show-rows").addEventListener("change", drawMap);
$("show-cols").addEventListener("change", drawMap);
$("tab-rows").addEventListener("click", () => { state.tab = "row"; renderTable(); });
$("tab-cols").addEventListener("click", () => { state.tab = "col"; renderTable(); });
// Exports need a successful analysis; with an error on screen there is nothing to export.
const ifResults = (fn) => () => { if (state && !$("error").textContent) fn(); };
$("export-svg").addEventListener("click", ifResults(exportSvg));
$("export-png").addEventListener("click", ifResults(exportPng));
$("export-results").addEventListener("click", ifResults(exportResults));
$("export-eig").addEventListener("click", ifResults(exportEig));
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
setLang(lang); // translates the page and runs the example
