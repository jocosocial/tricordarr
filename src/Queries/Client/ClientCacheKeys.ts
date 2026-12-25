import {ADMIN_TIME_ZONE_CHANGES_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';

/** Endpoint, and so cache key prefix, of the server healthcheck. Never persisted to disk. */
export const CLIENT_HEALTH_ENDPOINT = '/client/health';

/** Endpoint, and so cache key prefix, of the cruise settings. */
export const CLIENT_SETTINGS_ENDPOINT = '/client/settings';

/** Endpoint, and so cache key prefix, of the custom emoji catalog. */
export const CLIENT_EMOJI_ENDPOINT = '/client/emoji';

/** Endpoint of the Tricordarr-specific client configuration (latest version). */
export const CLIENT_CONFIG_ENDPOINT = '/public/clients/tricordarr.json';

/**
 * Endpoints to keep asking while maintenance mode keeps the user out, because the server answers them for anyone. The
 * first two are how the app learns that the mode is on or over, so they must stay.
 */
export const MAINTENANCE_EXEMPT_ENDPOINTS: readonly string[] = [
  CLIENT_HEALTH_ENDPOINT,
  CLIENT_SETTINGS_ENDPOINT,
  CLIENT_EMOJI_ENDPOINT,
  ADMIN_TIME_ZONE_CHANGES_ENDPOINT,
];
