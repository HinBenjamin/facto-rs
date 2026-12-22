//! Compare `mfa` with FactoMineR's `MFA()` (tests/data/make_reference.R).

use facto_rs::{Group, Mfa, Supplementary, mfa, mfa_with};
use nalgebra::DMatrix;
use serde_json::Value;

const TOL: f64 = 1e-8;

fn reference() -> Value {
    serde_json::from_str(include_str!("data/mfa.json")).unwrap()
}

fn matrix(v: &Value) -> DMatrix<f64> {
    let rows: Vec<Vec<f64>> = serde_json::from_value(v.clone()).unwrap();
    DMatrix::from_fn(rows.len(), rows[0].len(), |i, j| rows[i][j])
}

fn codes(v: &Value) -> DMatrix<usize> {
    matrix(v).map(|x| x as usize)
}

fn assert_close(name: &str, got: &DMatrix<f64>, want: &Value) {
    let want = matrix(want);
    assert_eq!(got.shape(), want.shape(), "{name}: shape");
    for (g, w) in got.iter().zip(want.iter()) {
        assert!((g - w).abs() < TOL * w.abs().max(1.0), "{name}: got {g}, FactoMineR {w}");
    }
}

/// Compares every output of the active analysis; returns the sign of each dimension.
fn check(case: &str, sup: Supplementary) -> (Mfa, impl Fn(&DMatrix<f64>) -> DMatrix<f64>) {
    let r = &reference()[case];
    let groups: Vec<Group> = r["groups"].as_array().unwrap().iter()
        .map(|g| match g["type"].as_str().unwrap() {
            "n" => Group::Quali(codes(&g["data"])),
            t => Group::Quanti { data: matrix(&g["data"]), scale: t == "s" },
        })
        .collect();
    let res = mfa_with(&groups, 50, sup).unwrap();
    let want = matrix(&r["ind_coord"]);
    assert_eq!(res.ind_coord.shape(), want.shape(), "{case}: dimensions");
    let sign: Vec<f64> = (0..want.ncols()).map(|d| res.ind_coord.column(d).dot(&want.column(d)).signum()).collect();
    let flip = move |m: &DMatrix<f64>| DMatrix::from_fn(m.nrows(), m.ncols(), |i, d| m[(i, d)] * sign[d]);

    for (g, w) in res.eig.iter().zip(r["eig"].as_array().unwrap()) {
        assert!((g - w.as_f64().unwrap()).abs() < TOL, "{case} eig: got {g}, FactoMineR {w}");
    }
    assert_close("ind_coord", &flip(&res.ind_coord), &r["ind_coord"]);
    assert_close("ind_contrib", &res.ind_contrib, &r["ind_contrib"]);
    assert_close("ind_cos2", &res.ind_cos2, &r["ind_cos2"]);
    assert_eq!(res.ind_partial.len(), groups.len());
    for (g, p) in res.ind_partial.iter().enumerate() {
        assert_close("ind_partial", &flip(p), &r["ind_partial"][g]);
    }
    for (g, p) in res.ind_partial_within.iter().enumerate() {
        assert_close("ind_partial_within", p, &r["ind_partial_within"][g]);
    }
    assert_close("ind_within", &res.ind_within, &r["ind_within"]);
    for (g, w) in res.inertia_ratio.iter().zip(r["inertia_ratio"].as_array().unwrap()) {
        assert!((g - w.as_f64().unwrap()).abs() < TOL, "{case} inertia_ratio: got {g}, FactoMineR {w}");
    }
    assert_close("group_lg", &res.group_lg, &r["group_lg"]);
    assert_close("group_rv", &res.group_rv, &r["group_rv"]);
    let axes: Vec<(usize, usize)> = serde_json::from_value(r["axes"].clone()).unwrap();
    assert_eq!(res.partial_axes, axes, "{case}: partial axes");
    // A partial axis has an arbitrary sign of its own.
    let (mut cor, want) = (flip(&res.axis_cor), matrix(&r["axis_cor"]));
    for (mut row, w) in cor.row_iter_mut().zip(want.row_iter()) {
        row *= row.dot(&w).signum();
    }
    assert_close("axis_cor", &cor, &r["axis_cor"]);
    assert_close("axis_contrib", &res.axis_contrib, &r["axis_contrib"]);
    assert_close("group_coord", &res.group_coord, &r["group_coord"]);
    assert_close("group_contrib", &res.group_contrib, &r["group_contrib"]);
    assert_close("group_cos2", &res.group_cos2, &r["group_cos2"]);
    assert_close("var_coord", &flip(&res.var_coord), &r["var"]["coord"]);
    assert_close("var_cor", &flip(&res.var_cor), &r["var"]["cor"]);
    assert_close("var_contrib", &res.var_contrib, &r["var"]["contrib"]);
    assert_close("var_cos2", &res.var_cos2, &r["var"]["cos2"]);
    if !r["cat"].is_null() {
        assert_close("cat_coord", &flip(&res.cat_coord), &r["cat"]["coord"]);
        assert_close("cat_contrib", &res.cat_contrib, &r["cat"]["contrib"]);
        assert_close("cat_cos2", &res.cat_cos2, &r["cat"]["cos2"]);
        assert_close("cat_v_test", &flip(&res.cat_v_test), &r["cat"]["v.test"]);
    }
    (res, flip)
}

