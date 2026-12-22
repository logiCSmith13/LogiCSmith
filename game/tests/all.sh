#!/bin/sh
# Every check, in independent parts side by side: five lanes for four cores, since each part waits a little.
cd "$(dirname "$0")" || exit 1; T=$(mktemp -d); node engine.test.js || exit 1
part() { n=$1; shift; s=$(date +%s); "$@" > "$T/$n" 2>&1; echo $? > "$T/$n.rc"; echo "$n $(($(date +%s) - s))s" >> "$T/times"; }
(part port env ONLY=port node touch.js "$1"; part powers node powers.js "$1"; part foes node foes.js) &
(part land env ONLY=land node touch.js "$1"; part names env ONLY=names node play.js "$1") &
(part tap env ONLY=tap node touch.js "$1"; part gates env ONLY=gates node play.js "$1"; part practice node practice.js) &
(part boss env ONLY=boss node play.js "$1"; part tide2 env ONLY=tide2 node play.js "$1") &
(part late env ONLY=late node play.js "$1"; part spire env ONLY=spire node play.js "$1") &
wait; for n in gates late tide2 boss spire names powers foes practice tap port land; do cat "$T/$n"; done; tr '\n' ' ' < "$T/times"; echo; [ "$(cat "$T"/*.rc | sort -u)" = 0 ] && echo ALL_OK
