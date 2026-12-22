# Copies the Rust library of the repository into the package, which must be
# self-contained. Run automatically by remotes, pak and devtools; by hand before
# a plain R CMD build or R CMD INSTALL.
dir.create("src/core/src", recursive = TRUE, showWarnings = FALSE)
stopifnot(file.copy(c("../Cargo.toml", "../src/lib.rs"), c("src/core/Cargo.toml", "src/core/src/lib.rs"), overwrite = TRUE))
