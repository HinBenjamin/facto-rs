"""The formulas of METHODS.md, written in numpy with the same notation, against the library."""

import re
from pathlib import Path

import facto_rs
import numpy as np

REFERENCE = (Path(__file__).parents[1] / "REFERENCE.md").read_text(encoding="utf-8")

rng = np.random.default_rng(0)
N = 30
X = rng.normal(size=(N, 5)) @ rng.normal(size=(5, 5)) + 3
MORE = rng.normal(size=(N, 2)) + X[:, :2]
ANSWERS = np.column_stack([rng.integers(0, k, N) for k in (2, 3, 4)])
ORIGIN = rng.integers(0, 3, (N, 1))


def decompose(s, dims):
    u, root, vt = np.linalg.svd(s, full_matrices=False)
    return root[:dims] ** 2, u[:, :dims], vt[:dims].T


def same(res, expected, signs=1):
    """`signs`: of each dimension, for the outputs that change sign with it."""
    for key, value in expected.items():
        np.testing.assert_allclose(res[key] * signs, value, atol=1e-9, err_msg=key)


def signs_of(got, want):
    return np.sign((got * want).sum(axis=0))


def disjunctive(codes):
    return np.column_stack([codes[:, q] == k for q in range(codes.shape[1]) for k in np.unique(codes[:, q])]).astype(float)


def standardise(x):
    return (x - x.mean(axis=0)) / x.std(axis=0)


def quanti_sup(x, f, eig):
    return (x - x.mean(axis=0)).T @ f / N / (x.std(axis=0)[:, None] * np.sqrt(eig))


def v_test(mean, eig, nk):
    return mean / np.sqrt(eig) * np.sqrt((N - 1) * nk / (N - nk))[:, None]


def ca(x):
    p = x / x.sum()
    r, c = p.sum(axis=1), p.sum(axis=0)
    eig, u, v = decompose((p - np.outer(r, c)) / np.sqrt(np.outer(r, c)), min(x.shape) - 1)
    f, g = u * np.sqrt(eig / r[:, None]), v * np.sqrt(eig / c[:, None])
    di = ((p / r[:, None] - c) ** 2 / c).sum(axis=1)
    dj = ((p / c - r[:, None]) ** 2 / r[:, None]).sum(axis=0)
    unsigned = dict(
        eig=eig, row_contrib=100 * r[:, None] * f**2 / eig, col_contrib=100 * c[:, None] * g**2 / eig,
        row_cos2=f**2 / di[:, None], col_cos2=g**2 / dj[:, None],
    )
    return c, unsigned, dict(row_coord=f, col_coord=g)


def test_ca():
    x, row = rng.integers(1, 40, (6, 4)).astype(float), rng.integers(1, 40, (2, 4)).astype(float)
    res = facto_rs.ca(x, 9, row_sup=row)
    c, unsigned, signed = ca(x)
    same(res, unsigned)
    same(res, signed, signs_of(res["row_coord"], signed["row_coord"]))
    expected = np.outer(x.sum(axis=1), x.sum(axis=0)) / x.sum()
    np.testing.assert_allclose(res["eig"].sum(), ((x - expected) ** 2 / expected).sum() / x.sum())
    profile = row / row.sum(axis=1, keepdims=True)
    f = profile @ res["col_coord"] / np.sqrt(res["eig"])
    same(res, dict(row_sup_coord=f, row_sup_cos2=f**2 / ((profile - c) ** 2 / c).sum(axis=1, keepdims=True)))


def test_ca_by_hand():
    res = facto_rs.ca([[30, 10], [10, 30]])
    same(res, dict(eig=[0.25], row_contrib=[[50], [50]], col_cos2=[[1], [1]]))
    np.testing.assert_allclose(abs(res["row_coord"]), 0.5)
    np.testing.assert_allclose(abs(res["col_coord"]), 0.5)


