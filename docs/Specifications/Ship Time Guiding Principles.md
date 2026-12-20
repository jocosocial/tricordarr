# Ship Time Guiding Principles

How Swiftarr and Tricordarr should think about time on a ship that changes time zones, written for
[issue #645](https://github.com/jocosocial/tricordarr/issues/645). Covers the vocabulary, how
Swiftarr stores and serves schedule times today, how Tricordarr consumes them, and the principles
both sides should hold to. Written 2026-12-05 against `40a3a295` (Tricordarr), `c6e9ae76`
(Swiftarr) and `26898bc` (twitarr-prod seeds). Updated 2026-12-16: the device clock is untrusted
as well as the device zone (principle 7).

This document is the model. Where today's code departs from it, the companion
[Ship Time Findings Analysis](Ship%20Time%20Findings%20Analysis.md) says where, how badly, and
whether it will matter on the 2027 sailing. Finding numbers (`S1`, `T3`, ...) refer to that
document.

## Why this is hard

Ship time is whatever the captain says it is. It usually follows the ports, it changes at about
02:00, and it does not have to match the zone the ship is physically in. Phones may or may not
follow: they take their zone from cell towers and location, neither of which is reliable at sea,
and a phone can pick up a shore tower in a different zone.

The schedule is published in wall-clock terms: "Wednesday 2:00 PM" means 2:00 PM on the ship's
clocks that day. Sched cannot express that. It has one time zone for the whole event and exports
every session as a UTC instant computed in that one zone. JoCo's own emails say so ("Sched isn't
built for events that travel and cross through time zones").

So every schedule time in the system starts life as a wall-clock time with no zone attached, and
something has to decide which instant it means. That decision depends on a table that can change
after the time was entered.

## Vocabulary

| Term | Meaning |
|---|---|
| Instant | A point on the universal timeline. A Swift `Date`, a JS `Date`, an ISO8601 string with `Z`. |
| Wall clock | What a clock on the wall reads: year, month, day, hour, minute. No zone. |
| Ship time | The wall clock the ship is running on. The zone behind it changes during the sailing. |
| Ship zone at *t* | The IANA zone ship time is using at instant *t*, from the zone table. |
| Zone table | Swiftarr's `TimeZoneChange` rows: (UTC instant, abbreviation, IANA zone ID). Each row is in force until the next one. The last row is in force forever. |
| Port zone | `Settings.portTimeZone`: the zone of the departure port, and the zone the Sched site is set to. |
| Floating time | A wall clock meant to be read in whatever zone the ship is in when it comes around. Every schedule time is one. |
| Port-encoded instant | Swiftarr's storage form for a floating time: the instant at which the port zone reads that wall clock. Called "port time" in the code. It is not the instant the thing happens unless the ship is on port time that day. |
| Display instant | The instant the thing really happens: the instant at which the ship zone for that day reads the wall clock. This is what the API emits. |
| Device zone | Whatever the phone or browser thinks its zone is. Untrusted. |
| Device clock | The instant the phone or browser thinks it is now (`Date.now()`). Usually right, but a user can set it by hand. Untrusted until checked against the server. |
| Clock skew | Server now minus device now, measured when a response carrying `serverTime` arrives. |
| Cruise day | Day number within the sailing. 1-based for Events and personal events, 0-based for LFG filters. |
| Late day flip | Treating 03:00 as the start of the day, so 01:00 belongs to the night before. |
| Virtual cruise week | Outside the sailing dates, "now" is mapped onto the sailing week by weekday so the apps can be demoed and tested all year. |

Notation used below: `wall(X, Z)` is the wall clock of instant `X` in zone `Z`. `inst(W, Z)` is the
instant at which zone `Z` reads wall clock `W`. `zoneAt(t)` is the ship zone at `t`.

## How Swiftarr stores and serves time

### Official events (Sched)

1. Sched's ICS and API carry UTC instants (`DTSTART:20270224T190000Z`). There is no `TZID`. The
   instant is the session's wall clock converted in the Sched site zone, which must equal
   `portTimeZone` (`Settings.swift:171`).
2. `EventParser` stores that instant unchanged in `Event.startTime` / `endTime`
   (`EventParser.swift:204`). It is a port-encoded instant: "2:00 PM" on any February day is stored
   as 19:00Z, whatever zone the ship is in that day.
3. On output `EventData` converts the start with `portTimeToDisplayTime` and adds `timeZoneID` and
   `timeZone` for the ship zone at the converted start (`ControllerStructs.swift:394-397`). The
   end is the converted start plus the listed length; see principle 9.

The rationale is in the comments in `TimeZoneChange.swift`. The database column is a timestamp, a
string would sort badly, and storing "as if in the port zone" keeps every stored value within an
hour of the truth so that day filters mostly work. If the captain changes the plan, updating the
table fixes every event at once, because nothing stored depends on the table.

### LFGs and personal events

The same storage form, reached a different way:

- **Write** (`FriendlyFez.swift:129-130`, `FezController.swift:1681-1682`):
  `stored = inst(wall(posted, zoneAt(now)), port)`. The server reads the posted instant as a wall
  clock in the zone the ship is in **at the time of the request**, on the theory that the user
  typed it into a device that is on ship time now.
- **Read** (`ControllerStructs.swift:818-821`, `3405-3408`):
  `returned = inst(wall(stored, port), zoneAt(stored))`, plus `timeZoneID`.

Before the first row of the table, both conversions are the identity.

### The helpers

All in `Models/TimeZoneChange.swift`. They reinterpret calendar components; none adds an offset.

| Helper | Zone looked up at | Use |
|---|---|---|
| `tzAtTime(t)` | `t` | Ship zone at a real instant. |
| `portTimeToDisplayTime(P)` | `P`, the stored value | Stored value to real instant, for output. |
| `displayTimeToPortTime(T)` | `T`, a real instant | Real instant to storage space, to build a query ("events after now"). |
| `serverTimeToPortTime(T)` | `Date()`, now | Client-posted instant to storage, on write. |

Queries against stored times are built in storage space: the day windows use the port calendar
(`EventController.swift:151-176`, `FezController.swift:144-151`), and "now" is converted with
`displayTimeToPortTime` first.

### Worked example

Port zone `America/New_York`. Table for 2027:

| In force from (UTC) | Ship clocks | Zone |
|---|---|---|
| 2027-02-20 07:00 | Sat 02:00 EST | `America/New_York` |
| 2027-02-23 07:00 | Tue 02:00 EST becomes 03:00 AST | `America/Puerto_Rico` |
| 2027-02-25 06:00 | Thu 02:00 AST becomes 01:00 EST | `America/New_York` |

An event listed at Wednesday Feb 24, 2:00 PM:

| Step | Value |
|---|---|
| Sched ICS | `DTSTART:20270224T190000Z` (2:00 PM read as EST) |
| Stored | `2027-02-24T19:00:00Z` |
| Lookup | 19:00Z falls in the `America/Puerto_Rico` row |
| API `startTime` | `2027-02-24T18:00:00Z` (2:00 PM AST) |
| API `timeZoneID` | `America/Puerto_Rico` |
| Client shows | "02:00 PM GMT-4", formatted in `timeZoneID` |

## How Tricordarr consumes it

- **Display.** Cards, list dividers and durations format the item's instant in the item's own
  `timeZoneID` (`getDurationString`, `getTimeMarker`, `getDayMarker`, `getEventTimeString` in
  `DateTime.ts`). This is independent of the device zone.
- **Computation.** Anything that is not a single item uses the client's copy of the zone table:
  `useTimeZone().tzAtTime`, fed by the open `GET /admin/timezonechanges` route. Cruise day and
  minutes-into-day come from `calcCruiseDayTime`, which reads the instant's wall clock in the ship
  zone at that instant and does integer math on it.
- **Warning.** `useTimeZoneWarning` compares the device's UTC offset now with the server's
  `serverTimeOffset` now. The device's zone comes from the native side (`react-native-localize`), read on
  the minute tick and on resume, because on Android the JS engine's `getTimezoneOffset()` keeps the zone
  the process started with and does not see the user change it until the app restarts. Offsets, not zone IDs, so `America/Detroit` does not warn against
  `America/New_York`. A separate Device Clock Warning fires when the measured clock skew is over
  five minutes (principle 7). It says the clock is wrong, by about how much and which way, that the
  app is showing ship time anyway, and to fix Date & Time. Both share the silence and snooze
  settings.
- **Cruise configuration.** Start date, length and port zone come from `/client/settings`. The
  start date is rebuilt as midnight in the port zone (`ServerProfile.ts:49`).
- **Forms.** The date and time pickers hold a ship wall clock (the device zone is only a carrier for
  the calendar date). A form is filled from `wall(startTime, timeZoneID)`, sends the wall clock as an
  ISO 8601 string with no zone designator (and, on an edit whose start is untouched, the item's `timeZoneID`), and says which zone it is in
  under the time field (`Ship time (GMT-4)`), following the pass of a repeated hour the server will
  use. See principle 5.
- **Now.** Anything compared with the schedule uses the corrected now: the device clock plus the
  measured skew once it is over the threshold (`Libraries/Time/ClockSkew.ts`). Cruise day, today,
  the day buttons, markers, the Day Planner and the Today planner are worked out in the ship zone and
  the port calendar, so the device zone and a hand-set clock do not move them.

## Principles

### 1. Know which of three times you are holding

- **Timestamps** (created, posted, edited, read) are instants. They are never floating and never
  converted. `serverTimeToPortTime` says so in its own comment.
- **Schedule times** (event, LFG, personal event start and end; anything a human reads off a
  program) are floating. They have a wall clock and get an instant from the zone table.
- **Device time** is for the device: log lines, "connection lost at". It never decides which day
  it is on the ship, and its "now" is not ship now until it has been checked (principle 7).

A value that mixes these is a bug waiting for a zone change. Name variables and document fields
for which one they are.

### 2. The wall clock the human entered is the source of truth

The instant is derived data. It is correct only for the zone table that produced it, and the table
can change. Swiftarr's storage form honours this: a stored value does not depend on the table.
Keep it that way. Do not persist display instants anywhere they will outlive a table reload, and
expect any cached display instant on a client to change when the table does.

This is the standard advice for future events (Skeet's "Storing UTC is not a silver bullet", the
W3C time zone note): keep what the person specified, derive the rest, recompute when the rules
change.

### 3. Port-encoded instants never leave Swiftarr, and are never compared with a real instant

A port-encoded instant looks exactly like a real instant and is wrong by an hour on any day the
ship is off port time. So:

- Everything the API emits is a display instant. No field carries the raw stored value.
- Every server-side comparison happens in one space. To ask "has this started", convert now into
  storage space with `displayTimeToPortTime`, then compare with the stored value. Never compare
  `Date()` with a stored schedule time directly.
- The reference "now" from `getScheduleReferenceDate` is a real instant during the sailing and a
  storage-space value in the virtual week. Code that takes it must know which, and convert at most
  once.

Findings S1 to S3 are all violations of this rule, and so was
[swiftarr#411](https://github.com/jocosocial/swiftarr/issues/411).

### 4. The zone for a time is the zone in force at that time

Not the zone now, not the device's zone, not the port zone. Every lookup takes the instant the
thing happens.

- Never take an offset computed for one instant and apply it to another. This one mistake accounts
  for most of the bug history: [tricordarr#277](https://github.com/jocosocial/tricordarr/issues/277),
  [swiftarr PR #367](https://github.com/jocosocial/swiftarr/pull/367),
  [swiftarr PR #639](https://github.com/jocosocial/swiftarr/pull/639).
- Never add or subtract an offset from an instant to "convert" it. Reinterpret calendar components
  in the target zone. `TimeZoneChange.swift` already says this; it applies to clients too.
- Compare instants with instants. "Is it happening now" is `start <= now < end` on real instants.
  It needs no zone at all. It does need a correct `now`: see principle 7.

There is one deliberate exception, for display only: the end of a schedule item is shown in the
zone in force at its start. See principle 9.

`serverTimeToPortTime` breaks this rule by design, and it is the root of
[tricordarr#418](https://github.com/jocosocial/tricordarr/issues/418) (finding C1).

### 5. Reading a schedule time and writing it back unchanged must be a no-op

Any form that loads a schedule time and saves it must return the same wall clock on the same day.
This is the property to test, on both sides, for every pair of (zone now, zone on the event day).

Against Swiftarr as it is today, a client can only satisfy it like this:

- **Show:** the wall clock is `wall(startTime, timeZoneID)`, from the item. Not the device zone.
- **Send:** `inst(W, zoneAt(now))`, the wall clock expressed in the ship's zone at the moment of
  the request, from the client's zone table or `serverTimeZoneID`. Not the device zone, and not
  the true instant of the event.
- **Label:** say on the form which zone the time is in.

That is a fragile contract. It makes the meaning of a posted instant depend on when the request
arrives, and a client that sends the true instant, which is what an ISO8601 field invites, is
wrong whenever the event is on the other side of a zone change. The wire should carry what the
user meant: either a wall clock with no zone, or an instant together with the zone ID it was
computed in. Options are in the findings document.

### 6. Compute with zone IDs. Display labels are a separate concern

- IANA IDs (`America/Puerto_Rico`) for every computation. Never an abbreviation: "AST" is also
  Arabia, "MST" was read as US Mountain in 2026 ([tricordarr#473](https://github.com/jocosocial/tricordarr/issues/473)).
  Never a bare offset: it carries no DST rules and is only true for one instant.
- The `timeZone` abbreviation Swiftarr emits is platform-dependent (`GMT-4` on Linux, `AST` on
  macOS). Clients should derive labels from `timeZoneID`.
- Always show a label next to a schedule time, and prefer the offset form (`GMT-4`), which is
  unambiguous.

### 7. The device zone is untrusted, and so is the device clock

Phones at sea hold their last zone, jump to a shore tower's zone, or follow the ship late. The app
must be right anyway.

The clock is a separate problem from the zone. A user whose phone shows the wrong hour often fixes
it by changing the time, not the zone. The phone then reads the right wall clock, and its instant
is wrong by the size of the zone difference. Nothing looks wrong to the user, and a zone-aware app
that trusts `Date.now()` puts the now-line, "happening now" and "today" an hour off.

- Which day it is, where the day starts, the now-line, the default day, "today" labels and cruise
  day all come from an instant plus the zone table. `calcCruiseDayTime` is the model.
- `getHours`, `getDay`, `getDate`, `setHours`, `setDate`, date-fns `format` / `startOfDay` /
  `differenceInCalendarDays`, and `toLocale*` all read the device zone. Each use on a schedule
  path needs a reason.
- The mismatch warning is a courtesy. No correctness may depend on the user obeying it.
- The server's clock is the reference for now. Every `UserNotificationData` carries `serverTime`;
  a client should measure the clock skew whenever one arrives, and when it is more than a few
  minutes, either use device now plus the skew as ship now, or tell the user their clock is wrong.
  Preferably both. Measure on a fresh response, not a cached one, and allow for whole-second
  precision and network delay.
- A skew check and a zone check are different checks. The zone warning compares offsets and
  cannot see a wrong clock; a phone with the wrong zone and a hand-set clock fails both, and
  fixing the zone alone leaves the clock wrong.

### 8. One zone table, with one owner, and an explicit answer for when it is missing

- Swiftarr owns the table. Clients hold a copy and must know how old it is.
- A table edit mid-cruise is an expected event (the captain changes the plan). After one, every
  cached display instant and every client copy of the table is stale. Both sources of zone on the
  client (per-item `timeZoneID` and the table copy) should refresh together.
- Falling back to the port zone when the table is missing is acceptable only on port-time days.
  It should be visible, not silent.
- The table and the settings around it are configuration that must be checked before each sailing:
  - The first row is the port zone and starts at or before embarkation.
  - The last row is the zone the ship ends in. It stays in force forever, DST rules included.
  - No rows from an earlier sailing remain.
  - `portTimeZone` equals the Sched site zone.
  - `cruiseStartDate` is set, not defaulted.

### 9. A day is not 24 hours, and some wall clocks do not exist

On the 2027 sailing Tuesday Feb 23 is 23 hours long and Thursday Feb 25 is 25.

- Day boundaries come from calendar arithmetic in the ship zone ("midnight the next day"), never
  from adding 24 or 27 hours.
- Durations are elapsed time between two instants. Do not derive one by subtracting wall clocks,
  and do not convert the start and end of one item independently and assume the gap is preserved.
- Have a stated policy for the two awkward hours, and test it:
  - **The skipped hour** (Feb 23, 02:00 to 02:59). The time does not exist on ship clocks.
  - **The repeated hour** (Feb 25, 01:00 to 01:59). The time happens twice.

  Swiftarr follows RFC 5545: a skipped-hour time moves forward an hour, and a repeated-hour time
  means the first pass. An LFG or personal event can be placed on the second pass by sending the
  zone its time was read in. Before the ship time overhaul both were resolved implicitly, the
  other way (an hour early, and always the second pass). Prefer not to schedule anything in those
  hours.
- A schedule item keeps its length when the clocks change during it. This holds for official
  events, LFGs and personal events alike. Sched is the source of truth for an official event, so
  its length is the length Sched lists: an item listed 1:55 to 2:00 AM on the night the clocks go
  back lasts 5 minutes, not 65.
- Show both of an item's times in the zone in force at its **start**, with one zone label:
  "11:30 PM - 2:30 AM GMT-4". The end then reads as the start plus the length, which is the end
  time Sched lists or the user entered. This is the exception to principle 4. Its cost is
  accepted: when the clocks change during an item, the ship's clocks read an hour different from
  the displayed end when it really ends. "Quiet Zone 10:00 PM - 3:00 AM" on the night the clocks
  go forward ends when they read 4:00 AM.
- A day view draws wall-clock rows for the day as it really is: 23 rows, or 25 with the repeated
  hour labelled by zone.

### 10. One definition of the cruise day

- Cruise day is the ship-zone calendar date of the instant, minus the port-zone calendar date of
  embarkation, plus one. With the late day flip, shift the wall clock back three hours first.
- The index base differs by endpoint (Events 1, LFGs 0). That is
  [load-bearing](https://github.com/jocosocial/swiftarr/issues/230); document it at each call site
  rather than relying on memory.
- Server day windows and client day pages should agree on where a day starts and ends. Today they
  do not quite (finding S10, T2).
- Debarkation day is part of the sailing and needs a defined answer.

### 11. The virtual cruise week is a test affordance, and it shapes what tests can see

Outside the sailing, both sides map today onto the sailing week by weekday. The mapped value is a
wall clock on a sailing day, so on the server it is already in storage space.

- Never convert it again (finding S5).
- It means a developer in December is exercising the AST days of the table on virtual Tuesday to
  Thursday, with a real "now" that is in EST. Some bugs appear only there, and some real ones
  cannot appear there at all.
- A test environment is only meaningful with the target sailing's table, port zone and start date
  loaded. The seed in the Swiftarr repo is the 2026 Pacific table.

### 12. Test with injected clocks, injected tables and the transition corpus

Every past time bug shipped because the conditions that expose it were not available on the day it
was tested. Do not rely on the calendar.

- Zone logic takes "now" and the table as parameters. `serverTimeToPortTime` calls `Date()` and
  cannot be tested for any day but today.
- The device zone is an input too. Jest pins `TZ=UTC`, which is right for determinism and means a
  test that depends on the device zone has to set it deliberately.
- Keep a fixture for each sailing's table and run the same corpus against it: one second before,
  at, and after each change; the skipped and repeated hours; midnight and 03:00 on each side;
  an item created before a change for a day after it, and the reverse; before the first row.
- Property-test the round trip in principle 5.

### 13. Say "ship time", and show it

- Schedule times are in ship time and labelled.
- Forms say which zone they are in.
- When the device disagrees with the ship, say so, and say which one the app is using. That
  covers a wrong clock as well as a wrong zone, and the message should tell the two apart: "set
  your time zone" is the wrong advice for someone whose zone is right and whose clock is not.
- Announce changes ahead of time. The table is already published to clients; the Time Zone screen
  shows it.

## The 2027 sailing at a glance

Port zone `America/New_York`. No DST change during the sailing: US DST starts March 14.

| Ship day | Zone | Notes |
|---|---|---|
| Sat Feb 20 to Mon Feb 22 | EST, GMT-5 | Port time. Stored and display instants agree. |
| Tue Feb 23 | AST, GMT-4 from 02:00 | 23-hour day. 02:00 to 02:59 does not exist. |
| Wed Feb 24 | AST, GMT-4 | Stored instants are one hour later than display instants. |
| Thu Feb 25 | EST, GMT-5 from 02:00 AST | 25-hour day. 01:00 to 01:59 happens twice. |
| Fri Feb 26, Sat Feb 27 | EST, GMT-5 | Port time. |

The window in which "one hour off" bugs can show is Feb 23 07:00Z to Feb 25 06:00Z, about 47 hours,
plus any earlier or later moment at which someone touches an item scheduled inside it.

## Prior art

Nothing found open-sources ship-time scheduling other than this project and its predecessors
([rainbowmonkey#143](https://github.com/jocosocial/rainbowmonkey/issues/143) asked in 2019 for the
table Swiftarr now has). The nearest practice elsewhere:

- **Future events.** Jon Skeet, [Storing UTC is not a silver bullet](https://codeblog.jonskeet.uk/2019/03/27/storing-utc-is-not-a-silver-bullet/):
  preserve the local time, treat the instant as derived data to be recomputed. W3C,
  [Working with Time and Time Zones](https://www.w3.org/TR/timezone/): floating time, and the
  errors that follow from deserialising it into an instant type. Lau Taarnskov,
  [How to save datetimes for future events](http://www.creativedeletion.com/2015/03/19/persisting_future_datetimes.html).
- **Floating time in standards.** [RFC 5545 section 3.3.5](https://www.icalendar.org/iCalendar-RFC-5545/3-3-5-date-time.html)
  (floating `DATE-TIME`, and the rules for skipped and repeated local times).
  [RFC 8984 JSCalendar](https://www.rfc-editor.org/rfc/rfc8984.html) (`timeZone: null`).
  [Temporal](https://tc39.es/proposal-temporal/docs/timezone.html) (`PlainDateTime` against
  `ZonedDateTime`, and the `disambiguation` option).
- **Event zone, not viewer zone.** Pretalx shows physical-event schedules in the event's zone and
  labels it ([pretalx#924](https://github.com/pretalx/pretalx/issues/924)). Transport schedules
  are always in the local time of the station or port
  ([OSDM](https://osdm.io/spec/dates-and-times/)). Guidebook locks the guide time zone.
- **Ship time.** The captain sets it and it need not match geography
  ([Nautical time](https://en.wikipedia.org/wiki/Nautical_time)). Cruise-line apps put the ship
  clock on the home screen. Holland America's Navigator (Android client 26.34.00, client code
  read only) never uses the device clock or zone for ship now: it fetches the ship's time and
  offset from the server every 15 minutes and ticks forward from that. It has no zone table, so
  it cannot represent the repeated hour, but the server-as-clock idea is the source of the clock
  rule in principle 7. JoCo's own guidance:
  [2026 schedule email](https://www.jococruise.wiki/wiki/Mar_6,_2026_-_2026_Schedule;_Dinner;_Time_Changes;_%22Pride_in_Space%22;_and_More!).
- **Devices at sea.** Android's location detector does not pick a zone in international waters and
  the telephony signal is offset-only
  ([AOSP time zone detection](https://source.android.com/docs/core/connect/time)). iOS behaviour
  at sea is not documented by Apple.
- **Day views across a change.** Wall-clock rows, the skipped hour marked, the repeated hour drawn
  twice and labelled by offset ([Hapio calendar](https://calendar.hapio.io/docs/time-zones)).
- **Libraries.** `moment-timezone` bundles its own zone data and does not depend on Hermes `Intl`,
  whose zone support varies by platform
  ([Hermes IntlAPIs](https://github.com/facebook/hermes/blob/main/doc/IntlAPIs.md)). Moment is in
  maintenance mode; that is a reason to plan, not to move before a sailing.
