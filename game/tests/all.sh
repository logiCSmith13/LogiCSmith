#!/bin/sh
# Every check, in independent parts side by side.
cd "$(dirname "$0")" || exit 1; T=$(mktemp -d); node engine.test.js || exit 1
part() { n=$1; shift; "$@" > "$T/$n" 2>&1; echo $? > "$T/$n.rc"; }
(ONLY=gates,late part play1 node play.js "$1") & (ONLY=tide2,names part play2 node play.js "$1") & (ONLY=boss,spire part play3 node play.js "$1") &
(part foes node foes.js; part practice node practice.js; part touch node touch.js "$1") &
wait; cat "$T/play1" "$T/play2" "$T/play3" "$T/foes" "$T/practice" "$T/touch"; [ "$(cat "$T"/*.rc | sort -u)" = 0 ] && echo ALL_OK
