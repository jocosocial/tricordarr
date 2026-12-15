import {z} from 'zod';

import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';

/*
 * Schemas of screen route params, written once. Each screen has up to two:
 * - a `<Name>QuerySchema` for the params that are not part of its path (`/forum/<id>?initialReadCount=3`), which
 *   `AppPaths` takes the type of and `Linking.ts` reads back through (`queryParse`);
 * - a `<Name>ParamsSchema` for all of its params, which its `ParamList` entry is `z.infer` of and the screen reads
 *   through `useRouteParams`. It extends the query schema with the path params and one-time effects.
 * These are not Swiftarr wire schemas (those live in `src/Structs` and are generated): they decode strings from a URL
 * as well as typed params from `navigate`, and never transform a value. Every field is a primitive that can live in
 * a URL.
 */

/** The format of a Swiftarr ID, the same test a route table entry's `uuid: true` applies to a path segment. */
export const UUID_PATTERN = /^[0-9a-fA-F-]{36}$/;

/** A UUID. A route whose ID fails this is shown as the web UI page for its URL instead. */
export const uuidParam = z.string().regex(UUID_PATTERN);

/** A numeric ID, such as a forum post's, as the string it travels in. */
export const numericIDParam = z.string().regex(/^[0-9]+$/);

/**
 * The privileged identity a screen acts as (`ElevationProvider`'s initial elevation). Only the app may put it on a
 * path: `stripAppOnlyParams` (`InAppLink.ts`) removes it from a link that arrives from outside.
 */
export const ElevationParams = {
  asPrivilegedUser: z.enum(PrivilegedUserAccounts).optional(),
};
export const ElevationQuerySchema = z.object(ElevationParams);
export type ElevationQuery = z.infer<typeof ElevationQuerySchema>;

/**
 * The `intent` of an edit screen opened by a moderator on someone else's content. A fixed mode, not the one-time effect
 * it is elsewhere, so it can live in a path's query; the server still decides whether the user may edit. Only the app
 * may put it on a path (see `ElevationParams`).
 */
export const ModerateIntentParams = {
  intent: z.literal('moderate').optional(),
};
export const ModerateIntentQuerySchema = z.object(ModerateIntentParams);
export type ModerateIntentQuery = z.infer<typeof ModerateIntentQuerySchema>;

/**
 * The SiteUI web view's `moderate` and `admin`: the section of the site it opens, which only the app's own screens
 * (a moderator's or admin's menu) may ask for. Only the app may put them on a path (see `ElevationParams`).
 */
export const SiteUISectionParams = {
  moderate: z.boolean().optional(),
  admin: z.boolean().optional(),
};

/**
 * The query params only the app may put on a path: the ones that raise what a screen does for the user (acting as a
 * privileged account, opening the moderator's variant of an edit screen). `stripAppOnlyParams` removes them from a
 * link that arrives from outside the app, so a crafted link cannot open a screen elevated.
 */
export const APP_ONLY_PARAM_NAMES: readonly string[] = [
  ...Object.keys(ElevationParams),
  ...Object.keys(ModerateIntentParams),
  ...Object.keys(SiteUISectionParams),
];

/** Why the setup flow is running (`OnboardingMode`). */
export const onboardingModeParam = z.enum(['firstRun', 'boarding', 'addAccount']);

/** The `intent` the edit screens take when a moderator opens them, as a param of the screen itself. */
export const ModerateIntentParamsSchema = z.object(ModerateIntentParams);

/** A screen that shows one thing by an ID that is not a Swiftarr UUID, such as the moderation pages' `id`. */
export const IdParamsSchema = z.object({id: z.string()});

/** A screen that shows one user, by the ID of the user. */
export const UserIDParamsSchema = z.object({userID: z.string()});

/** A screen that shows one event, by its ID. */
export const EventIDParamsSchema = z.object({eventID: z.string()});

/** The `noDrawer` param of a screen that is opened with a back arrow in place of the drawer button. */
export const NoDrawerParamsFields = {
  noDrawer: z.boolean().optional(),
};
