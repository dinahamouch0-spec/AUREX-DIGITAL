#!/bin/bash
# Full pipeline. Needs the AUREX website running at $BASE and the first film's `mark` plates (../render_plates.sh).
# usage: PY=python3 BASE=http://localhost:3111 MARK=../plates W=work ./render.sh
cd "$(dirname "$0")"; PY=${PY:-python3}; W=${W:-work}; MARK=${MARK:-../plates}; mkdir -p $W
[ -d $W/rec ] || { node record.mjs $W/rec && $PY prep.py $W/rec; }
SH="wake store product showroom specs booking tower"
for s in $SH; do [ -f $W/track/$s.json ] || $PY scene.py $s $W/rec $W/track --track; done
for s in $SH; do $PY scene.py $s $W/rec $W/show --scale 66 --spp 8 | grep --line-buffered -E "^[a-z]+ [0-9]+ "; done
node ../comp/type.mjs $W/type --frames 0:600 --page ../showcase/type.html
$PY score.py $W/score.wav && $PY comp.py $W/show $W/track $W/rec $MARK $W/type $W/score.wav ${OUT:-$W/showcase.mp4} && echo ASSEMBLED
