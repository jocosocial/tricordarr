/**
 * Endpoint, and so cache key prefix, shared by every photostream list query (global, event-, user- and
 * location-scoped). Matching on the prefix does not touch `/photostream/placenames`: prefix-matching is
 * per array element, not string prefix.
 */
export const PHOTOSTREAM_LIST_ENDPOINT = '/photostream';

/** Endpoint of the list of place names a photo can be tagged with. */
export const PHOTOSTREAM_PLACENAMES_ENDPOINT = '/photostream/placenames';

/** Endpoint photos are uploaded to. */
export const PHOTOSTREAM_UPLOAD_ENDPOINT = '/photostream/upload';
