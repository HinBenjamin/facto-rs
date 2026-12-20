//! Factor analysis in Rust, validated against R's FactoMineR.
//!
//! Correspondence analysis ([`ca`]), principal component analysis ([`pca`]) and
//! multiple correspondence analysis ([`mca`]).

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

/// Result of a principal component analysis, laid out like FactoMineR's `PCA()`.
///
/// As for [`Ca`], the sign of each dimension is arbitrary.
#[derive(Debug, Clone)]
pub struct Pca {
    /// Eigenvalues of every dimension, largest first.
    pub eig: DVector<f64>,
    pub ind_coord: DMatrix<f64>,
    /// Contributions to each dimension, in percent.
    pub ind_contrib: DMatrix<f64>,
    pub ind_cos2: DMatrix<f64>,
    pub var_coord: DMatrix<f64>,
    /// Correlation of each variable with each dimension (equals `var_coord` when scaled).
    pub var_cor: DMatrix<f64>,
    pub var_contrib: DMatrix<f64>,
    pub var_cos2: DMatrix<f64>,
}

/// Principal component analysis of `data` (individuals in rows, variables in
/// columns), keeping `ncp` dimensions. With `scale`, variables are standardised
/// first (FactoMineR's default `scale.unit = TRUE`).
///
/// The data must be at least 2x2, finite, with no constant column. Individuals
/// all weigh the same; standard deviations divide by n, as in FactoMineR.
pub fn pca(data: &DMatrix<f64>, scale: bool, ncp: usize) -> Result<Pca, String> {
    let (n, p) = data.shape();
    if n < 2 || p < 2 {
        return Err(format!("table must be at least 2x2, got {n}x{p}"));
    }
    if data.iter().any(|x| !x.is_finite()) {
        return Err("table must contain finite values".into());
    }
    if let Some(j) = (0..p).position(|j| data.column(j).max() == data.column(j).min()) {
        return Err(format!("column {j} is constant"));
    }
    let nf = n as f64;
    let mean = data.row_mean();
    let mut z = DMatrix::from_fn(n, p, |i, j| data[(i, j)] - mean[j]);
    let sd: Vec<f64> = (0..p).map(|j| (z.column(j).norm_squared() / nf).sqrt()).collect();
    if scale {
        for (mut col, &s) in z.column_iter_mut().zip(&sd) {
            col.unscale_mut(s);
        }
    }
    // Weighting individuals by 1/n turns the covariance matrix into yᵀy.
    let y = &z / nf.sqrt();
    let k = (n - 1).min(p);
    let ncp = ncp.min(k);
    let (eig, ind_coord, var_coord) = if n >= p {
        let (eig, v) = gram_axes(&y, ncp);
        let var = DMatrix::from_fn(p, ncp, |j, d| v[(j, d)] * eig[d].max(0.0).sqrt());
        (eig, &z * &v, var)
    } else {
        let (eig, u) = gram_axes(&y.transpose(), ncp);
        let ind = DMatrix::from_fn(n, ncp, |i, d| u[(i, d)] * (nf * eig[d].max(0.0)).sqrt());
        (eig, ind, y.transpose() * &u)
    };
    let eig = eig.rows(0, k).into_owned();

    let ind_dist2: Vec<f64> = (0..n).map(|i| z.row(i).norm_squared()).collect();
    let var_sd: Vec<f64> = if scale { vec![1.0; p] } else { sd };
    let ind_contrib = DMatrix::from_fn(n, ncp, |i, d| 100.0 * ind_coord[(i, d)].powi(2) / (nf * eig[d]));
    let ind_cos2 = DMatrix::from_fn(n, ncp, |i, d| ind_coord[(i, d)].powi(2) / ind_dist2[i]);
    let var_contrib = DMatrix::from_fn(p, ncp, |j, d| 100.0 * var_coord[(j, d)].powi(2) / eig[d]);
    let var_cor = DMatrix::from_fn(p, ncp, |j, d| var_coord[(j, d)] / var_sd[j]);
    let var_cos2 = var_cor.map(|r| r * r);

    Ok(Pca { eig, ind_coord, ind_contrib, ind_cos2, var_coord, var_cor, var_contrib, var_cos2 })
}

