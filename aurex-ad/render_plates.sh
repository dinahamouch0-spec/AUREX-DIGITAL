#!/bin/bash
# Renders every plate. Skips frames that already exist, so it can be stopped and resumed.
# Motion-blurred and soft metal frames render smaller and are upscaled in the comp; held frames stay native.
# usage: PY=python3 OUT=plates ./render_plates.sh
cd "$(dirname "$0")"; PY=${PY:-python3}; OUT=${OUT:-plates}
[ -d assets/screens ] || $PY scenes/screens.py
r() { $PY scenes/film.py $1 $OUT --frames $2 --scale $3 --spp ${SPP:-16} | grep --line-buffered -E "^(gate|type|gallery|edge|mark) |Error"; }
r mark 386:450 100;  r gate 0:92 75
r gallery 197:215 100; r gallery 226:255 100; r gallery 266:290 100
r type 126:166 100;  r edge 300:390 50
r type 90:182 75;    r gallery 180:303 75
