#!/bin/bash
# Full pipeline. MARK = the first film's `mark` plates (../render_plates.sh). usage: PY=python3 MARK=../plates W=work ./render.sh
cd "$(dirname "$0")"; PY=${PY:-python3}; W=${W:-work}; MARK=${MARK:-../plates}; SC=${SC:-66}; SPP=${SPP:-10}; BSPP=${BSPP:-28}; mkdir -p $W/show
[ -f $W/photo/phone.jpg ] || { for p in flat hero stone phone; do $PY bottle.py $p $W/photo --spp 40; done; $PY photos.py $W/photo; }
[ -d $W/rec ] || { node record.mjs $W/photo $W/rec && $PY ../showcase/prep.py $W/rec; }
for s in before after detail pair; do [ -f $W/track/$s.json ] || $PY ../showcase/scene.py $s $W/rec $W/track --track; done
for s in before after detail pair; do $PY ../showcase/scene.py $s $W/rec $W/show --scale $SC --spp $SPP | grep --line-buffered -E "^[a-z]+ [0-9]+ "; done
$PY bottle.py shot $W/show/s --scale $SC --spp $BSPP | grep --line-buffered -E "^bottle"
[ -d $W/type ] || node ../comp/type.mjs $W/type --frames 0:450 --page ../transform/type.html
$PY score.py $W/score.wav && $PY comp.py $W/show $W/track $W/rec $MARK $W/type $W/score.wav ${OUT:-$W/transform.mp4} --scale ${OS:-1} --crf ${CRF:-14} && echo ASSEMBLED
