#!/usr/bin/env bash
# Seeds the thread the Back*Overlay flows open: a thread in the "General" forum category, started by heidi, whose first
# post has text and one image. Run it once against a LOCAL Swiftarr (never a shared server) before those flows; the
# signed-in app user (sam) is another user, so React is available on the post.
#
# Usage: seedOverlayThread.sh [server]   (default http://localhost:3050)
# Needs: curl, python3. Re-running creates another thread with the same title.
set -euo pipefail
SERVER="${1:-http://localhost:3050}"
case "$SERVER" in
  http://localhost:*|http://127.0.0.1:*|http://10.0.2.2:*) ;;
  *) echo "Refusing to seed non-local server: $SERVER" >&2; exit 1 ;;
esac
TITLE="Back overlay test thread"

TOKEN=$(curl -fsS -X POST -u heidi:password "$SERVER/api/v3/auth/login" | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')
CATEGORY=$(curl -fsS -H "Authorization: Bearer $TOKEN" "$SERVER/api/v3/forum/categories" | python3 -c '
import sys, json
for c in json.load(sys.stdin):
    if c["title"] == "General":
        print(c["categoryID"])
        break
')
[ -n "$CATEGORY" ] || { echo "No General category" >&2; exit 1; }

# A small gradient PNG, generated here so no binary lives in the repo.
BODY=$(python3 - "$TITLE" <<'PY'
import base64, json, struct, sys, zlib
w = h = 256
rows = b"".join(b"\x00" + bytes(v for x in range(w) for v in (x, y, 128)) for y in range(h))
def chunk(t, d):
    c = struct.pack(">I", len(d)) + t + d
    return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b"")
print(json.dumps({
    "title": sys.argv[1],
    "firstPost": {
        "text": "Back overlay image post",
        "images": [{"image": base64.b64encode(png).decode()}],
        "postAsModerator": False,
        "postAsTwitarrTeam": False,
    },
}))
PY
)
curl -fsS -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  "$SERVER/api/v3/forum/categories/$CATEGORY/create" -d "$BODY" | python3 -c 'import sys,json;print("created thread", json.load(sys.stdin)["forumID"])'
