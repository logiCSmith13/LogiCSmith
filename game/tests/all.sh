#!/bin/sh
# Every check, in independent parts side by side: five lanes for four cores, since each part waits a little.
cd "$(dirname "$0")" || exit 1; T=$(mktemp -d); node engine.test.js || exit 1
part() { n=$1; shift; s=$(date +%s); "$@" > "$T/$n" 2>&1; echo $? > "$T/$n.rc"; echo "$n $(($(date +%s) - s))s" >> "$T/times"; }
play() { part "$1" env ONLY="$1" node play.js "$2"; }
(play l5 "$1"; play p5 "$1"; part foes node foes.js; play s4 "$1"; part story node story.js) &
(play l4 "$1"; play p4 "$1"; part powers node powers.js "$1"; play s5 "$1") &
(play l3 "$1"; play p3 "$1"; part rush node rush.js "$1"; play names "$1") &
(play l2 "$1"; play p2 "$1"; part port env ONLY=port node touch.js "$1"; part practice node practice.js; part saves node saves.js; part attack node attack.js) &
(play boss "$1"; play p1 "$1"; play gates "$1"; play late "$1"; part land env ONLY=land node touch.js "$1"; part tap env ONLY=tap node touch.js "$1") &
wait; for n in gates late boss l2 l3 l4 l5 s4 s5 p1 p2 p3 p4 p5 names story powers foes rush practice saves attack tap port land; do cat "$T/$n"; done; tr '\n' ' ' < "$T/times"; echo; [ "$(cat "$T"/*.rc | sort -u)" = 0 ] && echo ALL_OK
