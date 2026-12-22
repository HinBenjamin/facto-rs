import init, * as lib from "./pkg/facto_rs.js";
import { analyse, DATASETS, parseCommand } from "./terminal.js";

// English page text lives in index.html; only what the script writes is listed here.
const STRINGS = {
  en: {
    individuals: (n, p) => `${n} individuals, ${p} active variables`,
    table: (n, p) => `Table of counts, ${n} rows by ${p} columns`,
    groups: (n, p, g) => `${n} individuals, ${p} active variables in ${g} groups`,
    variance: "Variance explained", dims: (n) => `${n} dimensions in all`,
    ms: (v) => `Computed in ${v} ms`, map: "Map of the first two dimensions",
    a_ca: "rows", b_ca: "columns", a: "individuals", b: "categories",
    help: "Commands:", clear: "empty the screen",
    help_pca: "principal component analysis", help_ca: "correspondence analysis", help_mca: "multiple correspondence analysis", help_mfa: "multiple factor analysis",
    errCommand: (name) => `Unknown command: ${name}. Type help to see the commands.`,
    errDataset: (method, dataset) => `This terminal runs ${method} on one example. Type: ${method} ${dataset}. For your own data, open the studio.`,
    errLoad: "The WebAssembly module did not load. Reload the page to try again.",
  },
  fr: {
    nav: "Navigation principale", navMethods: "Méthodes", navInstall: "Installer",
    title: "Analyse factorielle pour Rust, Python, R et le navigateur",
    lead: "ACP, AFC, ACM et AFM avec un seul cœur en Rust. Le terminal ci-dessous exécute la bibliothèque elle-même, compilée en WebAssembly, sur des données d'exemple.",
    openStudio: "Analyser vos données dans le studio", installLib: "Installer la bibliothèque",
    terminal: "Terminal", windowTitle: "facto-rs en WebAssembly", output: "Sortie du terminal", commandLabel: "Commande", placeholder: "tapez une commande, ou help",
    methodsTitle: "Quatre méthodes, une par type de tableau",
    pca: "ACP", ca: "AFC", mca: "ACM", mfa: "AFM",
    pcaName: "Analyse en composantes principales", caName: "Analyse factorielle des correspondances", mcaName: "Analyse des correspondances multiples", mfaName: "Analyse factorielle multiple",
    pcaText: "Pour des mesures numériques : quels individus se ressemblent, et quelles variables évoluent ensemble.",
    caText: "Pour un tableau d'effectifs : quelles lignes et quelles colonnes s'associent plus qu'attendu.",
    mcaText: "Pour des variables qualitatives, comme un questionnaire : quelles réponses sont données par les mêmes personnes.",
    mfaText: "Pour des variables réparties en groupes : ce que les groupes ont en commun, avec un poids équilibré pour chacun.",
    pcaRun: "Lancer sur 41 résultats de décathlon", caRun: "Lancer sur des réponses d'enquête", mcaRun: "Lancer sur une intoxication alimentaire", mfaRun: "Lancer sur 21 vins de Loire",
    installTitle: "Installer la bibliothèque",
    rigorTitle: "Des résultats que vous pouvez recalculer",
    formulasTitle: "Chaque formule est écrite", formulasText: "Des données à chaque résultat, étape par étape.", formulasLink: "Lire comment chaque méthode est calculée",
    testsTitle: "Vérifié sur des valeurs de référence", testsText: "Les quatre méthodes sont testées avec une tolérance de 1e-8.", testsLink: "Voir ce qui est vérifié",
    privacyTitle: "Vos données restent chez vous", privacyText: "Le studio calcule dans votre navigateur. Votre fichier n'est jamais envoyé.", privacyLink: "Ouvrir le studio",
    footer: "Licence MIT. Benjamin HIN.",
    individuals: (n, p) => `${n} individus, ${p} variables actives`,
    table: (n, p) => `Tableau d'effectifs, ${n} lignes sur ${p} colonnes`,
    groups: (n, p, g) => `${n} individus, ${p} variables actives en ${g} groupes`,
    variance: "Variance expliquée", dims: (n) => `${n} dimensions au total`,
    ms: (v) => `Calculé en ${v} ms`, map: "Carte des deux premières dimensions",
    a_ca: "lignes", b_ca: "colonnes", a: "individus", b: "modalités",
    help: "Commandes :", clear: "vider l'écran",
    help_pca: "analyse en composantes principales", help_ca: "analyse factorielle des correspondances", help_mca: "analyse des correspondances multiples", help_mfa: "analyse factorielle multiple",
    errCommand: (name) => `Commande inconnue : ${name}. Tapez help pour voir les commandes.`,
    errDataset: (method, dataset) => `Ce terminal lance ${method} sur un seul exemple. Tapez : ${method} ${dataset}. Pour vos propres données, ouvrez le studio.`,
    errLoad: "Le module WebAssembly ne s'est pas chargé. Rechargez la page pour réessayer.",
  },
};

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
let lang = localStorage.getItem("facto-rs-lang") || (navigator.language.startsWith("fr") ? "fr" : "en"); // shared with the studio
const t = (key, ...args) => {
  const s = STRINGS[lang][key];
  return typeof s === "function" ? s(...args) : s;
};
const num = (v, digits) => v.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });

