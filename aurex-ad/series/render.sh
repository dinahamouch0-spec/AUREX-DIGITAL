#!/bin/bash
# One transformation film. usage: PY=python3 MARK=../plates W=work ./render.sh ring|cup|house|serum
cd "$(dirname "$0")"; K=$1; PY=${PY:-python3}; W=${W:-work}/$K; MARK=${MARK:-../plates}; SC=${SC:-66}; SPP=${SPP:-10}; BSPP=${BSPP:-28}; PSC=${PSC:-100}; mkdir -p $W/photo $W/show
[ $K = cup -o $K = serum ] && export SIDE=-1
for p in flat hero still phone; do [ -f $W/photo/$p.jpg ] || { $PY products.py $K $p $W/photo --scale $PSC --spp ${PSPP:-64} >/dev/null 2>&1; convert $W/photo/$p.png -quality 95 $W/photo/$p.jpg; }; done
[ -d $W/rec ] || { node record.mjs $K $W/photo $W/rec && $PY ../showcase/prep.py $W/rec; }
for s in before after detail pair; do [ -f $W/track/$s.json ] || $PY ../showcase/scene.py $s $W/rec $W/track --track 2>&1 | grep tracked; done
for s in before after detail pair; do $PY ../showcase/scene.py $s $W/rec $W/show --scale $SC --spp $SPP 2>&1 | grep --line-buffered -E "^[a-z]+ [0-9]+ |Error:"; done
$PY products.py $K shot $W/show/s --scale $SC --spp $BSPP 2>&1 | grep --line-buffered -E "^[a-z]+ [0-9]+ |Error:"
[ -d $W/type ] || node ../comp/type.mjs $W/type --frames 0:450 --page "../series/type.html?v=$K"
$PY score.py $K $W/score.wav && $PY comp.py $W/show $W/track $W/rec $MARK $W/type $W/score.wav ${OUT:-$W/$K.mp4} --kind $K --scale ${OS:-1} --crf ${CRF:-15} && echo ASSEMBLED $K
