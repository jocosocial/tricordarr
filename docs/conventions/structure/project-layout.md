# Project Layout

- **Hooks** go in a folder under `src/Hooks` named for a feature or purpose, never loose. Use the closest existing folder,
  and add one only if nothing fits. Anything about how navigation or the drawer behaves goes in `UI`.
- **A hook for a struct is named after it.** `FezData` gives `useFezData`.
- **`src/Enums` and `src/Structs` hold only types**, so they can be generated.
- **Helpers for an enum or struct** go in the matching file under `src/Helpers`, as one object per type:
  `FezTypeHelpers.isLFGType(x)`. They are plain functions, because code outside React calls them.
- **Rules worth testing** go in `src/Libraries` as pure functions.
- **Query keys** go in `src/Queries/<Domain>/<Domain>CacheKeys.ts`. See
  [Cache and State](../data/cache-and-state.md#query-keys).
- **Platform checks** come from `src/Libraries/Platform/Detection.ts`, not from `Platform.OS`.
