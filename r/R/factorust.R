#' @useDynLib factorust, .registration = TRUE
#' @keywords internal
"_PACKAGE"

# --- Reading the arguments ------------------------------------------------------

numbers <- function(x, what) {
  # as.matrix() leaves a `table` as it is.
  x <- if (is.table(x)) unclass(x) else as.matrix(x)
  if (!is.numeric(x)) stop(what, " must be numeric", call. = FALSE)
  storage.mode(x) <- "double"
  x
}

# Categories as numbers from 0, with their labels; a factor keeps the order of its levels.
categories <- function(x, what) {
  x <- as.data.frame(x)
  factors <- lapply(x, function(v) droplevels(as.factor(v)))
  if (anyNA(x)) stop(what, " must not contain missing values", call. = FALSE)
  codes <- matrix(as.integer(unlist(lapply(factors, as.integer))) - 1L, nrow(x), ncol(x))
  list(codes = codes, levels = lapply(factors, levels), names = names(x))
}

dimensions <- function(ncp) {
  if (length(ncp) != 1 || is.na(ncp) || ncp < 1) stop("ncp must be a positive number", call. = FALSE)
  as.integer(min(ncp, .Machine$integer.max))
}

supplementary <- function(quanti, quali) {
  list(
    quanti = if (!is.null(quanti)) numbers(quanti, "quanti_sup"),
    quali = if (!is.null(quali)) categories(quali, "quali_sup")
  )
}

# --- Naming the results -----------------------------------------------------------

# The library counts from 0 in its messages, R from 1.
checked <- function(res) {
  if (!is.character(res)) return(res)
  at <- gregexpr("\\b(row|column|variable|group) [0-9]+", res)
  regmatches(res, at) <- list(vapply(regmatches(res, at)[[1]], function(m) {
    parts <- strsplit(m, " ")[[1]]
    paste(parts[1], as.integer(parts[2]) + 1L)
  }, ""))
  stop(res, call. = FALSE)
}

labels_of <- function(names, n) if (is.null(names)) as.character(seq_len(n)) else names

named <- function(m, rows) {
  dimnames(m) <- list(labels_of(rows, nrow(m)), if (ncol(m)) paste0("Dim.", seq_len(ncol(m))))
  m
}

# Names the rows of every matrix of `res` whose name starts with `prefix`.
name_rows <- function(res, prefix, rows) {
  for (key in grep(paste0("^", prefix, "_"), names(res), value = TRUE)) {
    if (is.matrix(res[[key]])) res[[key]] <- named(res[[key]], rows)
  }
  res
}

# `index`: the variable and the category of each row, from 1.
category_table <- function(index, cats) {
  data.frame(
    variable = cats$names[index[, 1]],
    level = mapply(function(v, c) cats$levels[[v]][c], index[, 1], index[, 2]),
    stringsAsFactors = FALSE
  )
}
category_names <- function(table) paste0(table$variable, ": ", table$level)

name_supplementary <- function(res, sup) {
  if (is.null(res$quanti_sup)) res["quanti_sup"] <- NULL
  else res$quanti_sup <- lapply(res$quanti_sup, named, rows = colnames(sup$quanti))
  if (is.null(res$quali_sup)) res["quali_sup"] <- NULL
  else {
    q <- res$quali_sup
    q$categories <- category_table(q$categories, sup$quali)
    q[c("coord", "cos2", "v_test")] <- lapply(q[c("coord", "cos2", "v_test")], named, rows = category_names(q$categories))
    q$eta2 <- named(q$eta2, sup$quali$names)
    res$quali_sup <- q
  }
  res
}

# --- Analyses ---------------------------------------------------------------------

