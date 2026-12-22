//! Bindings between R and facto-rs. Each function returns a list, or the error
//! message as a string: R turns it into an error, with 1-based numbers.

use extendr_api::prelude::*;
use facto_rs::{Group, QualiSup, QuantiSup, SupProjection, Supplementary};
use nalgebra::DMatrix;

/// R matrices are column-major, like nalgebra's.
fn numbers(m: &RMatrix<f64>) -> DMatrix<f64> {
    DMatrix::from_column_slice(m.nrows(), m.ncols(), m.data())
}

fn codes(m: &RMatrix<i32>) -> DMatrix<usize> {
    DMatrix::from_iterator(m.nrows(), m.ncols(), m.data().iter().map(|&c| c as usize))
}

fn optional<T, U>(m: Nullable<T>, f: impl Fn(&T) -> U) -> Option<U> {
    match m {
        Nullable::NotNull(m) => Some(f(&m)),
        Nullable::Null => None,
    }
}

fn mat(m: &DMatrix<f64>) -> Robj {
    RMatrix::new_matrix(m.nrows(), m.ncols(), |i, j| m[(i, j)]).into_robj()
}

/// Indices as an R matrix, one row per item, counted from 1.
fn indices<const N: usize>(rows: &[[usize; N]]) -> Robj {
    RMatrix::new_matrix(rows.len(), N, |i, j| rows[i][j] as i32 + 1).into_robj()
}

fn projection(s: &Option<SupProjection>) -> Robj {
    s.as_ref().map_or(().into(), |s| list!(coord = mat(&s.coord), cos2 = mat(&s.cos2)).into())
}

fn quanti(s: &Option<QuantiSup>) -> Robj {
    s.as_ref().map_or(().into(), |s| list!(coord = mat(&s.coord), cor = mat(&s.cor), cos2 = mat(&s.cos2)).into())
}

fn quali(s: &Option<QualiSup>) -> Robj {
    s.as_ref().map_or(().into(), |s| {
        let categories: Vec<_> = s.categories.iter().map(|&(v, c)| [v, c]).collect();
        list!(categories = indices(&categories), coord = mat(&s.coord), cos2 = mat(&s.cos2), v_test = mat(&s.v_test), eta2 = mat(&s.eta2)).into()
    })
}

fn or_message(res: std::result::Result<List, String>) -> Robj {
    res.map_or_else(|message| message.into(), |list| list.into())
}

#[extendr]
fn rust_ca(table: RMatrix<f64>, ncp: i32, row_sup: Nullable<RMatrix<f64>>, col_sup: Nullable<RMatrix<f64>>) -> Robj {
    let (rows, cols) = (optional(row_sup, numbers), optional(col_sup, numbers));
    or_message(facto_rs::ca_with(&numbers(&table), ncp as usize, rows.as_ref(), cols.as_ref()).map(|r| {
        list!(
            eig = r.eig.as_slice(),
            row_coord = mat(&r.row_coord), row_contrib = mat(&r.row_contrib), row_cos2 = mat(&r.row_cos2),
            col_coord = mat(&r.col_coord), col_contrib = mat(&r.col_contrib), col_cos2 = mat(&r.col_cos2),
            row_sup = projection(&r.row_sup), col_sup = projection(&r.col_sup)
        )
    }))
}

#[extendr]
fn rust_pca(data: RMatrix<f64>, scale: bool, ncp: i32, quanti_sup: Nullable<RMatrix<f64>>, quali_sup: Nullable<RMatrix<i32>>) -> Robj {
    let (qt, ql) = (optional(quanti_sup, numbers), optional(quali_sup, codes));
    let sup = Supplementary { quanti: qt.as_ref(), quali: ql.as_ref() };
    or_message(facto_rs::pca_with(&numbers(&data), scale, ncp as usize, sup).map(|r| {
        list!(
            eig = r.eig.as_slice(),
            ind_coord = mat(&r.ind_coord), ind_contrib = mat(&r.ind_contrib), ind_cos2 = mat(&r.ind_cos2),
            var_coord = mat(&r.var_coord), var_cor = mat(&r.var_cor), var_contrib = mat(&r.var_contrib), var_cos2 = mat(&r.var_cos2),
            quanti_sup = quanti(&r.quanti_sup), quali_sup = quali(&r.quali_sup)
        )
    }))
}

