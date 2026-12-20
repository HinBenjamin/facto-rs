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
