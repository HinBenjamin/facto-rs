//! Compare `pca` with FactoMineR::PCA on the `decathlon` data (tests/data/make_reference.R).

use facto_rs::pca;
use nalgebra::DMatrix;
use serde_json::Value;

const TOL: f64 = 1e-8;

fn case(name: &str) -> Value {
    let all: Value = serde_json::from_str(include_str!("data/decathlon_pca.json")).unwrap();
    all[name].clone()
}

fn matrix(v: &Value) -> DMatrix<f64> {
    let rows: Vec<Vec<f64>> = serde_json::from_value(v.clone()).unwrap();
    DMatrix::from_fn(rows.len(), rows[0].len(), |i, j| rows[i][j])
}

fn assert_close(name: &str, got: &DMatrix<f64>, want: &DMatrix<f64>) {
    assert_eq!(got.shape(), want.shape(), "{name}: shape");
    for (g, w) in got.iter().zip(want.iter()) {
        // Relative for the large unscaled eigenvalues and coordinates.
        assert!((g - w).abs() < TOL * w.abs().max(1.0), "{name}: got {g}, FactoMineR {w}");
    }
}

fn check(name: &str) {
    let r = case(name);
    let res = pca(&matrix(&r["table"]), r["scale"].as_bool().unwrap(), 50).unwrap();
    let eig: Vec<f64> = serde_json::from_value(r["eig"].clone()).unwrap();
    assert_close("eig", &DMatrix::from_column_slice(res.eig.len(), 1, res.eig.as_slice()), &DMatrix::from_column_slice(eig.len(), 1, &eig));

    // One sign per dimension, taken from the individuals, must also fit the variables.
    let want_ind = matrix(&r["ind_coord"]);
    let flip = |m: &DMatrix<f64>| {
        let mut m = m.clone();
        for d in 0..m.ncols() {
            if res.ind_coord.column(d).dot(&want_ind.column(d)) < 0.0 {
                m.column_mut(d).neg_mut();
            }
        }
        m
    };
    assert_close("ind_coord", &flip(&res.ind_coord), &want_ind);
    assert_close("var_coord", &flip(&res.var_coord), &matrix(&r["var_coord"]));
    assert_close("var_cor", &flip(&res.var_cor), &matrix(&r["var_cor"]));
    assert_close("ind_contrib", &res.ind_contrib, &matrix(&r["ind_contrib"]));
    assert_close("ind_cos2", &res.ind_cos2, &matrix(&r["ind_cos2"]));
    assert_close("var_contrib", &res.var_contrib, &matrix(&r["var_contrib"]));
    assert_close("var_cos2", &res.var_cos2, &matrix(&r["var_cos2"]));
}

#[test]
fn matches_factominer_scaled() {
    check("scaled");
}

#[test]
fn matches_factominer_unscaled() {
    check("unscaled");
}

#[test]
fn matches_factominer_with_fewer_rows_than_columns() {
    check("wide");
}

#[test]
fn ncp_is_capped_at_the_number_of_dimensions() {
    let res = pca(&matrix(&case("wide")["table"]), true, 50).unwrap();
    assert_eq!((res.eig.len(), res.ind_coord.ncols()), (5, 5));
    let res = pca(&matrix(&case("scaled")["table"]), true, 2).unwrap();
    assert_eq!((res.eig.len(), res.var_coord.ncols()), (10, 2));
}

#[test]
fn rejects_bad_data() {
    assert!(pca(&DMatrix::from_row_slice(1, 3, &[1.0, 2.0, 3.0]), true, 2).is_err());
    assert!(pca(&DMatrix::from_row_slice(2, 2, &[1.0, f64::NAN, 3.0, 4.0]), true, 2).is_err());
    let err = pca(&DMatrix::from_row_slice(3, 2, &[1.0, 5.0, 2.0, 5.0, 3.0, 5.0]), false, 2).unwrap_err();
    assert_eq!(err, "column 1 is constant");
}
