import json
from pathlib import Path

import numpy as np
import pytest

import facto_rs

DATA = Path(__file__).parent / "data"
REF = json.loads((DATA / "children_ca.json").read_text())
PCA_REF = json.loads((DATA / "decathlon_pca.json").read_text())
MCA_REF = json.loads((DATA / "poison_mca.json").read_text())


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
