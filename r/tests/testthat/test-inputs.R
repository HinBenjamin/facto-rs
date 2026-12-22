test_that("messages count from 1", {
  expect_error(pca(cbind(1:3, 5, 3:1)), "column 2 is constant")
  expect_error(mca(data.frame(a = c("x", "y"), b = "z")), "variable 2 has a single category")
  expect_error(mfa(list(iris[, 1:2], iris[1:3, 3:4])), "group 2 must have 150 rows, got 3")
})

test_that("bad arguments are refused", {
  expect_error(pca(iris), "data must be numeric")
  expect_error(pca(iris[, 1:4], ncp = 0), "ncp must be a positive number")
  expect_error(pca(replace(iris[, 1:4], 1, NA)), "finite")
  expect_error(mca(data.frame(a = c("x", NA, "y"), b = c("u", "v", "u"))), "missing values")
  expect_error(mfa(iris), "list of tables")
  expect_error(mfa(list(iris[, 1:2], iris[, 3:4]), "s"), "2 groups but 1 types")
})

test_that("tables, factors and unnamed matrices are read", {
  expect_equal(rownames(ca(table(mtcars$cyl, mtcars$gear))$row_coord), c("4", "6", "8"))
  # The order of the levels is kept, and the empty ones are dropped.
  size <- factor(c("small", "large", "small", "large"), levels = c("small", "medium", "large"))
  res <- mca(data.frame(size, colour = c("red", "red", "blue", "green")), ncp = 100)
  expect_equal(res$categories$level, c("small", "large", "blue", "green", "red"))
  expect_equal(rownames(pca(matrix(c(1, 2, 4, 3, 1, 5), 3))$var_coord), c("1", "2"))
  expect_null(pca(iris[, 1:4])$quali_sup)
})
