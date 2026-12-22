import json
from pathlib import Path

import numpy as np
import pytest

import facto_rs

DATA = Path(__file__).parent / "data"
REF = json.loads((DATA / "children_ca.json").read_text())
PCA_REF = json.loads((DATA / "decathlon_pca.json").read_text())
MCA_REF = json.loads((DATA / "poison_mca.json").read_text())
SUP_REF = json.loads((DATA / "supplementary.json").read_text())
MFA_REF = json.loads((DATA / "mfa.json").read_text())


def align(got, want):
    """Flip each dimension's sign to match FactoMineR (SVD signs are arbitrary)."""
    return got * np.sign(np.sum(got * want, axis=0))


def test_matches_factominer():
    res = facto_rs.ca(REF["table"], ncp=4)  # plain nested lists of ints are accepted
    np.testing.assert_allclose(res["eig"], REF["eig"], atol=1e-8)
    for side in ("row", "col"):
        want = np.array(REF[f"{side}_coord"])
        np.testing.assert_allclose(align(res[f"{side}_coord"], want), want, atol=1e-8)
        np.testing.assert_allclose(res[f"{side}_contrib"], REF[f"{side}_contrib"], atol=1e-8)
        np.testing.assert_allclose(res[f"{side}_cos2"], REF[f"{side}_cos2"], atol=1e-8)


def test_bad_table_raises_value_error():
    with pytest.raises(ValueError, match="row 1"):
        facto_rs.ca(np.array([[1, 2], [0, 0], [3, 4]]))


@pytest.mark.parametrize("case", ["scaled", "unscaled", "wide"])
def test_pca_matches_factominer(case):
    ref = PCA_REF[case]
    res = facto_rs.pca(np.array(ref["table"]), scale=ref["scale"], ncp=50)
    np.testing.assert_allclose(res["eig"], ref["eig"], rtol=1e-8)
    want = np.array(ref["ind_coord"])
    sign = np.sign(np.sum(res["ind_coord"] * want, axis=0))  # one sign per dimension
    np.testing.assert_allclose(res["ind_coord"] * sign, want, rtol=1e-8, atol=1e-8)
    for key in ("var_coord", "var_cor"):
        np.testing.assert_allclose(res[key] * sign, ref[key], rtol=1e-8, atol=1e-8)
    for key in ("ind_contrib", "ind_cos2", "var_contrib", "var_cos2"):
        np.testing.assert_allclose(res[key], ref[key], rtol=1e-8, atol=1e-8)


def test_pca_constant_column_raises_value_error():
    with pytest.raises(ValueError, match="column 1 is constant"):
        facto_rs.pca([[1, 5], [2, 5], [3, 5]])


@pytest.mark.parametrize("case", ["full", "wide"])
def test_mca_matches_factominer(case):
    ref = MCA_REF[case]
    # Give the levels as strings, as a DataFrame of answers would.
    rows = [[ref["levels"][v][c] for v, c in enumerate(row)] for row in ref["codes"]]
    res = facto_rs.mca(rows, ncp=50)
    assert res["categories"] == [(v, lvl) for v, lvls in enumerate(ref["levels"]) for lvl in lvls]
    np.testing.assert_allclose(res["eig"], ref["eig"], rtol=1e-8)
    want = np.array(ref["ind_coord"])
    sign = np.sign(np.sum(res["ind_coord"] * want, axis=0))
    np.testing.assert_allclose(res["ind_coord"] * sign, want, rtol=1e-8, atol=1e-8)
    for key in ("var_coord", "var_v_test"):
        np.testing.assert_allclose(res[key] * sign, ref[key], rtol=1e-8, atol=1e-8)
    for key in ("ind_contrib", "ind_cos2", "var_contrib", "var_cos2", "eta2"):
        np.testing.assert_allclose(res[key], ref[key], rtol=1e-8, atol=1e-8)


def test_mca_single_category_raises_value_error():
    with pytest.raises(ValueError, match="variable 1 has a single category"):
        facto_rs.mca([["a", "x"], ["b", "x"], ["a", "x"]])


