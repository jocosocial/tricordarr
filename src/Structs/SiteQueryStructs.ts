/**
 * URL query structs for Swiftarr's web UI pages, the ones a deep link to a site URL can carry. The
 * interfaces and their zod schemas (`<Name>Schema`) are generated from Swiftarr's
 * SiteQueryStructs.swift by scripts/generate-swiftarr-structs.js and re-exported here, so import
 * them from this module, never from the `*.generated` file.
 *
 * These are not part of the API contract. See "Query structs" in docs/architecture/integrations/swiftarr-structs.md.
 */
export * from '#src/Structs/SiteQueryStructs.generated';
