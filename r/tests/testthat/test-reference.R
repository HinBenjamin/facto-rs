# Every output against FactoMineR's, to 1e-8; the sign of a dimension is arbitrary.
skip_if_not_installed("FactoMineR")

same <- function(got, want, signs = 1) {
  got <- sweep(unname(as.matrix(got)), 2, signs, "*")
  expect_equal(got, unname(as.matrix(want)), tolerance = 1e-8)
}
signs <- function(got, want) sign(colSums(got * want))
dataset <- function(name) {
  env <- new.env()
  utils::data(list = name, package = "FactoMineR", envir = env)
  env[[name]]
}

test_that("ca", {
  x <- dataset("children")
  ref <- FactoMineR::CA(x, row.sup = 15:18, col.sup = 6:8, graph = FALSE)
  res <- ca(x[1:14, 1:5], row_sup = x[15:18, 1:5], col_sup = x[1:14, 6:8])
  s <- signs(res$row_coord, ref$row$coord)
  expect_equal(res$eig, unname(ref$eig[, 1]), tolerance = 1e-8)
  same(res$row_coord, ref$row$coord, s)
  same(res$row_contrib, ref$row$contrib)
  same(res$col_cos2, ref$col$cos2)
  same(res$row_sup$coord, ref$row.sup$coord, s)
  same(res$col_sup$cos2, ref$col.sup$cos2)
  expect_equal(dimnames(res$row_sup$coord), list(rownames(x)[15:18], paste0("Dim.", 1:4)))
})

test_that("pca", {
  x <- dataset("decathlon")
  for (scale in c(TRUE, FALSE)) {
    ref <- FactoMineR::PCA(x, quanti.sup = 11:12, quali.sup = 13, scale.unit = scale, ncp = 10, graph = FALSE)
    res <- pca(x[, 1:10], scale, ncp = 10, quanti_sup = x[, 11:12], quali_sup = x[13])
    s <- signs(res$ind_coord, ref$ind$coord)
    same(res$ind_coord, ref$ind$coord, s)
    same(res$var_cor, ref$var$cor, s)
    same(res$var_contrib, ref$var$contrib)
    same(res$quanti_sup$coord, ref$quanti.sup$coord, s)
    same(res$quali_sup$v_test, ref$quali.sup$v.test, s)
  }
  expect_equal(rownames(res$quali_sup$coord), c("Competition: Decastar", "Competition: OlympicG"))
})

test_that("mca", {
  x <- dataset("poison")
  ref <- FactoMineR::MCA(x[, 5:15], ncp = 11, graph = FALSE)
  res <- mca(x[, 5:15], ncp = 11)
  s <- signs(res$ind_coord, ref$ind$coord)
  same(res$ind_coord, ref$ind$coord, s)
  same(res$var_coord, ref$var$coord, s)
  same(res$var_v_test, ref$var$v.test, s)
  same(res$eta2, ref$var$eta2)
})

test_that("mfa", {
  x <- dataset("poison")
  groups <- list(desc = x[, 1:2], desc2 = x[, 3:4], symptom = x[, 5:9], eat = x[, 10:15])
  ref <- FactoMineR::MFA(x, group = c(2, 2, 5, 6), type = c("s", "n", "n", "n"), ncp = 15, name.group = names(groups), graph = FALSE)
  res <- mfa(groups, ncp = 15) # the types are guessed
  s <- signs(res$ind_coord, ref$ind$coord)
  same(res$ind_coord, ref$ind$coord, s)
  same(res$ind_within, ref$ind$within.inertia)
  same(res$ind_partial$symptom, ref$ind$coord.partiel[seq(3, 4 * nrow(x), by = 4), ], s)
  same(res$group_coord, ref$group$coord)
  same(res$var_coord, ref$quanti.var$coord, s)
  same(res$cat_coord, ref$quali.var$coord, s)
  same(res$axis_cor^2, ref$partial.axes$cor^2)
  expect_equal(res$inertia_ratio, unname(ref$inertia.ratio), tolerance = 1e-8)
  expect_equal(res$group_rv, ref$group$RV, tolerance = 1e-8)
  expect_equal(res$group_lg, ref$group$Lg, tolerance = 1e-8)
})