def test_pca():
    for scale in (True, False):
        res = facto_rs.pca(X, scale, 9, quanti_sup=MORE, quali_sup=ORIGIN)
        z = standardise(X) if scale else X - X.mean(axis=0)
        sd = 1 if scale else X.std(axis=0)[:, None]
        eig, u, v = decompose(z / np.sqrt(N), 5)
        f, g = np.sqrt(N) * u * np.sqrt(eig), v * np.sqrt(eig)
        s = signs_of(res["ind_coord"], f)
        same(res, dict(
            eig=eig, ind_contrib=100 * f**2 / (N * eig), ind_cos2=f**2 / (z**2).sum(axis=1, keepdims=True),
            var_contrib=100 * g**2 / eig, var_cos2=(g / sd) ** 2,
        ))
        cor = quanti_sup(MORE, f, eig)
        y = disjunctive(ORIGIN)
        nk = y.sum(axis=0)
        mean = y.T @ f / nk[:, None]
        same(res, dict(
            ind_coord=f, var_coord=g, var_cor=g / sd, quanti_sup_cor=cor,
            quanti_sup_coord=cor if scale else cor * MORE.std(axis=0)[:, None],
            quali_sup_coord=mean, quali_sup_v_test=v_test(mean, eig, nk),
        ), s)
        same(res, dict(
            quali_sup_cos2=mean**2 / ((y.T @ z / nk[:, None]) ** 2).sum(axis=1, keepdims=True),
            quali_sup_eta2=(nk[:, None] / N * mean**2 / eig).sum(axis=0, keepdims=True),
        ))


def test_mca():
    res = facto_rs.mca(ANSWERS, 99, quanti_sup=MORE, quali_sup=ORIGIN)
    y = disjunctive(ANSWERS)
    n_vars, n_cats, nk = 3, y.shape[1], y.sum(axis=0)
    dims = min(N - 1, n_cats - n_vars)
    _, unsigned, signed = ca(y)
    first = {k.replace("row", "ind").replace("col", "var"): v[..., :dims] for k, v in (unsigned | signed).items()}
    f, g, eig = first.pop("ind_coord"), first.pop("var_coord"), first["eig"]
    s = signs_of(res["ind_coord"], f)
    same(res, first)
    np.testing.assert_allclose(res["eig"].sum(), n_cats / n_vars - 1)
    variable = np.array([q for q, _ in res["categories"]])
    same(res, dict(eta2=[(nk[:, None] / N * g**2)[variable == q].sum(axis=0) for q in range(n_vars)]))
    y = disjunctive(ORIGIN)
    ns = y.sum(axis=0)
    mean = y.T @ f / ns[:, None]
    same(res, dict(
        ind_coord=f, var_coord=g, var_v_test=g * np.sqrt((N - 1) * nk / (N - nk))[:, None],
        quanti_sup_coord=quanti_sup(MORE, f, eig),
        quali_sup_coord=mean / np.sqrt(eig), quali_sup_v_test=v_test(mean, eig, ns),
    ), s)
    same(res, dict(
        quali_sup_cos2=mean**2 / (eig * (N / ns[:, None] - 1)),
        quali_sup_eta2=(ns[:, None] / N * mean**2 / eig).sum(axis=0, keepdims=True),
    ))


