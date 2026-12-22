# How each method is computed

Every formula facto-rs applies, in the order it applies them; [REFERENCE.md](REFERENCE.md)
lists the functions, their arguments and their results. The same formulas are
written in numpy in [`tests/test_methods.py`](tests/test_methods.py), which checks them
against the library on every change; the library itself is in [`src/lib.rs`](src/lib.rs).

[The common core](#the-common-core) ·
[CA](#correspondence-analysis-ca) ·
[PCA](#principal-component-analysis-pca) ·
[MCA](#multiple-correspondence-analysis-mca) ·
[MFA](#multiple-factor-analysis-mfa) ·
[Supplementary elements](#supplementary-elements) ·
[What the studio adds](#what-the-studio-adds) ·
[Numerical notes](#numerical-notes) ·
[References](#references)

## The common core

The four methods differ in how they turn the data into a matrix $`S`$. All of them then
take its singular value decomposition:

```math
S = U \Lambda^{1/2} V^\top, \qquad U^\top U = V^\top V = I, \qquad \lambda_1 \ge \lambda_2 \ge \dots
```

| Symbol | Meaning |
|---|---|
| $`\lambda_d`$ | eigenvalue of dimension $`d`$: the inertia (variance) it carries, `eig` |
| $`u_{id}`$, $`v_{jd}`$ | entries of $`U`$ (rows of the table) and $`V`$ (columns) |
| $`n`$ | number of individuals; each has the weight $`1/n`$ |

Names in `code` are those of the results in Python. R and Rust use the same, except that
supplementary results are grouped: `quali_sup_coord` becomes `quali_sup$coord` in R and
`quali_sup.coord` in Rust.

Three quantities appear everywhere:

- **Percentage of variance** of a dimension: $`100\,\lambda_d / \sum_e \lambda_e`$, over
  *all* the dimensions, not only the `ncp` kept.
- **Contribution** (`_contrib`, in %): the share of $`\lambda_d`$ due to one row or one
  column. Contributions to a dimension add up to 100.
- **Quality of representation** (`_cos2`): the squared coordinate over the squared
  distance to the origin in the full space. Over all the dimensions, the cos² of an active
  point add up to 1; on a plane, add those of its two dimensions.

The sign of a dimension is arbitrary: multiplying $`u_d`$ and $`v_d`$ by −1 changes nothing.

## Correspondence analysis (CA)

`ca(table, ncp)` takes a table of counts $`x_{ij}`$, with $`I`$ rows and $`J`$ columns.

**1. Frequencies and masses.** With $`N = \sum_{ij} x_{ij}`$:

```math
p_{ij} = \frac{x_{ij}}{N}, \qquad r_i = \sum_j p_{ij}, \qquad c_j = \sum_i p_{ij}
```

**2. Standardised residuals.** The gap to independence, which is decomposed as above:

```math
s_{ij} = \frac{p_{ij} - r_i c_j}{\sqrt{r_i c_j}}
```

There are $`\min(I, J) - 1`$ dimensions. The total inertia is linked to the chi-square
statistic: $`\sum_d \lambda_d = \chi^2 / N`$.

**3. Results.**

| Output | Rows | Columns |
|---|---|---|
| `_coord` | $`F_{id} = u_{id} \sqrt{\lambda_d / r_i}`$ | $`G_{jd} = v_{jd} \sqrt{\lambda_d / c_j}`$ |
| `_contrib` | $`100\, r_i F_{id}^2 / \lambda_d`$ | $`100\, c_j G_{jd}^2 / \lambda_d`$ |
| `_cos2` | $`F_{id}^2 / \delta_i^2`$ | $`G_{jd}^2 / \delta_j^2`$ |

where $`\delta^2`$ is the squared chi-square distance between a profile and the average profile:

```math
\delta_i^2 = \sum_j \frac{(p_{ij}/r_i - c_j)^2}{c_j}, \qquad
\delta_j^2 = \sum_i \frac{(p_{ij}/c_j - r_i)^2}{r_i}
```

**By hand.** For the table

|  | A | B |
|---|---:|---:|
| **a** | 30 | 10 |
| **b** | 10 | 30 |

$`N = 80`$ and every mass is 1/2. The residuals are
$`(0.375 - 0.25)/0.5 = 0.25`$ on the diagonal and $`-0.25`$ elsewhere. There is one
dimension, with $`\lambda_1 = 4 \times 0.25^2 = 0.25`$, and indeed $`\chi^2 = 0.25 \times 80 = 20`$.
The rows are at $`\pm 0.5`$, so are the columns; each contributes 50 % and has a cos² of 1.

## Principal component analysis (PCA)

`pca(data, scale, ncp)` takes $`n`$ individuals and $`p`$ numeric variables $`x_{ij}`$.

**1. Centre, and standardise if `scale`.** Standard deviations divide by $`n`$, not
$`n - 1`$:

```math
\bar{x}_j = \frac{1}{n}\sum_i x_{ij}, \qquad
\sigma_j = \sqrt{\frac{1}{n}\sum_i (x_{ij} - \bar{x}_j)^2}, \qquad
z_{ij} = \frac{x_{ij} - \bar{x}_j}{\sigma_j} \ \text{ or } \ x_{ij} - \bar{x}_j
```

**2. Decompose** $`S = Z / \sqrt{n}`$, so that $`S^\top S`$ is the correlation matrix
(covariance matrix without `scale`). There are $`\min(n - 1, p)`$ dimensions.

**3. Results.** In the last column, $`\sigma_j`$ is replaced by 1 with `scale`: coordinates
and correlations are then the same.

| Output | Individuals | Variables |
|---|---|---|
| `_coord` | $`F_{id} = \sqrt{n}\, u_{id} \sqrt{\lambda_d}`$ | $`G_{jd} = v_{jd} \sqrt{\lambda_d}`$ |
| `_contrib` | $`100\, F_{id}^2 / (n \lambda_d)`$ | $`100\, G_{jd}^2 / \lambda_d`$ |
| `_cor` | | $`G_{jd} / \sigma_j`$ |
| `_cos2` | $`F_{id}^2 / \sum_j z_{ij}^2`$ | $`(G_{jd} / \sigma_j)^2`$ |

## Multiple correspondence analysis (MCA)

`mca(data, ncp)` takes $`n`$ individuals described by $`Q`$ qualitative variables, with
$`K`$ categories in all.

**1. Complete disjunctive table.** One column per category, $`y_{ik} = 1`$ if individual
$`i`$ is in category $`k`$, 0 otherwise. Category $`k`$ has $`n_k`$ individuals.

**2. Correspondence analysis** of that table, exactly as [above](#correspondence-analysis-ca).
The masses are $`r_i = 1/n`$ and $`c_k = n_k / (nQ)`$. There are $`\min(n - 1, K - Q)`$
dimensions, for a total inertia of $`K/Q - 1`$. Eigenvalues are given as they are, without
Benzécri's or Greenacre's adjustment.

`ind_coord`, `ind_contrib` and `ind_cos2` are the results of the rows; `var_coord`,
`var_contrib` and `var_cos2` those of the columns, that is, of the categories.

**3. Two more indicators**, from the coordinates $`G_{kd}`$ of the categories:

**Test value** (`var_v_test`). If the $`n_k`$ individuals were drawn at random, it would
have mean 0 and variance 1; beyond ±2, the category is away from the origin on that
dimension at about the 5 % level.

```math
t_{kd} = G_{kd} \sqrt{\frac{(n - 1)\, n_k}{n - n_k}}
```

**Correlation ratio** (`eta2`) of variable $`q`$: the share, from 0 to 1, of the
dimension's variance that its categories explain.

```math
\eta^2_{qd} = \sum_{k \in q} \frac{n_k}{n}\, G_{kd}^2
```

## Multiple factor analysis (MFA)

`mfa(groups, types, ncp)` takes $`G`$ groups of variables measured on the same $`n`$
individuals. A group is numeric and standardised (`"s"`), numeric and only centred
(`"c"`), or qualitative (`"n"`).

**1. Code each group** as a matrix $`B_g`$ whose decomposition is the group's own
analysis, a PCA or an MCA:

```math
b_{ij} = \frac{x_{ij} - \bar{x}_j}{\sqrt{n}\,\sigma_j} \ (\text{s}), \qquad
b_{ij} = \frac{x_{ij} - \bar{x}_j}{\sqrt{n}} \ (\text{c}), \qquad
b_{ik} = \frac{y_{ik} - n_k/n}{\sqrt{n_k Q_g}} \ (\text{n})
```

with $`Q_g`$ the number of variables of the group.

**2. Balance the groups.** Each is divided by the square root of the first eigenvalue
$`\lambda_1^g`$ of its own analysis, so that no group can dominate the first dimension by
its size or its redundancy:

```math
S = \begin{bmatrix} S_1 & \cdots & S_G \end{bmatrix}, \qquad S_g = B_g / \sqrt{\lambda_1^g}
```

**3. Decompose** $`S`$. There are $`\min(n - 1, K)`$ dimensions, $`K`$ being the number of
columns of $`S`$ less the number of qualitative variables. The first eigenvalue is at
most $`G`$, reached when all the groups share the same first dimension.

**4. Individuals.** $`F_{id} = \sqrt{n}\, u_{id} \sqrt{\lambda_d}`$, with
`ind_contrib` $`= 100\, F_{id}^2 / (n \lambda_d)`$ and `ind_cos2`
$`= F_{id}^2 / (n \sum_j s_{ij}^2)`$.

**5. Variables and categories.**

| Output | Numeric variable $`j`$ of group $`g`$ (`var_`) | Category $`k`$ (`cat_`) |
|---|---|---|
| `_coord` | $`G_{jd} = v_{jd} \sqrt{\lambda_d\, \lambda_1^g}`$ | $`C_{kd}`$, the mean of $`F_{id}`$ over its $`n_k`$ individuals |
| `_contrib` | $`100\, v_{jd}^2`$ | $`100\, v_{kd}^2`$ |
| `_cor` | $`G_{jd}`$ (s) or $`G_{jd} / \sigma_j`$ (c) | |
| `_cos2` | the squared correlation | $`C_{kd}^2 / \bigl(n \sum_j \bar{s}_{kj}^2\bigr)`$ |
| `_v_test` | | $`\dfrac{C_{kd}}{\sqrt{\lambda_d}} \sqrt{\dfrac{(n - 1)\, n_k}{n - n_k}}`$ |

$`\bar{s}_{kj}`$ is the mean of column $`j`$ of $`S`$ over the individuals of category $`k`$.

**6. Partial points** (`ind_partial`): the individuals as seen by one group alone.
$`V_g`$ holds the rows of $`V`$ for the columns of group $`g`$:

```math
F^g = G \sqrt{n}\; S_g V_g, \qquad \frac{1}{G} \sum_g F^g = F
```

The inertia of the partial points splits into a between part (that of $`F`$) and a within
part, the spread of each individual's partial points around it:

```math
W_d = \sum_{i,g} (F^g_{id} - F_{id})^2, \qquad
\texttt{inertia\_ratio}_d = \frac{G\, n\, \lambda_d}{G\, n\, \lambda_d + W_d}
```

A ratio near 1 means that the groups agree on the dimension. `ind_partial_within` is
$`100\, (F^g_{id} - F_{id})^2 / W_d`$ and `ind_within` its sum over the groups: high values
point to the individuals that the groups see most differently.

**7. Groups.**

- `group_contrib`: the sum of the contributions of the group's variables or categories.
- `group_coord` $`= \lambda_d \sum_{j \in g} v_{jd}^2`$, from 0 to 1: the link between the
  group and the dimension, noted $`\mathrm{Lg}(d, g)`$.
- `group_cos2` $`= \texttt{group\_coord}^2 / \mathrm{Lg}(g, g)`$.

**8. Links between groups** (`group_lg`, `group_rv`):

```math
\mathrm{Lg}(g, h) = \lVert S_g^\top S_h \rVert_F^2, \qquad
\mathrm{RV}(g, h) = \frac{\mathrm{Lg}(g, h)}{\sqrt{\mathrm{Lg}(g, g)\, \mathrm{Lg}(h, h)}}
```

$`\lVert \cdot \rVert_F^2`$ is the sum of the squared entries. Lg grows with the number of
dimensions that two groups share; $`\mathrm{Lg}(g, g)`$ measures how many dimensions a group
has. RV goes from 0, no link at all, to 1, the same configuration of individuals. The last
row and column compare each group with the whole analysis:

```math
\mathrm{Lg}(g, \mathrm{MFA}) = \frac{1}{\lambda_1} \sum_h \mathrm{Lg}(g, h), \qquad
\mathrm{Lg}(\mathrm{MFA}, \mathrm{MFA}) = \frac{1}{\lambda_1^2} \sum_{g,h} \mathrm{Lg}(g, h)
```

**9. Partial axes.** With $`u^g_a`$ the left singular vector of axis $`a`$ of the group's own
analysis, and $`\lambda_a^g`$ its eigenvalue:

```math
\texttt{axis\_cor} = \langle u^g_a, u_d \rangle, \qquad
\texttt{axis\_contrib} = 100\, \frac{\lambda_a^g}{\lambda_1^g}\, \frac{\texttt{axis\_cor}^2}{\lambda_d}
```

The first `ncp` axes of each group are given, up to the rank of the group.

## Supplementary elements

They are placed on the dimensions after the decomposition, and never change it. They have
no contribution.

**Rows and columns of a CA.** A supplementary row has the profile
$`f_j = x_j / \sum_l x_l`$ and is placed by the transition formula, the same that links the
active rows to the columns:

```math
F_d = \frac{1}{\sqrt{\lambda_d}} \sum_j f_j\, G_{jd}, \qquad
\cos^2_d = \frac{F_d^2}{\sum_j (f_j - c_j)^2 / c_j}
```

Columns work the same way, with the roles of rows and columns exchanged.

**Numeric variables** (PCA, MCA, MFA). Their correlation with each dimension:

```math
\rho_{jd} = \frac{\frac{1}{n}\sum_i (x_{ij} - \bar{x}_j)\, F_{id}}{\sigma_j \sqrt{\lambda_d}}
```

is `cor`; `cos2` is its square. `coord` equals it too, except in a PCA without `scale`,
where it is $`\rho_{jd}\,\sigma_j`$, to be comparable with the active variables.

**Qualitative variables** (PCA, MCA, MFA). With $`\bar{F}_{kd}`$ the mean of $`F_{id}`$ over the
$`n_k`$ individuals of category $`k`$:

| Output | PCA, MFA | MCA |
|---|---|---|
| `coord` | $`\bar{F}_{kd}`$ | $`\bar{F}_{kd} / \sqrt{\lambda_d}`$ |
| `cos2` | $`\bar{F}_{kd}^2 / \delta_k^2`$ | $`\bar{F}_{kd}^2 / \bigl(\lambda_d\,(n / n_k - 1)\bigr)`$ |

$`\delta_k^2`$ is the squared distance from the category's mean point to the origin:
$`\sum_j \bar{z}_{kj}^2`$ in a PCA, $`n \sum_j \bar{s}_{kj}^2`$ in an MFA. In all three
methods:

```math
\texttt{v\_test} = \frac{\bar{F}_{kd}}{\sqrt{\lambda_d}} \sqrt{\frac{(n - 1)\, n_k}{n - n_k}}, \qquad
\texttt{eta2} = \sum_{k \in q} \frac{n_k}{n}\, \frac{\bar{F}_{kd}^2}{\lambda_d}
```

## What the studio adds

The studio runs the same code. Around it, it makes these choices and calculations
([`web/data.js`](web/data.js), [`web/app.js`](web/app.js)):

**Reading the file.** A column is numeric when all its values are numbers, otherwise
qualitative. An empty cell or `NA` is a missing value. The first column names the rows when
it holds text with no repeated value.

**Missing values.**

| Where | What happens |
|---|---|
| Active variable (PCA, MCA, MFA) | the individual is left out; the summary says how many are |
| Supplementary numeric variable | the value is replaced by the mean of the individuals analysed |
| Supplementary qualitative variable | "missing" becomes a category |
| Table of counts (CA) | refused, except where a supplementary row meets a supplementary column |
| Cross-tabulation of two variables (CA) | the individual is not counted |

**MFA.** "Standardise the variables" applies to all the numeric groups: type `s` when it is
ticked, `c` otherwise.

**Figures shown.**

- Percentage of variance: $`100\,\lambda_d / \sum_e \lambda_e`$.
- Total inertia of a CA: $`\sum_d \lambda_d`$; $`\chi^2 = N \sum_d \lambda_d`$, with
  $`(I - 1)(J - 1)`$ degrees of freedom.
- cos² of a plane: the sum of those of its two dimensions. On the plots, the opacity of a
  point is $`0.28 + 0.72 \cos^2`$.
- Table of variables: mean, median, and a standard deviation that divides by
  $`n - 1`$, as is usual for describing a sample. The analyses divide by $`n`$.

**Home page terminal** ([`web/terminal.js`](web/terminal.js)). It runs the same code on the
example data, without the supplementary elements, which do not change the axes. PCA and MFA
standardise the variables. The bars show each dimension's share of the total inertia,
$`\lambda_d / \sum_e \lambda_e`$. The points named on the map are those with the highest
contribution to its plane, $`(\lambda_1 c_1 + \lambda_2 c_2) / (\lambda_1 + \lambda_2)`$ where
$`c_d`$ is the contribution to dimension $`d`$, as long as the name does not cover anything.

## Numerical notes

- **Decomposition.** The library computes the eigenvalues and eigenvectors of the smaller
  of $`S^\top S`$ and $`S S^\top`$, then gets the other side by multiplying by $`S`$. No
  random or iterative approximation of the first dimensions: all the eigenvalues are
  computed, with the [faer](https://crates.io/crates/faer) library, in Python, R, Rust and
  the studio alike.
- **Computing time** depends mostly on the smaller side of the table: when it doubles, that
  step takes about 8 times longer. Doubling the longer side only doubles the time.
- **Rank.** If some variables are combinations of others, the last eigenvalues are zero up
  to rounding. Coordinates on those dimensions mean nothing.
- **Missing values.** Missing numbers are refused. In Python, a missing answer (`None` or
  `nan`) in qualitative data is read as a category of its own; R refuses it.
- **Points at the origin.** A cos² divides by the distance to the origin: it means nothing, and
  is usually `nan`, for a point exactly there, such as an individual equal to the mean on
  every variable.
- **Refused data.** Constant variables, variables with a single category, empty rows or
  columns of a table of counts, and negative counts raise an error.

## References

- J.-P. Benzécri (1973). *L'analyse des données*. Dunod.
- M. Greenacre (2017). *Correspondence Analysis in Practice*, 3rd ed. Chapman & Hall/CRC.
- F. Husson, S. Lê, J. Pagès (2017). *Exploratory Multivariate Analysis by Example Using R*,
  2nd ed. Chapman & Hall/CRC.
- B. Escofier, J. Pagès (1994). Multiple factor analysis (AFMULT package).
  *Computational Statistics & Data Analysis*, 18(1), 121–140.
- J. Pagès (2014). *Multiple Factor Analysis by Example Using R*. Chapman & Hall/CRC.
- P. Robert, Y. Escoufier (1976). A unifying tool for linear multivariate statistical
  methods: the RV-coefficient. *Applied Statistics*, 25(3), 257–265.