def test_supplementary_elements_match_factominer():
    """One check per method; the Rust tests cover every output."""
    ref = SUP_REF["ca"]
    res = facto_rs.ca(ref["table"], ncp=50, row_sup=ref["row_sup"], col_sup=ref["col_sup"])
    sign = np.sign(np.sum(res["row_coord"] * np.array(ref["row_coord"]), axis=0))
    np.testing.assert_allclose(res["row_sup_coord"] * sign, ref["row_sup_coord"], atol=1e-8)
    np.testing.assert_allclose(res["col_sup_cos2"], ref["col_sup_cos2"], atol=1e-8)

    ref = SUP_REF["pca"]
    quali = [["Decastar" if c == 0 else "OlympicG"] for (c,) in ref["quali"]]
    res = facto_rs.pca(ref["data"], ncp=50, quanti_sup=ref["quanti"], quali_sup=quali)
    assert res["quali_sup_categories"] == [(0, "Decastar"), (0, "OlympicG")]
    np.testing.assert_allclose(res["quanti_sup_cos2"], ref["scaled"]["quanti_sup"]["cos2"], atol=1e-8)
    np.testing.assert_allclose(res["quali_sup_eta2"], ref["scaled"]["quali_sup"]["eta2"], atol=1e-8)

    ref = SUP_REF["mca"]
    res = facto_rs.mca(ref["codes"], ncp=50, quanti_sup=ref["quanti"], quali_sup=ref["quali"])
    np.testing.assert_allclose(res["quali_sup_cos2"], ref["quali_sup"]["cos2"], atol=1e-8)
    np.testing.assert_allclose(res["quanti_sup_cos2"], ref["quanti_sup"]["cos2"], atol=1e-8)


def test_mfa_matches_factominer_with_numeric_and_qualitative_groups():
    ref = MFA_REF["poison"]
    groups = [g["data"] for g in ref["groups"]]
    types = [g["type"] for g in ref["groups"]]
    groups[1] = [[f"level {c}" for c in row] for row in groups[1]]  # any value goes, as in mca()
    res = facto_rs.mfa(groups, types, ncp=50)
    sign = np.sign(np.sum(res["ind_coord"] * np.array(ref["ind_coord"]), axis=0))
    np.testing.assert_allclose(res["eig"], ref["eig"], atol=1e-8)
    np.testing.assert_allclose(res["ind_coord"] * sign, ref["ind_coord"], atol=1e-8)
    np.testing.assert_allclose(res["group_coord"], ref["group_coord"], atol=1e-8)
    np.testing.assert_allclose(res["var_cos2"], ref["var"]["cos2"], atol=1e-8)
    np.testing.assert_allclose(res["cat_contrib"], ref["cat"]["contrib"], atol=1e-7)
    assert len(res["ind_partial"]) == 4
    np.testing.assert_allclose(np.mean(res["ind_partial"], axis=0), res["ind_coord"], atol=1e-8)
    assert [list(axis) for axis in res["partial_axes"]] == ref["axes"]
    for key in ["ind_within", "inertia_ratio", "group_lg", "group_rv", "axis_contrib"]:
        np.testing.assert_allclose(res[key], ref[key], atol=1e-7)
    np.testing.assert_allclose(res["axis_cor"] ** 2, np.square(ref["axis_cor"]), atol=1e-8)
    np.testing.assert_allclose(np.sum(res["ind_partial_within"], axis=0), res["ind_within"], atol=1e-8)
    assert res["variables"] == [(0, 0), (0, 1)]
    assert res["categories"][:2] == [(1, 0, "level 0"), (1, 0, "level 1")]


def test_mfa_defaults_to_standardised_groups_and_takes_supplementary_variables():
    ref = MFA_REF["wine"]
    res = facto_rs.mfa([g["data"] for g in ref["groups"]], ncp=50, quanti_sup=ref["sup_quanti"], quali_sup=ref["sup_quali"])
    np.testing.assert_allclose(res["eig"], ref["eig"], atol=1e-8)
    np.testing.assert_allclose(res["quanti_sup_cos2"], ref["sup"]["quanti"]["cos2"], atol=1e-8)
    np.testing.assert_allclose(res["quali_sup_cos2"], ref["sup"]["quali"]["cos2"], atol=1e-8)


def test_mfa_rejects_bad_types():
    table = [[1.0], [2.0], [4.0]]
    with pytest.raises(ValueError, match="2 groups but 1 types"):
        facto_rs.mfa([table, table], ["s"])
    with pytest.raises(ValueError, match='group 1: type must be'):
        facto_rs.mfa([table, table], ["s", "x"])
