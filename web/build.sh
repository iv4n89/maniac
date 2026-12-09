#!/usr/bin/env bash
# Genera dist/ con todo lo necesario para publicar en GitHub Pages.
set -euo pipefail
cd "$(dirname "$0")"

cargo build --target wasm32-unknown-unknown --release

rm -rf dist
mkdir -p dist
cp index.html main.js dist/
cp target/wasm32-unknown-unknown/release/maniac_web.wasm dist/
cp -r data dist/

echo "dist/ listo:"
du -sh dist
ls dist
