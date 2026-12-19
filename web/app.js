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

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const W = 760, H = 560, PAD = { l: 24, r: 24, t: 24, b: 44 };
let state = null;

function el(tag, attrs, parent, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text; // textContent: labels from a CSV are never parsed as markup
  parent.appendChild(e);
  return e;
}

function parse(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 3) throw new Error("Paste a header line and at least two rows.");
  const delim = ["\t", ";", ","].find((d) => lines[0].includes(d));
  if (!delim) throw new Error("Separate the values with commas, semicolons or tabs.");
  // shortcut: quoted fields are not supported; fine for tables of counts, use a CSV parser if labels need commas.
  const split = (line) => line.split(delim).map((s) => s.trim());
  const header = split(lines[0]);
  const rows = [], values = [];
  lines.slice(1).forEach((line, k) => {
    const cells = split(line);
    if (cells.length !== header.length) {
      throw new Error(`Line ${k + 2} has ${cells.length} values, the header has ${header.length}.`);
    }
    rows.push(cells[0]);
    for (const cell of cells.slice(1)) {
      const v = Number(delim === ";" ? cell.replace(",", ".") : cell);
      if (cell === "" || !Number.isFinite(v)) throw new Error(`Line ${k + 2}: “${cell}” is not a number.`);
      values.push(v);
    }
  });
  return { rows, cols: header.slice(1), values };
}

function run() {
  $("error").textContent = "";
  let t;
  try {
    t = parse($("csv").value);
    const start = performance.now();
    const r = ca(new Float64Array(t.values), t.rows.length, t.cols.length, 1000);
    const ms = performance.now() - start;
    const res = {
      ncp: r.ncp, eig: r.eig,
      row: { coord: r.rowCoord, contrib: r.rowContrib, cos2: r.rowCos2 },
      col: { coord: r.colCoord, contrib: r.colContrib, cos2: r.colCos2 },
    };
    r.free();
    state = {
      ...t, res, total: t.values.reduce((a, b) => a + b, 0),
      x: 0, y: res.ncp > 1 ? 1 : -1, tab: state?.tab ?? "row",
    };
    $("timing").textContent = ms < 0.1 ? "< 0.1 ms" : `${ms.toFixed(ms < 10 ? 2 : 0)} ms`;
    renderAll();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // The Rust core counts from 0; show the label instead.
    $("error").textContent = msg.replace(/^(row|column) (\d+) is empty$/, (_, kind, i) =>
      `${kind === "row" ? "Row" : "Column"} “${(kind === "row" ? t.rows : t.cols)[i]}” is empty: remove it.`);
  }
}

const pct = (d) => (100 * state.res.eig[d]) / state.res.eig.reduce((a, b) => a + b, 0);
const dimName = (d) => `Dim ${d + 1} · ${pct(d).toFixed(1)}%`;
const get = (side, field, i, d) => (d < 0 ? 0 : state.res[side][field][i * state.res.ncp + d]);

function renderAll() {
  const { res, rows, cols, total } = state;
  for (const [id, current] of [["dimx", state.x], ["dimy", state.y]]) {
    const select = $(id);
    select.replaceChildren(...Array.from({ length: res.ncp }, (_, d) => new Option(dimName(d), d, false, d === current)));
    select.disabled = res.ncp < 2 && id === "dimy";
  }
  const inertia = res.eig.reduce((a, b) => a + b, 0);
  $("inertia").textContent = inertia.toFixed(4);
  $("chi2").textContent = `${(inertia * total).toFixed(1)} (${(rows.length - 1) * (cols.length - 1)})`;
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
    item.innerHTML = `<span>Dim ${d + 1}</span><span class="bar"><i style="width:${(pct(d) / pct(0)) * 100}%"></i></span><span class="pct">${pct(d).toFixed(1)}%</span>`;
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
    const g = el("g", { tabindex: 0, role: "button", "aria-label": `${p.name}: ${p.x.toFixed(3)}, ${p.y.toFixed(3)}` }, svg);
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
    `<b>${escapeHtml(p.name)}</b> <span style="opacity:.7">${p.side === "row" ? "row" : "column"}</span>`,
    `Dim ${state.x + 1}: ${p.x.toFixed(3)} · contrib ${get(p.side, "contrib", p.i, state.x).toFixed(1)}%`,
  ];
  if (state.y >= 0) lines.push(`Dim ${state.y + 1}: ${p.y.toFixed(3)} · contrib ${get(p.side, "contrib", p.i, state.y).toFixed(1)}%`);
  lines.push(`cos² on this plane: ${p.q.toFixed(2)}`);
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

  const head = `<tr><th>${side === "row" ? "Row" : "Column"}</th>${dims.map((d) => `<th>Coord ${d + 1}</th>`).join("")}${dims
    .map((d) => `<th>Contrib ${d + 1}</th>`).join("")}<th>cos² (plane)</th></tr>`;
  const body = order.map((i) => {
    const q = dims.reduce((a, d) => a + get(side, "cos2", i, d), 0);
    return `<tr><td>${escapeHtml(names[i])}</td>${dims.map((d) => `<td>${get(side, "coord", i, d).toFixed(3)}</td>`).join("")}${dims
      .map((d, k) => `<td>${bar(get(side, "contrib", i, d), maxContrib[k], `${get(side, "contrib", i, d).toFixed(1)}%`)}</td>`)
      .join("")}<td>${bar(q, 1, q.toFixed(2))}</td></tr>`;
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
run();
