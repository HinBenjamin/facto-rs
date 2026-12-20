// Reading a CSV into typed variables, and the small statistics the studio needs.
// No DOM here, so it can be tested with `node --test web/data.test.mjs`.

/** An error whose message is a key of the app's translations. */
export class DataError extends Error {
  constructor(key, ...args) {
    super(key);
    this.key = key;
    this.args = args;
  }
}

const isMissing = (s) => s === "" || s === "NA";

/** Splits CSV text into trimmed cells; quoted cells may hold the delimiter, quotes and line breaks. */
export function parseCsv(text) {
  const firstLine = text.trimStart().split(/\r?\n/, 1)[0];
  const delim = ["\t", ";", ","].find((d) => firstLine.includes(d));
  if (!delim) throw new DataError("errDelim");
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell.trim() === "") { quoted = true; cell = ""; }
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  row.push(cell); rows.push(row);
  const lines = rows.map((r) => r.map((s) => s.trim())).filter((r) => r.some((s) => s !== ""));
  if (lines.length < 3) throw new DataError("errShort");
  const header = lines[0];
  lines.forEach((r, k) => { if (r.length !== header.length) throw new DataError("errLength", k + 1, r.length, header.length); });
  return { header, rows: lines.slice(1), delim };
}

/**
 * Turns parsed cells into variables. A column is numeric when every non-missing cell is a
 * number (decimal comma allowed with `;`). A first column of unique, non-numeric labels
 * names the rows instead of being a variable.
 */
export function toVariables({ header, rows, delim }) {
  const toNum = (s) => Number(delim === ";" ? s.replace(",", ".") : s);
  let vars = header.map((name, j) => {
    const cells = rows.map((r) => r[j]);
    const present = cells.filter((s) => !isMissing(s));
    const numeric = present.length > 0 && present.every((s) => Number.isFinite(toNum(s)));
    return {
      name: name || `V${j + 1}`,
      type: numeric ? "num" : "qual",
      values: cells.map((s) => (isMissing(s) ? null : numeric ? toNum(s) : s)),
    };
  });
  let names = rows.map((_, i) => String(i + 1));
  const first = vars[0];
  if (first.type === "qual" && !first.values.includes(null) && new Set(first.values).size === rows.length) {
    names = first.values;
    vars = vars.slice(1);
  }
  return { names, vars };
}

/** Count, missing values and either mean / sd / quartiles or the levels by frequency. */
export function summarize(v) {
  const present = v.values.filter((x) => x !== null);
  const out = { n: present.length, missing: v.values.length - present.length };
  if (v.type === "qual") {
    const counts = new Map();
    for (const x of present) counts.set(x, (counts.get(x) ?? 0) + 1);
    return { ...out, levels: [...counts].sort((a, b) => b[1] - a[1]) };
  }
  const sorted = [...present].sort((a, b) => a - b);
  const mean = present.reduce((a, b) => a + b, 0) / present.length;
  // Sample standard deviation (n - 1), like R's sd().
  const sd = Math.sqrt(present.reduce((a, x) => a + (x - mean) ** 2, 0) / (present.length - 1));
  const mid = sorted.length / 2;
  const median = sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { ...out, mean, sd, min: sorted[0], median, max: sorted.at(-1) };
}

/** Indices of the rows where none of the given variables is missing. */
export const completeRows = (vars) =>
  vars[0].values.map((_, i) => i).filter((i) => vars.every((v) => v.values[i] !== null));

const byLabel = (a, b) => a.localeCompare(b, undefined, { numeric: true });

/** Contingency table of two qualitative variables, levels sorted as R's table() does. */
export function crosstab(a, b) {
  const rows = completeRows([a, b]);
  const ra = [...new Set(rows.map((i) => a.values[i]))].sort(byLabel);
  const cb = [...new Set(rows.map((i) => b.values[i]))].sort(byLabel);
  const values = new Array(ra.length * cb.length).fill(0);
  for (const i of rows) values[ra.indexOf(a.values[i]) * cb.length + cb.indexOf(b.values[i])]++;
  return { rows: ra, cols: cb, values, used: rows.length };
}
