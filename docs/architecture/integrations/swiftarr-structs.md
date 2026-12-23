# Swiftarr Structs

Swiftarr's data types are generated from its Swift source, so the app and server can't disagree without someone noticing.
How to update them is in [Generated Code](../../conventions/data/generated-code.md).

Each struct becomes a TypeScript type and a zod schema. The compiler checks that the two agree. The generated file records
the Swiftarr commit it came from.

## What validation catches

The aim is to catch a response with the wrong shape, not to check the server's work.

- **Unknown fields pass through.** A new field in Swiftarr never breaks the app.
- **Text formats aren't checked**, including IDs and dates.
- **An unknown enum value fails.** It means the app is out of date, and the log should say so.

## When a response doesn't match

- The failure is logged with the endpoint and each bad field.
- A query shows its error state. It isn't retried and doesn't count as the server being unreachable, because the server did
  answer.
- For a write, the user is told that the server accepted it but the reply wasn't understood. The change has already
  happened, and saying "try again" would create a duplicate.
- A bad socket message is logged and skipped.

Downloaded files, such as calendars, aren't validated.

## Query structs

Swiftarr also declares which URL parameters each route accepts, and those are generated too. Typing a query's parameters
with them turns a misspelled filter into a compile error.

They describe typed values, but a URL only holds text. `src/Libraries/Network/QueryDecoding.ts` converts between the two
and follows Swiftarr's own rules. In a link, a value it can't read is ignored.

## On Hermes

zod normally speeds itself up by generating code at runtime. That is turned off, because Hermes doesn't support it.
