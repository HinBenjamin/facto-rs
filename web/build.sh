#!/usr/bin/env bash
# Build the WebAssembly module used by the web app into web/pkg.
#   rustup target add wasm32-unknown-unknown && cargo install wasm-bindgen-cli --version 0.2.130
set -euo pipefail
cd "$(dirname "$0")/.."
cargo build --release --lib --target wasm32-unknown-unknown --features wasm
wasm-bindgen --target web --out-dir web/pkg target/wasm32-unknown-unknown/release/facto_rs.wasm
