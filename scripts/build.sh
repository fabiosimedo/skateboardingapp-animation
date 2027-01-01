#!/usr/bin/env sh
# Compila as cenas para web/surface.wasm (ao lado de index.html).
set -eu
cd "$(dirname "$0")/.."
blood build animation_test --target wasm32-unknown-unknown --emit cdylib --release -o web/surface.wasm
ls -lh web/surface.wasm
