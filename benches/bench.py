"""Time facto-rs against prince on random contingency tables.

    pip install maturin prince pandas && maturin develop --release
    python benches/bench.py           # then: Rscript benches/bench_factominer.R
"""
import time
import warnings

import numpy as np
import pandas as pd
import prince

import facto_rs

SIZES = [(50, 10), (500, 50), (5_000, 200), (20_000, 500)]
NCP = 5


def best_of(fn, repeats):
    times = []
    for _ in range(repeats):
        start = time.perf_counter()
        fn()
        times.append(time.perf_counter() - start)
    return min(times)


def run_prince(df):
    ca = prince.CA(n_components=NCP, random_state=0).fit(df)
    ca.row_coordinates(df), ca.column_coordinates(df)
    ca.row_cosine_similarities(df), ca.column_cosine_similarities(df)


warnings.simplefilter("ignore")
rng = np.random.default_rng(0)
print(f"{'table':>12} {'facto-rs':>10} {'prince':>10} {'speed-up':>9}")
for rows, cols in SIZES:
    table = rng.poisson(5.0, size=(rows, cols)) + 1
    df = pd.DataFrame(table)
    repeats = 20 if rows * cols < 1e6 else 3
    ours = best_of(lambda: facto_rs.ca(table, ncp=NCP), repeats)
    theirs = best_of(lambda: run_prince(df), repeats)
    print(f"{rows:>6}x{cols:<5} {ours * 1e3:>8.2f}ms {theirs * 1e3:>8.2f}ms {theirs / ours:>8.1f}x")
