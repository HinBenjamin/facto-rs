//! Factor analysis in Rust: PCA, CA, MCA and MFA.
//!
//! Correspondence analysis ([`ca`]), principal component analysis ([`pca`]),
//! multiple correspondence analysis ([`mca`]) and multiple factor analysis ([`mfa`]).

use faer::linalg::solvers::SelfAdjointEigen;
use nalgebra::{DMatrix, DVector};

/// Result of a correspondence analysis.
///
/// Coordinates have one column per kept dimension. The sign of a dimension is
/// arbitrary, as in any SVD.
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
    /// Supplementary rows and columns, when [`ca_with`] was given some.
    pub row_sup: Option<SupProjection>,
    pub col_sup: Option<SupProjection>,
}

/// Coordinates and quality of supplementary rows or columns of a correspondence analysis.
#[derive(Debug, Clone)]
pub struct SupProjection {
    pub coord: DMatrix<f64>,
    pub cos2: DMatrix<f64>,
}

/// Correspondence analysis of a contingency table, keeping `ncp` dimensions.
///
/// The table must be at least 2x2, with finite non-negative counts and no
/// empty row or column.
pub fn ca(table: &DMatrix<f64>, ncp: usize) -> Result<Ca, String> {
    ca_with(table, ncp, None, None)
}

/// [`ca`] with supplementary rows (one per row of `row_sup`, with the table's
/// columns) and columns (one per column of `col_sup`, with the table's rows),
/// placed on the axes without taking part in them.
pub fn ca_with(
    table: &DMatrix<f64>,
    ncp: usize,
    row_sup: Option<&DMatrix<f64>>,
    col_sup: Option<&DMatrix<f64>>,
) -> Result<Ca, String> {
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
    let (eig, left, right) = axes(&s, ncp)?;
    let row_coord = DMatrix::from_fn(n_rows, ncp, |i, d| left[(i, d)] / r[i].sqrt());
    let col_coord = DMatrix::from_fn(n_cols, ncp, |j, d| right[(j, d)] / c[j].sqrt());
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

    let row_sup = row_sup.map(|m| sup_projection(m, &col_coord, &eig, &c, "row")).transpose()?;
    let col_sup = col_sup.map(|m| sup_projection(&m.transpose(), &row_coord, &eig, &r, "column")).transpose()?;

    Ok(Ca { eig, row_coord, row_contrib, row_cos2, col_coord, col_contrib, col_cos2, row_sup, col_sup })
}

/// Result of a principal component analysis.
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
    /// Supplementary variables, when [`pca_with`] was given some.
    pub quanti_sup: Option<QuantiSup>,
    pub quali_sup: Option<QualiSup>,
}

/// Supplementary variables, measured on the same individuals as the active ones,
/// placed on the axes without taking part in them.
#[derive(Debug, Clone, Copy, Default)]
pub struct Supplementary<'a> {
    /// Numeric variables, one per column.
    pub quanti: Option<&'a DMatrix<f64>>,
    /// Qualitative variables as category numbers, one per column.
    pub quali: Option<&'a DMatrix<usize>>,
}

/// Supplementary numeric variables: one row per variable.
#[derive(Debug, Clone)]
pub struct QuantiSup {
    pub coord: DMatrix<f64>,
    /// Correlation with each dimension (equals `coord`, except in an unstandardised PCA).
    pub cor: DMatrix<f64>,
    pub cos2: DMatrix<f64>,
}

/// Supplementary qualitative variables: one row per category, in the order of
/// `categories`, except `eta2` which has one row per variable.
#[derive(Debug, Clone)]
pub struct QualiSup {
    /// `(variable, code)` of each category, variable by variable, codes ascending.
    pub categories: Vec<(usize, usize)>,
    pub coord: DMatrix<f64>,
    pub cos2: DMatrix<f64>,
    pub v_test: DMatrix<f64>,
    pub eta2: DMatrix<f64>,
}

/// Principal component analysis of `data` (individuals in rows, variables in
/// columns), keeping `ncp` dimensions. With `scale`, variables are standardised
/// first.
///
/// The data must be at least 2x2, finite, with no constant column. Individuals
/// all weigh the same; standard deviations divide by n.
pub fn pca(data: &DMatrix<f64>, scale: bool, ncp: usize) -> Result<Pca, String> {
    pca_with(data, scale, ncp, Supplementary::default())
}

/// [`pca`] with supplementary variables. A supplementary category sits at the
/// barycentre of its individuals.
pub fn pca_with(data: &DMatrix<f64>, scale: bool, ncp: usize, sup: Supplementary) -> Result<Pca, String> {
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
    let (eig, left, var_coord) = axes(&y, ncp)?;
    let ind_coord = left * nf.sqrt();
    let eig = eig.rows(0, k).into_owned();

    let ind_dist2: Vec<f64> = (0..n).map(|i| z.row(i).norm_squared()).collect();
    let var_sd: Vec<f64> = if scale { vec![1.0; p] } else { sd };
    let ind_contrib = DMatrix::from_fn(n, ncp, |i, d| 100.0 * ind_coord[(i, d)].powi(2) / (nf * eig[d]));
    let ind_cos2 = DMatrix::from_fn(n, ncp, |i, d| ind_coord[(i, d)].powi(2) / ind_dist2[i]);
    let var_contrib = DMatrix::from_fn(p, ncp, |j, d| 100.0 * var_coord[(j, d)].powi(2) / eig[d]);
    let var_cor = DMatrix::from_fn(p, ncp, |j, d| var_coord[(j, d)] / var_sd[j]);
    let var_cos2 = var_cor.map(|r| r * r);

    let quanti_sup = sup
        .quanti
        .map(|x| {
            let (cor, sd) = sup_correlations(x, &ind_coord, &eig)?;
            let coord = if scale { cor.clone() } else { DMatrix::from_fn(cor.nrows(), ncp, |j, d| cor[(j, d)] * sd[j]) };
            Ok::<_, String>(QuantiSup { coord, cos2: cor.map(|r| r * r), cor })
        })
        .transpose()?;
    // A category's distance to the centre, in the space of all the dimensions.
    let quali_sup = sup
        .quali
        .map(|q| quali_sup(q, &ind_coord, &eig, false, |members| {
            let m = members.len() as f64;
            (0..p).map(|j| (members.iter().map(|&i| z[(i, j)]).sum::<f64>() / m).powi(2)).sum()
        }))
        .transpose()?;

    Ok(Pca { eig, ind_coord, ind_contrib, ind_cos2, var_coord, var_cor, var_contrib, var_cos2, quanti_sup, quali_sup })
}

/// Result of a multiple correspondence analysis.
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
    /// Supplementary variables, when [`mca_with`] was given some.
    pub quanti_sup: Option<QuantiSup>,
    pub quali_sup: Option<QualiSup>,
}

/// Multiple correspondence analysis of qualitative data, keeping `ncp` dimensions.
///
/// `codes` has one row per individual and one column per variable, each cell
/// holding the category's number; the numbers need not be contiguous. There must
/// be at least 2 individuals and 2 variables, each variable with 2 categories or
/// more. This is the correspondence analysis of the complete disjunctive table.
pub fn mca(codes: &DMatrix<usize>, ncp: usize) -> Result<Mca, String> {
    mca_with(codes, ncp, Supplementary::default())
}

