//! Compare `ca` with FactoMineR::CA on the `children` data (tests/data/make_reference.R).

use facto_rs::ca;
use nalgebra::DMatrix;
use serde_json::Value;

const TOL: f64 = 1e-8;

fn reference() -> Value {
    serde_json::from_str(include_str!("data/children_ca.json")).unwrap()
}

fn matrix(v: &Value) -> DMatrix<f64> {
    let rows: Vec<Vec<f64>> = serde_json::from_value(v.clone()).unwrap();
    DMatrix::from_fn(rows.len(), rows[0].len(), |i, j| rows[i][j])
}

fn assert_close(name: &str, got: &DMatrix<f64>, want: &DMatrix<f64>) {
    assert_eq!(got.shape(), want.shape(), "{name}: shape");
    for (g, w) in got.iter().zip(want.iter()) {
        assert!((g - w).abs() < TOL, "{name}: got {g}, FactoMineR {w}");
    }
}

/// Coordinates are defined up to the sign of each dimension.
fn assert_close_up_to_sign(name: &str, got: &DMatrix<f64>, want: &DMatrix<f64>) {
    let mut aligned = got.clone();
    for d in 0..got.ncols() {
        if got.column(d).dot(&want.column(d)) < 0.0 {
            aligned.column_mut(d).neg_mut();
        }
    }
    assert_close(name, &aligned, want);
}

#[test]
fn matches_factominer_on_children() {
    let r = reference();
    let res = ca(&matrix(&r["table"]), 4).unwrap();

    let eig: Vec<f64> = serde_json::from_value(r["eig"].clone()).unwrap();
    assert_close("eig", &DMatrix::from_column_slice(4, 1, res.eig.as_slice()), &DMatrix::from_vec(4, 1, eig));
    assert_close_up_to_sign("row_coord", &res.row_coord, &matrix(&r["row_coord"]));
    assert_close_up_to_sign("col_coord", &res.col_coord, &matrix(&r["col_coord"]));
    assert_close("row_contrib", &res.row_contrib, &matrix(&r["row_contrib"]));
    assert_close("col_contrib", &res.col_contrib, &matrix(&r["col_contrib"]));
    assert_close("row_cos2", &res.row_cos2, &matrix(&r["row_cos2"]));
    assert_close("col_cos2", &res.col_cos2, &matrix(&r["col_cos2"]));
}

#[test]
fn ncp_is_capped_at_the_number_of_dimensions() {
    let res = ca(&matrix(&reference()["table"]), 50).unwrap();
    assert_eq!(res.row_coord.ncols(), 4);
    assert_eq!(res.eig.len(), 4);
}

#[test]
fn rejects_bad_tables() {
    assert!(ca(&DMatrix::from_row_slice(1, 3, &[1.0, 2.0, 3.0]), 2).is_err());
    assert!(ca(&DMatrix::from_row_slice(2, 2, &[1.0, -2.0, 3.0, 4.0]), 2).is_err());
    assert!(ca(&DMatrix::from_row_slice(2, 2, &[1.0, f64::NAN, 3.0, 4.0]), 2).is_err());
    let err = ca(&DMatrix::from_row_slice(3, 2, &[1.0, 2.0, 0.0, 0.0, 3.0, 4.0]), 2).unwrap_err();
    assert!(err.contains("row 1"), "{err}");
}

#[test]
fn wide_table_matches_transposed_tall_table() {
    // rows < cols takes the other branch: CA(tᵀ) swaps the roles of rows and columns.
    let t = matrix(&reference()["table"]);
    let tall = ca(&t, 4).unwrap();
    let wide = ca(&t.transpose(), 4).unwrap();
    assert_close("eig", &DMatrix::from_column_slice(4, 1, wide.eig.as_slice()), &DMatrix::from_column_slice(4, 1, tall.eig.as_slice()));
    assert_close_up_to_sign("row_coord", &wide.row_coord, &tall.col_coord);
    assert_close_up_to_sign("col_coord", &wide.col_coord, &tall.row_coord);
    assert_close("row_cos2", &wide.row_cos2, &tall.col_cos2);
    assert_close("col_contrib", &wide.col_contrib, &tall.row_contrib);
}
