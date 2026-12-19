//! Factor analysis in Rust, validated against R's FactoMineR.
//!
//! Only correspondence analysis ([`ca`]) for now.

use nalgebra::{DMatrix, DVector, SymmetricEigen};

/// Result of a correspondence analysis, laid out like FactoMineR's `CA()`.
///
/// Coordinates have one column per kept dimension. The sign of a dimension is
/// arbitrary (as in any SVD), so it may be flipped compared to FactoMineR.
#[derive(Debug, Clone)]
pub struct Ca {
    /// Eigenvalues of every non-trivial dimension, largest first.
    pub eig: DVector<f64>,
    pub row_coord: DMatrix<f64>,
    /// Contributions to each dimension, in percent.
    pub row_contrib: DMatrix<f64>,
    /// Quality of representation (squared cosine).
    pub row_cos2: DMatrix<f64>,
    pub col_coord: DMatrix<f64>,
    pub col_contrib: DMatrix<f64>,
    pub col_cos2: DMatrix<f64>,
}

/// Correspondence analysis of a contingency table, keeping `ncp` dimensions.
///
/// The table must be at least 2x2, with finite non-negative counts and no
/// empty row or column.
pub fn ca(table: &DMatrix<f64>, ncp: usize) -> Result<Ca, String> {
    let (n_rows, n_cols) = table.shape();
    if n_rows < 2 || n_cols < 2 {
        return Err(format!("table must be at least 2x2, got {n_rows}x{n_cols}"));
    }
    if table.iter().any(|&x| !x.is_finite() || x < 0.0) {
        return Err("table must contain finite, non-negative values".into());
    }
    let p = table / table.sum();
    let r: DVector<f64> = p.column_sum();
    let c: DVector<f64> = p.row_sum().transpose();
    if let Some(i) = r.iter().position(|&v| v == 0.0) {
        return Err(format!("row {i} is empty"));
    }
    if let Some(j) = c.iter().position(|&v| v == 0.0) {
        return Err(format!("column {j} is empty"));
    }

    // Standardised residuals: (p_ij - r_i c_j) / sqrt(r_i c_j)
    let s = DMatrix::from_fn(n_rows, n_cols, |i, j| {
        (p[(i, j)] - r[i] * c[j]) / (r[i] * c[j]).sqrt()
    });
    let k = (n_rows - 1).min(n_cols - 1);
    let ncp = ncp.min(k);
    // nalgebra's SVD gives singular vectors accurate to only ~1e-7 here, while the
    // symmetric eigendecomposition of the small Gram matrix is accurate to ~1e-16.
    let (eig, row_coord, col_coord) = if n_rows >= n_cols {
        let (eig, v) = gram_axes(&s, ncp);
        let sv = &s * &v;
        let row = DMatrix::from_fn(n_rows, ncp, |i, d| sv[(i, d)] / r[i].sqrt());
        let col = DMatrix::from_fn(n_cols, ncp, |j, d| v[(j, d)] * eig[d].max(0.0).sqrt() / c[j].sqrt());
        (eig, row, col)
    } else {
        let (eig, u) = gram_axes(&s.transpose(), ncp);
        let su = s.transpose() * &u;
        let row = DMatrix::from_fn(n_rows, ncp, |i, d| u[(i, d)] * eig[d].max(0.0).sqrt() / r[i].sqrt());
        let col = DMatrix::from_fn(n_cols, ncp, |j, d| su[(j, d)] / c[j].sqrt());
        (eig, row, col)
    };
    let eig = eig.rows(0, k).into_owned();

    let row_contrib = DMatrix::from_fn(n_rows, ncp, |i, d| 100.0 * r[i] * row_coord[(i, d)].powi(2) / eig[d]);
    let col_contrib = DMatrix::from_fn(n_cols, ncp, |j, d| 100.0 * c[j] * col_coord[(j, d)].powi(2) / eig[d]);

    // Squared chi-square distance of each profile to the average profile.
    let row_dist2: Vec<f64> = (0..n_rows)
        .map(|i| (0..n_cols).map(|j| (p[(i, j)] / r[i] - c[j]).powi(2) / c[j]).sum())
        .collect();
    let col_dist2: Vec<f64> = (0..n_cols)
        .map(|j| (0..n_rows).map(|i| (p[(i, j)] / c[j] - r[i]).powi(2) / r[i]).sum())
        .collect();
    let row_cos2 = DMatrix::from_fn(n_rows, ncp, |i, d| row_coord[(i, d)].powi(2) / row_dist2[i]);
    let col_cos2 = DMatrix::from_fn(n_cols, ncp, |j, d| col_coord[(j, d)].powi(2) / col_dist2[j]);

    Ok(Ca { eig, row_coord, row_contrib, row_cos2, col_coord, col_contrib, col_cos2 })
}

