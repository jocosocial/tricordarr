/**
 * Swiftarr API URL query structs. The interfaces and their zod schemas (`<Name>Schema`) are
 * generated from Swiftarr's QueryStructs.swift by scripts/generate-swiftarr-structs.js and
 * re-exported here, so import them from this module, never from the `*.generated` file.
 *
 * These describe the typed value of each parameter (number, boolean, enum), not the strings a URL
 * carries. See "Query structs" in docs/architecture/integrations/swiftarr-structs.md.
 */
export * from '#src/Structs/QueryStructs.generated';
