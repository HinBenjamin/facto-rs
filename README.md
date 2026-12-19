# facto-rs

[![ci](https://github.com/HinBenjamin/facto-rs/actions/workflows/ci.yml/badge.svg)](https://github.com/HinBenjamin/facto-rs/actions/workflows/ci.yml)

Factor analysis in Rust, checked number by number against R's
[FactoMineR](http://factominer.free.fr/), and usable from Python.

There was no correspondence analysis, MCA or MFA in the Rust ecosystem. One
Rust core can serve Python, R and WebAssembly instead of every language
re-implementing the methods.

| Method | Status |
|---|---|
| CA — correspondence analysis | ✅ |
| Supplementary rows / columns | planned |
| MCA — multiple correspondence analysis | planned |
| MFA — multiple factor analysis | planned |

## Python

```bash
pip install git+https://github.com/HinBenjamin/facto-rs   # needs a Rust toolchain
```

```python
import facto_rs

res = facto_rs.ca(table, ncp=5)   # any 2-D array-like of counts (numpy, list, DataFrame.values)
res["eig"]           # eigenvalues of every dimension
res["row_coord"]     # also row_contrib (%), row_cos2, col_coord, col_contrib, col_cos2
```

## Rust

```rust
use facto_rs::ca;
use nalgebra::DMatrix;

let table = DMatrix::from_row_slice(2, 3, &[10.0, 20.0, 30.0, 30.0, 20.0, 10.0]);
let res = ca(&table, 5)?;
println!("{}", res.row_coord);
```

## Same results as FactoMineR

The tests compare every output of `CA()` (eigenvalues, coordinates,
contributions, cos²) on FactoMineR's `children` data, to 1e-8. As with any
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
