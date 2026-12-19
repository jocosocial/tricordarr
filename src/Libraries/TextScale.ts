/**
 * Text size setting math. The app setting replaces the device text size and never multiplies with it. The OS keeps
 * scaling every font by the device multiplier, so the font tokens are compensated by `appScale / deviceScale` and
 * the OS multiplies it back to exactly `base * appScale`. At Default the factor is 1 and the app follows the device.
 */

/** The selectable sizes. `null` is Default (follow the device). The others are the Android 14 font scale stops. */
export const TEXT_SCALE_STOPS: readonly (number | null)[] = [null, 1, 1.15, 1.3, 1.5, 1.8, 2];

/** Chrome (tab labels, header titles, rail, drawer, badges) stops growing here. */
export const CHROME_TEXT_SCALE_MAX = 1.3;

/** The day planner's text, and so its geometry, stops growing here. */
export const PLANNER_TEXT_SCALE_MAX = 1.3;

/** Tab labels sit in a fixed 16pt box, so they stop growing sooner than the rest of the chrome. */
export const TAB_LABEL_TEXT_SCALE_MAX = 1.2;

/** A font token set: anything with a `fontSize`, optionally a `lineHeight`. */
interface FontToken {
  fontSize?: number;
  lineHeight?: number;
}

/**
 * Validate a stored text scale. Returns null (Default) unless the value is finite, within 1 to 2, and snaps to one of
 * the stops.
 */
export const resolveTextScale = (raw: unknown): number | null => {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 1 || raw > 2) {
    return null;
  }
  let best = 1;
  for (const stop of TEXT_SCALE_STOPS) {
    if (stop !== null && Math.abs(stop - raw) < Math.abs(best - raw)) {
      best = stop;
    }
  }
  return best;
};

/** The slider index (0 to 6) for a stored scale. */
export const textScaleToIndex = (scale: number | null): number => {
  const index = TEXT_SCALE_STOPS.indexOf(resolveTextScale(scale));
  return index < 0 ? 0 : index;
};

/** The stored scale for a slider index. Out of range indexes clamp. */
export const indexToTextScale = (index: number): number | null => {
  const clamped = Math.min(TEXT_SCALE_STOPS.length - 1, Math.max(0, Math.round(index)));
  return TEXT_SCALE_STOPS[clamped] ?? null;
};

/** Label for a scale: "Default" or "130%". */
export const formatTextScale = (scale: number | null): string =>
  scale === null ? 'Default' : `${Math.round(scale * 100)}%`;

/**
 * A copy of a Paper font set with `fontSize` and `lineHeight` of every variant run through `toToken`. Entries without
 * a numeric `fontSize` are copied as they are.
 */
export const scaleFonts = <T extends Record<string, unknown>>(fonts: T, toToken: (px: number) => number): T => {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fonts)) {
    if (value && typeof value === 'object' && typeof (value as FontToken).fontSize === 'number') {
      const token = value as FontToken;
      result[key] = {
        ...token,
        fontSize: toToken(token.fontSize as number),
        ...(typeof token.lineHeight === 'number' ? {lineHeight: toToken(token.lineHeight)} : {}),
      };
    } else {
      result[key] = value;
    }
  }
  return result as T;
};

export interface TextScale {
  /** True at Default: the app follows the device text size and every token is unchanged. */
  followsDevice: boolean;
  /** The size the user sees relative to base: the chosen percentage, or 1 at Default. Inline icons use this. */
  scale: number;
  /** `scale` capped for chrome. */
  chromeScale: number;
  /** A base size to the token that renders at `base * scale` once the OS applies the device multiplier. */
  toToken: (px: number) => number;
  /** Like `toToken` but for chrome, capped at CHROME_TEXT_SCALE_MAX. */
  toChromeToken: (px: number) => number;
  /** A token to the size it actually renders at (token times the device multiplier). */
  toRendered: (token: number) => number;
  /** The device multiplier this was built with. */
  deviceScale: number;
}

/**
 * Build the text scale helpers.
 *
 * @param appScale The chosen scale, or null for Default.
 * @param deviceScale The OS font multiplier.
 */
export const createTextScale = ({appScale, deviceScale}: {appScale: number | null; deviceScale: number}): TextScale => {
  const device = Number.isFinite(deviceScale) && deviceScale > 0 ? deviceScale : 1;
  const followsDevice = appScale === null;
  const scale = appScale ?? 1;
  const chromeScale = Math.min(scale, CHROME_TEXT_SCALE_MAX);
  const factor = followsDevice ? 1 : scale / device;
  const chromeFactor = followsDevice ? 1 : chromeScale / device;
  return {
    followsDevice,
    scale,
    chromeScale,
    toToken: px => px * factor,
    toChromeToken: px => px * chromeFactor,
    toRendered: token => token * device,
    deviceScale: device,
  };
};

/**
 * The text scale for chrome: the same device multiplier, with the chosen scale capped at CHROME_TEXT_SCALE_MAX. At
 * Default (and whenever no cap applies) the same object is returned.
 */
export const capTextScale = (textScale: TextScale): TextScale =>
  textScale.followsDevice || textScale.scale <= CHROME_TEXT_SCALE_MAX
    ? textScale
    : createTextScale({appScale: textScale.chromeScale, deviceScale: textScale.deviceScale});