#[extendr]
fn rust_mca(data: RMatrix<i32>, ncp: i32, quanti_sup: Nullable<RMatrix<f64>>, quali_sup: Nullable<RMatrix<i32>>) -> Robj {
    let (qt, ql) = (optional(quanti_sup, numbers), optional(quali_sup, codes));
    let sup = Supplementary { quanti: qt.as_ref(), quali: ql.as_ref() };
    or_message(facto_rs::mca_with(&codes(&data), ncp as usize, sup).map(|r| {
        let categories: Vec<_> = r.categories.iter().map(|&(v, c)| [v, c]).collect();
        list!(
            eig = r.eig.as_slice(),
            ind_coord = mat(&r.ind_coord), ind_contrib = mat(&r.ind_contrib), ind_cos2 = mat(&r.ind_cos2),
            categories = indices(&categories),
            var_coord = mat(&r.var_coord), var_contrib = mat(&r.var_contrib), var_cos2 = mat(&r.var_cos2), var_v_test = mat(&r.var_v_test),
            eta2 = mat(&r.eta2),
            quanti_sup = quanti(&r.quanti_sup), quali_sup = quali(&r.quali_sup)
        )
    }))
}

/// `groups`: integer matrices of codes for the types "n", numeric ones for "s" and "c".
#[extendr]
fn rust_mfa(groups: List, types: Vec<String>, ncp: i32, quanti_sup: Nullable<RMatrix<f64>>, quali_sup: Nullable<RMatrix<i32>>) -> Robj {
    let tables: std::result::Result<Vec<Group>, extendr_api::Error> = groups
        .values()
        .zip(&types)
        .map(|(g, kind)| {
            Ok(match kind.as_str() {
                "n" => Group::Quali(codes(&RMatrix::<i32>::try_from(&g)?)),
                kind => Group::Quanti { data: numbers(&RMatrix::<f64>::try_from(&g)?), scale: kind == "s" },
            })
        })
        .collect();
    let (qt, ql) = (optional(quanti_sup, numbers), optional(quali_sup, codes));
    let sup = Supplementary { quanti: qt.as_ref(), quali: ql.as_ref() };
    or_message(tables.map_err(|e| e.to_string()).and_then(|t| facto_rs::mfa_with(&t, ncp as usize, sup)).map(|r| {
        let variables: Vec<_> = r.variables.iter().map(|&(g, v)| [g, v]).collect();
        let categories: Vec<_> = r.categories.iter().map(|&(g, v, c)| [g, v, c]).collect();
        let axes: Vec<_> = r.partial_axes.iter().map(|&(g, d)| [g, d]).collect();
        list!(
            eig = r.eig.as_slice(),
            ind_coord = mat(&r.ind_coord), ind_contrib = mat(&r.ind_contrib), ind_cos2 = mat(&r.ind_cos2),
            ind_partial = List::from_values(r.ind_partial.iter().map(mat)),
            ind_within = mat(&r.ind_within),
            ind_partial_within = List::from_values(r.ind_partial_within.iter().map(mat)),
            inertia_ratio = r.inertia_ratio.as_slice(),
            group_coord = mat(&r.group_coord), group_contrib = mat(&r.group_contrib), group_cos2 = mat(&r.group_cos2),
            group_rv = mat(&r.group_rv), group_lg = mat(&r.group_lg),
            partial_axes = indices(&axes), axis_cor = mat(&r.axis_cor), axis_contrib = mat(&r.axis_contrib),
            variables = indices(&variables),
            var_coord = mat(&r.var_coord), var_cor = mat(&r.var_cor), var_contrib = mat(&r.var_contrib), var_cos2 = mat(&r.var_cos2),
            categories = indices(&categories),
            cat_coord = mat(&r.cat_coord), cat_contrib = mat(&r.cat_contrib), cat_cos2 = mat(&r.cat_cos2), cat_v_test = mat(&r.cat_v_test),
            quanti_sup = quanti(&r.quanti_sup), quali_sup = quali(&r.quali_sup)
        )
    }))
}

extendr_module! {
    mod factorust;
    fn rust_ca;
    fn rust_pca;
    fn rust_mca;
    fn rust_mfa;
}