/// [`mca`] with supplementary variables: numeric ones are placed by their
/// correlations, categories at the barycentre of their individuals.
pub fn mca_with(codes: &DMatrix<usize>, ncp: usize, sup: Supplementary) -> Result<Mca, String> {
    let (n, q) = codes.shape();
    if n < 2 || q < 2 {
        return Err(format!("table must be at least 2x2, got {n}x{q}"));
    }
    let categories = categories_of(codes).map_err(|v| format!("variable {v} has a single category"))?;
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

    let quanti_sup = sup
        .quanti
        .map(|x| {
            let (cor, _) = sup_correlations(x, &res.row_coord, &res.eig)?;
            Ok::<_, String>(QuantiSup { coord: cor.clone(), cos2: cor.map(|r| r * r), cor })
        })
        .transpose()?;
    // A supplementary category is a supplementary column of the disjunctive table.
    let quali_sup = sup
        .quali
        .map(|qs| quali_sup(qs, &res.row_coord, &res.eig, true, |members| nf / members.len() as f64 - 1.0))
        .transpose()?;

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
        quanti_sup,
        quali_sup,
    })
}

/// A group of variables of an [`mfa`], measured on the same individuals as the others.
#[derive(Debug, Clone)]
pub enum Group {
    /// Numeric variables, one per column. With `scale` they are standardised,
    /// otherwise only centred.
    Quanti { data: DMatrix<f64>, scale: bool },
    /// Qualitative variables as category numbers, one per column (type "n").
    Quali(DMatrix<usize>),
}

/// Result of a multiple factor analysis.
///
/// As for [`Ca`], the sign of each dimension is arbitrary.
#[derive(Debug, Clone)]
pub struct Mfa {
    /// Eigenvalues of every dimension, largest first.
    pub eig: DVector<f64>,
    pub ind_coord: DMatrix<f64>,
    pub ind_contrib: DMatrix<f64>,
    pub ind_cos2: DMatrix<f64>,
    /// Coordinates of the individuals as seen by each group alone (one matrix per
    /// group); `ind_coord` is their mean.
    pub ind_partial: Vec<DMatrix<f64>>,
    /// How far each group's partial points are from `ind_coord`, as percentages of
    /// each dimension's within inertia (one matrix per group).
    pub ind_partial_within: Vec<DMatrix<f64>>,
    /// The same, summed over the groups: the individuals the groups see most differently.
    pub ind_within: DMatrix<f64>,
    /// Between inertia over total inertia of the partial points on each dimension;
    /// near 1 when the groups agree on it.
    pub inertia_ratio: DVector<f64>,
    /// Link between each group and each dimension, from 0 to 1.
    pub group_coord: DMatrix<f64>,
    pub group_contrib: DMatrix<f64>,
    pub group_cos2: DMatrix<f64>,
    /// Lg coefficients between the groups; the last row and column are the whole analysis.
    pub group_lg: DMatrix<f64>,
    /// RV coefficients, from 0 to 1, laid out like `group_lg`.
    pub group_rv: DMatrix<f64>,
    /// `(group, dimension)` of each partial axis, a dimension of a group's own
    /// analysis: the rows of the `axis_` matrices.
    pub partial_axes: Vec<(usize, usize)>,
    /// Correlations of the partial axes with the dimensions, also their coordinates.
    pub axis_cor: DMatrix<f64>,
    pub axis_contrib: DMatrix<f64>,
    /// `(group, column)` of each numeric variable, the rows of the `var_` matrices.
    pub variables: Vec<(usize, usize)>,
    pub var_coord: DMatrix<f64>,
    pub var_cor: DMatrix<f64>,
    pub var_contrib: DMatrix<f64>,
    pub var_cos2: DMatrix<f64>,
    /// `(group, column, code)` of each category, the rows of the `cat_` matrices.
    pub categories: Vec<(usize, usize, usize)>,
    /// Barycentre of each category's individuals.
    pub cat_coord: DMatrix<f64>,
    pub cat_contrib: DMatrix<f64>,
    pub cat_cos2: DMatrix<f64>,
    pub cat_v_test: DMatrix<f64>,
    /// Supplementary variables, when [`mfa_with`] was given some.
    pub quanti_sup: Option<QuantiSup>,
    pub quali_sup: Option<QualiSup>,
}

/// Multiple factor analysis of variables arranged in groups, keeping `ncp` dimensions.
///
/// Each group is weighted by the inverse of the first eigenvalue of its own
/// analysis (PCA, or MCA for a qualitative group), so that none dominates the
/// first dimension. There must be at least 2 groups, with the same rows.
pub fn mfa(groups: &[Group], ncp: usize) -> Result<Mfa, String> {
    mfa_with(groups, ncp, Supplementary::default())
}

