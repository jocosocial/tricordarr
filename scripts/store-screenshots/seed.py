"""Seeds sample content (forums, seamail, LFGs) into the throwaway local Swiftarr started by
start-swiftarr.sh, for the store screenshots. Logs in as the stock sam/heidi/james/admin accounts.
Prints the IDs the capture flow needs."""
import base64, json, subprocess, sys, urllib.request, uuid, datetime
BASE = "http://127.0.0.1:3050/api/v3"

def call(method, path, token=None, basic=None, body=None):
    req = urllib.request.Request(BASE + path, method=method)
    if token: req.add_header("Authorization", "Bearer " + token)
    if basic: req.add_header("Authorization", "Basic " + base64.b64encode(basic.encode()).decode())
    data = None
    if body is not None:
        req.add_header("Content-Type", "application/json"); data = json.dumps(body).encode()
    try:
        with urllib.request.urlopen(req, data) as r:
            raw = r.read(); return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        print("HTTP", e.code, method, path, e.read().decode()[:300]); raise

def login(u): return call("POST", "/auth/login", basic=f"{u}:password")["token"]
tok = {u: login(u) for u in ("sam", "heidi", "james", "admin")}
uid = {u: call("GET", f"/users/find/{u}", token=tok["james"])["userID"] for u in ("sam", "heidi", "james")}
post = lambda text: {"text": text, "images": []}

cats = {c["title"]: c["categoryID"] for c in call("GET", "/forum/categories", token=tok["james"])}
HELP, GENERAL = cats["Help Desk"], cats["General"]

def forum(cat, user, title, text, replies):
    f = call("POST", f"/forum/categories/{cat}/create", token=tok[user], body={"title": title, "firstPost": post(text)})
    for u, t in replies:
        call("POST", f"/forum/{f['forumID']}/create", token=tok[u], body=post(t))
    return f

forum(HELP, "sam", "Tricordarr Help & Feedback",
      "Technical support is limited to whatever the community is willing to provide. Constructive feedback and bug reports are welcome here.",
      [("heidi", "Is there a way to see only my favorite events on the schedule?"),
       ("james", "Yes! Tap the star on any event, then use the filter menu to show favorites only."),
       ("heidi", "That's perfect, thank you!")])
forum(HELP, "heidi", "Lost and Found: Deck 5 Lanyard",
      "Found a blue lanyard with a Kraken pin near the Promenade. Message me and describe the pin to claim it.",
      [("james", "That might be mine! I'll send you a seamail.")])
forum(HELP, "james", "Wi-Fi tips for Lido Deck",
      "Signal seems strongest near the pool bar. Anyone else seeing slow connections aft?",
      [("sam", "Same here. Moving forward helped a lot.")])
forum(GENERAL, "sam", "Best karaoke songs of the week?",
      "Post your sign-up picks! I'm going with something from the Rock Ballad catalog.", [("heidi", "Obviously Total Eclipse of the Heart.")])
forum(GENERAL, "heidi", "Board game meetup tonight",
      "Bringing Cascadia and Wingspan to the Ocean Bar after dinner.", [("james", "Count me in!")])

# Seamail: james <-> heidi, plus a group chat
def seamail(starter, others, title, first, replies):
    f = call("POST", "/fez/create", token=tok[starter], body={
        "fezType": "closed", "title": title, "info": "", "minCapacity": 0, "maxCapacity": 0,
        "initialUsers": [uid[o] for o in others], "firstPost": post(first)})
    for u, t in replies: call("POST", f"/fez/{f['fezID']}/post", token=tok[u], body=post(t))
    return f
seamail("heidi", ["james"], "Dinner tonight?", "Are we still on for dinner at 6?",
        [("james", "Absolutely! Main dining room?"), ("heidi", "Perfect. I'll save us a table by the window.")])
seamail("sam", ["james", "heidi"], "Karaoke planning", "Who is signing up for karaoke tonight?",
        [("heidi", "Me! Total Eclipse of the Heart, obviously."), ("james", "I'll bring the tambourine.")])
seamail("james", ["sam"], "App Store demo chat", "Hello!", [("sam", "Cool story bro")])

