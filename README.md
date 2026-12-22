# facto-rs

[![ci](https://github.com/HinBenjamin/facto-rs/actions/workflows/ci.yml/badge.svg)](https://github.com/HinBenjamin/facto-rs/actions/workflows/ci.yml)

Factor analysis in Rust, checked number by number against R's
[FactoMineR](http://factominer.free.fr/), and usable from Python.

There was no correspondence analysis, MCA or MFA in the Rust ecosystem. One
Rust core can serve Python, R and WebAssembly instead of every language
re-implementing the methods.

## Try it in your browser

**[hinbenjamin.github.io/facto-rs](https://hinbenjamin.github.io/facto-rs/)** is a small statistics studio running facto-rs compiled to WebAssembly (190 KB).
Import a CSV with numeric and qualitative columns, see a summary of every
variable, then run a PCA (individuals map coloured by a group, correlation
circle), a correspondence analysis (of a table of counts, or crossing two
qualitative variables), an MCA of questionnaire answers or an MFA of variables
arranged in groups. Export the plots (SVG, PNG) and the results (CSV). In
English or French. Your data never leaves the page.

![facto-rs studio](https://raw.githubusercontent.com/HinBenjamin/facto-rs/main/web/screenshot.jpg)

To run it locally (source in `web/`):

```bash
./web/build.sh                          # needs the wasm32 target and wasm-bindgen-cli
python3 -m http.server -d web 8000      # then open http://localhost:8000
```

## Fast

Correspondence analysis on random contingency tables, best of several runs,
called from Python (facto-rs, prince) or R (FactoMineR):

| Table | facto-rs | [prince](https://github.com/MaxHalford/prince) 0.24 | FactoMineR 2.18 | vs prince | vs FactoMineR |
|---|---:|---:|---:|---:|---:|
| 50 × 10 | **0.01 ms** | 2.9 ms | < 1 ms | **~200×** | — |
| 500 × 50 | **0.46 ms** | 4.3 ms | 8 ms | **~9×** | **~17×** |
| 5 000 × 200 | **24 ms** | 45 ms | 199 ms | **~2×** | **~8×** |
| 20 000 × 500 | **0.3 s** | 0.4 s | 2.9 s | **~1.3×** | **~9×** |

The gain is largest on the tables CA is usually run on (up to a few hundred
rows), where prince's pandas overhead dominates. On very large tables, both
spend their time in the same matrix products and the gap narrows.

How it was measured: Apple M1 (8 cores), macOS. facto-rs computes everything
FactoMineR's `CA()` returns (coordinates, contributions, cos²); prince is timed
on `fit` + coordinates + cos², so it does less work. FactoMineR is timed with
`system.time`, which cannot measure under 1 ms. Reproduce with
`python benches/bench.py` and `Rscript benches/bench_factominer.R`.

## Methods

| Method | Status |
|---|---|
| CA — correspondence analysis | ✅ |
| PCA — principal component analysis, standardised or not | ✅ |
| Supplementary elements: rows and columns (CA), numeric and qualitative variables (PCA, MCA, MFA) | ✅ |
| MCA — multiple correspondence analysis, with test values and η² | ✅ |
| MFA — multiple factor analysis of numeric and qualitative groups, with partial points | ✅ |

## Python

```bash
pip install facto-rust   # imported as facto_rs
```

```python
import facto_rs

res = facto_rs.ca(table, ncp=5)   # any 2-D array-like of counts (numpy, list, DataFrame.values)
res["eig"]           # eigenvalues of every dimension
res["row_coord"]     # also row_contrib (%), row_cos2, col_coord, col_contrib, col_cos2

res = facto_rs.pca(data, scale=True, ncp=5)   # individuals in rows, variables in columns
res["ind_coord"]     # also ind_contrib, ind_cos2, var_coord, var_cor, var_contrib, var_cos2

res = facto_rs.mca(df.values, ncp=5)   # rows of answers; each value is read with str()
res["categories"]    # (variable index, level) of each row of var_coord, var_contrib, var_cos2, var_v_test
res["eta2"]          # correlation ratio of each variable with each dimension

# Tables with the same rows; types as in FactoMineR: "s" standardised, "c" centred, "n" qualitative.
res = facto_rs.mfa([smell, taste, origin], types=["s", "s", "n"], ncp=5)
res["group_coord"]   # also group_contrib, group_cos2, ind_partial (one array per group), ind_coord, …
res["variables"]     # (group, column) of each row of var_coord, var_cor, var_contrib, var_cos2
res["categories"]    # (group, column, level) of each row of cat_coord, cat_contrib, cat_cos2, cat_v_test

# Supplementary elements are placed on the axes without shaping them, as in FactoMineR.
res = facto_rs.pca(data, quanti_sup=other_numbers, quali_sup=df[["Competition"]].values)
res["quanti_sup_cor"]   # also quanti_sup_coord, _cos2; quali_sup_categories, _coord, _cos2, _v_test, _eta2
res = facto_rs.ca(table, row_sup=more_rows, col_sup=more_columns)   # adds row_sup_coord, col_sup_cos2, …
```

## Rust

```rust
use facto_rs::ca;
use nalgebra::DMatrix;

let table = DMatrix::from_row_slice(3, 3, &[10.0, 20.0, 30.0, 30.0, 25.0, 10.0, 15.0, 40.0, 20.0]);
let res = ca(&table, 5)?;
println!("{}", res.row_coord);

let res = facto_rs::pca(&table, true, 5)?;   // true: standardise the variables
println!("{}", res.var_cor);

let answers = DMatrix::from_row_slice(3, 2, &[0, 1, 1, 1, 0, 0]);   // category codes
let res = facto_rs::mca(&answers, 5)?;
println!("{:?} {}", res.categories, res.var_v_test);

use facto_rs::Group;
let groups = [Group::Quanti { data: table.clone(), scale: true }, Group::Quali(answers)];
let res = facto_rs::mfa(&groups, 5)?;
println!("{} {}", res.group_coord, res.ind_partial[0]);

// Supplementary elements: facto_rs::ca_with, pca_with, mca_with and mfa_with.
let sup = facto_rs::Supplementary { quanti: Some(&other_numbers), quali: None };
let res = facto_rs::pca_with(&table, true, 5, sup)?;
println!("{}", res.quanti_sup.unwrap().cor);
```

## Same results as FactoMineR

The tests compare every output of `CA()` (eigenvalues, coordinates,
contributions, cos²) on FactoMineR's `children` data, and every output of
`PCA()` on its `decathlon` data (standardised, unstandardised, and with fewer
rows than columns), and every output of `MCA()` (with test values and η²) on
its `poison` data, to 1e-8. For `MFA()` (`wine` and `poison` data) they compare
the eigenvalues, individuals, partial points, groups, variables and categories;
the RV and Lg coefficients, partial axes and within inertias are not computed. As with any
SVD-based method, the sign of a dimension is arbitrary and may be flipped
compared to FactoMineR.

Regenerate the reference values with `Rscript tests/data/make_reference.R`.

## Develop

```bash
cargo test                       # Rust tests
pip install maturin pytest
maturin develop && pytest        # Python tests
```

MIT — Benjamin HIN.