/// [`mfa`] with supplementary variables: numeric ones are placed by their
/// correlations, categories at the barycentre of their individuals.
pub fn mfa_with(groups: &[Group], ncp: usize, sup: Supplementary) -> Result<Mfa, String> {
    if groups.len() < 2 {
        return Err(format!("at least 2 groups are needed, got {}", groups.len()));
    }
    let shape = |g: &Group| match g {
        Group::Quanti { data, .. } => data.shape(),
        Group::Quali(codes) => codes.shape(),
    };
    let n = shape(&groups[0]).0;
    if n < 2 {
        return Err(format!("groups must have at least 2 rows, got {n}"));
    }
    let nf = n as f64;

    let mut variables = Vec::new();
    let mut categories = Vec::new();
    let mut var_sd = Vec::new(); // of each numeric variable, as analysed
    let mut var_weight = Vec::new(); // of its group
    let mut var_cols = Vec::new(); // columns of `y` holding numeric variables...
    let mut cat_cols = Vec::new(); // ...and categories
    let mut quali_columns = Vec::new(); // the qualitative variables, side by side
    let mut blocks = Vec::with_capacity(groups.len());
    let mut partial_axes = Vec::new();
    let mut axis_weight = Vec::new(); // eigenvalue in the group's analysis, over its first one
    let mut axis_scores = Vec::new(); // unit columns, one per partial axis
    let (mut width, mut n_quali) = (0, 0);
    for (g, group) in groups.iter().enumerate() {
        let (rows, cols) = shape(group);
        if rows != n {
            return Err(format!("group {g} must have {n} rows, got {rows}"));
        }
        if cols == 0 {
            return Err(format!("group {g} has no variables"));
        }
        // Columns such that the group's own analysis is the decomposition of `block`.
        let mut block = match group {
            Group::Quanti { data, scale } => {
                if data.iter().any(|x| !x.is_finite()) {
                    return Err(format!("group {g} must contain finite values"));
                }
                if let Some(j) = (0..cols).position(|j| data.column(j).max() == data.column(j).min()) {
                    return Err(format!("group {g}: column {j} is constant"));
                }
                let mut z = data.clone();
                for (j, mut col) in z.column_iter_mut().enumerate() {
                    let mean = col.mean();
                    col.add_scalar_mut(-mean);
                    let sd = col.norm() / nf.sqrt();
                    col.unscale_mut(nf.sqrt() * if *scale { sd } else { 1.0 });
                    variables.push((g, j));
                    var_sd.push(if *scale { 1.0 } else { sd });
                }
                var_cols.extend(width..width + cols);
                z
            }
            Group::Quali(codes) => {
                let levels = categories_of(codes).map_err(|v| format!("group {g}: variable {v} has a single category"))?;
                let mut z = DMatrix::zeros(n, levels.len());
                for (&(v, code), mut col) in levels.iter().zip(z.column_iter_mut()) {
                    col.iter_mut().zip(codes.column(v).iter()).for_each(|(x, &c)| *x = f64::from(u8::from(c == code)));
                    let share = col.mean();
                    col.add_scalar_mut(-share);
                    col.unscale_mut((nf * share * cols as f64).sqrt());
                    categories.push((g, v, code));
                }
                cat_cols.extend(width..width + levels.len());
                quali_columns.extend(codes.column_iter());
                n_quali += cols;
                z
            }
        };
        let (own, scores, _) = axes(&block, ncp.min(n - 1).min(block.ncols()))?;
        // Past the group's rank, eigenvalues are rounding errors and their axes mean nothing.
        for (d, col) in scores.column_iter().enumerate().take_while(|&(d, _)| own[d] > 1e-12 * own[0]) {
            partial_axes.push((g, d));
            axis_weight.push(own[d] / own[0]);
            axis_scores.push(col.normalize());
        }
        block.unscale_mut(own[0].sqrt());
        if let Group::Quanti { .. } = group {
            var_weight.extend(std::iter::repeat_n(own[0].recip(), cols));
        }
        width += block.ncols();
        blocks.push(block);
    }

    let mut y = DMatrix::zeros(n, width);
    let mut start = 0;
    for block in &blocks {
        y.columns_mut(start, block.ncols()).copy_from(block);
        start += block.ncols();
    }
    let k = (n - 1).min(width - n_quali);
    let ncp = ncp.min(k);
    let (eig, left, right) = axes(&y, ncp)?;
    let eig = eig.rows(0, k).into_owned();
    let axis_cor = DMatrix::from_fn(axis_scores.len(), ncp, |a, d| axis_scores[a].dot(&left.column(d)) / eig[d].sqrt());
    let axis_contrib = DMatrix::from_fn(axis_scores.len(), ncp, |a, d| 100.0 * axis_weight[a] * axis_cor[(a, d)].powi(2) / eig[d]);
    let ind_coord = left * nf.sqrt();

    // Lg: scalar products of the groups' (weighted) matrices of scalar products. The whole
    // analysis sums those matrices, in units of its own first eigenvalue.
    let last = blocks.len();
    let mut group_lg = DMatrix::zeros(last + 1, last + 1);
    for g in 0..last {
        for h in 0..=g {
            let lg = blocks[g].tr_mul(&blocks[h]).norm_squared();
            (group_lg[(g, h)], group_lg[(h, g)]) = (lg, lg);
        }
    }
    for g in 0..=last {
        let lg = group_lg.view((0, g), (last, 1)).sum() / eig[0];
        (group_lg[(g, last)], group_lg[(last, g)]) = (lg, lg);
    }
    let group_rv = DMatrix::from_fn(last + 1, last + 1, |g, h| group_lg[(g, h)] / f64::sqrt(group_lg[(g, g)] * group_lg[(h, h)]));

    let ind_dist2: Vec<f64> = (0..n).map(|i| nf * y.row(i).norm_squared()).collect();
    let ind_contrib = DMatrix::from_fn(n, ncp, |i, d| 100.0 * ind_coord[(i, d)].powi(2) / (nf * eig[d]));
    let ind_cos2 = DMatrix::from_fn(n, ncp, |i, d| ind_coord[(i, d)].powi(2) / ind_dist2[i]);

    let contrib = DMatrix::from_fn(width, ncp, |j, d| 100.0 * right[(j, d)].powi(2) / eig[d]);
    let mut ind_partial = Vec::with_capacity(blocks.len());
    let mut ind_partial_within = Vec::with_capacity(blocks.len());
    let mut group_contrib = DMatrix::zeros(blocks.len(), ncp);
    let mut start = 0;
    for (g, block) in blocks.iter().enumerate() {
        let mut partial = block * right.rows(start, block.ncols()) * (blocks.len() as f64 * nf.sqrt());
        for (d, mut col) in partial.column_iter_mut().enumerate() {
            col.unscale_mut(eig[d].sqrt());
        }
        ind_partial_within.push((&partial - &ind_coord).map(|x| x * x));
        ind_partial.push(partial);
        group_contrib.set_row(g, &contrib.rows(start, block.ncols()).row_sum());
        start += block.ncols();
    }
    let mut ind_within: DMatrix<f64> = ind_partial_within.iter().sum();
    let within = ind_within.row_sum();
    // Total inertia of the partial points = between (that of their means) + within.
    let inertia_ratio = DVector::from_fn(ncp, |d, _| {
        let between = blocks.len() as f64 * nf * eig[d];
        between / (between + within[d])
    });
    for m in ind_partial_within.iter_mut().chain([&mut ind_within]) {
        for (d, mut col) in m.column_iter_mut().enumerate() {
            // Identical groups have no within inertia: their shares are 0, not NaN.
            if within[d] > 0.0 {
                col.scale_mut(100.0 / within[d]);
            }
        }
    }
    let group_coord = DMatrix::from_fn(blocks.len(), ncp, |g, d| group_contrib[(g, d)] / 100.0 * eig[d]);
    let group_cos2 = DMatrix::from_fn(blocks.len(), ncp, |g, d| group_coord[(g, d)].powi(2) / group_lg[(g, g)]);

    let var_coord = DMatrix::from_fn(var_cols.len(), ncp, |j, d| right[(var_cols[j], d)] / f64::sqrt(var_weight[j]));
    let var_cor = DMatrix::from_fn(var_cols.len(), ncp, |j, d| var_coord[(j, d)] / var_sd[j]);

    // A category's squared distance to the centre, over all the dimensions.
    let dist2 = |members: &[usize]| {
        let m = members.len() as f64;
        nf * y.column_iter().map(|col| (members.iter().map(|&i| col[i]).sum::<f64>() / m).powi(2)).sum::<f64>()
    };
    let (cat_coord, cat_cos2, cat_v_test) = if quali_columns.is_empty() {
        (DMatrix::zeros(0, ncp), DMatrix::zeros(0, ncp), DMatrix::zeros(0, ncp))
    } else {
        let cat = quali_sup(&DMatrix::from_columns(&quali_columns), &ind_coord, &eig, false, dist2)?;
        (cat.coord, cat.cos2, cat.v_test)
    };

    let quanti_sup = sup
        .quanti
        .map(|x| {
            let (cor, _) = sup_correlations(x, &ind_coord, &eig)?;
            Ok::<_, String>(QuantiSup { coord: cor.clone(), cos2: cor.map(|r| r * r), cor })
        })
        .transpose()?;
    let quali_sup = sup.quali.map(|q| quali_sup(q, &ind_coord, &eig, false, dist2)).transpose()?;

    Ok(Mfa {
        eig,
        ind_coord,
        ind_contrib,
        ind_cos2,
        ind_partial,
        ind_partial_within,
        ind_within,
        inertia_ratio,
        group_coord,
        group_contrib,
        group_cos2,
        group_lg,
        group_rv,
        partial_axes,
        axis_cor,
        axis_contrib,
        variables,
        var_contrib: contrib.select_rows(&var_cols),
        var_cos2: var_cor.map(|r| r * r),
        var_coord,
        var_cor,
        categories,
        cat_coord,
        cat_contrib: contrib.select_rows(&cat_cols),
        cat_cos2,
        cat_v_test,
        quanti_sup,
        quali_sup,
    })
}

