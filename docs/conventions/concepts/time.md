# Ship Time

Read this before touching anything that shows, compares or saves the time of an event, LFG or personal event.

The ship's clocks change during the cruise, usually around 2 AM and on the captain's say. Phones follow late, wrongly,
or not at all. "Wednesday 2:00 PM" always means 2:00 PM on the ship's clocks that day.

## Vocabulary

| Term | Meaning |
|---|---|
| Instant | One point in time, the same everywhere. A JS `Date`, or an ISO 8601 string with `Z` |
| Wall clock | What a clock reads: a date and time with no zone |
| Zone table | Swiftarr's list of when the ship changes zone. Each row lasts until the next |
| Port zone | The departure port's zone, used when no table row applies |
| Device zone, device clock | What the phone believes. Neither is trusted |
| Late day flip | Counting the hours after midnight as part of the night before |

Code comments use three shorthands. `wall(X, Z)` is what clocks in zone `Z` read at instant `X`. `inst(W, Z)` is the
instant when clocks in zone `Z` read `W`. `zoneAt(t)` is the ship's zone at instant `t`.

## Rules

1. **Know which kind of time you have.** When a post was written is an instant. A schedule time is a wall clock, and
   its instant depends on the zone table.
2. **The wall clock is the truth.** The table can change mid-cruise, and every schedule instant changes with it. Don't
   store one where it could outlive a table change.
3. **Use the zone in force when the thing happens.** Not the zone now, the port's or the phone's. Never reuse an offset
   worked out for a different instant.
4. **Compare instants with instants.** "Happening now" is `start <= now < end`, with no zone involved.
5. **Get "now" from the ship time helpers.** They correct for a phone whose clock is wrong. `Date.now()` is fine for
   logs, timeouts and timestamps, but not for anything compared with the schedule.
6. **Opening a form and saving it unchanged must not move the item.** Forms hold ship wall clocks and send them with no
   zone designator. An edit that leaves the time alone also sends the item's zone, which keeps it in place when an hour
   repeats.
7. **Don't read the device zone on a schedule path.** `getHours`, `getDay`, `toLocale*` and most of `date-fns` do so
   silently. The date picker is the exception, because it only carries a calendar date.
8. **A day is not always 24 hours.** Find the next day on the calendar, never by adding hours. One hour can be skipped
   and another can happen twice.
9. **Compute with zone IDs and show offsets.** Use `America/Puerto_Rico` in code and `GMT-4` on screen. Abbreviations
   such as AST are ambiguous.
10. **Label schedule times, and say "ship time" on forms.** The mismatch warnings are a courtesy. The app must be right
    for someone who ignores them.

An item keeps its length when the clocks change during it. Both of its times are shown in the zone at its **start**, so
the end matches what Sched lists or the user typed. This is a deliberate exception to rule 3.

The arithmetic lives in `src/Libraries/Time`. Use it instead of writing more.

## Cruise days

- The cruise day comes from the ship's calendar date, counted from embarkation in the port zone.
- Swiftarr counts days from 1 for events and from 0 for LFGs. Check which one an endpoint wants.
- Debarkation day maps to day 1 on purpose, because nothing is normally scheduled on it.
- A list divided by day puts an item under the day the server files it under: its start in its own zone, with the
  hours before the day boundary counted as the night before. Use `getScheduleListDay`, on every form factor. The item
  still shows its real clock time, so a 1:00 AM LFG reads 1:00 AM under the previous day's divider.

## Outside the cruise

The app and server map today onto the same weekday of the cruise, so both can be used all year. This "virtual week" can
show zone bugs that never happen on board, and hide real ones. Don't take it as proof that a time change works.

## Testing

- Pass in "now" and the zone table. Zone logic must never read the real clock.
- Jest runs in UTC, which hides device-zone bugs. Set another device zone on purpose when it could matter.
- Cover both directions of change, the skipped hour, the repeated hour, and saving an item unchanged from the other side
  of a change.
- To try it by hand, load the 2022 schedule, zone table and start date together in Swiftarr. That year has a full
  schedule and changes in both directions.
