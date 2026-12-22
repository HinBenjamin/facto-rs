# facto-rs

[![ci](https://github.com/HinBenjamin/facto-rs/actions/workflows/ci.yml/badge.svg)](https://github.com/HinBenjamin/facto-rs/actions/workflows/ci.yml)

Factor analysis for Rust, Python, R and the browser: principal component analysis
(PCA), correspondence analysis (CA), multiple correspondence analysis (MCA) and
multiple factor analysis (MFA), from a single Rust core.

## Studio

**[hinbenjamin.github.io/facto-rs/studio.html](https://hinbenjamin.github.io/facto-rs/studio.html)** runs the library in your browser, compiled to WebAssembly (140 KB to download).
Import a CSV file, choose the role of each variable, and read the factor maps,
the correlation circle, the contributions and the cos². Plots export to SVG and
PNG, results to CSV. The interface is in English and French, and your data never
leaves the page.

![facto-rs studio](https://raw.githubusercontent.com/HinBenjamin/facto-rs/main/web/screenshot.jpg)

To run it locally (source in `web/`):

```bash
./web/build.sh                          # needs the wasm32 target and wasm-bindgen-cli
python3 -m http.server -d web 8000      # then open http://localhost:8000
```

## Performance

Correspondence analysis of random contingency tables, called from Python, best
of several runs:

| Table | facto-rs | [prince](https://github.com/MaxHalford/prince) 0.24 |
|---|---:|---:|
| 50 × 10 | **0.01 ms** | 2.9 ms |
| 500 × 50 | **0.46 ms** | 4.3 ms |
| 5 000 × 200 | **24 ms** | 45 ms |
| 20 000 × 500 | **0.3 s** | 0.4 s |

Measured on an Apple M1 (8 cores), macOS. facto-rs computes coordinates,
contributions and cos²; prince is timed on `fit`, coordinates and cos². On small
tables most of prince's time is pandas overhead; on very large ones both spend
their time in the same matrix products and the gap narrows. Reproduce with
`python benches/bench.py`.

Time depends mostly on the smaller side of the table: 1 000 000 × 20 takes about 0.5 s,
3 000 × 3 000 about 4 s.

## Methods

| Method | Status |
|---|---|
| CA — correspondence analysis | ✅ |
| PCA — principal component analysis, standardised or not | ✅ |
| Supplementary elements: rows and columns (CA), numeric and qualitative variables (PCA, MCA, MFA) | ✅ |
| MCA — multiple correspondence analysis, with test values and η² | ✅ |
| MFA — multiple factor analysis of numeric and qualitative groups, with partial points and axes, RV and Lg coefficients | ✅ |

**[What the package does](https://github.com/HinBenjamin/facto-rs/blob/main/REFERENCE.md)**: every argument and every result.
**[How each method is computed](https://github.com/HinBenjamin/facto-rs/blob/main/METHODS.md)**: every formula, step by step, from the data to each result.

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

# Tables with the same rows; types: "s" standardised, "c" centred, "n" qualitative.
res = facto_rs.mfa([smell, taste, origin], types=["s", "s", "n"], ncp=5)
res["group_coord"]   # also group_contrib, group_cos2, ind_partial (one array per group), ind_coord, …
res["variables"]     # (group, column) of each row of var_coord, var_cor, var_contrib, var_cos2
res["categories"]    # (group, column, level) of each row of cat_coord, cat_contrib, cat_cos2, cat_v_test
res["group_rv"]      # RV between the groups, the last row and column being the whole analysis; also group_lg
res["axis_cor"]      # partial axes, listed in partial_axes; also axis_contrib, ind_within, inertia_ratio

# Supplementary elements are placed on the axes without shaping them.
res = facto_rs.pca(data, quanti_sup=other_numbers, quali_sup=df[["Competition"]].values)
res["quanti_sup_cor"]   # also quanti_sup_coord, _cos2; quali_sup_categories, _coord, _cos2, _v_test, _eta2
res = facto_rs.ca(table, row_sup=more_rows, col_sup=more_columns)   # adds row_sup_coord, col_sup_cos2, …
```

## R

The package compiles the Rust library, so it needs [Rust](https://rustup.rs)
(on Windows, also Rtools and `rustup target add x86_64-pc-windows-gnu`):

```r
install.packages(c("remotes", "pkgbuild"))
remotes::install_github("HinBenjamin/facto-rs", subdir = "r")
```

```r
library(factorust)

res <- pca(iris[, 1:4], quali_sup = iris["Species"])
res$var_cor            # rows and columns are named
res$quali_sup$coord

res <- mfa(list(sepal = iris[, 1:2], petal = iris[, 3:4], species = iris["Species"]))
res$group_rv
```

`ca()`, `pca()`, `mca()` and `mfa()` return the same results as in Python; see `?mfa`.

## Rust

```bash
cargo add facto-rs nalgebra
```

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
println!("{} {} {}", res.group_coord, res.ind_partial[0], res.group_rv);

// Supplementary elements: facto_rs::ca_with, pca_with, mca_with and mfa_with.
let sup = facto_rs::Supplementary { quanti: Some(&other_numbers), quali: None };
let res = facto_rs::pca_with(&table, true, 5, sup)?;
println!("{}", res.quanti_sup.unwrap().cor);
```

## Validation

The test suite compares the results with reference values, to a tolerance of 1e-8:

| Method | Dataset | Checked |
|---|---|---|
| PCA | `decathlon`: standardised, centred, fewer rows than columns | eigenvalues, coordinates, correlations, contributions, cos² |
| CA | `children` | eigenvalues, coordinates, contributions, cos² |
| MCA | `poison` | the same, with test values and η² |
| MFA | `wine`, `poison`: numeric groups, then numeric and qualitative ones | eigenvalues, individuals, partial points, within inertias, groups, RV and Lg, partial axes, variables, categories |

Supplementary elements are checked for all four methods. The R package has its
own tests against the same reference.

Conventions: individuals have equal weights, standard deviations divide by n,
and the sign of a dimension is arbitrary, as in any SVD-based method.

The datasets and the reference values come from the R package
[FactoMineR](http://factominer.free.fr/) 2.18; `tests/data/make_reference.R`
regenerates them.

## Develop

```bash
cargo test                       # Rust tests
pip install maturin pytest
maturin develop && pytest        # Python tests
cd r && Rscript bootstrap.R && Rscript -e 'devtools::test()'   # R tests
```

MIT — Benjamin HIN.
