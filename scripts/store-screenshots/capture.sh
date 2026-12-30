#!/bin/bash
# Signs the app in on one device and captures the store screenshot set into an output directory.
# Usage: scripts/store-screenshots/capture.sh <ios|android> <device-id> <out-dir> [metro-url]
# Set NOT_NOW_POINT="43%,57%" for the iPad simulator (see StoreAssets/Login.yaml).
# Needs: the seeded Swiftarr (start-swiftarr.sh, seed.py; its IDs in FORUM_ID, CATEGORY_ID, SEAMAIL_ID, LFG_ID),
# Metro serving this checkout (`npx expo start --dev-client --port 8089`), and the dev client installed on the device.
# See docs/runbooks/releases/store-screenshots.md.
set -euo pipefail
export MAESTRO_DISABLE_UPDATE_CHECK=true
PLATFORM=$1 DEVICE=$2 OUT=$3
cd "$(git rev-parse --show-toplevel)"
if [[ $PLATFORM == ios ]]; then APP_ID=com.grantcohoe.tricordarr; METRO=${4:-http://localhost:8089}
else APP_ID=com.tricordarr; METRO=${4:-http://10.0.2.2:8089}; fi

maestro --device "$DEVICE" test -e APP_ID=$APP_ID -e METRO_URL="$METRO" -e TWITARR_USER=james -e TWITARR_PASSWORD=password -e NOT_NOW_POINT="${NOT_NOW_POINT:-}" \
  __tests__/e2e/StoreAssets/Login.yaml

# Puts the Android status bar in demo mode: 9:41, full battery and signal, no notifications.
# A configuration change such as a new appearance can end demo mode, so this runs after each one.
android_demo_mode() {
  local demo=(adb -s "$DEVICE" shell am broadcast -a com.android.systemui.demo -e command)
  adb -s "$DEVICE" shell settings put global sysui_demo_allowed 1
  {
    "${demo[@]}" enter
    "${demo[@]}" clock -e hhmm 0941
    "${demo[@]}" battery -e level 100 -e plugged false
    "${demo[@]}" network -e wifi show -e level 4 -e fully true
    "${demo[@]}" network -e mobile show -e datatype none -e level 4
    "${demo[@]}" notifications -e visible false
  } >/dev/null
}

# Restarts the Android app, still signed in. The system bar icons keep the colors they had at launch, so an
# appearance change while the app runs leaves them invisible against the new background.
android_relaunch() {
  local bundle link
  bundle=$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' \
    "$METRO/index.bundle?platform=android&dev=true&minify=false")
  link="tricordarr://expo-development-client/?url=$bundle&__expo_disable_onboarding=1&__expo_disable_fab=1&__expo_disable_auto_launch=1"
  adb -s "$DEVICE" shell am force-stop "$APP_ID"
  adb -s "$DEVICE" shell "am start -W -a android.intent.action.VIEW -d '$link' $APP_ID" >/dev/null
  for _ in $(seq 30); do
    adb -s "$DEVICE" exec-out uiautomator dump /dev/tty 2>/dev/null | grep -q 'Seamail' && return
    sleep 2
  done
  echo "The app did not come back after a relaunch on $DEVICE" >&2
  return 1
}

# Half the shots are dark and half light: the flow runs once in each appearance and each run keeps its share.
set_appearance() {
  if [[ $PLATFORM == ios ]]; then
    xcrun simctl ui "$DEVICE" appearance "$1"
  else
    adb -s "$DEVICE" shell cmd uimode night "$([[ $1 == dark ]] && echo yes || echo no)"
    android_relaunch
    android_demo_mode
  fi
  sleep 3
}
mkdir -p "$OUT"
for MODE in dark light; do
  if [[ $MODE == dark ]]; then KEEP="01 03 05 07"; else KEEP="02 04 06"; fi
  set_appearance $MODE
  RUN=$(mktemp -d)
  maestro --device "$DEVICE" test --test-output-dir "$RUN" -e APP_ID=$APP_ID \
    -e FORUM_ID="$FORUM_ID" -e CATEGORY_ID="$CATEGORY_ID" -e SEAMAIL_ID="$SEAMAIL_ID" -e LFG_ID="$LFG_ID" \
    __tests__/e2e/StoreAssets/Screenshots.yaml
  for N in $KEEP; do
    cp "$RUN"/*/Screenshots/takeScreenshot/$N-*.png "$OUT"/
  done
  rm -rf "$RUN"
done
