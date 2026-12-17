import {z} from 'zod';

/**
 * A file attached to a Holland America menu or venue record (the menu's PDF).
 */
export const HalNavigatorFileSchema = z.object({
  path: z.string(),
  mimeType: z.string().optional(),
});
export type HalNavigatorFile = z.infer<typeof HalNavigatorFileSchema>;

/**
 * A venue record as it appears in a menu's hydrated `references`. Only the fields the app reads. A venue's `meals`
 * is deliberately absent: older records use an object where newer ones use an array.
 */
export const HalNavigatorVenueSchema = z.object({
  name: z.string(),
});
export type HalNavigatorVenue = z.infer<typeof HalNavigatorVenueSchema>;

/**
 * One menu from the Holland America Navigator search API. `meal` is a plain string so a meal period the app has not
 * heard of does not fail validation.
 */
export const HalMenuSchema = z.object({
  id: z.string(),
  name: z.string(),
  data: z.object({
    meal: z.string(),
    restaurant: z.object({pathRef: z.string()}),
    menu: z.object({ref: z.string()}).nullish(),
  }),
  files: z.record(z.string(), HalNavigatorFileSchema).optional(),
  references: z.record(z.string(), HalNavigatorVenueSchema).optional(),
});
export type HalMenu = z.infer<typeof HalMenuSchema>;

/**
 * Response of `/search?t=menu` from the Holland America Navigator API.
 */
export const HalMenuSearchResponseSchema = z.object({
  results: z.array(HalMenuSchema),
});
export type HalMenuSearchResponse = z.infer<typeof HalMenuSearchResponseSchema>;
