//! Compare supplementary elements with FactoMineR (tests/data/make_reference.R):
//! CA(children, row.sup, col.sup), PCA(decathlon, quanti.sup, quali.sup), MCA(poison, quanti.sup, quali.sup).

use facto_rs::{ca_with, mca_with, pca_with, Supplementary};
use nalgebra::DMatrix;
use serde_json::Value;

const TOL: f64 = 1e-8;

fn reference() -> Value {
    serde_json::from_str(include_str!("data/supplementary.json")).unwrap()
}

fn matrix(v: &Value) -> DMatrix<f64> {
    let rows: Vec<Vec<f64>> = serde_json::from_value(v.clone()).unwrap();
    DMatrix::from_fn(rows.len(), rows[0].len(), |i, j| rows[i][j])
}

fn codes(v: &Value) -> DMatrix<usize> {
    matrix(v).map(|x| x as usize)
}

fn assert_close(name: &str, got: &DMatrix<f64>, want: &DMatrix<f64>) {
    assert_eq!(got.shape(), want.shape(), "{name}: shape");
    for (g, w) in got.iter().zip(want.iter()) {
        assert!((g - w).abs() < TOL * w.abs().max(1.0), "{name}: got {g}, FactoMineR {w}");
    }
}

/// Flips each dimension of `m` whose active coordinates disagree in sign with FactoMineR's.
fn flip(m: &DMatrix<f64>, active: &DMatrix<f64>, want_active: &DMatrix<f64>) -> DMatrix<f64> {
    let mut m = m.clone();
    for d in 0..m.ncols() {
        if active.column(d).dot(&want_active.column(d)) < 0.0 {
            m.column_mut(d).neg_mut();
        }
    }
    m
}

#[test]
fn ca_rows_and_columns() {
    let r = &reference()["ca"];
    let res = ca_with(&matrix(&r["table"]), 50, Some(&matrix(&r["row_sup"])), Some(&matrix(&r["col_sup"]))).unwrap();
    let want = matrix(&r["row_coord"]);
    let (rows, cols) = (res.row_sup.unwrap(), res.col_sup.unwrap());
    assert_close("row_sup coord", &flip(&rows.coord, &res.row_coord, &want), &matrix(&r["row_sup_coord"]));
    assert_close("row_sup cos2", &rows.cos2, &matrix(&r["row_sup_cos2"]));
    assert_close("col_sup coord", &flip(&cols.coord, &res.row_coord, &want), &matrix(&r["col_sup_coord"]));
    assert_close("col_sup cos2", &cols.cos2, &matrix(&r["col_sup_cos2"]));
}

fn check_pca(case: &str) {
    let all = reference();
    let r = &all["pca"];
    let c = &r[case];
    let (quanti, quali) = (matrix(&r["quanti"]), codes(&r["quali"]));
    let sup = Supplementary { quanti: Some(&quanti), quali: Some(&quali) };
    let res = pca_with(&matrix(&r["data"]), c["scale"].as_bool().unwrap(), 50, sup).unwrap();
    let want = matrix(&c["ind_coord"]);
    let (qt, ql) = (res.quanti_sup.unwrap(), res.quali_sup.unwrap());
    assert_close("quanti coord", &flip(&qt.coord, &res.ind_coord, &want), &matrix(&c["quanti_sup"]["coord"]));
    assert_close("quanti cor", &flip(&qt.cor, &res.ind_coord, &want), &matrix(&c["quanti_sup"]["cor"]));
    assert_close("quanti cos2", &qt.cos2, &matrix(&c["quanti_sup"]["cos2"]));
    assert_eq!(ql.categories, vec![(0, 0), (0, 1)]);
    assert_close("quali coord", &flip(&ql.coord, &res.ind_coord, &want), &matrix(&c["quali_sup"]["coord"]));
    assert_close("quali v_test", &flip(&ql.v_test, &res.ind_coord, &want), &matrix(&c["quali_sup"]["v_test"]));
    assert_close("quali cos2", &ql.cos2, &matrix(&c["quali_sup"]["cos2"]));
    assert_close("quali eta2", &ql.eta2, &matrix(&c["quali_sup"]["eta2"]));
}

#[test]
fn pca_variables_scaled() {
    check_pca("scaled");
}

#[test]
fn pca_variables_unscaled() {
    check_pca("unscaled");
}

#[test]
fn mca_variables() {
    let r = &reference()["mca"];
    let (quanti, quali) = (matrix(&r["quanti"]), codes(&r["quali"]));
    let res = mca_with(&codes(&r["codes"]), 50, Supplementary { quanti: Some(&quanti), quali: Some(&quali) }).unwrap();
    let want = matrix(&r["ind_coord"]);
    let (qt, ql) = (res.quanti_sup.unwrap(), res.quali_sup.unwrap());
    assert_close("quanti coord", &flip(&qt.coord, &res.ind_coord, &want), &matrix(&r["quanti_sup"]["coord"]));
    assert_close("quanti cos2", &qt.cos2, &matrix(&r["quanti_sup"]["cos2"]));
    assert_close("quali coord", &flip(&ql.coord, &res.ind_coord, &want), &matrix(&r["quali_sup"]["coord"]));
    assert_close("quali v_test", &flip(&ql.v_test, &res.ind_coord, &want), &matrix(&r["quali_sup"]["v_test"]));
    assert_close("quali cos2", &ql.cos2, &matrix(&r["quali_sup"]["cos2"]));
    assert_close("quali eta2", &ql.eta2, &matrix(&r["quali_sup"]["eta2"]));
}

#[test]
fn rejects_bad_supplementary_data() {
    let data = DMatrix::from_row_slice(3, 2, &[1.0, 2.0, 2.0, 1.0, 3.0, 5.0]);
    let short = DMatrix::from_row_slice(2, 1, &[1.0, 2.0]);
    let err = pca_with(&data, true, 2, Supplementary { quanti: Some(&short), quali: None }).unwrap_err();
    assert_eq!(err, "supplementary variables must have 3 rows, got 2");
    let constant = DMatrix::from_row_slice(3, 1, &[4.0, 4.0, 4.0]);
    let err = pca_with(&data, true, 2, Supplementary { quanti: Some(&constant), quali: None }).unwrap_err();
    assert_eq!(err, "supplementary variable 0 is constant");
    let table = DMatrix::from_row_slice(2, 2, &[1.0, 2.0, 3.0, 1.0]);
    let empty = DMatrix::from_row_slice(1, 2, &[0.0, 0.0]);
    assert_eq!(ca_with(&table, 2, Some(&empty), None).unwrap_err(), "supplementary row 0 is empty");
}