/// Eigenvalues of `sᵀs` (largest first, all of them) and its first `ncp` eigenvectors.
fn gram_axes(s: &DMatrix<f64>, ncp: usize) -> (DVector<f64>, DMatrix<f64>) {
    let e = SymmetricEigen::new(s.transpose() * s);
    let mut order: Vec<usize> = (0..e.eigenvalues.len()).collect();
    order.sort_by(|&a, &b| e.eigenvalues[b].total_cmp(&e.eigenvalues[a]));
    let eig = DVector::from_iterator(order.len(), order.iter().map(|&d| e.eigenvalues[d]));
    let vectors = DMatrix::from_fn(s.ncols(), ncp, |j, d| e.eigenvectors[(j, order[d])]);
    (eig, vectors)
}

#[cfg(feature = "python")]
mod python {
    use nalgebra::DMatrix;
    use numpy::ndarray::Array2;
    use numpy::{AllowTypeChange, PyArray1, PyArrayLike2, ToPyArray};
    use pyo3::exceptions::PyValueError;
    use pyo3::prelude::*;
    use pyo3::types::PyDict;

    fn to_numpy<'py>(py: Python<'py>, m: &DMatrix<f64>) -> Bound<'py, numpy::PyArray2<f64>> {
        Array2::from_shape_fn((m.nrows(), m.ncols()), |(i, j)| m[(i, j)]).to_pyarray(py)
    }

    /// Correspondence analysis of a contingency table (any 2-D array-like).
    ///
    /// Returns a dict of numpy arrays: eig, row_coord, row_contrib, row_cos2,
    /// col_coord, col_contrib, col_cos2.
    #[pyfunction]
    #[pyo3(signature = (table, ncp = 5))]
    fn ca<'py>(
        py: Python<'py>,
        table: PyArrayLike2<'py, f64, AllowTypeChange>,
        ncp: usize,
    ) -> PyResult<Bound<'py, PyDict>> {
        let a = table.as_array();
        let m = DMatrix::from_fn(a.nrows(), a.ncols(), |i, j| a[[i, j]]);
        let res = crate::ca(&m, ncp).map_err(PyValueError::new_err)?;
        let out = PyDict::new(py);
        out.set_item("eig", PyArray1::from_slice(py, res.eig.as_slice()))?;
        out.set_item("row_coord", to_numpy(py, &res.row_coord))?;
        out.set_item("row_contrib", to_numpy(py, &res.row_contrib))?;
        out.set_item("row_cos2", to_numpy(py, &res.row_cos2))?;
        out.set_item("col_coord", to_numpy(py, &res.col_coord))?;
        out.set_item("col_contrib", to_numpy(py, &res.col_contrib))?;
        out.set_item("col_cos2", to_numpy(py, &res.col_cos2))?;
        Ok(out)
    }

    #[pymodule]
    fn facto_rs(m: &Bound<'_, PyModule>) -> PyResult<()> {
        m.add_function(wrap_pyfunction!(ca, m)?)?;
        m.add("__version__", env!("CARGO_PKG_VERSION"))?;
        Ok(())
    }
}

#[cfg(feature = "wasm")]
mod wasm {
    use nalgebra::DMatrix;
    use wasm_bindgen::prelude::*;

    /// Row-major flattening, the layout JavaScript code expects.
    fn flat(m: &DMatrix<f64>) -> Vec<f64> {
        m.transpose().as_slice().to_vec()
    }

    /// Result of [`ca`]; matrices come back row-major, `ncp` values per row.
    #[wasm_bindgen]
    pub struct CaResult(crate::Ca);

    #[wasm_bindgen]
    impl CaResult {
        #[wasm_bindgen(getter)]
        pub fn ncp(&self) -> usize { self.0.row_coord.ncols() }
        #[wasm_bindgen(getter)]
        pub fn eig(&self) -> Vec<f64> { self.0.eig.as_slice().to_vec() }
        #[wasm_bindgen(getter, js_name = rowCoord)]
        pub fn row_coord(&self) -> Vec<f64> { flat(&self.0.row_coord) }
        #[wasm_bindgen(getter, js_name = rowContrib)]
        pub fn row_contrib(&self) -> Vec<f64> { flat(&self.0.row_contrib) }
        #[wasm_bindgen(getter, js_name = rowCos2)]
        pub fn row_cos2(&self) -> Vec<f64> { flat(&self.0.row_cos2) }
        #[wasm_bindgen(getter, js_name = colCoord)]
        pub fn col_coord(&self) -> Vec<f64> { flat(&self.0.col_coord) }
        #[wasm_bindgen(getter, js_name = colContrib)]
        pub fn col_contrib(&self) -> Vec<f64> { flat(&self.0.col_contrib) }
        #[wasm_bindgen(getter, js_name = colCos2)]
        pub fn col_cos2(&self) -> Vec<f64> { flat(&self.0.col_cos2) }
    }

    /// Correspondence analysis of a row-major `n_rows` x `n_cols` table.
    #[wasm_bindgen]
    pub fn ca(table: &[f64], n_rows: usize, n_cols: usize, ncp: usize) -> Result<CaResult, String> {
        if table.len() != n_rows * n_cols {
            return Err(format!("expected {} values, got {}", n_rows * n_cols, table.len()));
        }
        crate::ca(&DMatrix::from_row_slice(n_rows, n_cols, table), ncp).map(CaResult)
    }
}