function el(tag, attrs = {}, parent, text) {
  const node = tag in SVG_TAGS ? document.createElementNS(NS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}
const SVG_TAGS = { svg: 1, path: 1, rect: 1, text: 1, g: 1, title: 1 };

// --- Pixel art -----------------------------------------------------------------------

// One character per pixel: g green, v violet, w grey.
const SPRITES = {
  // A cloud of points stretched along its first axis.
  pca: ["............", ".........ww.", "......g.www.", ".......ww...", "....g.ww.g..", ".g...ww.....", "....ww..g...", "..gww.......", "..ww..g.....", ".ww.g.......", ".w..........", "............"],
  // A table of counts: the shade of a cell is its count.
  ca: ["............", "....vv.vv.vv", "....vv.vv.vv", "............", "gg..ww.....w", "gg..ww....w.", "............", "gg.....ww...", "gg.....ww...", "............", "gg...w....ww", "gg..w.....ww"],
  // A questionnaire with one answer ticked per line.
  mca: ["............", ".vv.ww.ww.ww", ".vv.ww.ww.ww", "............", ".ww.ww.vv.ww", ".ww.ww.vv.ww", "............", ".ww.vv.ww.ww", ".ww.vv.ww.ww", "............", ".ww.ww.ww.gg", ".ww.ww.ww.gg"],
  // Groups that meet in one common point.
  mfa: ["vv........vv", "vv........vv", "..w......w..", "...w....w...", "....w..w....", ".....gg.....", ".....gg.....", "....w..w....", "...w....w...", "..w......w..", "vv........vv", "vv........vv"],
};
const INK = { g: "var(--accent)", v: "var(--second)", w: "#4a4a52" };

for (const svg of document.querySelectorAll("[data-sprite]")) {
  svg.setAttribute("viewBox", "0 0 12 12");
  SPRITES[svg.dataset.sprite].forEach((line, y) => [...line].forEach((c, x) => {
    if (INK[c]) el("rect", { x, y, width: 1, height: 1, fill: INK[c] }, svg);
  }));
}

const PX = 4; // the map is drawn on a grid of 4-unit pixels
const snap = (v) => Math.round(v / PX) * PX;
// Points of the first set are squares, those of the second are crosses: colour is not the only cue.
const SHAPES = { a: "M-4-4h8v8h-8z", b: "M-6-2h4v-4h4v4h4v4h-4v4h-4v-4h-4z" };

function drawMap(res, parent) {
  const W = Math.max(280, Math.min(560, parent.clientWidth)), H = snap(W * 0.68); // drawn at its final size, so names stay readable on a phone
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "map", role: "img", "aria-label": t("map") }, parent);
  // Both axes use the same scale, as in the studio.
  const range = (key) => [Math.min(0, ...res.points.map((p) => p[key])), Math.max(0, ...res.points.map((p) => p[key]))];
  const [x0, x1] = range("x"), [y0, y1] = range("y");
  const k = Math.min((W - 120) / (x1 - x0), (H - 76) / (y1 - y0));
  const X = (v) => snap(W / 2 + (v - (x0 + x1) / 2) * k), Y = (v) => snap(H / 2 - (v - (y0 + y1) / 2) * k);
  for (let x = 0; x < W; x += 12) el("rect", { x, y: Y(0) - 2, width: PX, height: PX, class: "axis" }, svg);
  for (let y = 0; y < H; y += 12) el("rect", { x: X(0) - 2, y, width: PX, height: PX, class: "axis" }, svg);
  el("text", { x: W - 10, y: H - 10, "text-anchor": "end", class: "dim" }, svg, `Dim 1 (${num(res.pct[0], 1)} %)`);
  el("text", { x: 10, y: 20, class: "dim" }, svg, `Dim 2 (${num(res.pct[1], 1)} %)`);

  const marks = res.points.map((p) => ({ ...p, cx: X(p.x), cy: Y(p.y) }));
  marks.forEach((p, i) => {
    const g = el("g", { transform: `translate(${p.cx} ${p.cy})` }, svg);
    const shape = el("path", { d: SHAPES[p.kind], class: `pt ${p.kind}`, style: `--k:${i}` }, g);
    el("title", {}, shape, p.name);
  });
  // Names go to the points that contribute most to this plane, where there is room.
  const boxes = marks.map((p) => [p.cx - 6, p.cy - 6, p.cx + 6, p.cy + 6]);
  boxes.push([W - 140, H - 28, W, H], [0, 0, 140, 28]);
  let left = 9;
  for (const p of [...marks].sort((a, b) => b.weight - a.weight)) {
    const width = p.name.length * 7.3, right = p.cx + 10 + width < W - 4;
    const x = right ? p.cx + 10 : p.cx - 10 - width;
    const box = [x, p.cy - 8, x + width, p.cy + 8];
    if (box[1] < 0 || box[3] > H || x < 4 || boxes.some((b) => box[0] < b[2] && b[0] < box[2] && box[1] < b[3] && b[1] < box[3])) continue;
    boxes.push(box);
    el("text", { x, y: p.cy + 4 }, svg, p.name);
    if (--left === 0) break;
  }
}

