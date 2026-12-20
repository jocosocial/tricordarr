# Ship Time Findings Analysis

Bugs, edge cases and quirks found while reviewing time handling in Swiftarr and Tricordarr for
[issue #645](https://github.com/jocosocial/tricordarr/issues/645), including a verdict on
[#418](https://github.com/jocosocial/tricordarr/issues/418). Investigation and advice only:
nothing here has been changed. Written 2026-12-05 against `40a3a295` (Tricordarr), `c6e9ae76`
(Swiftarr) and `26898bc` (twitarr-prod seeds), for the Feb 20 to 27, 2027 sailing. Updated
2026-12-06 with maintainer answers to the open questions and a read of the Kraken at `4b10502`.
Updated 2026-12-16 with T11 (the device clock is never checked).

The model these findings are measured against, the vocabulary, and the notation (`wall`, `inst`,
`zoneAt`) are in [Ship Time Guiding Principles](Ship%20Time%20Guiding%20Principles.md).

## Summary

**#418 is not fixed.** `2bdf9af2` ("fixes #418") made the client consistent with itself, and the
bug that is left does not need a mismatched device. Editing any LFG or personal event whose day is
in a different zone from the ship's zone at the moment of the edit moves it by an hour, and by
another hour on every further save. Changing only the title is enough.

The sailing has a 47-hour window on AST (Feb 23 07:00Z to Feb 25 06:00Z) between two stretches of
EST. That is the shape of 2022. 2025 changed offset only once inside the sailing (EST to AST on
Mar 5; the move to EDT on Mar 9 kept UTC-4 and came after the last event), and in 2026 the
effective offset never changed. What will bite, most serious first:

| # | Finding | Who is affected |
|---|---|---|
| [S1](#s1-starting-soon-notifications-fire-an-hour-late-on-ast-days) | "Starting soon" pushes arrive 50 minutes after the start on AST days | Everyone following an event or in an LFG, Feb 23 to 25 |
| [C1](#c1-saving-an-lfg-or-personal-event-moves-it-418) | Saving an edit moves the time (#418) | Anyone editing an item across a zone change, including before the cruise |
| [C2](#c2-a-device-not-on-ship-time-shifts-everything-it-creates) | A device off ship time creates items at the wrong time, with no warning in pre-registration | Everyone outside Eastern time before the cruise; late-switching phones during it |
| [T1](#t1-today-day-buttons-and-day-headers-use-the-device-zone) | Day buttons are labelled a day early and "today" opens the next day's schedule | Everyone west of Eastern time, already; devices off ship time during the sailing |
| [C3](#c3-the-web-ui-adds-an-hour-on-ast-days) | Swiftarr's web forms add an hour per save on AST days | Web users, Feb 23 to 25 |
| [T2](#t2-the-day-planner-assumes-24-hour-days) | Day Planner drops or mislabels the hours around each change | Everyone, on the two change nights |

Everything else is lower, and listed below.

## How this was checked

- Six investigation passes read both codebases, the issue history of both repositories, and
  outside practice.
- The time math was run, not just read: the Swiftarr helpers against the 2027 table on macOS and
  in the production Linux image, and the Tricordarr functions under Node with the repository's
  own `moment-timezone` and `date-fns`, with the device zone set through `TZ`.
- Two reproduction passes then exercised real code.
  - **Client.** The real `getScheduleItemStartEndTime`, `getDurationString`, `getTimeMarker`,
    `getCruiseDay` and `getApparentCruiseDate` from `DateTime.ts`, in a separate process per
    device zone. The few lines of `getInitialValuesFromFez` were transcribed, and the server was
    a moment-timezone model checked against Swift output.
  - **Server.** A temporary Swift Testing suite calling the real `portTimeToDisplayTime`,
    `displayTimeToPortTime`, `serverTimeToPortTime`, `dateFromW3DatetimeString` and
    `UserEventNotificationJob.startTimeWindow` with the 2027 table. `serverTimeToPortTime` reads
    `Date()`, so the real function covers "before the first row" and a copy with the clock as a
    parameter covers dates during the sailing. Five of its six tests fail on the expectation of
    correct behaviour; the sixth only prints abbreviations.
  - Both suites were temporary and are not in either repository.
- Nothing was run against a live server or a device. Hermes was not exercised; the code under
  review does not use `Intl` time zones.

Each finding says how it was verified: **real code**, **model** (a faithful copy of the logic, run),
or **read**.

Severity is for the 2027 sailing. *High*: wrong times or missed notifications for ordinary users.
*Medium*: wrong in a narrow window or for a minority. *Low*: cosmetic, admin-only, or test-only.

## Contract findings

These sit between the two codebases. Neither side is wrong alone.

### C1. Saving an LFG or personal event moves it (#418)

High. Real code on both sides.

**Mechanism.**

- Swiftarr writes with the ship's zone **now** and reads with the ship's zone **on the event day**
  (`TimeZoneChange.swift:155-166` against `:119-129`):
  - write: `stored = inst(wall(posted, zoneAt(now)), port)`
  - read: `returned = inst(wall(stored, port), zoneAt(stored))`
- Tricordarr pre-fills the edit form from the returned instant in the **device** zone
  (`useFezForm.ts:87-104`), and rebuilds it in the device zone on submit
  (`DateTime.ts:530-543`, `FezEditScreenBase.tsx:79`). For an untouched form that is the identity:
  the client posts back exactly the instant it was given.
- The server then reads that instant as a wall clock in the zone it is in now. Each unchanged save
  therefore moves the item by `offset(zoneAt(now)) - offset(zone on the event day)`, for as long
  as the item stays on the far side of the change. The device zone does not appear in that
  expression.

**Trace.** Device and ship both on EST, Sunday Feb 21. An LFG for Wednesday Feb 24 at 2:00 PM, an
AST day:

| Step | Posted | Stored | Returned | List shows | Edit form shows |
|---|---|---|---|---|---|
| Create | 19:00Z | 19:00Z | 18:00Z, `America/Puerto_Rico` | 02:00 PM GMT-4 | 01:00 PM |
| Save unchanged | 18:00Z | 18:00Z | 17:00Z | 01:00 PM GMT-4 | 12:00 PM |
| Save unchanged | 17:00Z | 17:00Z | 16:00Z | 12:00 PM GMT-4 | 11:00 AM |

The create is right. The edit form is an hour off before anything is saved, which is the
"time is right on the list but an hour off in the edit screen" from the issue. The time zone
warning is not showing, because the device matches the ship.

**When it happens on the 2027 sailing.**

| Ship is on | Item is on | Each save moves it |
|---|---|---|
| EST (Feb 20 to 22, Feb 25 to 27) | an AST day (Feb 23 03:00 to Feb 25 02:00) | 1 hour earlier |
| AST | an EST day | 1 hour later |
| Before the first table row (any time before Feb 20 07:00Z) | an AST day | 1 hour earlier |
| Same zone as the item | | no change |

The pre-cruise row matters. Before the first row `serverTimeToPortTime` returns its input
unchanged, which behaves like "the ship is on port time". Personal events can be created and
edited in pre-registration (`PersonalEventEditScreen.tsx:28`), so someone planning Wednesday from
home and fixing a typo a week later loses an hour.

**The same thing explains the March 2026 comment.** A server still configured for the 2025
sailing has a table ending in `America/New_York` forever, so its zone "now" is Eastern. The app
maps today onto that sailing's week, so an LFG lands on a 2025 AST day. Reproduced with the 2025
table and now = 2026-03-09: list 02:00 PM GMT-4, edit form 01:00 PM, an hour earlier per save. It
was not the DST change the day before.

**History.** The edit path has been device-local with a no-op offset shim since 2023.
`27c66179` (2026-02-14) pre-filled in the ship zone but still submitted in the device zone, which
is the version #418 was filed against. `2bdf9af2` (2026-03-08) went back to device-local on both
halves and reworded the help text. `getStartOfDayInTz` in `DateTime.ts` is left over from that and
has no callers.

**Also wrong on the same path.**

- Start and end are converted independently on each side, so an item that spans a change has its
  duration changed by an hour, and by another hour per save (model: 23:30 Feb 24 plus 180 minutes
  lists as 240, then 300).
- Around the skipped hour the end can land before the start: 01:30 Feb 23 plus 30 minutes comes
  back as start 01:30 EST, end 01:00 EST. The edit form shows a duration of -30 and will save it.
  Swiftarr does not check that the end is after the start (`ControllerStructs.swift:674-710`).
- A time in the skipped hour (Feb 23 02:00 to 02:59) comes back an hour earlier. A time in the
  repeated hour (Feb 25 01:00 to 01:59) always means the second, EST pass; the first cannot be
  entered.

**Intent.** The "wall clock in the ship's zone now" rule was not intended. It came from assuming
the device is on ship time. So the fix does not need to preserve it as a contract, only to keep old
clients working while it is replaced.

**The Kraken posts the same way.** Its create and edit forms use a `UIDatePicker` with no zone set
(`DatePickerCell.swift`, `DatePickerCell.xib`), pre-fill from the returned instant
(`ComposePersonalEventVC.swift:149-150`, `CreateLFGViewController.swift:143-144`), and post
`datePicker.date` as an instant (`PostOperation.swift:947`). That is device-local on both halves,
exactly like Tricordarr, so C1 and C2 apply to it unchanged and any server change lands on both
clients the same way. Its last commit is 2025-04-10 and `cruiseStartDate()` is hard-coded to
2025-03-02 (`CruiseDateCalculator.swift:24-27`), so a Kraken release for 2027 is not assumed here.

**Options.** None is implemented. See principle 5 for the property any of them must satisfy.

1. **Client only, against today's server.** Pre-fill the wall clock with
   `wall(startTime, timeZoneID)`. Submit `inst(W, zoneAt(now))`, taking the ship's zone now from
   `serverTimeZoneID` or the zone table, and the port zone before the first row. Label the form
   with the zone. This fixes creates from a mismatched device too (C2), and needs no server
   release. Its weakness is that it reproduces a server rule that depends on the request time: a
   stale client table, or a request that straddles a change, is still wrong.
2. **Make the wire say what was meant.** Add an optional zone ID to `FezContentData` that names
   the zone the posted instants were computed in, and store `inst(wall(posted, thatZone), port)`.
   Absent means today's behaviour, so old clients keep working. Or accept a wall clock with no
   zone. Either removes the dependence on "now" and on the device.
3. **Treat posted instants as true instants** (`displayTimeToPortTime` on write). An unchanged
   save becomes a no-op for every existing client with no client change. But creates for a day
   across a change, which are right today from a device on ship time, become wrong by an hour
   unless clients also start sending the true instant. Not safe to do alone. The Kraken behaves
   like today's Tricordarr here, so it would need the same client change.

Option 1 before the sailing and option 2 as the lasting contract is the combination with the least
risk. Whatever is chosen, the web forms need the matching change (C3).

### C2. A device not on ship time shifts everything it creates

High, before and during the cruise. Real code.

Phones on the ship do not reliably follow a zone change. Users often set the zone by hand, and the
lag can be hours or the phone may never change. "Device off ship time" is therefore an ordinary
state during the sailing, not an edge case, and the fix cannot rely on the warning being acted on.

The create form is device-local end to end: the default day, the default hour, the pickers, and
the instant that is posted. The server reads the posted instant in the ship's zone now. So a
create from a device whose offset differs from the ship's is wrong by the difference, at create.
Edits then follow C1.

| Device | Ship | Typed | List shows |
|---|---|---|---|
| `America/Puerto_Rico` | EST, Feb 21 | Sun 8:00 PM | 07:00 PM GMT-5 |
| `America/Chicago` | EST, Feb 21 | Sun 8:00 PM | 09:00 PM GMT-5 |
| `America/Chicago` | pre-cruise, Dec 5 | Wed Feb 24 2:00 PM | 03:00 PM GMT-4 |
| UTC | EST, Feb 21 | Sun 8:00 PM | 03:00 PM GMT-5 |

The first row is the literal reproduction in #418.

- The mismatch warning sits at the top of the create and edit screens, but it is never shown in
  pre-registration mode (`useTimeZoneWarning.ts:25`), and it can be silenced or snoozed. Before
  the cruise the device zone is the user's home zone, so this is every pre-registered user outside
  Eastern time creating a personal event.
- Nothing on the form says which zone the time is in (`TimePickerField.tsx:63-68`,
  `DatePickerField.tsx:87-89`).

Option 1 or 2 under C1 removes this.

### C3. The web UI adds an hour on AST days

High for web users in the window. Real code.

Swiftarr's own forms convert twice. `dateFromW3DatetimeString` parses the browser's
`datetime-local` string in the **port** zone (`SiteController.swift:979`), giving `inst(W, port)`.
The Site then calls the API, which applies `serverTimeToPortTime` and reads that instant in the
ship's zone **now** (`SiteChatController.swift:325`, `SitePrivateEventController.swift:456`).
When the ship is on port time the two cancel. On AST they do not:

| Web action while the ship is on AST | Shown |
|---|---|
| Create for 2:00 PM | 3:00 PM |
| Save unchanged | 4:00 PM |
| Save unchanged again | 5:00 PM |

The pre-fill itself is right (`LocalTimeTag` renders in the zone at the event). The parse is the
half that is wrong. It applies to every create and every edit from the web between Feb 23 07:00Z
and Feb 25 06:00Z, whatever day the item is on.

### C4. Announcement `displayUntil` has the same asymmetry

Medium, admin-only. Model.

The API stores the posted `displayUntil` as it comes (`AlertController.swift:303-306`, `:421`),
filters with `displayTimeToPortTime(now)` (`:183`, `:343`), and returns
`portTimeToDisplayTime(displayUntil)` (`ControllerStructs.swift:47`). The web admin form parses in
the port zone, so the web path agrees with itself. An API client that sends a real instant does
not: an announcement set from Tricordarr to expire at 23:59 AST on Feb 24 expires an hour early,
shows 22:59 in the edit form, and loses an hour per save
(`AdminAnnouncementEditScreen.tsx`, `AdminDateTime.ts:6,24`, since replaced by the picker helpers in `ShipTime.ts`).

## Swiftarr findings

### S1. "Starting soon" notifications fire an hour late on AST days

High. Real code for the window arithmetic; the job itself needs a database and was read.

`UserEventNotificationJob` takes a real "now", adds the lead time, and looks for
`Event.startTime` in that minute (`EventJobs.swift:129-135`). `startTime` is port-encoded. On an
AST day it is an hour later than the real start, so the match happens an hour late. LFG and
personal event reminders do the same (`EventJobs.swift:166-175`).

A followed event at 2:00 PM AST on Wednesday Feb 24 really starts at 18:00Z and is stored as
19:00Z. With a ten-minute lead the push goes out at 18:50Z: 2:50 PM, fifty minutes after the
start. On EST days it is correct.

This is the push half of [swiftarr#411](https://github.com/jocosocial/swiftarr/issues/411)
("Fine until we moved to AST"). The fix for that issue (`1553e5ad`) changed only the "next
followed event" query. [swiftarr PR #497](https://github.com/jocosocial/swiftarr/pull/497)
identified this exact problem in March 2026 and was closed unmerged, because 2026 had no offset
change to prove it on.

The reference date needs `displayTimeToPortTime` during the sailing and must not get it in the
virtual week, where it is already in storage space (S5). The two modes need opposite handling,
which is why the query that was fixed is now wrong in the other mode. `getDateInCruiseWeek`
decides which mode it is in from `Date()` even when given a `from:` date
(`Settings.swift:351-353`), so the in-sailing branch cannot be reached from a test today.

### S2. The "next LFG" query and the cached "next" times compare the wrong things

Medium. Read and model.

- `getNextAppointment` filters `startTime > filterDate` with a real now
  (`APICollection.swift:67-76`). The event version twenty lines above converts first. On AST days
  an LFG is still "next" for an hour after it starts.
- `AlertController.swift:103-113` evicts the cached next event and next LFG by comparing a real
  now with the raw stored time, with the same hour of lag.

### S3. `nextFollowedEventTime` and `nextJoinedLFGTime` are emitted unconverted

Low. Read.

These two fields of `UserNotificationData` carry the raw stored value
(`ControllerStructs.swift:2920`, `:2925`). They are the only schedule times the API emits without
`portTimeToDisplayTime`, and on AST days they are an hour late. Tricordarr does not read either
field. The Kraken decodes both (`AlertsUpdater.swift:166`, `:176`) but nothing reads them; its
followed-event reminders are local notifications from the converted `startTime`
(`EventsDataManager.swift:366`), which are right. The web banner may read them
(`SiteController.swift:158-160`).

### S4. The `timeZone` abbreviation is `GMT-4` on Linux

Low. Model, run in the production image.

`abbrevAtTime` asks Foundation for the abbreviation and only falls back to the table's name on
`nil` (`TimeZoneChange.swift:95-102`). Linux returns `GMT-5` and `GMT-4`; macOS returns `EST` and
`AST`. The `timeZoneName` column is never used. Tricordarr formats from `timeZoneID`, so it is
unaffected. Anything that shows the `timeZone` string differs between a developer's Mac and
production.

### S5. The virtual week is converted twice in two places

Low, test-only. Model.

`getDateInCruiseWeek` returns a storage-space value outside the sailing. `getNextFollowedEvent`
(`APICollection.swift:20-23`) and Photostream (`PhotostreamController.swift:296-298`) then apply
`displayTimeToPortTime` to it. For a virtual time between Tuesday 02:00 and Thursday 01:00 that
adds an hour. It cannot happen during the sailing. It does happen to anyone testing in December
on a virtual Tuesday to Thursday, and it is one reason test results have not matched the ship.

### S6. Two change-night hours are ambiguous in storage

Medium if anything is scheduled there. Model.

`portTimeToDisplayTime` looks up the zone with the stored value, not a real instant.

- Stored 02:00 to 02:59 on Feb 23 selects the AST row, giving a real instant that is still before
  the change. A 2:30 AM event is emitted as 06:30Z `America/New_York`, the same as a 1:30 AM
  event.
- Stored 01:00 to 01:59 on Feb 25 always selects the EST row. The AST pass of that hour
  (05:00 to 05:59Z) cannot be produced, and `displayTimeToPortTime` maps real instants in it
  forward an hour, so "happening now" filters run an hour early for that hour.

At the Feb 23 change the two helpers are not inverses: `portTimeToDisplayTime(07:00Z)` is 06:00Z
and `displayTimeToPortTime(07:00Z)` is 08:00Z.

Both hours should stay schedulable, since the time exists. Which pass of the repeated hour a time
means does not matter, as long as the choice is stable: an item must not move when it is saved
unchanged, and its end must not land before its start (S9).

The 2022 schedule has an event at the start of its skipped hour: Sched's own "Set clocks forward
one hour", stored at 02:00 EST on Mar 8. By the rule above it is emitted as 01:00 EST. The 2025
schedule has nothing in its skipped hour and 2025 had no repeated hour. Check the 2027 schedule
when it is published.

### S7. Web banners and day labels use the browser's zone

Low. Read.

`swiftarr.js:1135-1156` computes cruise day and "soon" from the browser's local `getDay` and
`getHours`. [swiftarr#232](https://github.com/jocosocial/swiftarr/issues/232) was closed without a
change.

### S8. Configuration can silently produce wrong times

Medium as a risk, nothing wrong found in the production seed. Read and model.

- Nothing checks that the first table row matches `portTimeZone`, that `portTimeZone` matches the
  Sched site zone, or that the table belongs to this sailing.
- `Docker-Template.env` and `Template.env` default `SWIFTARR_PORT_TIMEZONE` to
  `America/Los_Angeles`. With a New York table that puts every event five hours out.
- `cruiseStartDateComponents` defaults to 2025-03-02 with no warning (`Settings.swift:151`).
- The seed in the Swiftarr repository is the 2026 Pacific table. A development server set up for
  2027 with that seed shows 2 PM EST events as 2 PM Pacific, and reads every write in Pacific
  time. Reproducing anything in this document needs the table, start date and schedule of one
  sailing loaded together (S11).
- `loadTZFile` deletes every row and then inserts, without a transaction
  (`TimeZoneChanges.swift:58-60`).
- `ClientSettingsData.portTimeZoneOffset` is the port zone's offset today, not during the sailing
  (`ControllerStructs.swift:3347-3353`). Tricordarr uses `portTimeZoneID`.

### S9. No check that an item ends after it starts

Low. Read.

`FezContentData` validation checks only that the span is under a day
(`ControllerStructs.swift:674-710`). C1 shows a way to get a negative one.

### S10. Day windows differ between endpoints and assume fixed-length days

Low. Read and model.

- Events: `cruiseday` is 1-based, and the window runs from port midnight to 03:00 the next day,
  27 hours (`EventController.swift:151-176`). An event between 00:00 and 02:59 is returned for
  both days. The comment says 03:00 to 03:00.
- LFGs: `cruiseday` is 0-based, 03:00 to 03:00 (`FezController.swift:144-151`, `:289-296`). The
  owner list uses a third form (`:1461-1465`).
- The web day planner ends each day 27 real hours after it starts
  (`SitePrivateEventController.swift:289`). On Feb 23 that is an extra empty row; on Feb 24 and 25
  it hides 02:00 to 03:00 the next morning.
- `CruiseDayIndexTag` uses 86,400-second days against real instants
  (`CustomLeafTags.swift:795`), so on AST days the web's day index flips at 04:00.
- `EventController.swift:164` converts a value that is overwritten on the next line.

### S11. The helpers are tested only with an empty table

`TimeZoneChangeSetTests` covers the empty set. No test loads a table or goes near a change.
`serverTimeToPortTime` reads `Date()` and cannot be tested for another day as written.

Swiftarr keeps a full schedule for each sailing in `Tests/TestData` (`FullSchedule2019.ics` to
`FullSchedule2026.ics`) but only one zone table, and that is the 2026 one. The twitarr-prod seed
(`seeds/time-zone-changes.txt`) keeps every table from 2022 to 2027 as comments. Those can become
per-year fixtures next to the schedules:

| Table | Offset changes inside the sailing | Exercises |
|---|---|---|
| 2022 | EST to AST, AST to EST | Both directions, with a full schedule; the 2027 shape |
| 2023 | EST to AST; AST to EDT keeps UTC-4 | One direction; a zone ID change with no offset change |
| 2024 | EST to EDT; EDT to AST keeps UTC-4 | DST inside the sailing; port and ship both change |
| 2025 | EST to AST; AST to EDT keeps UTC-4 | One direction, with a full schedule |
| 2026 | None | Label-only changes |
| 2027 (assumed) | EST to AST, AST to EST | Both directions, no schedule yet |

For tests and for reproducing by hand, use 2022: `FullSchedule2022.ics` (358 events, Mar 5 to 12)
with the 2022 table and `SWIFTARR_START_DATE=2022-03-05`. It is the only year with both a full
schedule and both directions of change, so it covers everything 2027 will:

| | 2022 | 2027 |
|---|---|---|
| EST to AST | Tue Mar 8 07:00Z | Tue Feb 23 07:00Z |
| AST to EST | Wed Mar 9 06:00Z | Thu Feb 25 06:00Z |
| Time on AST | 23 hours | 47 hours |

The AST window is shorter, so it holds one full AST day (Tuesday) rather than two, but the cases
are the same. It also has Sched's own clock-change events, which land on the hours S6 is about:
"Set clocks forward one hour" is stored at 02:00 EST on Mar 8, inside the skipped hour, and
"Set your clocks back one hour" at 02:00 EST on Mar 9, just after the repeated hour.

The 2025 schedule and table are a fallback with a single EST to AST change. They do not cover the
repeated hour, T3, or the second row of C1's table.

## Tricordarr findings

### T1. "Today", day buttons and day headers use the device zone

High for any device west of the port zone, now and during the sailing. Real code and model.

`CruiseProvider.tsx:19-41` derives `cruiseDayToday`, `adjustedCruiseDayToday`, `endDate`, the day
indexes and the `cruiseDays` dates with device-zone calls (`getDay`, `setDate`,
`differenceInCalendarDays`, `addDays`), starting from a `cruiseStartDate` that is midnight in the
port zone (`ServerProfile.ts:49`, since `086295c0` in November). On a device west of the port that
instant is late evening the day before, so the start weekday reads Friday.

On a device set to `America/Chicago` or `America/Los_Angeles`:

| | Eastern device | Central or Pacific device |
|---|---|---|
| Day buttons, day 1 to 8 | Sat Feb 20 to Sat Feb 27 | Fri Feb 19 to Fri Feb 26 |
| Cruise day on Sunday Feb 21, 3 PM ship time | 2 | 3 |
| Cruise day on Wednesday Feb 24 | 5 | 6 |
| Days before the cruise, from Feb 10 | 10 | 9 |

Every day is labelled one day early (`ScheduleHeaderDayButton.tsx:27-28`,
`ScheduleDayHeaderView.tsx:55`), and "today" selects the next day's index. The two errors agree
with each other, so the button marked today reads "Sun Feb 21", and it loads cruise day 3, which
is Monday's schedule.

These values feed the default selected day, the "(Today)" label, the gate for the Day Planner
now-line (`DayPlannerTimelineView.tsx:415`), the daily theme and the form defaults. Meanwhile the
Today planner and the schedule markers use `calcCruiseDayTime`, which is right, so two parts of
the app disagree about the day. That is the class of
[#479](https://github.com/jocosocial/tricordarr/issues/479). Dismissing the warning does not fix
it.

This is live before the cruise for everyone browsing the schedule from Central, Mountain or
Pacific time. During the sailing it needs a device off ship time. A device left on
`America/New_York` all week is wrong for only two hours, one at each change; over the whole
sailing a Chicago device disagrees with the ship's cruise day for 159 of 168 hours.

To reproduce, set a simulator to Central time and look at the day buttons.

### T2. The Day Planner assumes 24-hour days

Medium, both change nights, every user. Model.

`getDayBoundaries` builds a day as a start plus 24 elapsed hours
(`DayPlannerProvider.tsx:427-448`), and one zone labels the whole day
(`DayPlannerPage.tsx:215-225`). With the late day flip on, which is the default:

| Planner day | Real length | What is drawn |
|---|---|---|
| Day 3, Mon Feb 22 | 23 h | 24 rows. The last is labelled 2 AM, an hour that does not exist, and repeats the first hour of day 4. |
| Day 5, Wed Feb 24 | 25 h | 24 rows labelled in AST. Labels after the change are an hour ahead of the ship. 02:00 to 03:00 EST on Thursday is on neither day 5 nor day 6. |

Items starting in that missing hour are dropped from the planner (`adjustItemForDisplay` returns
`null`), though the Schedule list has them. The now-line wraps to the top of day 5 for that hour.
With the flip off, days 4 and 6 are mislabelled for the rest of the day after each change.
`ScheduleOverlapTimelineView.tsx:62` labels its window in one zone as well.

### T3. The Today planner is an hour off in the repeated hour

Low with the flip on. Model.

`getTodayPlannerNow` adds wall-clock minutes to a day start (`TodayPlanner.ts:106-132`). Between
06:00Z and 08:00Z on Feb 25 its "now" is an hour behind. With the flip off it is an hour out from
each change to the end of that day.

### T4. Schedule "now" and "soon" markers

Low during the sailing. Model.

- **Sign.** `calcCruiseDayTime` already returns minutes in each instant's own zone. The marker
  code then subtracts a zone offset where it would need to add one (`Schedule.ts:162-169`,
  `:253-260`). Within one zone the offset is zero. It only shows for about two hours after the
  Feb 25 change, and for developers on virtual days 4 and 5, where a marker runs an hour late.
  The existing test passes because it injects the same zone for every instant.
- **Day boundary.** A marker requires now and the start to be on the same cruise day, and the
  end's minutes wrap. An event from 01:30 to 04:00 never shows "now" (flip on), nor does
  22:00 to 01:00 (flip off).

Both go away if the comparison is `start <= now < end` on instants.

### T5. Debarkation day is treated as embarkation day

By design. Model.

Confirmed intentional for week-long sailings: no events are usually scheduled on debarkation day.
It stays as it is until a future design adds a setting to enable debarkation-day scheduling for
week-long cruises. The analysis is kept below for that design.

`endDate` is the start plus `cruiseLength - 1` days and is treated as exclusive
(`CruiseProvider.tsx:28-29`, `DateTime.ts:219`). With the server's length of 8, Saturday Feb 27 is
outside the sailing and maps by weekday onto day 1. The Today planner then loads Feb 20's data,
the default day is 1, and markers are suppressed. `TestDateTime` documents this for 2025.

### T6. The zone table copy can be a day stale, or missing

Medium on a lossy network. Read.

- `useTimeZoneChangesQuery` has a 24-hour `staleTime` (`TimeZoneQueries.ts`). After an admin
  changes the table, per-item `timeZoneID` updates within a minute and `tzAtTime` can lag by up to
  a day unless the user pulls to refresh on Today. Cards and planners disagree in between.
- `PersistQueryClientProvider` is given no `maxAge` (`SwiftarrQueryClientProvider.tsx:406-413`),
  and the library default is 24 hours. A phone that was last online more than a day ago restores
  nothing, and offline it computes the AST window as port time, silently.
- The warning compares against a cached `serverTimeOffset`. If the ship changes zone while the
  phone is offline and the phone follows, the warning can show falsely until it reconnects.

### T7. Form defaults and pickers

Low. Real code.

- The default start hour is `new Date().getHours() + 1` (`useFezForm.ts:27-30`). At 23:xx that is
  24. The button reads "12:00 AM", the date still reads today, and the item is created for
  midnight tomorrow.
- The default hour is the device's now, but the default day follows the late day flip. At 01:30
  the form opens on yesterday at 02:00.
- The docstring on `getScheduleItemStartEndTime` says the date picker returns `23:59:59.999Z`.
  `react-native-paper-dates` 0.23.16 returns the end of the day in the device zone. Harmless as
  used, but the comment is wrong.
- `CruiseSettingsScreen.tsx:46-52` (developer screen) reads the port-midnight start in the device
  zone, so saving it untouched on a Chicago device writes Feb 19.

### T8. Dead or misleading leftovers

Low. Read.

- `manualTimeOffset` is stored, has a settings field, and appears only as `extraData`
  (`ScheduleFlatList.tsx:161`). It has done nothing since `4994c841`. The Time Zone help text
  still offers it as a way out.
- `useTimeZone().portTimeToDisplayTime` and `abbrevAtTime` have no callers. Neither does
  `getStartOfDayInTz`.
- Before `/client/settings` loads, the server profile defaults to a 2023-04-05 start.

### T9. Device-zone display on a few screens

Low. Read.

- Karaoke performance times (`KaraokeSongListItem.tsx:16`), unlabelled.
- Event start times on the admin schedule log and verify screens
  (`AdminScheduleLogScreen.tsx:39`, `AdminScheduleVerifyScreen.tsx:42`).
- The schedule list's separator ID is `H:M` in the device zone (`Schedule.ts:272`), so two
  adjacent items at the same clock time on different days get no day separator.

### T10. Test coverage

Five suites and 77 tests cover `calcCruiseDayTime`, the labels, and the planners' happy paths, and
all pass. Not covered: the form path at all, `CruiseProvider` under any device zone (Jest pins
`TZ=UTC`, which hides T1), `getDayBoundaries` across a change, markers with a real table, day 8,
the warning, and anything using the 2027 table.

### T11. Nothing checks the device clock

Medium, for the users it happens to. Read.

Every "now" in Tricordarr is the device's (`new Date()`, `Date.now()`). The zone table makes that
safe against a wrong device zone, and nothing makes it safe against a wrong device clock.

- The case is real: the maintainer has seen users correct a phone showing the wrong hour by
  changing the time instead of the zone. The phone then shows ship wall clock and holds an instant
  that is an hour off.
- With that phone, the now-line, "now" and "soon" markers, the default day near a day boundary,
  and "hide past" style decisions made on the client are all an hour off. Times of items are
  still shown correctly, which makes it harder to notice.
- `useTimeZoneWarning` compares offsets only. It still fires for this phone, because the zone is
  still wrong, but the user has already "fixed" the clock they can see and has every reason to
  silence it. If they later fix the zone and leave the clock, it stops firing and the clock stays
  wrong.
- `UserNotificationData.serverTime` is already polled and is used only as a field on the Time
  Zone screen (`MainTimeZoneScreen.tsx:110`). A commented-out comparison is in
  `MainImageCardCover.tsx:34`.
- Swiftarr's own decisions (reminders, day filters, "next" times) use the server clock and are
  not affected. Swiftarr's web pages compare against the browser clock and are.

Measuring `serverTime - Date.now()` when a fresh notification response arrives gives the skew.
Above a few minutes the client can correct its own "now" by the skew, warn that the clock (not
the zone) is wrong, or both. `serverTime` has whole-second precision and the response has network
delay, so the threshold should be minutes, not seconds.

## Client status

Where Tricordarr stands against each finding, after the ship time client work that followed Swiftarr's
ship time overhaul (wall clocks on the wire). Swiftarr findings (S1 to S11) are not the client's to fix.

| Finding | Status | How |
|---|---|---|
| C1 Saving moves the item (#418) | Fixed | Forms read `wall(startTime, timeZoneID)` and send wall clocks, with `timeZoneID` on an edit |
| C2 Device off ship time | Fixed | The form's date, hour and label are ship time whatever the device says |
| C3 Web UI | Open | Swiftarr's web forms, not the app |
| C4 Announcement `displayUntil` | Fixed | Pre-filled and sent as a ship wall clock |
| T1 Today, day buttons, day headers | Fixed | Worked out from the zone table and the port calendar (`CruiseCalendar.ts`) |
| T2 Day Planner assumes 24 hours | Fixed | A day runs from its boundary hour to the next one's, so it is 23 or 25 hours when the clocks change; rows are labelled in the zone at each row, with the offset after a change and on the repeated hour |
| T3 Today planner in the repeated hour | Fixed | "Now" is the real instant during the sailing |
| T4 Markers | Fixed | `start <= now < end` on instants |
| T5 Debarkation day | By design | Unchanged |
| T6 Zone table freshness | Fixed | One hour stale time, an immediate refetch when the server's zone disagrees with the table, and the Time Zone screen says when it was fetched or that port time is in use. The persister's `maxAge` is unchanged |
| T7 Form defaults and pickers | Fixed | Ship hour plus one, never 24, on the ship calendar day; the picker range is the port calendar; the developer cruise screen reads the start as a date |
| T8 Dead leftovers | Fixed | `manualTimeOffset`, `abbrevAtTime`, `portTimeToDisplayTime`, `getStartOfDayInTz` removed. The default start date before settings load is still 2023-04-05 |
| T9 Device-zone display | Fixed | Karaoke times, the schedule update diffs and the list separator IDs use the ship zone |
| T10 Test coverage | Improved | Unit tests under device zones set through `DeviceZoneEnvironment`, the 2022 and 2027 tables and the transition corpus; the form round trip is a property test |
| T11 Nothing checks the device clock | Fixed | The skew is measured from `serverTime` against the response's receive time, the schedule's "now" is corrected, and a Device Clock Warning says the clock (not the zone) is wrong. Not measured in pre-registration, where there is no `serverTime` |

The Time Zone Warning reads the device's zone from native (`react-native-localize`), not from the JS engine, which on
Android keeps its start-up zone after the user changes the system zone (observed on a running build, and the reason a
zone change used to show only after a restart). A runtime zone change could not be observed on the iOS simulator.

Known limits: a hand-set device clock is only corrected once a fresh `serverTime` has arrived; the
repeated hour on create follows the server's rule only as well as the corrected now is right.

## Checked and found correct

- Sched's `Z` times parse and store correctly on macOS and Linux. ICS export emits real instants.
- `EventData`, `FezData` and `PersonalEventData` convert on output, and `timeZoneID` is looked up
  at the converted instant.
- `displayTimeToPortTime` round-trips everywhere except the one repeated hour (S6).
- Port-calendar day arithmetic is right for a February sailing. `cruiseStartDate()` is
  2027-02-20T05:00Z.
- A table reload reaches every worker and job: Swiftarr is one process with in-process jobs.
- The last row of the 2027 table is `America/New_York`, so March DST is handled after the cruise.
- Creating an LFG or personal event from a device on ship time is right for any day, on either
  side of a change, outside the two change-night hours.
- `calcCruiseDayTime` is right across both change nights, and `tzAtTime` matches Swiftarr's.
- Per-item formatting with `timeZoneID` does not depend on the device zone.
- The warning compares offsets, so `America/Detroit` does not warn and `America/Halifax` warns
  only on EST days. It re-evaluates each minute and on resume, which covers
  [#278](https://github.com/jocosocial/tricordarr/issues/278).
- `moment-timezone` 0.6.3 bundles tzdata 2026c with every zone in the table.
- No major device zone has a DST change between Feb 20 and 27.

## Why these have been hard to reproduce

It was not only daylight saving time.

- **2026 exercised nothing.** Mazatlan and Pacific Daylight are both UTC-7. The only change that
  year was a label.
- **Before the first row, the server behaves as if the ship is on port time.** A developer in
  Eastern time in December has a device that matches. Creates are right, same-zone edits are
  right, and only an edit of an item on an AST day goes wrong. That one is reproducible today.
- **The virtual week puts "now" on a sailing day, but the server's zone lookup for writes uses the
  real now.** Virtual Tuesday to Thursday look like AST days to the read path and like EST to the
  write path. Some bugs appear only in that combination (S5, T4) and the worst real one (S1)
  cannot appear in it.
- **The development seed is the wrong sailing.** With the 2026 table, a 2027 start date and a New
  York port zone, the results are three hours out for unrelated reasons.
- **Jest pins `TZ=UTC`.** Every device-zone bug is invisible to the unit tests by construction.
- **macOS and Linux disagree about abbreviations** (S4).
- **DST did add noise in 2024 and 2025**: the zone "now" and the zone on the event day had the
  same ID and different offsets, which exercised the offset-reuse bugs since fixed
  ([swiftarr PR #367](https://github.com/jocosocial/swiftarr/pull/367),
  [tricordarr#277](https://github.com/jocosocial/tricordarr/issues/277)). 2027 has none of that
  inside the sailing, so what is left is purely the zone-table logic.

### Reproducing C1 by hand today

With the 2027 table: a development Swiftarr with that table loaded, `SWIFTARR_START_DATE=2027-02-20`
and port zone `America/New_York`, and a device or simulator on Eastern time.

1. Create a personal event for cruise Wednesday at 2:00 PM. The list shows 02:00 PM GMT-4.
2. Open it for editing. The form shows 1:00 PM.
3. Save without changing anything. The list shows 01:00 PM GMT-4.

With the 2022 schedule and table (see S11), which gives real events to look at, the AST day is
Tuesday Mar 8. The same steps for Tuesday at 2:00 PM show the same hour lost per save.

The real "now" is in December, after the table's last row, so the server's zone now is
`America/New_York` at EST. That is what makes an AST day move, as in the March 2026 report. The
AST-to-EST direction needs a server clock inside the AST window, which `serverTimeToPortTime`
cannot be given today (S11), so by hand it needs the server's system clock set to Mar 8 2022.

For C2, set the device to Central time and create anything. For T1, look at the day buttons.

## Before the sailing

Configuration to confirm, none of which was inspected directly:

- Production `SWIFTARR_PORT_TIMEZONE` is `America/New_York` and `SWIFTARR_START_DATE` is
  2027-02-20.
- The Sched site zone is Eastern.
- The production table is exactly the three 2027 rows, and matches JoCo's announced ship time once
  that is published. The seed says "assumed".
- Once the schedule is loaded, look for anything starting 02:00 to 02:59 on Feb 23 or 01:00 to
  01:59 on Feb 25.
- If the table changes during the cruise: reload it on the server, then expect clients to take up
  to a day unless they pull to refresh on Today.

## Suggested follow-ups

Grouped as they might be filed. Ordered by value for this sailing.

| Where | Follow-up | Findings |
|---|---|---|
| Swiftarr | Reminder job and "next" queries: compare in one space, in both real and virtual modes | S1, S2, S3, S5 |
| Tricordarr | Edit and create forms: ship-zone wall clock in, ship-zone-now instant out, zone label on the form; update or close #418 | C1, C2 |
| Swiftarr | Web forms: parse in the zone the API will read | C3 |
| Swiftarr | A lasting write contract: zone ID or wall clock on the wire; injectable clock in `serverTimeToPortTime` | C1, C4, S11 |
| Tricordarr | Derive "today", day buttons, `endDate` and form defaults from `calcCruiseDayTime` and the port zone | T1, T7 |
| Tricordarr | Show the warning, or at least the zone label, in pre-registration | C2 |
| Tricordarr | Day Planner: real day length, per-row zone labels, no dropped hour | T2, T3 |
| Tricordarr | Markers: compare instants | T4 |
| Tricordarr | Measure clock skew from `serverTime`; correct "now" by it and warn when the device clock, as distinct from the zone, is wrong | T11 |
| Tricordarr | Zone table freshness: shorter `staleTime`, refetch with the notification poll or on a zone-change socket event, explicit `maxAge` | T6 |
| Swiftarr | Startup validation of table, port zone and start date; transactional reload | S8 |
| Both | Keep the skipped and repeated hours schedulable with a stable mapping; reject an end before a start | C1, S6, S9 |
| Swiftarr | Per-year zone table fixtures from the twitarr-prod history, paired with the yearly test schedules; 2022 as the development and test default | S8, S11 |
| Both | A transition corpus from those fixtures; device-zone tests that set `TZ` | S11, T10 |
| Tricordarr | Remove `manualTimeOffset` and the dead helpers; fix the help text and the picker comment | T8 |

## Past issues

The recurring classes, with the issues in each. Full detail is in the issues themselves.

| Class | Issues and changes |
|---|---|
| An offset computed for one instant applied to another | [tricordarr#277](https://github.com/jocosocial/tricordarr/issues/277), [swiftarr PR #367](https://github.com/jocosocial/swiftarr/pull/367), [swiftarr PR #639](https://github.com/jocosocial/swiftarr/pull/639) |
| Device zone used where ship zone was meant | [tricordarr#407](https://github.com/jocosocial/tricordarr/issues/407), [#479](https://github.com/jocosocial/tricordarr/issues/479), [#418](https://github.com/jocosocial/tricordarr/issues/418), [tricordarr PR #705](https://github.com/jocosocial/tricordarr/pull/705), [swiftarr#232](https://github.com/jocosocial/swiftarr/issues/232) |
| Stored port time compared with a real instant | [swiftarr#411](https://github.com/jocosocial/swiftarr/issues/411), [swiftarr PR #497](https://github.com/jocosocial/swiftarr/pull/497) (unmerged), [swiftarr#400](https://github.com/jocosocial/swiftarr/issues/400) |
| Stale or missing zone table | [tricordarr#278](https://github.com/jocosocial/tricordarr/issues/278), [tricordarr#216](https://github.com/jocosocial/tricordarr/issues/216) |
| Cruise day off by one | [swiftarr#230](https://github.com/jocosocial/swiftarr/issues/230) (not planned), [swiftarr PR #247](https://github.com/jocosocial/swiftarr/pull/247), [swiftarr PR #554](https://github.com/jocosocial/swiftarr/pull/554), [swiftarr#173](https://github.com/jocosocial/swiftarr/issues/173) |
| Ambiguous labels | [swiftarr#231](https://github.com/jocosocial/swiftarr/issues/231), [tricordarr#473](https://github.com/jocosocial/tricordarr/issues/473) |
| Timers and "now" not advancing | [tricordarr#282](https://github.com/jocosocial/tricordarr/issues/282), [tricordarr#493](https://github.com/jocosocial/tricordarr/issues/493) |

Design decisions on record: the floating port-time model and the removal of schedule munging
([swiftarr#69](https://github.com/jocosocial/swiftarr/issues/69)); the "Port Time" work that
introduced the display zone ([swiftarr PR #32](https://github.com/jocosocial/swiftarr/pull/32),
which accepted that native clients would be an hour off in AST for 2022); the open zone table
route ([swiftarr PR #327](https://github.com/jocosocial/swiftarr/pull/327)); and the cruise
settings endpoint ([swiftarr#438](https://github.com/jocosocial/swiftarr/issues/438)). The idea of
a server-published table of zone changes goes back to
[rainbowmonkey#143](https://github.com/jocosocial/rainbowmonkey/issues/143) in 2019.

## Answered questions

Answered by the maintainer on 2026-12-06, except 2, which was answered by reading the Kraken.

1. **Is "wall clock in the ship's zone now" the intended write contract?** No. It was
   unintentional, from assuming the device is on ship time (C1).
2. **Do other clients read `nextFollowedEventTime`, and what do they post?** The Kraken decodes the
   two fields but never reads them (S3). It posts LFG and personal event times device-local, the
   same as Tricordarr (C1).
3. **Should the skipped hour and the first pass of the repeated hour be schedulable?** Yes, in the
   sense that the time exists. Which interpretation is used does not matter (S6).
4. **Is mapping debarkation day to day 1 intended?** Yes, for week-long sailings, until a future
   setting enables debarkation-day scheduling (T5).
5. **How quickly do phones follow a change?** It varies widely. Users often set the zone by hand,
   and the lag can be hours, or the phone may never follow (C2, T1).
6. **Which seed should a development server use?** A past sailing with a full schedule and known
   changes, not 2027, whose schedule is not out and whose table is assumed. 2022 is chosen: it is
   the only one with both directions of change (S11). Swiftarr should gain per-year zone table
   fixtures built from the twitarr-prod history.

## Open questions

1. Will the Kraken ship a release for 2027? If not, only Tricordarr and the web need the C1 fix
   before the sailing; if so, it needs the same client change.
