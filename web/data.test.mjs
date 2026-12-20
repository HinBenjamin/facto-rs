import assert from "node:assert/strict";
import test from "node:test";
import { completeRows, crosstab, parseCsv, summarize, toVariables } from "./data.js";

test("quoted cells keep delimiters, quotes and line breaks", () => {
  const { header, rows } = parseCsv('name,score\n"Smith, J.",1\n"say ""hi""\nthere",2\n');
  assert.deepEqual(header, ["name", "score"]);
  assert.deepEqual(rows, [["Smith, J.", "1"], ['say "hi"\nthere', "2"]]);
});

test("types, row names, missing values and decimal commas", () => {
  const { names, vars } = toVariables(parseCsv("id;x;group\na;1,5;u\nb;NA;v\nc;3;\n"));
  assert.deepEqual(names, ["a", "b", "c"]);
  assert.deepEqual(vars.map((v) => [v.name, v.type]), [["x", "num"], ["group", "qual"]]);
  assert.deepEqual(vars[0].values, [1.5, null, 3]);
  assert.deepEqual(completeRows(vars), [0]);
});

test("a first column that repeats is a variable, not row names", () => {
  const { names, vars } = toVariables(parseCsv("g,x\nu,1\nu,2\n"));
  assert.deepEqual(names, ["1", "2"]);
  assert.equal(vars.length, 2);
});

test("summaries match R", () => {
  const s = summarize({ type: "num", values: [2, 4, null, 4, 5, 5, 7, 9] });
  assert.equal(s.missing, 1);
  assert.equal(s.median, 5);
  assert.ok(Math.abs(s.sd - 2.267786838) < 1e-9); // sd(c(2,4,4,5,5,7,9))
  assert.deepEqual(summarize({ type: "qual", values: ["b", "a", "b", null] }).levels, [["b", 2], ["a", 1]]);
});

test("crosstab counts complete pairs", () => {
  const a = { values: ["x", "y", "x", null] }, b = { values: ["2", "1", "2", "1"] };
  assert.deepEqual(crosstab(a, b), { rows: ["x", "y"], cols: ["1", "2"], values: [0, 2, 1, 0], used: 3 });
});
