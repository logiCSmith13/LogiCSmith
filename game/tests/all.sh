#!/bin/sh
# Every check, in independent parts side by side: five lanes for four cores, since each part waits a little.
cd "$(dirname "$0")" || exit 1; T=$(mktemp -d); node engine.test.js || exit 1
part() { n=$1; shift; s=$(date +%s); "$@" > "$T/$n" 2>&1; echo $? > "$T/$n.rc"; echo "$n $(($(date +%s) - s))s" >> "$T/times"; }
play() { part "$1" env ONLY="$1" node play.js "$2"; }
(play l5 "$1"; play p5 "$1"; play q1 "$1"; play l6 "$1"; play l8 "$1"; part foes node foes.js; play l10 "$1"; play q14 "$1"; play p15 "$1"; play p13 "$1"; play s4 "$1"; part story node story.js; part release node release.js; part build node build.js; part repeat node repeat.js) &
(play l4 "$1"; play p4 "$1"; play q2 "$1"; play l7 "$1"; play p8 "$1"; play p11 "$1"; play q12 "$1"; play l14 "$1"; part powers node powers.js "$1"; play s5 "$1"; play s7 "$1"; part practice node practice.js; part saves node saves.js; part attack node attack.js; part lesson node lesson.js; part how node how.js) &
(play l3 "$1"; play p3 "$1"; play q3 "$1"; play p6 "$1"; play q6 "$1"; play q8 "$1"; play l9 "$1"; play l15 "$1"; play q10 "$1"; play l13 "$1"; part rush node rush.js "$1"; play names "$1") &
(play l2 "$1"; play p2 "$1"; play q4 "$1"; play q15 "$1"; play p7 "$1"; play p9 "$1"; play q9 "$1"; play l11 "$1"; play p10 "$1"; play l12 "$1"; play q13 "$1"; part port env ONLY=port node touch.js "$1") &
(play boss "$1"; play p1 "$1"; play q5 "$1"; play q7 "$1"; play q11 "$1"; play p12 "$1"; play p14 "$1"; play gates "$1"; play late "$1"; part land env ONLY=land node touch.js "$1"; part tap env ONLY=tap node touch.js "$1"; part pad node pad.js "$1"; part phone node phone.js "$1"; part load node load.js) &
wait; for n in gates late boss l2 l3 l4 l5 s4 s5 s7 p1 p2 p3 p4 p5 l6 l7 p6 p7 q1 q2 q3 q4 q5 q6 q7 l8 p8 q8 l9 p9 q9 l10 p10 q10 l11 p11 q11 l12 p12 q12 l13 p13 q13 l14 p14 q14 l15 p15 q15 release build repeat names lesson how story powers foes rush practice saves attack tap pad load phone port land; do cat "$T/$n"; done; tr '\n' ' ' < "$T/times"; echo; [ "$(cat "$T"/*.rc | sort -u)" = 0 ] && echo ALL_OK
