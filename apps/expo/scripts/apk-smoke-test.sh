#!/usr/bin/env bash
# Starts a release APK on a connected emulator and opens the screens that need no login. Code that the shrinker (R8)
# removed by mistake only shows at run time. Not covered: Bluetooth pairing, Wi-Fi, maps and everything after activation.
# Usage: apk-smoke-test.sh app.apk output-directory
set -euo pipefail

APK=$1
OUT=$2
APP=nl.energiegedrag.app
mkdir -p "$OUT"

shot() { adb exec-out screencap -p > "$OUT/$1.png"; }

dump() { adb exec-out uiautomator dump /dev/tty 2>/dev/null | sed 's/>/>\n/g' > "$OUT/ui.xml" || true; }

fail() {
  echo "FAILED: $1"
  shot failure || true
  dump
  adb logcat -d > "$OUT/logcat.txt" || true
  grep -E -A25 "FATAL EXCEPTION|ReactNativeJS.*Error" "$OUT/logcat.txt" | head -80 || true
  exit 1
}

alive() { adb shell pidof "$APP" > /dev/null || fail "the app stopped ($1)"; }

# find TEXT: centre "x y" of the first element whose text or description matches
find_text() {
  { grep -iE "(text|content-desc)=\"[^\"]*($1)" "$OUT/ui.xml" || true; } | head -1 |
    sed -nE 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/p' |
    awk '{ print int(($1 + $3) / 2), int(($2 + $4) / 2) }'
}

# tap TEXT NAME: wait for the element, tap it, check that the app still runs and take a screenshot
tap() {
  local at=""
  for _ in $(seq 1 20); do
    dump
    at=$(find_text "$1")
    [ -n "$at" ] && break
    alive "waiting for '$1'"
    sleep 2
  done
  [ -n "$at" ] || fail "'$1' not found on the screen"
  # shellcheck disable=SC2086
  adb shell input tap $at
  sleep 5
  alive "after '$1'"
  shot "$2"
}

adb install -r "$APK"
adb shell pm grant "$APP" android.permission.CAMERA
adb logcat -c
adb shell monkey -p "$APP" -c android.intent.category.LAUNCHER 1 > /dev/null
sleep 15
alive "at start"
shot 1-start
tap "already.*invit|invitation\?" 2-invited
tap "Scan invitation" 3-camera
sleep 5
alive "camera open"
adb shell input keyevent KEYCODE_BACK
sleep 2
tap "^Info|Info" 4-info
tap "Settings" 5-settings
adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|ClassNotFoundException.*(expo|facebook|energiegedrag|mlkit)|NoSuchMethodError|ReactNativeJS.*(TypeError|ReferenceError)" "$OUT/logcat.txt"; then
  fail "errors in the log"
fi
echo "OK"
