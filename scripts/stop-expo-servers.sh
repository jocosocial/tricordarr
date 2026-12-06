#!/usr/bin/env bash
# Stop Expo/Metro dev servers started from a worktree.
# Processes are matched by their working directory, since the `npm exec expo start` wrapper doesn't
# carry the worktree path in its arguments. Sends SIGTERM, then SIGKILL to anything still running.
# Usage: ./scripts/stop-expo-servers.sh <worktree-path>

set -u

if [ $# -ne 1 ] || [ -z "$1" ]; then
  echo "Usage: $0 <worktree-path>" >&2
  exit 1
fi

wt="${1%/}"

pids=""
for pid in $(pgrep -f 'expo start'); do
  cwd=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')
  case "$cwd" in
    "$wt"|"$wt"/*) pids="$pids $pid" ;;
  esac
done

if [ -z "$pids" ]; then
  echo "No Expo servers running in $wt"
  exit 0
fi

echo "Stopping Expo servers in $wt:$pids"
# shellcheck disable=SC2086
kill $pids 2>/dev/null
sleep 2
# shellcheck disable=SC2086
kill -9 $pids 2>/dev/null || true
