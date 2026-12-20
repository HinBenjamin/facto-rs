//! Compare `mca` with FactoMineR::MCA on the `poison` data (tests/data/make_reference.R).

use facto_rs::mca;
use nalgebra::DMatrix;
use serde_json::Value;

const TOL: f64 = 1e-8;

fn case(name: &str) -> Value {
    let all: Value = serde_json::from_str(include_str!("data/poison_mca.json")).unwrap();
    all[name].clone()
}

fn matrix(v: &Value) -> DMatrix<f64> {
    let rows: Vec<Vec<f64>> = serde_json::from_value(v.clone()).unwrap();
    DMatrix::from_fn(rows.len(), rows[0].len(), |i, j| rows[i][j])
}

fn codes(v: &Value) -> DMatrix<usize> {
    let rows: Vec<Vec<usize>> = serde_json::from_value(v.clone()).unwrap();
    DMatrix::from_fn(rows.len(), rows[0].len(), |i, j| rows[i][j])
}

fn assert_close(name: &str, got: &DMatrix<f64>, want: &DMatrix<f64>) {
    assert_eq!(got.shape(), want.shape(), "{name}: shape");
    for (g, w) in got.iter().zip(want.iter()) {
        assert!((g - w).abs() < TOL * w.abs().max(1.0), "{name}: got {g}, FactoMineR {w}");
    }
}

fn check(name: &str) {
    let r = case(name);
    let res = mca(&codes(&r["codes"]), 50).unwrap();
    let eig: Vec<f64> = serde_json::from_value(r["eig"].clone()).unwrap();
    assert_close("eig", &DMatrix::from_column_slice(res.eig.len(), 1, res.eig.as_slice()), &DMatrix::from_column_slice(eig.len(), 1, &eig));

    // One sign per dimension, taken from the individuals, must also fit the categories.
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
    assert_close("var_v_test", &flip(&res.var_v_test), &matrix(&r["var_v_test"]));
    assert_close("ind_contrib", &res.ind_contrib, &matrix(&r["ind_contrib"]));
    assert_close("ind_cos2", &res.ind_cos2, &matrix(&r["ind_cos2"]));
    assert_close("var_contrib", &res.var_contrib, &matrix(&r["var_contrib"]));
    assert_close("var_cos2", &res.var_cos2, &matrix(&r["var_cos2"]));
    assert_close("eta2", &res.eta2, &matrix(&r["eta2"]));
}

#[test]
fn matches_factominer() {
    check("full");
}

#[test]
fn matches_factominer_with_fewer_individuals_than_categories() {
    check("wide");
}

#[test]
fn categories_follow_variables_then_codes() {
    // Codes need not start at 0 or be contiguous.
    let res = mca(&DMatrix::from_row_slice(4, 2, &[7, 1, 3, 1, 7, 0, 3, 0]), 5).unwrap();
    assert_eq!(res.categories, vec![(0, 3), (0, 7), (1, 0), (1, 1)]);
    assert_eq!(res.eig.len(), 2); // min(n - 1, K - Q)
}

#[test]
fn rejects_bad_data() {
    assert!(mca(&DMatrix::from_row_slice(1, 2, &[0, 1]), 2).is_err());
    let err = mca(&DMatrix::from_row_slice(3, 2, &[0, 5, 1, 5, 0, 5]), 2).unwrap_err();
    assert_eq!(err, "variable 1 has a single category");
}