/// Result of a multiple correspondence analysis, laid out like FactoMineR's `MCA()`.
///
/// Category rows follow [`Mca::categories`]. As for [`Ca`], the sign of each
/// dimension is arbitrary.
#[derive(Debug, Clone)]
pub struct Mca {
    /// Eigenvalues of every non-trivial dimension, largest first.
    pub eig: DVector<f64>,
    pub ind_coord: DMatrix<f64>,
    pub ind_contrib: DMatrix<f64>,
    pub ind_cos2: DMatrix<f64>,
    /// `(variable, code)` of each category, variable by variable, codes ascending.
    pub categories: Vec<(usize, usize)>,
    pub var_coord: DMatrix<f64>,
    pub var_contrib: DMatrix<f64>,
    pub var_cos2: DMatrix<f64>,
    /// Test values: a category is significantly placed on a dimension beyond ±2.
    pub var_v_test: DMatrix<f64>,
    /// Correlation ratio of each variable with each dimension.
    pub eta2: DMatrix<f64>,
}

/// Multiple correspondence analysis of qualitative data, keeping `ncp` dimensions.
///
/// `codes` has one row per individual and one column per variable, each cell
/// holding the category's number; the numbers need not be contiguous. There must
/// be at least 2 individuals and 2 variables, each variable with 2 categories or
/// more. This is the correspondence analysis of the complete disjunctive table.
pub fn mca(codes: &DMatrix<usize>, ncp: usize) -> Result<Mca, String> {
    let (n, q) = codes.shape();
    if n < 2 || q < 2 {
        return Err(format!("table must be at least 2x2, got {n}x{q}"));
    }
    let mut categories = Vec::new();
    for v in 0..q {
        let mut levels: Vec<usize> = codes.column(v).iter().copied().collect();
        levels.sort_unstable();
        levels.dedup();
        if levels.len() < 2 {
            return Err(format!("variable {v} has a single category"));
        }
        categories.extend(levels.into_iter().map(|c| (v, c)));
    }
    let k = categories.len();
    let mut z = DMatrix::zeros(n, k);
    for i in 0..n {
        for v in 0..q {
            let col = categories.binary_search(&(v, codes[(i, v)])).expect("category listed above");
            z[(i, col)] = 1.0;
        }
    }
    let dims = (n - 1).min(k - q);
    let res = ca(&z, ncp.min(dims))?;
    let ncp = res.row_coord.ncols();

    let nf = n as f64;
    let counts: Vec<f64> = (0..k).map(|c| z.column(c).sum()).collect();
    let var_v_test = DMatrix::from_fn(k, ncp, |c, d| {
        res.col_coord[(c, d)] * ((nf - 1.0) * counts[c] / (nf - counts[c])).sqrt()
    });
    let mut eta2 = DMatrix::zeros(q, ncp);
    for (c, &(v, _)) in categories.iter().enumerate() {
        for d in 0..ncp {
            eta2[(v, d)] += counts[c] / nf * res.col_coord[(c, d)].powi(2);
        }
    }

    Ok(Mca {
        eig: res.eig.rows(0, dims).into_owned(),
        ind_coord: res.row_coord,
        ind_contrib: res.row_contrib,
        ind_cos2: res.row_cos2,
        categories,
        var_coord: res.col_coord,
        var_contrib: res.col_contrib,
        var_cos2: res.col_cos2,
        var_v_test,
        eta2,
    })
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
        let res = crate::ca(&to_matrix(&table), ncp).map_err(PyValueError::new_err)?;
        to_dict(py, &res.eig, &[
            ("row_coord", &res.row_coord),
            ("row_contrib", &res.row_contrib),
            ("row_cos2", &res.row_cos2),
            ("col_coord", &res.col_coord),
            ("col_contrib", &res.col_contrib),
            ("col_cos2", &res.col_cos2),
        ])
    }

    /// Principal component analysis (individuals in rows, variables in columns).
    ///
    /// With `scale=True` (the default, as in FactoMineR) variables are
    /// standardised. Returns a dict of numpy arrays: eig, ind_coord,
    /// ind_contrib, ind_cos2, var_coord, var_cor, var_contrib, var_cos2.
    #[pyfunction]
    #[pyo3(signature = (data, scale = true, ncp = 5))]
    fn pca<'py>(
        py: Python<'py>,
        data: PyArrayLike2<'py, f64, AllowTypeChange>,
        scale: bool,
        ncp: usize,
    ) -> PyResult<Bound<'py, PyDict>> {
        let res = crate::pca(&to_matrix(&data), scale, ncp).map_err(PyValueError::new_err)?;
        to_dict(py, &res.eig, &[
            ("ind_coord", &res.ind_coord),
            ("ind_contrib", &res.ind_contrib),
            ("ind_cos2", &res.ind_cos2),
            ("var_coord", &res.var_coord),
            ("var_cor", &res.var_cor),
            ("var_contrib", &res.var_contrib),
            ("var_cos2", &res.var_cos2),
        ])
    }

    /// Multiple correspondence analysis of qualitative data.
    ///
    /// `data` is a sequence of rows (a list of lists, a numpy array, a
    /// DataFrame's `.values`); each value is read with `str()`, so missing
    /// values form their own category. Returns a dict: eig, ind_coord,
    /// ind_contrib, ind_cos2, categories (a list of `(variable index, level)`),
    /// var_coord, var_contrib, var_cos2, var_v_test (one row per category) and
    /// eta2 (one row per variable).
    #[pyfunction]
    #[pyo3(signature = (data, ncp = 5))]
    fn mca<'py>(py: Python<'py>, data: Vec<Vec<Bound<'py, PyAny>>>, ncp: usize) -> PyResult<Bound<'py, PyDict>> {
        let n = data.len();
        let q = data.first().map_or(0, Vec::len);
        let mut cells = Vec::with_capacity(n * q);
        for (i, row) in data.iter().enumerate() {
            if row.len() != q {
                return Err(PyValueError::new_err(format!("row {i} has {} values, row 0 has {q}", row.len())));
            }
            for x in row {
                cells.push(x.str()?.to_string());
            }
        }
        // Each variable's levels, sorted; a cell's code is its level's position.
        let levels: Vec<Vec<String>> = (0..q)
            .map(|v| {
                let mut l: Vec<String> = (0..n).map(|i| cells[i * q + v].clone()).collect();
                l.sort();
                l.dedup();
                l
            })
            .collect();
        let codes = DMatrix::from_fn(n, q, |i, v| levels[v].binary_search(&cells[i * q + v]).expect("level listed above"));
        let res = crate::mca(&codes, ncp).map_err(PyValueError::new_err)?;
        let out = to_dict(py, &res.eig, &[
            ("ind_coord", &res.ind_coord),
            ("ind_contrib", &res.ind_contrib),
            ("ind_cos2", &res.ind_cos2),
            ("var_coord", &res.var_coord),
            ("var_contrib", &res.var_contrib),
            ("var_cos2", &res.var_cos2),
            ("var_v_test", &res.var_v_test),
            ("eta2", &res.eta2),
        ])?;
        let categories: Vec<(usize, &str)> = res.categories.iter().map(|&(v, c)| (v, levels[v][c].as_str())).collect();
        out.set_item("categories", categories)?;
        Ok(out)
    }

    fn to_matrix(a: &PyArrayLike2<'_, f64, AllowTypeChange>) -> DMatrix<f64> {
        let a = a.as_array();
        DMatrix::from_fn(a.nrows(), a.ncols(), |i, j| a[[i, j]])
    }

    fn to_dict<'py>(
        py: Python<'py>,
        eig: &nalgebra::DVector<f64>,
        matrices: &[(&str, &DMatrix<f64>)],
    ) -> PyResult<Bound<'py, PyDict>> {
        let out = PyDict::new(py);
        out.set_item("eig", PyArray1::from_slice(py, eig.as_slice()))?;
        for (name, m) in matrices {
            out.set_item(*name, to_numpy(py, m))?;
        }
        Ok(out)
    }

    #[pymodule]
    fn facto_rs(m: &Bound<'_, PyModule>) -> PyResult<()> {
        m.add_function(wrap_pyfunction!(ca, m)?)?;
        m.add_function(wrap_pyfunction!(pca, m)?)?;
        m.add_function(wrap_pyfunction!(mca, m)?)?;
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

    fn from_rows(table: &[f64], n_rows: usize, n_cols: usize) -> Result<DMatrix<f64>, String> {
        if table.len() != n_rows * n_cols {
            return Err(format!("expected {} values, got {}", n_rows * n_cols, table.len()));
        }
        Ok(DMatrix::from_row_slice(n_rows, n_cols, table))
    }

    /// Correspondence analysis of a row-major `n_rows` x `n_cols` table.
    #[wasm_bindgen]
    pub fn ca(table: &[f64], n_rows: usize, n_cols: usize, ncp: usize) -> Result<CaResult, String> {
        crate::ca(&from_rows(table, n_rows, n_cols)?, ncp).map(CaResult)
    }

    /// Result of [`pca`]; matrices come back row-major, `ncp` values per row.
    #[wasm_bindgen]
    pub struct PcaResult(crate::Pca);

    #[wasm_bindgen]
    impl PcaResult {
        #[wasm_bindgen(getter)]
        pub fn ncp(&self) -> usize { self.0.ind_coord.ncols() }
        #[wasm_bindgen(getter)]
        pub fn eig(&self) -> Vec<f64> { self.0.eig.as_slice().to_vec() }
        #[wasm_bindgen(getter, js_name = indCoord)]
        pub fn ind_coord(&self) -> Vec<f64> { flat(&self.0.ind_coord) }
        #[wasm_bindgen(getter, js_name = indContrib)]
        pub fn ind_contrib(&self) -> Vec<f64> { flat(&self.0.ind_contrib) }
        #[wasm_bindgen(getter, js_name = indCos2)]
        pub fn ind_cos2(&self) -> Vec<f64> { flat(&self.0.ind_cos2) }
        #[wasm_bindgen(getter, js_name = varCoord)]
        pub fn var_coord(&self) -> Vec<f64> { flat(&self.0.var_coord) }
        #[wasm_bindgen(getter, js_name = varCor)]
        pub fn var_cor(&self) -> Vec<f64> { flat(&self.0.var_cor) }
        #[wasm_bindgen(getter, js_name = varContrib)]
        pub fn var_contrib(&self) -> Vec<f64> { flat(&self.0.var_contrib) }
        #[wasm_bindgen(getter, js_name = varCos2)]
        pub fn var_cos2(&self) -> Vec<f64> { flat(&self.0.var_cos2) }
    }

    /// Result of [`mca`]; matrices come back row-major, `ncp` values per row.
    #[wasm_bindgen]
    pub struct McaResult(crate::Mca);

    #[wasm_bindgen]
    impl McaResult {
        #[wasm_bindgen(getter)]
        pub fn ncp(&self) -> usize { self.0.ind_coord.ncols() }
        #[wasm_bindgen(getter)]
        pub fn eig(&self) -> Vec<f64> { self.0.eig.as_slice().to_vec() }
        #[wasm_bindgen(getter, js_name = indCoord)]
        pub fn ind_coord(&self) -> Vec<f64> { flat(&self.0.ind_coord) }
        #[wasm_bindgen(getter, js_name = indContrib)]
        pub fn ind_contrib(&self) -> Vec<f64> { flat(&self.0.ind_contrib) }
        #[wasm_bindgen(getter, js_name = indCos2)]
        pub fn ind_cos2(&self) -> Vec<f64> { flat(&self.0.ind_cos2) }
        /// `[variable, code, variable, code, …]`, one pair per category row.
        #[wasm_bindgen(getter)]
        pub fn categories(&self) -> Vec<u32> {
            self.0.categories.iter().flat_map(|&(v, c)| [v as u32, c as u32]).collect()
        }
        #[wasm_bindgen(getter, js_name = varCoord)]
        pub fn var_coord(&self) -> Vec<f64> { flat(&self.0.var_coord) }
        #[wasm_bindgen(getter, js_name = varContrib)]
        pub fn var_contrib(&self) -> Vec<f64> { flat(&self.0.var_contrib) }
        #[wasm_bindgen(getter, js_name = varCos2)]
        pub fn var_cos2(&self) -> Vec<f64> { flat(&self.0.var_cos2) }
        #[wasm_bindgen(getter, js_name = varVTest)]
        pub fn var_v_test(&self) -> Vec<f64> { flat(&self.0.var_v_test) }
        #[wasm_bindgen(getter)]
        pub fn eta2(&self) -> Vec<f64> { flat(&self.0.eta2) }
    }

    /// Multiple correspondence analysis of a row-major `n_rows` x `n_vars` table of category codes.
    #[wasm_bindgen]
    pub fn mca(codes: &[u32], n_rows: usize, n_vars: usize, ncp: usize) -> Result<McaResult, String> {
        if codes.len() != n_rows * n_vars {
            return Err(format!("expected {} values, got {}", n_rows * n_vars, codes.len()));
        }
        let m = DMatrix::from_row_slice(n_rows, n_vars, codes).map(|c| c as usize);
        crate::mca(&m, ncp).map(McaResult)
    }

    /// Principal component analysis of a row-major `n_rows` x `n_cols` table.
    #[wasm_bindgen]
    pub fn pca(data: &[f64], n_rows: usize, n_cols: usize, scale: bool, ncp: usize) -> Result<PcaResult, String> {
        crate::pca(&from_rows(data, n_rows, n_cols)?, scale, ncp).map(PcaResult)
    }
}