/// Each variable's categories, sorted; `Err(variable)` when one has a single category.
fn categories_of(codes: &DMatrix<usize>) -> Result<Vec<(usize, usize)>, usize> {
    let mut categories = Vec::new();
    for v in 0..codes.ncols() {
        let mut levels: Vec<usize> = codes.column(v).iter().copied().collect();
        levels.sort_unstable();
        levels.dedup();
        if levels.len() < 2 {
            return Err(v);
        }
        categories.extend(levels.into_iter().map(|c| (v, c)));
    }
    Ok(categories)
}

/// Supplementary profiles (rows of `m`, over the categories whose `masses` and
/// `coords` are given) placed by the transition formula.
fn sup_projection(
    m: &DMatrix<f64>,
    coords: &DMatrix<f64>,
    eig: &DVector<f64>,
    masses: &DVector<f64>,
    what: &str,
) -> Result<SupProjection, String> {
    if m.ncols() != masses.len() {
        return Err(format!("supplementary {what}s must have {} values each, got {}", masses.len(), m.ncols()));
    }
    if m.iter().any(|&x| !x.is_finite() || x < 0.0) {
        return Err(format!("supplementary {what}s must contain finite, non-negative values"));
    }
    let ncp = coords.ncols();
    let mut coord = DMatrix::zeros(m.nrows(), ncp);
    let mut cos2 = DMatrix::zeros(m.nrows(), ncp);
    for i in 0..m.nrows() {
        let total = m.row(i).sum();
        if total == 0.0 {
            return Err(format!("supplementary {what} {i} is empty"));
        }
        let profile: Vec<f64> = m.row(i).iter().map(|x| x / total).collect();
        let dist2: f64 = profile.iter().zip(masses.iter()).map(|(f, w)| (f - w).powi(2) / w).sum();
        for d in 0..ncp {
            coord[(i, d)] = profile.iter().enumerate().map(|(j, f)| f * coords[(j, d)]).sum::<f64>() / eig[d].sqrt();
            cos2[(i, d)] = coord[(i, d)].powi(2) / dist2;
        }
    }
    Ok(SupProjection { coord, cos2 })
}

/// Correlation of each column of `x` with each dimension, and each column's
/// standard deviation (dividing by n). Individuals' coordinates have mean 0 and
/// variance `eig[d]`.
fn sup_correlations(x: &DMatrix<f64>, ind_coord: &DMatrix<f64>, eig: &DVector<f64>) -> Result<(DMatrix<f64>, Vec<f64>), String> {
    let n = ind_coord.nrows();
    if x.nrows() != n {
        return Err(format!("supplementary variables must have {n} rows, got {}", x.nrows()));
    }
    if x.iter().any(|v| !v.is_finite()) {
        return Err("supplementary variables must contain finite values".into());
    }
    let nf = n as f64;
    let mut sd = Vec::with_capacity(x.ncols());
    let mut cor = DMatrix::zeros(x.ncols(), ind_coord.ncols());
    for j in 0..x.ncols() {
        if x.column(j).max() == x.column(j).min() {
            return Err(format!("supplementary variable {j} is constant"));
        }
        let mean = x.column(j).mean();
        let s = (x.column(j).iter().map(|v| (v - mean).powi(2)).sum::<f64>() / nf).sqrt();
        for d in 0..ind_coord.ncols() {
            let cov = (0..n).map(|i| (x[(i, j)] - mean) * ind_coord[(i, d)]).sum::<f64>() / nf;
            cor[(j, d)] = cov / (s * eig[d].sqrt());
        }
        sd.push(s);
    }
    Ok((cor, sd))
}

/// Supplementary categories at the barycentre of their individuals, divided by
/// sqrt(eigenvalue) when `per_sqrt_eig` (MCA). `dist2` gives a category's squared
/// distance to the centre from its members.
fn quali_sup(
    codes: &DMatrix<usize>,
    ind_coord: &DMatrix<f64>,
    eig: &DVector<f64>,
    per_sqrt_eig: bool,
    dist2: impl Fn(&[usize]) -> f64,
) -> Result<QualiSup, String> {
    let (n, ncp) = ind_coord.shape();
    if codes.nrows() != n {
        return Err(format!("supplementary variables must have {n} rows, got {}", codes.nrows()));
    }
    let categories = categories_of(codes).map_err(|v| format!("supplementary variable {v} has a single category"))?;
    let nf = n as f64;
    let mut coord = DMatrix::zeros(categories.len(), ncp);
    let mut cos2 = DMatrix::zeros(categories.len(), ncp);
    let mut v_test = DMatrix::zeros(categories.len(), ncp);
    let mut eta2 = DMatrix::zeros(codes.ncols(), ncp);
    for (c, &(v, code)) in categories.iter().enumerate() {
        let members: Vec<usize> = (0..n).filter(|&i| codes[(i, v)] == code).collect();
        let nk = members.len() as f64;
        let d2 = dist2(&members);
        for d in 0..ncp {
            let bary = members.iter().map(|&i| ind_coord[(i, d)]).sum::<f64>() / nk;
            let scaled = bary / eig[d].sqrt();
            coord[(c, d)] = if per_sqrt_eig { scaled } else { bary };
            cos2[(c, d)] = coord[(c, d)].powi(2) / d2;
            v_test[(c, d)] = scaled * ((nf - 1.0) * nk / (nf - nk)).sqrt();
            eta2[(v, d)] += nk / nf * scaled.powi(2);
        }
    }
    Ok(QualiSup { categories, coord, cos2, v_test, eta2 })
}

/// Eigenvalues, then the two sides of the decomposition: see [`axes`].
type Axes = (DVector<f64>, DMatrix<f64>, DMatrix<f64>);

/// Singular value decomposition `s = u·√eig·vᵀ`: every eigenvalue, largest first,
/// then the first `ncp` columns of `u·√eig` (rows of `s`) and `v·√eig` (its columns).
///
/// nalgebra's SVD gives singular vectors accurate to only ~1e-7 here, while the
/// symmetric eigendecomposition of the small Gram matrix is accurate to ~1e-16.
fn axes(s: &DMatrix<f64>, ncp: usize) -> Result<Axes, String> {
    let scale = |mut m: DMatrix<f64>, eig: &DVector<f64>| {
        for (d, mut col) in m.column_iter_mut().enumerate() {
            col.scale_mut(eig[d].max(0.0).sqrt());
        }
        m
    };
    if s.nrows() >= s.ncols() {
        let (eig, v) = gram_axes(s, ncp)?;
        let left = s * &v;
        let right = scale(v, &eig);
        Ok((eig, left, right))
    } else {
        let (eig, u) = gram_axes(&s.transpose(), ncp)?;
        let right = s.transpose() * &u;
        let left = scale(u, &eig);
        Ok((eig, left, right))
    }
}

