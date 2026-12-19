/**
 * Swiftarr Daily Report API structs. The interfaces and their zod schemas (`<Name>Schema`) are
 * generated from Swiftarr's DailyReportStructs.swift (and the stats types in DailyReportBuilder.swift)
 * by scripts/generate-swiftarr-structs.js and re-exported here, so import them from this module,
 * never from the `*.generated` file.
 */
export * from '#src/Structs/DailyReportStructs.generated';