#' Correspondence analysis
#'
#' @param table A contingency table: a matrix, a `table` or a data frame of
#'   non-negative counts.
#' @param ncp Number of dimensions to keep.
#' @param row_sup,col_sup Supplementary rows (with the columns of `table`) and
#'   columns (with its rows), placed on the axes without shaping them.
#' @return A list: `eig`, the eigenvalues of every dimension; `row_coord`,
#'   `row_contrib` (percentages), `row_cos2` and the same for `col_`; `row_sup`
#'   and `col_sup`, lists of `coord` and `cos2`, when supplementary elements are
#'   given. The sign of a dimension is arbitrary.
#' @examples
#' res <- ca(HairEyeColor[, , "Female"])
#' res$row_coord
#' @export
ca <- function(table, ncp = 5, row_sup = NULL, col_sup = NULL) {
  table <- numbers(table, "table")
  if (!is.null(row_sup)) row_sup <- numbers(row_sup, "row_sup")
  if (!is.null(col_sup)) col_sup <- numbers(col_sup, "col_sup")
  res <- checked(.Call(wrap__rust_ca, table, dimensions(ncp), row_sup, col_sup))
  for (key in c("row_sup", "col_sup")) if (is.null(res[[key]])) res[key] <- NULL
  if (!is.null(row_sup)) res$row_sup <- lapply(res$row_sup, named, rows = rownames(row_sup))
  if (!is.null(col_sup)) res$col_sup <- lapply(res$col_sup, named, rows = colnames(col_sup))
  name_rows(name_rows(res, "row", rownames(table)), "col", colnames(table))
}

#' Principal component analysis
#'
#' @param data Numeric variables in columns, individuals in rows.
#' @param scale Whether to standardise the variables (standard deviations divide by n).
#' @param quanti_sup,quali_sup Supplementary numeric and qualitative variables,
#'   with the same rows, placed on the axes without shaping them.
#' @inheritParams ca
#' @return A list: `eig`; `ind_coord`, `ind_contrib` (percentages), `ind_cos2`;
#'   `var_coord`, `var_cor`, `var_contrib`, `var_cos2`. Supplementary variables add
#'   `quanti_sup` (`coord`, `cor`, `cos2`) and `quali_sup` (`categories`, `coord`,
#'   `cos2`, `v_test`, `eta2`). The sign of a dimension is arbitrary.
#' @examples
#' res <- pca(iris[, 1:4], quali_sup = iris["Species"])
#' res$var_cor
#' res$quali_sup$coord
#' @export
pca <- function(data, scale = TRUE, ncp = 5, quanti_sup = NULL, quali_sup = NULL) {
  data <- numbers(data, "data")
  sup <- supplementary(quanti_sup, quali_sup)
  res <- checked(.Call(wrap__rust_pca, data, isTRUE(scale), dimensions(ncp), sup$quanti, sup$quali$codes))
  name_supplementary(name_rows(name_rows(res, "ind", rownames(data)), "var", colnames(data)), sup)
}

#' Multiple correspondence analysis
#'
#' @param data Qualitative variables in columns, individuals in rows.
#' @inheritParams pca
#' @return A list: `eig`; `ind_coord`, `ind_contrib` (percentages), `ind_cos2`;
#'   `categories`, the variable and level of each row of `var_coord`,
#'   `var_contrib`, `var_cos2` and `var_v_test`; `eta2`, the correlation ratio of
#'   each variable with each dimension; supplementary variables as in [pca()].
#' @examples
#' answers <- data.frame(
#'   tea = c("green", "black", "black", "green", "black"),
#'   sugar = c("no", "yes", "yes", "no", "no")
#' )
#' mca(answers)$var_coord
#' @export
mca <- function(data, ncp = 5, quanti_sup = NULL, quali_sup = NULL) {
  cats <- categories(data, "data")
  sup <- supplementary(quanti_sup, quali_sup)
  res <- checked(.Call(wrap__rust_mca, cats$codes, dimensions(ncp), sup$quanti, sup$quali$codes))
  res$categories <- category_table(res$categories, cats)
  res$eta2 <- named(res$eta2, cats$names)
  res <- name_rows(name_rows(res, "ind", rownames(data)), "var", category_names(res$categories))
  name_supplementary(res, sup)
}

