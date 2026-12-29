#!/bin/bash
# Renders every plate at full size. Skips frames that already exist, so it can be stopped and resumed.
# usage: PY=python3 OUT=plates ./render_plates.sh [shot ...]
cd "$(dirname "$0")"; PY=${PY:-python3}; OUT=${OUT:-plates}
[ -d assets/screens ] || $PY scenes/screens.py
for s in ${@:-gate type gallery edge mark}; do $PY scenes/film.py $s $OUT --spp ${SPP:-16} | grep -E "^(gate|type|gallery|edge|mark) |Error"; done