/// Eigenvalues of `sᵀs` (largest first, all of them) and its first `ncp` eigenvectors.
///
/// faer is several times faster here than nalgebra's `SymmetricEigen` on large matrices.
fn gram_axes(s: &DMatrix<f64>, ncp: usize) -> Result<(DVector<f64>, DMatrix<f64>), String> {
    let k = s.ncols();
    let gram = s.transpose() * s;
    let gram = faer::MatRef::from_column_major_slice(gram.as_slice(), k, k);
    let e = SelfAdjointEigen::new(gram, faer::Side::Lower).map_err(|_| "the decomposition did not converge")?;
    // faer sorts eigenvalues in ascending order.
    let eig = DVector::from_fn(k, |d, _| e.S().column_vector()[k - 1 - d]);
    let vectors = DMatrix::from_fn(k, ncp, |j, d| e.U()[(j, k - 1 - d)]);
    Ok((eig, vectors))
}

#[cfg(feature = "python")]
mod python {
    use crate::{Group, QualiSup, QuantiSup, SupProjection, Supplementary};
    use nalgebra::DMatrix;
    use numpy::ndarray::Array2;
    use numpy::{AllowTypeChange, PyArray1, PyArrayLike2, ToPyArray};
    use pyo3::exceptions::PyValueError;
    use pyo3::prelude::*;
    use pyo3::types::PyDict;

    type Rows<'py> = Vec<Vec<Bound<'py, PyAny>>>;

