# Time FactoMineR::CA on random tables of the same sizes as benches/bench.py.
library(FactoMineR)
sizes <- list(c(50, 10), c(500, 50), c(5000, 200), c(20000, 500))
set.seed(0)
for (s in sizes) {
  tab <- matrix(rpois(s[1] * s[2], 5) + 1, nrow = s[1])
  repeats <- if (s[1] * s[2] < 1e6) 20 else 3
  best <- min(replicate(repeats, system.time(CA(tab, ncp = 5, graph = FALSE))[["elapsed"]]))
  cat(sprintf("%6dx%-5d FactoMineR %8.2fms\n", s[1], s[2], best * 1e3))
}
