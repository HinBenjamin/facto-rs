# What the package does

facto-rs summarises a table with many rows and columns by a few dimensions, and says how
much each row, column or group weighs in them. It has four functions. The computation is
written once, in Rust; the Python and R packages and the studio call that same code.

This page lists what goes in and what comes out. [METHODS.md](METHODS.md) gives the formula
behind each result, so that you can redo it without the package.

[Which method](#which-method) ·
[Arguments](#arguments) ·
[Results](#results) ·
[Differences between languages](#differences-between-languages) ·
[Redo a result yourself](#redo-a-result-yourself) ·
[What the package does not do](#what-the-package-does-not-do)

## Which method

| Your data | Function | Method |
|---|---|---|
| A table of counts, such as answers by age group | `ca` | correspondence analysis |
| Individuals described by numbers | `pca` | principal component analysis |
| Individuals described by categories, such as a survey | `mca` | multiple correspondence analysis |
| Individuals described by several groups of variables | `mfa` | multiple factor analysis |

## Arguments

| Argument | Functions | Meaning | Default |
|---|---|---|---|
| `table` | `ca` | counts, at least 2 × 2, no empty row or column | |
| `data` | `pca`, `mca` | one row per individual, one column per variable, at least 2 of each | |
| `groups` | `mfa` | at least 2 tables with the same rows | |
| `types` | `mfa` | for each group: `"s"` numeric, standardised; `"c"` numeric, centred; `"n"` qualitative | `"s"` |
| `scale` | `pca` | divide each variable by its standard deviation | yes |
| `ncp` | all | number of dimensions to return; fewer if the data have fewer | 5 |
| `row_sup`, `col_sup` | `ca` | supplementary rows and columns | none |
| `quanti_sup`, `quali_sup` | `pca`, `mca`, `mfa` | supplementary numeric and qualitative variables | none |

Supplementary elements are placed on the dimensions without shaping them. `ncp` only limits
what is returned: it changes neither the dimensions nor `eig`.

## Results

Names are those of the Python dictionary. Unless said otherwise, a result is a table with
one column per dimension kept.

**All methods**

| Result | Content |
|---|---|
| `eig` | eigenvalue (variance) of every dimension, not only the `ncp` first ones |

**`ca`**

| Result | One row per | Content |
|---|---|---|
| `row_coord`, `col_coord` | row, column | coordinates |
| `row_contrib`, `col_contrib` | row, column | contribution to the dimension, in % |
| `row_cos2`, `col_cos2` | row, column | quality of representation, from 0 to 1 |
| `row_sup_coord`, `row_sup_cos2` | supplementary row | coordinates and quality |
| `col_sup_coord`, `col_sup_cos2` | supplementary column | coordinates and quality |

**`pca`, `mca` and `mfa`: individuals**

| Result | Content |
|---|---|
| `ind_coord` | coordinates |
| `ind_contrib` | contribution to the dimension, in % |
| `ind_cos2` | quality of representation, from 0 to 1 |

**`pca` and `mfa`: numeric variables**

| Result | Content |
|---|---|
| `var_coord` | coordinates |
| `var_cor` | correlation with the dimension |
| `var_contrib` | contribution to the dimension, in % |
| `var_cos2` | squared correlation |
| `variables` | `mfa` only: the group and column of each row of the four tables above |

**`mca`: categories**

| Result | Content |
|---|---|
| `categories` | the variable and level of each row of the four tables below |
| `var_coord`, `var_contrib`, `var_cos2` | coordinates, contribution in %, quality |
| `var_v_test` | test value: beyond ±2, the category is significantly away from the origin |
| `eta2` | one row per variable: share of the dimension's variance it explains, from 0 to 1 |

**`mfa`: categories and groups**

| Result | Content |
|---|---|
| `categories` | the group, column and level of each row of the `cat_` tables |
| `cat_coord`, `cat_contrib`, `cat_cos2`, `cat_v_test` | as for the categories of an MCA; the coordinate is the mean of the category's individuals |
| `group_coord` | link between each group and the dimension, from 0 to 1 |
| `group_contrib`, `group_cos2` | contribution in %, quality |
| `group_rv`, `group_lg` | square tables comparing the groups two by two; the last row and column are the whole analysis |
| `ind_partial` | one table per group: the individuals as seen by that group alone |
| `ind_partial_within` | one table per group: distance of those points to the individual, in % of the dimension's total |
| `ind_within` | the same, summed over the groups |
| `inertia_ratio` | one value per dimension: near 1, the groups agree on it |
| `partial_axes` | the group and dimension of each row of the two tables below |
| `axis_cor`, `axis_contrib` | dimensions of each group analysed alone: correlation with the whole analysis, contribution in % |

**Supplementary variables**, for `pca`, `mca` and `mfa`

| Result | Content |
|---|---|
| `quanti_sup_coord`, `quanti_sup_cor`, `quanti_sup_cos2` | coordinates, correlations, squared correlations |
| `quali_sup_categories` | the variable and level of each row of the three tables below |
| `quali_sup_coord`, `quali_sup_cos2`, `quali_sup_v_test` | coordinates, quality, test value |
| `quali_sup_eta2` | one row per variable: share of the dimension's variance it explains |

## Differences between languages

| | Python | R | Rust |
|---|---|---|---|
| Result | dictionary of numpy arrays | list of matrices with row and column names | struct of nalgebra matrices |
| Numbering of variables and groups | from 0 | names; from 1 when there are none | from 0 |
| Qualitative data | any value, read with `str()` | factor or text | category numbers |
| Order of the levels | alphabetical | that of the factor; alphabetical for text | ascending numbers |
| Missing qualitative value | **a category of its own**, `"nan"` or `"None"` | refused | to be coded by the caller |
| Missing numeric value | refused | refused | refused |
| `types` of `mfa` by default | `"s"` for all groups | `"s"` or `"n"`, from the data | set with `Group` |
| Supplementary results | `quali_sup_coord` | `quali_sup$coord` | `quali_sup.coord` |

What the studio does to the data before an analysis is described in
[METHODS.md](METHODS.md#what-the-studio-adds).

## Redo a result yourself

A standardised PCA in a few lines of numpy, without facto-rs, then the comparison:

```python
import numpy as np

data = np.array([[1.0, 2.0, 0.5], [2.0, 1.0, 1.5], [4.0, 3.0, 1.0], [3.0, 5.0, 4.0]])
n = len(data)

z = (data - data.mean(axis=0)) / data.std(axis=0)      # std() divides by n
u, root, vt = np.linalg.svd(z / np.sqrt(n), full_matrices=False)
eig = root**2
ind_coord = np.sqrt(n) * u * root
var_coord = vt.T * root
ind_contrib = 100 * ind_coord**2 / (n * eig)

import facto_rs

res = facto_rs.pca(data)
assert np.allclose(res["eig"], eig)
assert np.allclose(abs(res["ind_coord"]), abs(ind_coord))   # the sign of a dimension is arbitrary
assert np.allclose(abs(res["var_coord"]), abs(var_coord))
assert np.allclose(res["ind_contrib"], ind_contrib)
```

[`tests/test_methods.py`](tests/test_methods.py) does the same for every result of the four
methods.

## What the package does not do

- It does not fill in missing values.
- It does not adjust the eigenvalues of an MCA (Benzécri, Greenacre).
- It does not weight individuals: they all count the same.
- `mfa` takes no supplementary group, no group of counts, and no group mixing numeric and
  qualitative variables.
- It gives neither confidence ellipses, nor clustering, nor automatic interpretation.
- The Python, R and Rust packages draw no plots; the studio does.
- It does not survive a `fork` of the process after a large analysis, because it uses
  threads. With Python's `multiprocessing`, choose the `spawn` or `forkserver` method.