    fn to_numpy<'py>(py: Python<'py>, m: &DMatrix<f64>) -> Bound<'py, numpy::PyArray2<f64>> {
        Array2::from_shape_fn((m.nrows(), m.ncols()), |(i, j)| m[(i, j)]).to_pyarray(py)
    }

    fn to_matrix(a: &PyArrayLike2<'_, f64, AllowTypeChange>) -> DMatrix<f64> {
        let a = a.as_array();
        DMatrix::from_fn(a.nrows(), a.ncols(), |i, j| a[[i, j]])
    }

    /// Rows of values, read with `str()`, as category codes: a code is the
    /// position of the value among its variable's sorted levels.
    fn encode(rows: &Rows<'_>) -> PyResult<(DMatrix<usize>, Vec<Vec<String>>)> {
        let n = rows.len();
        let q = rows.first().map_or(0, Vec::len);
        let mut cells = Vec::with_capacity(n * q);
        for (i, row) in rows.iter().enumerate() {
            if row.len() != q {
                return Err(PyValueError::new_err(format!("row {i} has {} values, row 0 has {q}", row.len())));
            }
            for x in row {
                cells.push(x.str()?.to_string());
            }
        }
        let levels: Vec<Vec<String>> = (0..q)
            .map(|v| {
                let mut l: Vec<String> = (0..n).map(|i| cells[i * q + v].clone()).collect();
                l.sort();
                l.dedup();
                l
            })
            .collect();
        let codes = DMatrix::from_fn(n, q, |i, v| levels[v].binary_search(&cells[i * q + v]).expect("level listed above"));
        Ok((codes, levels))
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

    fn add_projection(py: Python<'_>, out: &Bound<'_, PyDict>, prefix: &str, s: &Option<SupProjection>) -> PyResult<()> {
        if let Some(s) = s {
            out.set_item(format!("{prefix}_coord"), to_numpy(py, &s.coord))?;
            out.set_item(format!("{prefix}_cos2"), to_numpy(py, &s.cos2))?;
        }
        Ok(())
    }

    fn add_sup(
        py: Python<'_>,
        out: &Bound<'_, PyDict>,
        quanti: &Option<QuantiSup>,
        quali: &Option<QualiSup>,
        levels: Option<&Vec<Vec<String>>>,
    ) -> PyResult<()> {
        if let Some(s) = quanti {
            out.set_item("quanti_sup_coord", to_numpy(py, &s.coord))?;
            out.set_item("quanti_sup_cor", to_numpy(py, &s.cor))?;
            out.set_item("quanti_sup_cos2", to_numpy(py, &s.cos2))?;
        }
        if let (Some(s), Some(levels)) = (quali, levels) {
            let categories: Vec<(usize, &str)> = s.categories.iter().map(|&(v, c)| (v, levels[v][c].as_str())).collect();
            out.set_item("quali_sup_categories", categories)?;
            out.set_item("quali_sup_coord", to_numpy(py, &s.coord))?;
            out.set_item("quali_sup_cos2", to_numpy(py, &s.cos2))?;
            out.set_item("quali_sup_v_test", to_numpy(py, &s.v_test))?;
            out.set_item("quali_sup_eta2", to_numpy(py, &s.eta2))?;
        }
        Ok(())
    }

    /// Correspondence analysis of a contingency table (any 2-D array-like).
    ///
    /// Returns a dict of numpy arrays: eig, row_coord, row_contrib, row_cos2,
    /// col_coord, col_contrib, col_cos2. Supplementary rows (`row_sup`, with the
    /// table's columns) and columns (`col_sup`, with the table's rows) add
    /// row_sup_coord, row_sup_cos2, col_sup_coord, col_sup_cos2.
    #[pyfunction]
    #[pyo3(signature = (table, ncp = 5, row_sup = None, col_sup = None))]
    fn ca<'py>(
        py: Python<'py>,
        table: PyArrayLike2<'py, f64, AllowTypeChange>,
        ncp: usize,
        row_sup: Option<PyArrayLike2<'py, f64, AllowTypeChange>>,
        col_sup: Option<PyArrayLike2<'py, f64, AllowTypeChange>>,
    ) -> PyResult<Bound<'py, PyDict>> {
        let (rs, cs) = (row_sup.as_ref().map(to_matrix), col_sup.as_ref().map(to_matrix));
        let res = crate::ca_with(&to_matrix(&table), ncp, rs.as_ref(), cs.as_ref()).map_err(PyValueError::new_err)?;
        let out = to_dict(py, &res.eig, &[
            ("row_coord", &res.row_coord),
            ("row_contrib", &res.row_contrib),
            ("row_cos2", &res.row_cos2),
            ("col_coord", &res.col_coord),
            ("col_contrib", &res.col_contrib),
            ("col_cos2", &res.col_cos2),
        ])?;
        add_projection(py, &out, "row_sup", &res.row_sup)?;
        add_projection(py, &out, "col_sup", &res.col_sup)?;
        Ok(out)
    }

    /// Principal component analysis (individuals in rows, variables in columns).
    ///
    /// With `scale=True` (the default) variables are
    /// standardised. Returns a dict of numpy arrays: eig, ind_coord,
    /// ind_contrib, ind_cos2, var_coord, var_cor, var_contrib, var_cos2.
    /// Supplementary numeric variables (`quanti_sup`, a 2-D array-like) add
    /// quanti_sup_coord, _cor, _cos2; supplementary qualitative ones (`quali_sup`,
    /// rows of values read with `str()`) add quali_sup_categories, _coord,
    /// _cos2, _v_test and _eta2.
    #[pyfunction]
    #[pyo3(signature = (data, scale = true, ncp = 5, quanti_sup = None, quali_sup = None))]
    fn pca<'py>(
        py: Python<'py>,
        data: PyArrayLike2<'py, f64, AllowTypeChange>,
        scale: bool,
        ncp: usize,
        quanti_sup: Option<PyArrayLike2<'py, f64, AllowTypeChange>>,
        quali_sup: Option<Rows<'py>>,
    ) -> PyResult<Bound<'py, PyDict>> {
        let quanti = quanti_sup.as_ref().map(to_matrix);
        let quali = quali_sup.as_ref().map(encode).transpose()?;
        let sup = Supplementary { quanti: quanti.as_ref(), quali: quali.as_ref().map(|(c, _)| c) };
        let res = crate::pca_with(&to_matrix(&data), scale, ncp, sup).map_err(PyValueError::new_err)?;
        let out = to_dict(py, &res.eig, &[
            ("ind_coord", &res.ind_coord),
            ("ind_contrib", &res.ind_contrib),
            ("ind_cos2", &res.ind_cos2),
            ("var_coord", &res.var_coord),
            ("var_cor", &res.var_cor),
            ("var_contrib", &res.var_contrib),
            ("var_cos2", &res.var_cos2),
        ])?;
        add_sup(py, &out, &res.quanti_sup, &res.quali_sup, quali.as_ref().map(|(_, l)| l))?;
        Ok(out)
    }

    /// Multiple correspondence analysis of qualitative data.
    ///
    /// `data` is a sequence of rows (a list of lists, a numpy array, a
    /// DataFrame's `.values`); each value is read with `str()`, so missing
    /// values form their own category. Returns a dict: eig, ind_coord,
    /// ind_contrib, ind_cos2, categories (a list of `(variable index, level)`),
    /// var_coord, var_contrib, var_cos2, var_v_test (one row per category) and
    /// eta2 (one row per variable). `quanti_sup` and `quali_sup` work as in `pca`.
    #[pyfunction]
    #[pyo3(signature = (data, ncp = 5, quanti_sup = None, quali_sup = None))]
    fn mca<'py>(
        py: Python<'py>,
        data: Rows<'py>,
        ncp: usize,
        quanti_sup: Option<PyArrayLike2<'py, f64, AllowTypeChange>>,
        quali_sup: Option<Rows<'py>>,
    ) -> PyResult<Bound<'py, PyDict>> {
        let (codes, levels) = encode(&data)?;
        let quanti = quanti_sup.as_ref().map(to_matrix);
        let quali = quali_sup.as_ref().map(encode).transpose()?;
        let sup = Supplementary { quanti: quanti.as_ref(), quali: quali.as_ref().map(|(c, _)| c) };
        let res = crate::mca_with(&codes, ncp, sup).map_err(PyValueError::new_err)?;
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
        add_sup(py, &out, &res.quanti_sup, &res.quali_sup, quali.as_ref().map(|(_, l)| l))?;
        Ok(out)
    }

    /// Multiple factor analysis of variables arranged in groups.
    ///
    /// `groups` is a sequence of tables with the same rows. `types` gives each
    /// group's type: "s" for standardised numeric variables (the
    /// default for every group), "c" for centred ones, "n" for qualitative
    /// variables (rows of values read with `str()`).
    ///
    /// Returns a dict: eig, ind_coord, ind_contrib, ind_cos2, ind_partial (one array
    /// per group), group_coord, group_contrib, group_cos2; variables (a list of
    /// `(group, column)`) with var_coord, var_cor, var_contrib, var_cos2; categories
    /// (a list of `(group, column, level)`) with cat_coord, cat_contrib, cat_cos2,
    /// cat_v_test; partial_axes (a list of `(group, dimension)` of the groups' own
    /// analyses) with axis_cor, axis_contrib. group_rv and group_lg compare the groups,
    /// their last row and column being the whole analysis. ind_within and
    /// ind_partial_within (one array per group) give each individual's percentage of the
    /// within inertia, inertia_ratio the between over total inertia of each dimension.
    /// `quanti_sup` and `quali_sup` work as in `pca`.
    #[pyfunction]
    #[pyo3(signature = (groups, types = None, ncp = 5, quanti_sup = None, quali_sup = None))]
    fn mfa<'py>(
        py: Python<'py>,
        groups: Vec<Bound<'py, PyAny>>,
        types: Option<Vec<String>>,
        ncp: usize,
        quanti_sup: Option<PyArrayLike2<'py, f64, AllowTypeChange>>,
        quali_sup: Option<Rows<'py>>,
    ) -> PyResult<Bound<'py, PyDict>> {
        let types = types.unwrap_or_else(|| vec!["s".into(); groups.len()]);
        if types.len() != groups.len() {
            return Err(PyValueError::new_err(format!("{} groups but {} types", groups.len(), types.len())));
        }
        let mut levels = Vec::with_capacity(groups.len()); // of each group's variables; empty when numeric
        let mut tables = Vec::with_capacity(groups.len());
        for (g, (group, kind)) in groups.iter().zip(&types).enumerate() {
            match kind.as_str() {
                "s" | "c" => {
                    let data = to_matrix(&group.extract::<PyArrayLike2<'_, f64, AllowTypeChange>>()?);
                    tables.push(Group::Quanti { data, scale: kind == "s" });
                    levels.push(Vec::new());
                }
                "n" => {
                    let (codes, l) = encode(&group.extract()?)?;
                    tables.push(Group::Quali(codes));
                    levels.push(l);
                }
                _ => return Err(PyValueError::new_err(format!("group {g}: type must be \"s\", \"c\" or \"n\", got \"{kind}\""))),
            }
        }
        let quanti = quanti_sup.as_ref().map(to_matrix);
        let quali = quali_sup.as_ref().map(encode).transpose()?;
        let sup = Supplementary { quanti: quanti.as_ref(), quali: quali.as_ref().map(|(c, _)| c) };
        let res = crate::mfa_with(&tables, ncp, sup).map_err(PyValueError::new_err)?;
        let out = to_dict(py, &res.eig, &[
            ("ind_coord", &res.ind_coord),
            ("ind_contrib", &res.ind_contrib),
            ("ind_cos2", &res.ind_cos2),
            ("group_coord", &res.group_coord),
            ("group_contrib", &res.group_contrib),
            ("group_cos2", &res.group_cos2),
            ("var_coord", &res.var_coord),
            ("var_cor", &res.var_cor),
            ("var_contrib", &res.var_contrib),
            ("var_cos2", &res.var_cos2),
            ("cat_coord", &res.cat_coord),
            ("cat_contrib", &res.cat_contrib),
            ("cat_cos2", &res.cat_cos2),
            ("cat_v_test", &res.cat_v_test),
            ("ind_within", &res.ind_within),
            ("group_lg", &res.group_lg),
            ("group_rv", &res.group_rv),
            ("axis_cor", &res.axis_cor),
            ("axis_contrib", &res.axis_contrib),
        ])?;
        for (key, per_group) in [("ind_partial", &res.ind_partial), ("ind_partial_within", &res.ind_partial_within)] {
            out.set_item(key, per_group.iter().map(|m| to_numpy(py, m)).collect::<Vec<_>>())?;
        }
        out.set_item("inertia_ratio", numpy::PyArray1::from_slice(py, res.inertia_ratio.as_slice()))?;
        out.set_item("partial_axes", &res.partial_axes)?;
        out.set_item("variables", &res.variables)?;
        let categories: Vec<(usize, usize, &str)> =
            res.categories.iter().map(|&(g, v, c)| (g, v, levels[g][v][c].as_str())).collect();
        out.set_item("categories", categories)?;
        add_sup(py, &out, &res.quanti_sup, &res.quali_sup, quali.as_ref().map(|(_, l)| l))?;
        Ok(out)
    }

    #[pymodule]
    fn facto_rs(m: &Bound<'_, PyModule>) -> PyResult<()> {
        m.add_function(wrap_pyfunction!(ca, m)?)?;
        m.add_function(wrap_pyfunction!(pca, m)?)?;
        m.add_function(wrap_pyfunction!(mca, m)?)?;
        m.add_function(wrap_pyfunction!(mfa, m)?)?;
        m.add("__version__", env!("CARGO_PKG_VERSION"))?;
        Ok(())
    }
}

