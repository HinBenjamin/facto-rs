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
