#!/bin/sh
# Every check. Two browsers at a time, so timing-sensitive steps are not starved.
cd "$(dirname "$0")" || exit 1; T=$(mktemp -d); node engine.test.js || exit 1
(node play.js "$1" > "$T/play" 2>&1; echo $? > "$T/play.rc") &
(node foes.js > "$T/foes" 2>&1; echo $? > "$T/foes.rc"; node touch.js "$1" > "$T/touch" 2>&1; echo $? > "$T/touch.rc"; node practice.js > "$T/practice" 2>&1; echo $? > "$T/practice.rc") &
wait; cat "$T/play" "$T/foes" "$T/touch" "$T/practice"; [ "$(cat "$T"/*.rc | sort -u)" = 0 ] && echo ALL_OK