#[test]
fn wine_with_supplementary_variables() {
    let r = &reference()["wine"];
    let (quanti, quali) = (matrix(&r["sup_quanti"]), codes(&r["sup_quali"]));
    let (res, flip) = check("wine", Supplementary { quanti: Some(&quanti), quali: Some(&quali) });
    assert_eq!(res.variables[4..6], [(0, 4), (1, 0)]);
    assert!(res.categories.is_empty());
    let (qt, ql) = (res.quanti_sup.unwrap(), res.quali_sup.unwrap());
    assert_close("sup coord", &flip(&qt.coord), &r["sup"]["quanti"]["coord"]);
    assert_close("sup cor", &flip(&qt.cor), &r["sup"]["quanti"]["cor"]);
    assert_close("sup cos2", &qt.cos2, &r["sup"]["quanti"]["cos2"]);
    assert_close("sup cat coord", &flip(&ql.coord), &r["sup"]["quali"]["coord"]);
    assert_close("sup cat cos2", &ql.cos2, &r["sup"]["quali"]["cos2"]);
    assert_close("sup cat v_test", &flip(&ql.v_test), &r["sup"]["quali"]["v.test"]);
}

#[test]
fn one_group_left_unstandardised() {
    let _ = check("wine_centred", Supplementary::default());
}

#[test]
fn numeric_and_qualitative_groups() {
    let (res, _) = check("poison", Supplementary::default());
    assert_eq!(res.variables, [(0, 0), (0, 1)]);
    // (group, variable of the group, code)
    assert_eq!(res.categories[..5], [(1, 0, 0), (1, 0, 1), (1, 1, 0), (1, 1, 1), (2, 0, 0)]);
}

#[test]
fn identical_groups_agree_perfectly() {
    let g = Group::Quanti { data: DMatrix::from_row_slice(4, 2, &[1.0, 2.0, 2.0, 1.0, 4.0, 3.0, 3.0, 7.0]), scale: true };
    let res = mfa(&[g.clone(), g], 2).unwrap();
    assert!(res.group_rv.iter().chain(res.inertia_ratio.iter()).all(|x| (x - 1.0).abs() < 1e-12));
    assert!(res.ind_within.iter().all(|x| x.is_finite()));
}

#[test]
fn rejects_bad_groups() {
    let num = |rows, v: &[f64]| Group::Quanti { data: DMatrix::from_row_slice(rows, v.len() / rows, v), scale: true };
    let ok = num(3, &[1.0, 2.0, 4.0]);
    let err = |groups: &[Group]| mfa(groups, 2).unwrap_err();
    assert_eq!(err(std::slice::from_ref(&ok)), "at least 2 groups are needed, got 1");
    assert_eq!(err(&[ok.clone(), num(2, &[1.0, 2.0])]), "group 1 must have 3 rows, got 2");
    assert_eq!(err(&[ok.clone(), num(3, &[])]), "group 1 has no variables");
    assert_eq!(err(&[ok.clone(), num(3, &[1.0, f64::NAN, 2.0])]), "group 1 must contain finite values");
    assert_eq!(err(&[ok.clone(), num(3, &[1.0, 5.0, 2.0, 5.0, 3.0, 5.0])]), "group 1: column 1 is constant");
    let quali = Group::Quali(DMatrix::from_row_slice(3, 1, &[2, 2, 2]));
    assert_eq!(err(&[ok, quali]), "group 1: variable 0 has a single category");
}