#' Multiple factor analysis
#'
#' @param groups A list of tables with the same rows, named if possible.
#' @param types The type of each group: `"s"` for numeric variables to standardise,
#'   `"c"` for numeric variables to centre only, `"n"` for qualitative variables. By
#'   default, `"s"` for the numeric tables and `"n"` for the others.
#' @inheritParams pca
#' @return A list:
#'   * `eig`, the eigenvalues, and `inertia_ratio`, the between over total inertia
#'     of the partial points on each dimension;
#'   * `ind_coord`, `ind_contrib` (percentages), `ind_cos2`, `ind_within` (percentages
#'     of the within inertia), and, with one matrix per group, `ind_partial` and
#'     `ind_partial_within`;
#'   * `group_coord`, `group_contrib`, `group_cos2`, and `group_rv` and `group_lg`,
#'     the RV and Lg coefficients, whose last row and column are the whole analysis;
#'   * `variables`, the group and name of each row of `var_coord`, `var_cor`,
#'     `var_contrib` and `var_cos2`;
#'   * `categories`, the group, variable and level of each row of `cat_coord`,
#'     `cat_contrib`, `cat_cos2` and `cat_v_test`;
#'   * `partial_axes`, the group and dimension of each row of `axis_cor` and
#'     `axis_contrib`;
#'   * supplementary variables as in [pca()].
#' @examples
#' res <- mfa(list(sepal = iris[, 1:2], petal = iris[, 3:4], species = iris["Species"]))
#' res$group_coord
#' res$group_rv
#' @export
mfa <- function(groups, types = NULL, ncp = 5, quanti_sup = NULL, quali_sup = NULL) {
  if (!is.list(groups) || is.data.frame(groups)) stop("groups must be a list of tables", call. = FALSE)
  if (is.null(types)) {
    types <- vapply(groups, function(g) if (all(vapply(as.data.frame(g), is.numeric, NA))) "s" else "n", "")
  }
  if (length(types) != length(groups)) stop(length(groups), " groups but ", length(types), " types", call. = FALSE)
  if (!all(types %in% c("s", "c", "n"))) stop('types must be "s", "c" or "n"', call. = FALSE)
  group_names <- labels_of(names(groups), length(groups))
  tables <- Map(function(g, type, name) {
    if (type == "n") categories(g, name) else numbers(g, name)
  }, groups, types, group_names)
  is_quali <- types == "n"
  sup <- supplementary(quanti_sup, quali_sup)
  payload <- unname(Map(function(x, quali) if (quali) x$codes else x, tables, is_quali))
  res <- checked(.Call(wrap__rust_mfa, payload, unname(types), dimensions(ncp), sup$quanti, sup$quali$codes))

  individuals <- if (length(groups)) rownames(groups[[1]])
  variable_name <- function(g, v) labels_of(if (is_quali[g]) tables[[g]]$names else colnames(tables[[g]]), v)[v]
  v <- res$variables
  res$variables <- data.frame(group = group_names[v[, 1]], variable = as.character(mapply(variable_name, v[, 1], v[, 2])))
  k <- res$categories
  res$categories <- data.frame(
    group = group_names[k[, 1]], variable = as.character(mapply(variable_name, k[, 1], k[, 2])),
    level = as.character(mapply(function(g, v, c) tables[[g]]$levels[[v]][c], k[, 1], k[, 2], k[, 3]))
  )
  a <- res$partial_axes
  res$partial_axes <- data.frame(group = group_names[a[, 1]], dimension = a[, 2])

  for (key in c("ind_partial", "ind_partial_within")) {
    res[[key]] <- stats::setNames(lapply(res[[key]], named, rows = individuals), group_names)
  }
  for (key in c("group_rv", "group_lg")) dimnames(res[[key]]) <- rep(list(c(group_names, "MFA")), 2)
  res <- name_rows(res, "ind", individuals)
  res[c("group_coord", "group_contrib", "group_cos2")] <-
    lapply(res[c("group_coord", "group_contrib", "group_cos2")], named, rows = group_names)
  res <- name_rows(res, "var", res$variables$variable)
  res <- name_rows(res, "cat", category_names(res$categories))
  res <- name_rows(res, "axis", paste0(res$partial_axes$group, ": Dim.", res$partial_axes$dimension))
  name_supplementary(res, sup)
}