#[cfg(feature = "wasm")]
mod wasm {
    use crate::{Group, QualiSup, QuantiSup, SupProjection, Supplementary};
    use nalgebra::DMatrix;
    use wasm_bindgen::prelude::*;

    /// Row-major flattening, the layout JavaScript code expects.
    fn flat(m: &DMatrix<f64>) -> Vec<f64> {
        m.transpose().as_slice().to_vec()
    }

    fn from_rows<T: nalgebra::Scalar + Copy>(values: &[T], n_rows: usize, n_cols: usize) -> Result<DMatrix<T>, String> {
        if values.len() != n_rows * n_cols {
            return Err(format!("expected {} values, got {}", n_rows * n_cols, values.len()));
        }
        Ok(DMatrix::from_row_slice(n_rows, n_cols, values))
    }

    /// An optional row-major matrix: none when it has no columns.
    fn optional<T: nalgebra::Scalar + Copy>(values: &[T], n_rows: usize, n_cols: usize) -> Result<Option<DMatrix<T>>, String> {
        if n_cols == 0 { Ok(None) } else { from_rows(values, n_rows, n_cols).map(Some) }
    }

    fn sup_field<T>(s: &Option<T>, f: impl Fn(&T) -> &DMatrix<f64>) -> Vec<f64> {
        s.as_ref().map_or_else(Vec::new, |s| flat(f(s)))
    }

    /// Supplementary variables' getters, shared by PCA and MCA results; empty when none were given.
    macro_rules! sup_getters {
        ($t:ty) => {
            #[wasm_bindgen]
            impl $t {
                #[wasm_bindgen(getter, js_name = quantiSupCoord)]
                pub fn quanti_sup_coord(&self) -> Vec<f64> { sup_field(&self.0.quanti_sup, |s: &QuantiSup| &s.coord) }
                #[wasm_bindgen(getter, js_name = quantiSupCor)]
                pub fn quanti_sup_cor(&self) -> Vec<f64> { sup_field(&self.0.quanti_sup, |s: &QuantiSup| &s.cor) }
                #[wasm_bindgen(getter, js_name = quantiSupCos2)]
                pub fn quanti_sup_cos2(&self) -> Vec<f64> { sup_field(&self.0.quanti_sup, |s: &QuantiSup| &s.cos2) }
                /// `[variable, code, variable, code, …]`, one pair per supplementary category.
                #[wasm_bindgen(getter, js_name = qualiSupCategories)]
                pub fn quali_sup_categories(&self) -> Vec<u32> {
                    self.0.quali_sup.as_ref().map_or_else(Vec::new, |s| {
                        s.categories.iter().flat_map(|&(v, c)| [v as u32, c as u32]).collect()
                    })
                }
                #[wasm_bindgen(getter, js_name = qualiSupCoord)]
                pub fn quali_sup_coord(&self) -> Vec<f64> { sup_field(&self.0.quali_sup, |s: &QualiSup| &s.coord) }
                #[wasm_bindgen(getter, js_name = qualiSupCos2)]
                pub fn quali_sup_cos2(&self) -> Vec<f64> { sup_field(&self.0.quali_sup, |s: &QualiSup| &s.cos2) }
                #[wasm_bindgen(getter, js_name = qualiSupVTest)]
                pub fn quali_sup_v_test(&self) -> Vec<f64> { sup_field(&self.0.quali_sup, |s: &QualiSup| &s.v_test) }
                #[wasm_bindgen(getter, js_name = qualiSupEta2)]
                pub fn quali_sup_eta2(&self) -> Vec<f64> { sup_field(&self.0.quali_sup, |s: &QualiSup| &s.eta2) }
            }
        };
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
        #[wasm_bindgen(getter, js_name = rowSupCoord)]
        pub fn row_sup_coord(&self) -> Vec<f64> { sup_field(&self.0.row_sup, |s: &SupProjection| &s.coord) }
        #[wasm_bindgen(getter, js_name = rowSupCos2)]
        pub fn row_sup_cos2(&self) -> Vec<f64> { sup_field(&self.0.row_sup, |s: &SupProjection| &s.cos2) }
        #[wasm_bindgen(getter, js_name = colSupCoord)]
        pub fn col_sup_coord(&self) -> Vec<f64> { sup_field(&self.0.col_sup, |s: &SupProjection| &s.coord) }
        #[wasm_bindgen(getter, js_name = colSupCos2)]
        pub fn col_sup_cos2(&self) -> Vec<f64> { sup_field(&self.0.col_sup, |s: &SupProjection| &s.cos2) }
    }

