#!/usr/bin/env bash
# Genera dist/ con todo lo necesario para publicar en GitHub Pages.
set -euo pipefail
cd "$(dirname "$0")"

cargo build --target wasm32-unknown-unknown --release

rm -rf dist
mkdir -p dist
cp index.html crt.js main.js dist/
cp target/wasm32-unknown-unknown/release/maniac_web.wasm dist/
cp -r data dist/
# Musica de NES opcional (ver music/LEEME.md).
if [ -d music ]; then cp -r music dist/; fi

echo "dist/ listo:"
du -sh dist
ls dist
