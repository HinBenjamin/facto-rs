// Needs the WebAssembly module: run ./web/build.sh first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as lib from "./pkg/facto_rs.js";
import { analyse, DATASETS, parseCommand } from "./terminal.js";

lib.initSync({ module: readFileSync(new URL("./pkg/facto_rs_bg.wasm", import.meta.url)) });
const reference = (file) => JSON.parse(readFileSync(new URL(`../tests/data/${file}`, import.meta.url)));

test("commands", () => {
  assert.deepEqual(parseCommand("  PCA  decathlon "), { name: "pca" });
  assert.deepEqual(parseCommand("mfa"), { name: "mfa" });
  assert.throws(() => parseCommand("pca wine"), { key: "errDataset", args: ["pca", "decathlon"] });
  assert.throws(() => parseCommand("constructor"), { key: "errCommand" });
});

test("every analysis gives finite points and percentages that add up to 100", () => {
  for (const method of Object.keys(DATASETS)) {
    const { pct, points, n } = analyse(method, lib);
    assert.ok(Math.abs(pct.reduce((a, b) => a + b, 0) - 100) < 1e-9, method);
    assert.ok(points.length >= n && points.every((p) => p.name && [p.x, p.y, p.weight].every(Number.isFinite)), method);
    for (const kind of new Set(points.map((p) => p.kind))) {
      const sum = points.filter((p) => p.kind === kind).reduce((a, p) => a + p.weight, 0);
      assert.ok(Math.abs(sum - 100) < 1e-9, `${method} ${kind}`);
    }
  }
});

test("the terminal shows the reference results", () => {
  const cases = [
    ["pca", reference("decathlon_pca.json").scaled, "ind_coord"],
    ["ca", reference("children_ca.json"), "row_coord"],
    ["mca", reference("poison_mca.json").full, "ind_coord"],
    ["mfa", reference("mfa.json").wine, "ind_coord"],
  ];
  for (const [method, expected, field] of cases) {
    const { points, n } = analyse(method, lib);
    assert.equal(n, expected[field].length, method);
    // The sign of a dimension is arbitrary.
    expected[field].forEach((row, i) => [points[i].x, points[i].y].forEach((v, d) => {
      assert.ok(Math.abs(Math.abs(v) - Math.abs(row[d])) < 1e-8, `${method}, row ${i}, dimension ${d + 1}`);
    }));
  }
});
