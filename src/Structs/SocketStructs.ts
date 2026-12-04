import {NotificationTypeData} from '#src/Structs/NotificationEvents.generated';

/**
 * Swiftarr websocket structs. The interfaces and their zod schemas (`<Name>Schema`) are generated
 * from Swiftarr's SocketStructs.swift by scripts/generate-swiftarr-structs.js and re-exported here,
 * so import them from this module, never from the `*.generated` file.
 */
export * from '#src/Structs/SocketStructs.generated';

// Generated from specs/NotificationEvents.json; re-exported so existing imports keep working.
export {NotificationTypeData};