// --- Terminal ------------------------------------------------------------------------

let entries = []; // { line, res } or { line, error: [key, ...args] }, kept so a language switch can write them again

function print({ line, res, error }) {
  const entry = el("div", { class: "entry" }, $("screen"));
  el("div", { class: "cmd" }, entry, line);
  if (error) return el("p", {}, entry, t(...error));
  if (!res) {
    el("p", {}, entry, t("help"));
    const table = el("table", { class: "dims" }, entry);
    for (const [cmd, text] of [...Object.entries(DATASETS).map(([m, d]) => [`${m} ${d}`, t(`help_${m}`)]), ["clear", t("clear")]]) {
      const tr = el("tr", {}, table);
      el("th", { scope: "row" }, tr, cmd);
      el("td", { class: "soft" }, tr, text).style.textAlign = "left";
    }
    return entry;
  }
  const box = el("div", { class: "result" }, entry), text = el("div", {}, box), figure = el("div", {}, box);
  el("p", {}, text, t(res.groups ? "groups" : res.method === "ca" ? "table" : "individuals", res.n, res.p, res.groups));
  const table = el("table", { class: "dims" }, text);
  el("caption", { class: "sr-only" }, table, t("variance"));
  res.pct.slice(0, 5).forEach((pct, d) => {
    const tr = el("tr", { class: d < 2 ? "on" : "" }, table);
    el("th", { scope: "row" }, tr, `Dim ${d + 1}`);
    el("span", { class: "meter", style: `width:${(100 * pct) / res.pct[0]}%` }, el("td", {}, tr));
    el("td", {}, tr, `${num(pct, 1)} %`);
  });
  el("p", { class: "soft" }, text, t("dims", res.pct.length));
  el("p", { class: "soft" }, text, t("ms", res.ms < 0.1 ? `< ${num(0.1, 1)}` : num(res.ms, 1)));
  drawMap(res, figure);
  const key = el("div", { class: "key" }, figure);
  for (const kind of new Set(res.points.map((p) => p.kind))) {
    const item = el("span", {}, key);
    el("path", { d: SHAPES[kind], class: kind }, el("svg", { viewBox: "-6 -6 12 12", "aria-hidden": "true" }, item));
    item.append(t(res.method === "ca" ? `${kind}_ca` : kind));
  }
  return entry;
}

function run(line) {
  if (!line.trim()) return;
  const entry = { line };
  try {
    const { name } = parseCommand(line);
    if (name === "clear") {
      entries = [];
      $("screen").replaceChildren();
      return;
    }
    if (name !== "help") entry.res = analyse(name, lib);
  } catch (e) {
    if (!e.key) throw e;
    entry.error = [e.key, ...e.args];
  }
  entries.push(entry);
  $("screen").scrollTop = print(entry).offsetTop - 18;
}

// --- Language and wiring -------------------------------------------------------------

const TRANSLATED = [["data-i18n", "textContent"], ["data-i18n-label", "ariaLabel"], ["data-i18n-placeholder", "placeholder"]]
  .flatMap(([attr, prop]) => [...document.querySelectorAll(`[${attr}]`)].map((node) => ({ node, prop, key: node.getAttribute(attr), en: node[prop] })));

function setLang(next) {
  lang = next;
  localStorage.setItem("facto-rs-lang", lang);
  document.documentElement.lang = lang;
  for (const { node, prop, key, en } of TRANSLATED) node[prop] = lang === "en" ? en : STRINGS[lang][key];
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $("screen").replaceChildren();
  entries.forEach(print);
}

document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
setLang(lang);

try {
  await init();
  const history = [];
  let at = 0;
  $("prompt").addEventListener("submit", (e) => {
    e.preventDefault();
    const line = $("command").value;
    $("command").value = "";
    if (line.trim()) at = history.push(line);
    run(line);
  });
  $("command").addEventListener("keydown", (e) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    at = Math.max(0, Math.min(history.length, at + step));
    $("command").value = history[at] ?? "";
  });
  document.querySelectorAll("[data-run]").forEach((b) => b.addEventListener("click", () => {
    run(b.dataset.run);
    $("terminal").scrollIntoView({ block: "nearest" });
  }));
  run("pca decathlon");
} catch (e) {
  console.error(e);
  $("screen").replaceChildren(t("errLoad"));
}