    /// Correspondence analysis of a row-major `n_rows` x `n_cols` table, with
    /// `n_row_sup` supplementary rows (`n_cols` values each) and `n_col_sup`
    /// supplementary columns (row-major, `n_rows` x `n_col_sup`); 0 for none.
    #[wasm_bindgen]
    #[allow(clippy::too_many_arguments)]
    pub fn ca(
        table: &[f64], n_rows: usize, n_cols: usize, ncp: usize,
        row_sup: &[f64], n_row_sup: usize, col_sup: &[f64], n_col_sup: usize,
    ) -> Result<CaResult, String> {
        let rows = if n_row_sup == 0 { None } else { Some(from_rows(row_sup, n_row_sup, n_cols)?) };
        let cols = optional(col_sup, n_rows, n_col_sup)?;
        crate::ca_with(&from_rows(table, n_rows, n_cols)?, ncp, rows.as_ref(), cols.as_ref()).map(CaResult)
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
    sup_getters!(PcaResult);

    /// Principal component analysis of a row-major `n_rows` x `n_cols` table, with
    /// `n_quanti` supplementary numeric variables and `n_quali` supplementary
    /// qualitative ones (category codes), both row-major with `n_rows` rows; 0 for none.
    #[wasm_bindgen]
    #[allow(clippy::too_many_arguments)]
    pub fn pca(
        data: &[f64], n_rows: usize, n_cols: usize, scale: bool, ncp: usize,
        quanti: &[f64], n_quanti: usize, quali: &[u32], n_quali: usize,
    ) -> Result<PcaResult, String> {
        let quanti = optional(quanti, n_rows, n_quanti)?;
        let quali = optional(quali, n_rows, n_quali)?.map(|m| m.map(|c| c as usize));
        let sup = Supplementary { quanti: quanti.as_ref(), quali: quali.as_ref() };
        crate::pca_with(&from_rows(data, n_rows, n_cols)?, scale, ncp, sup).map(PcaResult)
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
    sup_getters!(McaResult);

    /// Multiple correspondence analysis of a row-major `n_rows` x `n_vars` table of
    /// category codes; supplementary variables as in [`pca`].
    #[wasm_bindgen]
    #[allow(clippy::too_many_arguments)]
    pub fn mca(
        codes: &[u32], n_rows: usize, n_vars: usize, ncp: usize,
        quanti: &[f64], n_quanti: usize, quali: &[u32], n_quali: usize,
    ) -> Result<McaResult, String> {
        let m = from_rows(codes, n_rows, n_vars)?.map(|c| c as usize);
        let quanti = optional(quanti, n_rows, n_quanti)?;
        let quali = optional(quali, n_rows, n_quali)?.map(|m| m.map(|c| c as usize));
        let sup = Supplementary { quanti: quanti.as_ref(), quali: quali.as_ref() };
        crate::mca_with(&m, ncp, sup).map(McaResult)
    }

    /// Result of [`mfa`]; matrices come back row-major, `ncp` values per row.
    #[wasm_bindgen]
    pub struct MfaResult(crate::Mfa);

    #[wasm_bindgen]
    impl MfaResult {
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
        /// One individuals' matrix per group, one after the other.
        #[wasm_bindgen(getter, js_name = indPartial)]
        pub fn ind_partial(&self) -> Vec<f64> { self.0.ind_partial.iter().flat_map(flat).collect() }
        #[wasm_bindgen(getter, js_name = indWithin)]
        pub fn ind_within(&self) -> Vec<f64> { flat(&self.0.ind_within) }
        #[wasm_bindgen(getter, js_name = inertiaRatio)]
        pub fn inertia_ratio(&self) -> Vec<f64> { self.0.inertia_ratio.as_slice().to_vec() }
        /// Square, the last row and column being the whole analysis.
        #[wasm_bindgen(getter, js_name = groupLg)]
        pub fn group_lg(&self) -> Vec<f64> { flat(&self.0.group_lg) }
        #[wasm_bindgen(getter, js_name = groupRv)]
        pub fn group_rv(&self) -> Vec<f64> { flat(&self.0.group_rv) }
        /// `[group, dimension, group, dimension, …]`, one pair per partial axis.
        #[wasm_bindgen(getter, js_name = partialAxes)]
        pub fn partial_axes(&self) -> Vec<u32> { self.0.partial_axes.iter().flat_map(|&(g, d)| [g as u32, d as u32]).collect() }
        #[wasm_bindgen(getter, js_name = axisCor)]
        pub fn axis_cor(&self) -> Vec<f64> { flat(&self.0.axis_cor) }
        #[wasm_bindgen(getter, js_name = axisContrib)]
        pub fn axis_contrib(&self) -> Vec<f64> { flat(&self.0.axis_contrib) }
        #[wasm_bindgen(getter, js_name = groupCoord)]
        pub fn group_coord(&self) -> Vec<f64> { flat(&self.0.group_coord) }
        #[wasm_bindgen(getter, js_name = groupContrib)]
        pub fn group_contrib(&self) -> Vec<f64> { flat(&self.0.group_contrib) }
        #[wasm_bindgen(getter, js_name = groupCos2)]
        pub fn group_cos2(&self) -> Vec<f64> { flat(&self.0.group_cos2) }
        #[wasm_bindgen(getter, js_name = varCoord)]
        pub fn var_coord(&self) -> Vec<f64> { flat(&self.0.var_coord) }
        #[wasm_bindgen(getter, js_name = varCor)]
        pub fn var_cor(&self) -> Vec<f64> { flat(&self.0.var_cor) }
        #[wasm_bindgen(getter, js_name = varContrib)]
        pub fn var_contrib(&self) -> Vec<f64> { flat(&self.0.var_contrib) }
        #[wasm_bindgen(getter, js_name = varCos2)]
        pub fn var_cos2(&self) -> Vec<f64> { flat(&self.0.var_cos2) }
        /// `[group, column, code, …]`, three values per category row.
        #[wasm_bindgen(getter)]
        pub fn categories(&self) -> Vec<u32> {
            self.0.categories.iter().flat_map(|&(g, v, c)| [g as u32, v as u32, c as u32]).collect()
        }
        #[wasm_bindgen(getter, js_name = catCoord)]
        pub fn cat_coord(&self) -> Vec<f64> { flat(&self.0.cat_coord) }
        #[wasm_bindgen(getter, js_name = catContrib)]
        pub fn cat_contrib(&self) -> Vec<f64> { flat(&self.0.cat_contrib) }
        #[wasm_bindgen(getter, js_name = catCos2)]
        pub fn cat_cos2(&self) -> Vec<f64> { flat(&self.0.cat_cos2) }
        #[wasm_bindgen(getter, js_name = catVTest)]
        pub fn cat_v_test(&self) -> Vec<f64> { flat(&self.0.cat_v_test) }
    }
    sup_getters!(MfaResult);

    /// Multiple factor analysis of a row-major table of `n_rows` rows whose columns
    /// are arranged by group: `sizes` gives each group's number of columns, and
    /// `quali` is 1 for a group of category codes, 0 for a numeric one.
    /// Supplementary variables as in [`pca`].
    #[wasm_bindgen]
    #[allow(clippy::too_many_arguments)]
    pub fn mfa(
        data: &[f64], n_rows: usize, sizes: &[u32], quali: &[u8], scale: bool, ncp: usize,
        quanti_sup: &[f64], n_quanti: usize, quali_sup: &[u32], n_quali: usize,
    ) -> Result<MfaResult, String> {
        if quali.len() != sizes.len() {
            return Err(format!("{} groups but {} types", sizes.len(), quali.len()));
        }
        let table = from_rows(data, n_rows, sizes.iter().sum::<u32>() as usize)?;
        let mut start = 0;
        let groups: Vec<Group> = sizes
            .iter()
            .zip(quali)
            .map(|(&size, &is_quali)| {
                let block = table.columns(start, size as usize);
                start += size as usize;
                if is_quali == 1 { Group::Quali(block.map(|x| x as usize)) } else { Group::Quanti { data: block.into_owned(), scale } }
            })
            .collect();
        let quanti = optional(quanti_sup, n_rows, n_quanti)?;
        let codes = optional(quali_sup, n_rows, n_quali)?.map(|m| m.map(|c| c as usize));
        crate::mfa_with(&groups, ncp, Supplementary { quanti: quanti.as_ref(), quali: codes.as_ref() }).map(MfaResult)
    }
}
