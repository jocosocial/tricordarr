#!/usr/bin/env bash
# Records the KrakenTalk background-call demo: runs the callee flow on a second Android emulator, then the
# caller flow on the recorded one under `adb shell screenrecord`, and pulls the video.
#
# Both emulators must already be booted with the app installed and signed in as the matching account
# (see docs/runbooks/testing/running-flows.md and the headers of the two flows), with Metro reachable from both.
#
# Usage: record-demo.sh <caller-device> <callee-device> [output-dir]
#   Env: SERVER_URL (default https://beta.twitarr.com), CALLER_USER (sam), CALLEE_USER (heidi),
#        PASSWORD (password), METRO_URL (Metro as the emulators see it, default http://localhost:8091; used to
#        reconnect the dev client after the microphone permission is revoked).
# screenrecord stops by itself at 3 minutes. The video never goes in the repo: the output directory
# defaults to /tmp/krakentalk-demo.
set -euo pipefail

CALLER_DEVICE=${1:?caller device id}
CALLEE_DEVICE=${2:?callee device id}
OUT=${3:-/tmp/krakentalk-demo}
SERVER_URL=${SERVER_URL:-https://beta.twitarr.com}
CALLER_USER=${CALLER_USER:-sam}
CALLEE_USER=${CALLEE_USER:-heidi}
PASSWORD=${PASSWORD:-password}
METRO_URL=${METRO_URL:-http://localhost:8091}
DIR=$(cd "$(dirname "$0")" && pwd)
export MAESTRO_DISABLE_UPDATE_CHECK=true
mkdir -p "$OUT"

# A notification shade left open by an earlier run hides the app from the flows.
for device in "$CALLER_DEVICE" "$CALLEE_DEVICE"; do
  adb -s "$device" shell cmd statusbar collapse
done

# Revoke the caller's microphone permission so the video shows the system prompt. Revoking kills the app, so
# bring the dev client back up on Metro and give it time to load.
adb -s "$CALLER_DEVICE" shell pm revoke com.tricordarr android.permission.RECORD_AUDIO
adb -s "$CALLER_DEVICE" shell am force-stop com.tricordarr
METRO_ENCODED=$(python3 -c 'import sys, urllib.parse as u; print(u.quote(sys.argv[1] + "/index.bundle?platform=android&dev=true&minify=false", safe=""))' "$METRO_URL")
adb -s "$CALLER_DEVICE" shell am start -a android.intent.action.VIEW \
  -d "'tricordarr://expo-development-client/?url=${METRO_ENCODED}&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1'" >/dev/null
sleep 45

maestro --device "$CALLEE_DEVICE" test -e APP_ID=com.tricordarr -e SERVER_URL="$SERVER_URL" \
  -e TWITARR_USER="$CALLEE_USER" -e TWITARR_PASSWORD="$PASSWORD" -e CALLER_USER="$CALLER_USER" \
  "$DIR/KrakenTalkBackgroundCallCallee.yaml" >"$OUT/callee.log" 2>&1 &
CALLEE_PID=$!

# Give the callee time to favorite the caller and reach its wait for the call.
sleep 25

adb -s "$CALLER_DEVICE" shell rm -f /sdcard/krakentalk-demo.mp4
adb -s "$CALLER_DEVICE" shell screenrecord --time-limit 180 /sdcard/krakentalk-demo.mp4 &
REC_PID=$!
sleep 2

status=0
maestro --device "$CALLER_DEVICE" test -e APP_ID=com.tricordarr -e CALLEE_USER="$CALLEE_USER" \
  "$DIR/KrakenTalkBackgroundCallCaller.yaml" >"$OUT/caller.log" 2>&1 || status=$?

sleep 2
# SIGINT lets screenrecord finish the mp4 container.
adb -s "$CALLER_DEVICE" shell pkill -2 screenrecord || true
wait "$REC_PID" || true
sleep 2
adb -s "$CALLER_DEVICE" pull /sdcard/krakentalk-demo.mp4 "$OUT/krakentalk-demo.mp4"
wait "$CALLEE_PID" || status=$?
echo "caller+callee exit status: $status; video: $OUT/krakentalk-demo.mp4"
exit $status
