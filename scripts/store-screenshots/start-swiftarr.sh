#!/bin/bash
# Starts a throwaway local Swiftarr for the store screenshots: its own Postgres and Redis containers (nothing
# shared with your dev stack), a fresh database, the stock 2026 schedule moved onto the current week, and the
# server on port 3050 (the app's "Emulator" server preset). Run seed.py afterwards. See docs/runbooks/releases/store-screenshots.md.
#
# Usage: scripts/store-screenshots/start-swiftarr.sh [swiftarr-checkout]   (default ~/Projects/jocosocial/swiftarr)
# Needs a built swiftarr (.build/debug/swiftarr) and Docker. Tear down with `docker compose -p swiftarr_storeshots
# -f <swiftarr>/scripts/docker-compose-instance.yml down -v` and by stopping the `swiftarr serve` process.
set -euo pipefail

SWIFTARR=${1:-$HOME/Projects/jocosocial/swiftarr}
PROJECT=swiftarr_storeshots
export POSTGRES_PORT=5800 REDIS_PORT=6800 POSTGRES_TEST_PORT=5801 REDIS_TEST_PORT=6801
cd "$SWIFTARR"

docker compose -p $PROJECT -f scripts/docker-compose-instance.yml down -v >/dev/null 2>&1 || true
docker compose -p $PROJECT -f scripts/docker-compose-instance.yml up -d --wait postgres redis

# Shell values win over development.env.
unset DATABASE_URL REDIS_URL
export DATABASE_HOSTNAME=localhost DATABASE_PORT=$POSTGRES_PORT DATABASE_PASSWORD=password
export REDIS_HOSTNAME=localhost REDIS_PORT=$REDIS_PORT REDIS_PASSWORD=
export SWIFTARR_PORT=3050

# Ship time. The stock schedule and time zone table are Pacific (UTC-8 in December). To photograph the app in
# the middle of a busy day whatever time it really is, the ship is moved to a fixed-offset zone where it is about
# 1 PM now, and the events are moved by the same number of hours so each keeps its time of day (breakfast stays
# at breakfast time). The cruise started yesterday in that zone, so "today" is mid-sailing.
UTC_HOUR=$(date -u +%-H)
OFFSET_H=$(( 13 - UTC_HOUR )); (( OFFSET_H > 12 )) && OFFSET_H=$(( OFFSET_H - 24 )); (( OFFSET_H < -12 )) && OFFSET_H=$(( OFFSET_H + 24 ))
if (( OFFSET_H < 0 )); then SHIP_ZONE="Etc/GMT+$(( -OFFSET_H ))"; else SHIP_ZONE="Etc/GMT-$OFFSET_H"; fi
SHIFT_HOURS=$(( -8 - OFFSET_H ))
START=$(TZ=$SHIP_ZONE date -v-1d +%Y-%m-%d)
export SWIFTARR_START_DATE=$START SWIFTARR_PORT_TIMEZONE=$SHIP_ZONE

./.build/debug/swiftarr migrate --yes >/dev/null
docker exec ${PROJECT}-postgres-1 psql -U swiftarr -d swiftarr -c "delete from time_zone_change" -c "insert into time_zone_change (id, start_time, timezone_name, timezone_id) values (gen_random_uuid(), '2026-01-01 00:00:00+00', 'GMT$( (( OFFSET_H >= 0 )) && echo +)$OFFSET_H', '$SHIP_ZONE')" >/dev/null
SHIFT_DAYS=$(( ( $(date -j -f %Y-%m-%d "$START" +%s) - $(date -j -f %Y-%m-%d 2026-03-21 +%s) ) / 86400 ))
docker exec ${PROJECT}-postgres-1 psql -U swiftarr -d swiftarr -c "update event set \"startTime\"=\"startTime\"+interval '$SHIFT_DAYS days $SHIFT_HOURS hours', \"endTime\"=\"endTime\"+interval '$SHIFT_DAYS days $SHIFT_HOURS hours', start_display_time=start_display_time+interval '$SHIFT_DAYS days $SHIFT_HOURS hours', end_display_time=end_display_time+interval '$SHIFT_DAYS days $SHIFT_HOURS hours'"

# The deck map loads its images from the server's /public/ship/<code>/, which a stock checkout does not have.
# Mirror them from beta (static files only) into the built resource bundle, which is where the server reads
# static files from. A rebuild of swiftarr discards them.
SHIP_DIR=.build/out/Products/Debug/swiftarr_swiftarr.bundle/Contents/Resources/Resources/Assets/public/ship/hal-na
if [[ ! -f $SHIP_DIR/ship.json ]]; then
	mkdir -p "$SHIP_DIR"
	curl -sf https://beta.twitarr.com/public/ship/hal-na/ship.json -o "$SHIP_DIR/ship.json"
	for n in $(seq 1 12); do curl -sf "https://beta.twitarr.com/public/ship/hal-na/deck$n.png" -o "$SHIP_DIR/deck$n.png"; done
fi

pkill -f "debug/swiftarr serve" || true
nohup ./.build/debug/swiftarr serve > "${TMPDIR:-/tmp}/swiftarr-storeshots.log" 2>&1 &
for _ in $(seq 30); do curl -s -o /dev/null http://127.0.0.1:3050/api/v3/notification/announcements && break; sleep 1; done

# Daily themes come from the schedule's "Theme: ..." events, as the admin tools do.
ADMIN_TOKEN=$(curl -sf -u admin:password -X POST http://127.0.0.1:3050/api/v3/auth/login | python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')
curl -sf -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "http://127.0.0.1:3050/api/v3/admin/dailytheme/schedule/apply?cruiseDayOffset=0" >/dev/null
echo "Swiftarr up on http://127.0.0.1:3050 (cruise start $START, ship time $SHIP_ZONE, events shifted $SHIFT_DAYS days $SHIFT_HOURS hours, themes from schedule)"
