# Generated Code

Never edit a `*.generated.*` file. Change what it is generated from and run the script again. Import from the hand-written
module that re-exports it, which lint checks.

| What | Edit | Then run |
|---|---|---|
| Swiftarr structs | `specs/SwiftarrStructs.json` | `npm run codegen:structs` |
| Notification types | `specs/NotificationEvents.json` | `npm run codegen:notifications` |

## Swiftarr structs

Each one is a type and a zod schema, taken from Swiftarr's own source.
[Swiftarr Structs](../../architecture/integrations/swiftarr-structs.md) explains how.

- **Never write a Swiftarr struct by hand.** To use one from a branch or a local checkout, pass `--ref`, `--repo` or
  `--swiftarr-dir`.
- **Validate every response the app reads.** Queries require a `schema`. Direct calls such as `apiPost` take `{schema}` in
  their config.
- **Generate from the version the server runs.** A field that only exists in a newer Swiftarr makes every response from an
  older one fail.
- **Enums are written by hand** in `src/Enums`. Add a case when the script warns that one is missing, because an unknown
  value fails validation.
- **Schemas only check the shape.** No transforms or defaults: the app writes parsed data back into the cache, so it has
  to look like what the server sent. Dates stay ISO8601 strings.
- **For a type that only Tricordarr has,** write the schema first and get the type from it with `z.infer`. To add an
  app-only field to a Swiftarr struct, use `localFields` in the spec.

## Notification types

- Every type is listed under `events` or `unposted`.
- Every entry has a `title` and a `doc`. The `doc` becomes the comment in the generated code.
- One run covers every platform, and gives the type its setting. Anything beyond posting a notification is still written by
  hand, such as updating the cache in `NotificationDataListener`.
