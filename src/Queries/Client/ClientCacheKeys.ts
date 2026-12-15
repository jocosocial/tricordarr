/** Endpoint, and so cache key prefix, of the server healthcheck. Never persisted to disk. */
export const CLIENT_HEALTH_ENDPOINT = '/client/health';

/** Endpoint, and so cache key prefix, of the cruise settings. */
export const CLIENT_SETTINGS_ENDPOINT = '/client/settings';

/** Endpoint, and so cache key prefix, of the custom emoji catalog. */
export const CLIENT_EMOJI_ENDPOINT = '/client/emoji';

/** Endpoint of the Tricordarr-specific client configuration (latest version). */
export const CLIENT_CONFIG_ENDPOINT = '/public/clients/tricordarr.json';

/**
 * Endpoints the server keeps answering while in maintenance mode. They are how the app learns (and
 * re-checks) that the server is restricted, so they must never be gated on it.
 */
export const MAINTENANCE_EXEMPT_ENDPOINTS: readonly string[] = [CLIENT_HEALTH_ENDPOINT, CLIENT_SETTINGS_ENDPOINT];
