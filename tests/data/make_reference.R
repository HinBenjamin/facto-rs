# Regenerate the FactoMineR reference values used by the Rust and Python tests:
#   Rscript tests/data/make_reference.R
library(FactoMineR)
library(jsonlite)

data(children)
tab <- as.matrix(children[1:14, 1:5])  # active rows and columns, as in ?CA
res <- CA(tab, ncp = 4, graph = FALSE)

out <- list(
  factominer = as.character(packageVersion("FactoMineR")),
  table = unname(tab),
  eig = unname(res$eig[, 1]),
  row_coord = unname(res$row$coord),
  row_contrib = unname(res$row$contrib),
  row_cos2 = unname(res$row$cos2),
  col_coord = unname(res$col$coord),
  col_contrib = unname(res$col$contrib),
  col_cos2 = unname(res$col$cos2)
)
write_json(out, "tests/data/children_ca.json", digits = NA, auto_unbox = TRUE, pretty = TRUE)

# PCA on the `decathlon` data: the 10 events of the 41 athletes, as in ?PCA,
# standardised (default) and not, plus a wide case (fewer rows than columns).
data(decathlon)
pca_case <- function(x, scale) {
  res <- PCA(x, scale.unit = scale, ncp = 50, graph = FALSE)
  list(
    table = unname(as.matrix(x)),
    scale = scale,
    eig = unname(res$eig[, 1]),
    ind_coord = unname(res$ind$coord),
    ind_contrib = unname(res$ind$contrib),
    ind_cos2 = unname(res$ind$cos2),
    var_coord = unname(res$var$coord),
    var_cor = unname(res$var$cor),
    var_contrib = unname(res$var$contrib),
    var_cos2 = unname(res$var$cos2)
  )
}
pca <- list(
  factominer = as.character(packageVersion("FactoMineR")),
  scaled = pca_case(decathlon[, 1:10], TRUE),
  unscaled = pca_case(decathlon[, 1:10], FALSE),
  wide = pca_case(decathlon[1:6, 1:10], TRUE)
)
write_json(pca, "tests/data/decathlon_pca.json", digits = NA, auto_unbox = TRUE, pretty = TRUE)

# MCA on the `poison` data: the 11 symptom and food questions of 55 children,
# as in ?MCA, plus a wide case (fewer individuals than categories; rows chosen
# so that no two eigenvalues tie, which would make the axes arbitrary).
data(poison)
mca_case <- function(x) {
  x <- droplevels(x)
  x <- x[, sapply(x, nlevels) > 1, drop = FALSE]
  res <- MCA(x, ncp = 50, graph = FALSE)
  list(
    codes = unname(sapply(x, as.integer) - 1L),
    levels = unname(lapply(x, levels)),
    eig = unname(res$eig[, 1]),
    ind_coord = unname(res$ind$coord),
    ind_contrib = unname(res$ind$contrib),
    ind_cos2 = unname(res$ind$cos2),
    var_coord = unname(res$var$coord),
    var_contrib = unname(res$var$contrib),
    var_cos2 = unname(res$var$cos2),
    var_v_test = unname(res$var$v.test),
    eta2 = unname(res$var$eta2)
  )
}
mca <- list(
  factominer = as.character(packageVersion("FactoMineR")),
  full = mca_case(poison[, 5:15]),
  wide = mca_case(poison[19:26, 5:15])
)
write_json(mca, "tests/data/poison_mca.json", digits = NA, auto_unbox = TRUE, pretty = TRUE)

# Supplementary elements, with the examples of ?CA, ?PCA and ?MCA.
codes <- function(x) unname(sapply(x, as.integer) - 1L)
m <- function(x) unname(as.matrix(x))
sup_quanti <- function(s) list(coord = m(s$coord), cor = m(if (is.null(s$cor)) s$coord else s$cor), cos2 = m(if (is.null(s$cos2)) s$coord^2 else s$cos2))  # MCA gives coord only: cos2 = cor²
sup_quali <- function(s) list(coord = m(s$coord), cos2 = m(s$cos2), v_test = m(s$v.test), eta2 = m(s$eta2))
sup_pca <- function(scale) {
  res <- PCA(decathlon, quanti.sup = 11:12, quali.sup = 13, scale.unit = scale, ncp = 50, graph = FALSE)
  list(scale = scale, quanti_sup = sup_quanti(res$quanti.sup), quali_sup = sup_quali(res$quali.sup),
       ind_coord = unname(res$ind$coord))
}
ca_sup <- CA(children, row.sup = 15:18, col.sup = 6:8, ncp = 50, graph = FALSE)
mca_sup <- MCA(poison, quanti.sup = 1:2, quali.sup = 3:4, ncp = 50, graph = FALSE)
sup <- list(
  factominer = as.character(packageVersion("FactoMineR")),
  pca = list(
    data = unname(as.matrix(decathlon[, 1:10])), quanti = unname(as.matrix(decathlon[, 11:12])),
    quali = codes(decathlon[, 13, drop = FALSE]),
    scaled = sup_pca(TRUE), unscaled = sup_pca(FALSE)
  ),
  ca = list(
    table = unname(as.matrix(children[1:14, 1:5])), row_sup = unname(as.matrix(children[15:18, 1:5])),
    col_sup = unname(as.matrix(children[1:14, 6:8])), row_coord = unname(ca_sup$row$coord),
    row_sup_coord = unname(ca_sup$row.sup$coord), row_sup_cos2 = unname(ca_sup$row.sup$cos2),
    col_sup_coord = unname(ca_sup$col.sup$coord), col_sup_cos2 = unname(ca_sup$col.sup$cos2)
  ),
  mca = list(
    codes = codes(poison[, 5:15]), quanti = unname(as.matrix(poison[, 1:2])), quali = codes(poison[, 3:4]),
    ind_coord = unname(mca_sup$ind$coord),
    quanti_sup = sup_quanti(mca_sup$quanti.sup), quali_sup = sup_quali(mca_sup$quali.sup)
  )
)
write_json(sup, "tests/data/supplementary.json", digits = NA, auto_unbox = TRUE, pretty = TRUE)

