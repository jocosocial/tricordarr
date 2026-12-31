/**
 * Which setting to point out on the page that is opening. Like a scroll-to-top request (`ScrollToTop.ts`) it is a
 * one-time effect and not a place, so it isn't part of the page's state: whatever opens the page asks for it
 * here, and the setting's `SettingAnchor` hears it. A setting that isn't on the page, such as one that is hidden right now, ignores it.
 */
export interface SettingHighlight {
  /** Route name of the page. The same setting can be on several pages, which may be mounted at once. */
  screen: string;
  /** The `id` of the setting's anchor. */
  id: string;
}

/** Long enough to still be seen after the page has slid in. */
const HIGHLIGHT_MS = 2500;

let current: SettingHighlight | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const setCurrent = (highlight: SettingHighlight | undefined) => {
  current = highlight;
  for (const listener of [...listeners]) {
    listener();
  }
};

/** Point out a setting for a moment, from now. Call it just before opening the page. */
export const requestSettingHighlight = (highlight: SettingHighlight): void => {
  clearTimeout(timer);
  setCurrent(highlight);
  timer = setTimeout(() => setCurrent(undefined), HIGHLIGHT_MS);
};

/** Whether the setting `id` on `screen` is the one to point out now. */
export const isSettingHighlighted = (screen: string | undefined, id: string): boolean =>
  current !== undefined && current.screen === screen && current.id === id;

/** Listen for the highlight changing. Returns the function that stops listening. */
export const subscribeSettingHighlight = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