# The stock test data puts everyone in a chat with hundreds of unread posts, which a tablet lists beside the open chat.
# The API does not let anyone leave a seamail, so read it to the end (which clears its unread count), then take james
# out of it in the database.
for f in call("GET", "/fez/joined?type=open&type=closed", token=tok["james"])["fezzes"]:
    if f["title"].startswith("Hey Everybody"):
        fid, me = uuid.UUID(f["fezID"]), uuid.UUID(uid["james"])
        call("GET", f"/fez/{fid}?start={max(0, f['members']['postCount'] - 50)}&limit=50", token=tok["james"])
        subprocess.check_call(["docker", "exec", "swiftarr_storeshots-postgres-1", "psql", "-q", "-U", "swiftarr", "-d", "swiftarr",
                               "-c", f"delete from \"fez+participants\" where friendly_fez='{fid}' and \"user\"='{me}'",
                               "-c", f"update friendlyfez set participant_array=array_remove(participant_array, '{me}') where id='{fid}'"])

# LFGs. Start times are UTC; the ship's time zone is the one start-swiftarr.sh put in the database (Etc/GMT+N).
zone = subprocess.check_output(["docker", "exec", "swiftarr_storeshots-postgres-1", "psql", "-U", "swiftarr", "-d", "swiftarr",
                                "-tAc", "select timezone_id from time_zone_change limit 1"], text=True).strip()
sign, n = zone[7], int(zone[8:])
SHIP = datetime.timezone(datetime.timedelta(hours=-n if sign == "+" else n))
today = datetime.datetime.now(SHIP).replace(hour=0, minute=0, second=0, microsecond=0)
def ship(day_offset, hour, minute=0):
    return (today + datetime.timedelta(days=day_offset, hours=hour, minutes=minute)).astimezone(datetime.timezone.utc)
def iso(dt): return dt.strftime("%Y-%m-%dT%H:%M:%SZ")
# The two for today fill the list a tablet shows beside the open LFG, which starts on the current day.
lfgs = [
 ("heidi", "Afternoon Puzzle Table", "Half-finished 1000-piece puzzle. Drop in and place a few.", "activity", "Explorer's Lounge, Deck 2, Aft", 8, 2, ship(0, 17)),
 ("sam", "Late Night Pizza Run", "Meeting up after the main concert for a slice.", "dining", "Lido Market, Deck 9, Aft", 8, 2, ship(0, 22)),
 ("heidi", "Board Game Meetup", "Bring your favorite game or learn a new one. All skill levels welcome!", "gaming", "Ocean Bar, Deck 3, Midship", 6, 2, ship(1, 15)),
 ("sam", "Trivia Dream Team", "Assembling a team for the late-night trivia showdown.", "gaming", "Pinnacle Bar, Deck 2, Midship", 6, 4, ship(1, 20, 30)),
 ("heidi", "Sunset Walk on the Promenade", "Easy stroll, great photos, and good conversation.", "meetup", "Promenade Deck, Deck 3, Midship", 10, 3, ship(1, 17)),
 ("sam", "Hangover Brunch", "Recovery fuel. Pancakes are mandatory.", "dining", "Lido Market, Deck 9, Aft", 8, 2, ship(2, 10)),
]
for u, title, info, typ, loc, cap, mincap, st in lfgs:
    en = st + datetime.timedelta(hours=1, minutes=30)
    call("POST", "/fez/create", token=tok[u], body={
        "fezType": typ, "title": title, "info": info, "location": loc, "startTime": iso(st), "endTime": iso(en),
        "minCapacity": mincap, "maxCapacity": cap, "initialUsers": [], "firstPost": None})

def pg(sql): return subprocess.check_output(["docker","exec","swiftarr_storeshots-postgres-1","psql","-U","swiftarr","-d","swiftarr","-tA","-c",sql]).decode().strip()
ids = {"FORUM_ID": pg("select id from forum where title like 'Tricordarr Help%'"),
       "CATEGORY_ID": HELP.lower(),
       "SEAMAIL_ID": pg("select id from friendlyfez where title='Dinner tonight?'"),
       "LFG_ID": pg("select id from friendlyfez where title='Board Game Meetup'")}
for k, v in ids.items(): print(f"{k}={v}")

# james favorites a handful of events in the next few hours so the Today planner and the schedule have content.
now = datetime.datetime.now(datetime.timezone.utc)
upcoming = [e for e in call("GET", "/events", token=tok["james"])
            if now + datetime.timedelta(minutes=10) < datetime.datetime.fromisoformat(e["startTime"].replace("Z", "+00:00")) < now + datetime.timedelta(hours=4)
            and "Unavailable" not in e["title"] and not e["title"].startswith(("Theme", "Dive-In", "Lido Market"))]
for e in upcoming[:: max(1, len(upcoming) // 5)][:5]:
    call("POST", f"/events/{e['eventID']}/favorite", token=tok["james"])
    print("favorited", e["startTime"], e["title"])
