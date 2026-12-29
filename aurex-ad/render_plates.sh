#!/bin/bash
# Renders every plate at full size. Skips frames that already exist, so it can be stopped and resumed.
# usage: PY=python3 OUT=plates ./render_plates.sh [shot ...]
cd "$(dirname "$0")"; PY=${PY:-python3}; OUT=${OUT:-plates}
[ -d assets/screens ] || $PY scenes/screens.py
for s in ${@:-gate type gallery edge mark}; do case $s in gate) Q=75;; edge) Q=66;; *) Q=100;; esac   # soft metal shots upscale invisibly; type and screens stay native
  $PY scenes/film.py $s $OUT --scale $Q --spp ${SPP:-16} | grep -E "^(gate|type|gallery|edge|mark) |Error"; done