# MFA: the `wine` example of ?MFA (origin and overall judgement supplementary),
# the same active groups with one left unstandardised, and the `poison` example
# of ?MFA, which mixes numeric and qualitative groups.
data(wine)
# `ncp`: the dimensions that carry inertia; MFA() would also return empty ones.
mfa_case <- function(x, group, type, ncp, sup = NULL) {
  res <- MFA(x, group = group, type = type, num.group.sup = sup, ncp = ncp, graph = FALSE)
  ends <- cumsum(group)
  active <- setdiff(seq_along(group), sup)
  # FactoMineR interleaves the groups' partial points: one matrix per group here.
  by_group <- function(x) lapply(seq_along(active), function(g) m(x[seq(g, nrow(x), by = length(active)), ]))
  # Partial axes are named "Dim<d>.<group>"; those of supplementary groups are left out.
  names <- paste0("Gr", active)
  axes <- rownames(res$partial.axes$cor)
  axis_group <- match(sub("^Dim[0-9]+[.]", "", axes), names)
  kept <- which(!is.na(axis_group))
  rv <- c(names, "MFA")
  out <- list(
    groups = lapply(active, function(g) {
      v <- x[, (ends[g] - group[g] + 1):ends[g], drop = FALSE]
      list(type = type[g], data = if (type[g] == "n") codes(v) else m(v))
    }),
    eig = unname(res$eig[, 1]),
    ind_coord = m(res$ind$coord), ind_contrib = m(res$ind$contrib), ind_cos2 = m(res$ind$cos2), ind_partial = by_group(res$ind$coord.partiel),
    ind_within = m(res$ind$within.inertia), ind_partial_within = by_group(res$ind$within.partial.inertia),
    inertia_ratio = unname(res$inertia.ratio), group_lg = m(res$group$Lg[rv, rv]), group_rv = m(res$group$RV[rv, rv]),
    axes = cbind(axis_group[kept], as.integer(sub("^Dim([0-9]+)[.].*", "\\1", axes[kept]))) - 1L,
    axis_cor = m(res$partial.axes$cor[kept, ]), axis_contrib = m(res$partial.axes$contrib[kept, ]),
    group_coord = m(res$group$coord), group_contrib = m(res$group$contrib), group_cos2 = m(res$group$cos2)
  )
  if (!is.null(res[["quanti.var"]])) out$var <- lapply(res[["quanti.var"]][c("coord", "cor", "contrib", "cos2")], m)
  if (!is.null(res[["quali.var"]])) out$cat <- lapply(res[["quali.var"]][c("coord", "contrib", "cos2", "v.test")], m)
  if (!is.null(sup)) out$sup <- list(
    quanti = lapply(res$quanti.var.sup[c("coord", "cor", "cos2")], m),
    quali = lapply(res$quali.var.sup[c("coord", "cos2", "v.test")], m))
  out
}
mfa <- list(
  factominer = as.character(packageVersion("FactoMineR")),
  wine = c(mfa_case(wine, c(2, 5, 3, 10, 9, 2), c("n", rep("s", 5)), 20, sup = c(1, 6)),
           list(sup_quanti = m(wine[, 30:31]), sup_quali = codes(wine[, 1:2]))),
  wine_centred = mfa_case(wine[, 3:29], c(5, 3, 10, 9), c("s", "c", "s", "s"), 20),
  poison = mfa_case(poison, c(2, 2, 5, 6), c("s", "n", "n", "n"), 15)
)
write_json(mfa, "tests/data/mfa.json", digits = NA, auto_unbox = TRUE, pretty = TRUE)
