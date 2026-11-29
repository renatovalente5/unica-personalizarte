#!/bin/sh
# Constrói o site da ÚNICA (a proposta B «Ateliê», escolhida a 29 nov 2026) em _site/, na raiz.
#   sh scripts/construir.sh                                                         pré-visualização local (http://127.0.0.1:8998)
#   sh scripts/construir.sh /unica-personalizarte https://renatovalente5.github.io  o GitHub Pages
# Primeiro as versões web das fotografias (scripts/imagens.py: só o que mudou; PYTHON= um python com o Pillow).
set -e
cd "$(dirname "$0")/.."
B="${1:-}"
S="${2:-http://127.0.0.1:8998}"
V="$(date +%s | tail -c 7)"
"${PYTHON:-python3}" scripts/imagens.py
node src/build.mjs --variante=b --base="$B" --base-img="$B" --site="$S" --saida=_site --versao="$V"