def test_mfa():
    res = facto_rs.mfa([X[:, :3], X[:, 3:], ANSWERS], ["s", "c", "n"], 6, quanti_sup=MORE, quali_sup=ORIGIN)
    y = disjunctive(ANSWERS)
    nk = y.sum(axis=0)
    blocks = [
        standardise(X[:, :3]) / np.sqrt(N),
        (X[:, 3:] - X[:, 3:].mean(axis=0)) / np.sqrt(N),
        (y - nk / N) / np.sqrt(nk * ANSWERS.shape[1]),
    ]
    own = [decompose(b, 6) for b in blocks]
    parts = [b / np.sqrt(e[0]) for b, (e, _, _) in zip(blocks, own)]
    s = np.hstack(parts)
    dims = min(N - 1, s.shape[1] - ANSWERS.shape[1])
    np.testing.assert_allclose(res["eig"], decompose(s, dims)[0], atol=1e-12)
    assert res["eig"][0] <= 3
    eig, u, v = decompose(s, 6)
    f = np.sqrt(N) * u * np.sqrt(eig)
    signs = signs_of(res["ind_coord"], f)
    contrib = 100 * v**2
    same(res, dict(
        ind_contrib=100 * f**2 / (N * eig), ind_cos2=f**2 / (N * (s**2).sum(axis=1, keepdims=True)),
        var_contrib=contrib[:5], cat_contrib=contrib[5:],
    ))

    first = np.repeat([own[0][0][0], own[1][0][0]], [3, 2])[:, None]
    g = v[:5] * np.sqrt(eig * first)
    cor = g / np.concatenate([np.ones(3), X[:, 3:].std(axis=0)])[:, None]
    mean = y.T @ f / nk[:, None]
    dist = N * ((y.T @ s / nk[:, None]) ** 2).sum(axis=1, keepdims=True)
    same(res, dict(ind_coord=f, var_coord=g, var_cor=cor, cat_coord=mean, cat_v_test=v_test(mean, eig, nk),
                   quanti_sup_coord=quanti_sup(MORE, f, eig)), signs)
    same(res, dict(var_cos2=cor**2, cat_cos2=mean**2 / dist))
    o = disjunctive(ORIGIN)
    no = o.sum(axis=0)
    sup = o.T @ f / no[:, None]
    same(res, dict(quali_sup_coord=sup, quali_sup_v_test=v_test(sup, eig, no)), signs)
    same(res, dict(
        quali_sup_cos2=sup**2 / (N * ((o.T @ s / no[:, None]) ** 2).sum(axis=1, keepdims=True)),
        quali_sup_eta2=(no[:, None] / N * sup**2 / eig).sum(axis=0, keepdims=True),
    ))

    slices = [slice(0, 3), slice(3, 5), slice(5, None)]
    partial = np.array([3 * np.sqrt(N) * p @ v[c] for p, c in zip(parts, slices)])
    np.testing.assert_allclose(partial.mean(axis=0), f, atol=1e-9)
    np.testing.assert_allclose(np.array(res["ind_partial"]) * signs, partial, atol=1e-9)
    gaps = (partial - f) ** 2
    within = gaps.sum(axis=(0, 1))
    same(res | {"ind_partial_within": np.array(res["ind_partial_within"])}, dict(
        ind_partial_within=100 * gaps / within, ind_within=100 * gaps.sum(axis=0) / within,
        inertia_ratio=3 * N * eig / (3 * N * eig + within),
    ))

    lg = np.array([[((p.T @ q) ** 2).sum() for q in parts] for p in parts])
    coord = np.array([eig * (v[c] ** 2).sum(axis=0) for c in slices])
    same(res, dict(
        group_contrib=[contrib[c].sum(axis=0) for c in slices], group_coord=coord,
        group_cos2=coord**2 / np.diag(lg)[:, None],
    ))
    whole = lg.sum(axis=1) / eig[0]
    lg = np.block([[lg, whole[:, None]], [whole[None, :], np.full((1, 1), lg.sum() / eig[0] ** 2)]])
    same(res, dict(group_lg=lg, group_rv=lg / np.sqrt(np.outer(np.diag(lg), np.diag(lg)))))

    axis_cor = np.array([own[k][1][:, a] @ u for k, a in res["partial_axes"]])
    weight = np.array([own[k][0][a] / own[k][0][0] for k, a in res["partial_axes"]])[:, None]
    same(res, dict(axis_contrib=100 * weight * axis_cor**2 / eig))
    np.testing.assert_allclose(res["axis_cor"] ** 2, axis_cor**2, atol=1e-9)


def test_reference_lists_every_result():
    sup = dict(quanti_sup=MORE, quali_sup=ORIGIN)
    table = rng.integers(1, 40, (4, 4))
    results = [
        facto_rs.ca(table, row_sup=table, col_sup=table), facto_rs.pca(X, **sup), facto_rs.mca(ANSWERS, **sup),
        facto_rs.mfa([X, ANSWERS], ["s", "n"], **sup),
    ]
    listed = set(re.findall(r"`(\w+)`", REFERENCE[REFERENCE.index("## Results"):REFERENCE.index("## Differences")]))
    returned = set().union(*results)
    assert returned <= listed
    assert listed <= returned | {"ca", "pca", "mca", "mfa", "ncp", "cat_"}


def test_reference_example_runs():
    exec(re.search(r"```python\n(.*?)```", REFERENCE, re.S).group(1), {})
