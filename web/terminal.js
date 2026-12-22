// The home page's terminal: reads a command and runs the analysis on an example dataset.
// No DOM here, so it can be tested with `node --test web/terminal.test.mjs`.
import { completeRows, DataError, parseCsv, toVariables } from "./data.js";
import { EXAMPLES } from "./examples.js";

/** Method -> name of its example dataset. */
export const DATASETS = Object.fromEntries(Object.entries(EXAMPLES).map(([name, { method }]) => [method, name]));

/** "pca decathlon" -> { name: "pca" }; the dataset may be left out. Throws a DataError otherwise. */
export function parseCommand(line) {
  const [name, dataset, ...rest] = line.trim().toLowerCase().split(/\s+/);
  if (name === "help" || name === "clear") return { name };
  if (!Object.hasOwn(DATASETS, name)) throw new DataError("errCommand", name);
  if (rest.length || (dataset && dataset !== DATASETS[name])) throw new DataError("errDataset", name, DATASETS[name]);
  return { name };
}

const byLabel = (a, b) => a.localeCompare(b, undefined, { numeric: true });

/** Row-major values of `columns` on `rows`. */
const flat = (columns, rows) => rows.flatMap((i) => columns.map((values) => values[i]));

/**
 * Runs `method` on its example with `lib`, the WebAssembly module. Supplementary elements are
 * left out: they do not change the axes. Returns the percentage of inertia of every dimension
 * and the points of the first plane; `weight` is a point's contribution to that plane, in %.
 */
export function analyse(method, lib) {
  const preset = EXAMPLES[DATASETS[method]];
  const { names, vars } = toVariables(parseCsv(preset.csv));
  const active = preset.groups?.flatMap((g) => g.vars) ?? preset.active
    ?? vars.map((v) => v.name).filter((name) => !preset.sup.includes(name));
  const used = active.map((name) => vars.find((v) => v.name === name));
  const rows = completeRows(used).filter((i) => !preset.supRows?.includes(names[i]));
  const levels = used.map((v) => (v.type === "qual" ? [...new Set(rows.map((i) => v.values[i]))].sort(byLabel) : null));
  const table = flat(used.map((v, j) => (levels[j] ? v.values.map((x) => levels[j].indexOf(x)) : v.values)), rows);
  const [n, p] = [rows.length, used.length];

  const start = performance.now();
  const r = {
    pca: () => lib.pca(table, n, p, true, 1000, [], 0, [], 0),
    ca: () => lib.ca(table, n, p, 1000, [], 0, [], 0),
    mca: () => lib.mca(table, n, p, 1000, [], 0, [], 0),
    mfa: () => lib.mfa(table, n, preset.groups.map((g) => g.vars.length), preset.groups.map(() => 0), true, 1000, [], 0, [], 0),
  }[method]();
  const ms = performance.now() - start;

  const { eig, ncp } = r;
  const total = eig.reduce((a, b) => a + b, 0);
  const points = (kind, labels, coord, contrib) => labels.map((name, i) => ({
    kind, name, x: coord[i * ncp], y: coord[i * ncp + 1],
    weight: (eig[0] * contrib[i * ncp] + eig[1] * contrib[i * ncp + 1]) / (eig[0] + eig[1]),
  }));
  const rowNames = rows.map((i) => names[i]);
  const cloud = method === "ca"
    ? [...points("a", rowNames, r.rowCoord, r.rowContrib), ...points("b", active, r.colCoord, r.colContrib)]
    : points("a", rowNames, r.indCoord, r.indContrib);
  if (method === "mca") {
    const codes = r.categories; // [variable, code, …]
    const categories = Array.from({ length: codes.length / 2 }, (_, k) => levels[codes[2 * k]][codes[2 * k + 1]]);
    cloud.push(...points("b", categories, r.varCoord, r.varContrib));
  }
  r.free();
  return { method, dataset: DATASETS[method], n, p, groups: preset.groups?.length, ms, pct: Array.from(eig, (v) => (100 * v) / total), points: cloud };
}
