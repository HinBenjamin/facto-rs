import json
from pathlib import Path

import numpy as np
import pytest

import facto_rs

REF = json.loads((Path(__file__).parent / "data" / "children_ca.json").read_text())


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
