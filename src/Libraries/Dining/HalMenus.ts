import * as mime from 'react-native-mime-types';

import {joinUrl} from '#src/Libraries/UrlParser';
import type {HalMenu} from '#src/Structs/HalNavigatorStructs';

/**
 * URL of the menu search on a Navigator API base for a ship code, with PDFs and venues hydrated inline.
 */
export const getHalMenuSearchUrl = (base: string, navigatorShipCode: string): string =>
  `${joinUrl(base, 'search')}?r=${encodeURIComponent(navigatorShipCode)}&t=menu&hydrate=true`;

/**
 * Path of a menu's primary file relative to the API base, or undefined when the menu has none. Almost always a PDF,
 * though a few menus are an image or a document. It already starts with `content/`, and its file name carries a
 * hash, so a changed menu is a new path.
 */
export const getMenuPdfPath = (menu: HalMenu): string | undefined => {
  const ref = menu.data.menu?.ref;
  return ref ? menu.files?.[ref]?.path : undefined;
};

/**
 * URL of a menu's primary file, or undefined when the menu has none.
 */
export const getMenuPdfUrl = (base: string, menu: HalMenu): string | undefined => {
  const path = getMenuPdfPath(menu);
  return path ? `${joinUrl(base, path)}?download=inline` : undefined;
};

/**
 * The name to keep a menu's downloaded file under: the last segment of its path, whose hash makes it unique to this
 * version of the menu. Undefined when the menu has no file.
 */
export const getMenuPdfFileName = (menu: HalMenu): string | undefined => getMenuPdfPath(menu)?.split('/').pop();

/** The image types the app's image viewer shows. Anything else is left to the user to download. */
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

/** How the app can show a menu's file: in the PDF viewer, as an image, or not at all. */
export type HalMenuFileKind = 'pdf' | 'image' | 'other';

/**
 * The mime type of a menu's primary file as the API states it, falling back to a guess from the file name when the API
 * leaves it out. Undefined when the menu has no file or the type is unknowable.
 */
export const getMenuFileMimeType = (menu: HalMenu): string | undefined => {
  const path = getMenuPdfPath(menu);
  const ref = menu.data.menu?.ref;
  if (!path || !ref) {
    return undefined;
  }
  return menu.files?.[ref]?.mimeType ?? (mime.lookup(path) || undefined);
};

/**
 * How a menu's primary file can be shown. Menus are nearly all PDFs, but a few are a picture of a sign or a Word
 * document. Only common image formats count as images; the rest are `other`, which the app does not try to show.
 */
export const getMenuFileKind = (menu: HalMenu): HalMenuFileKind => {
  const mimeType = getMenuFileMimeType(menu);
  if (mimeType === 'application/pdf') {
    return 'pdf';
  }
  return mimeType && SUPPORTED_IMAGE_TYPES.includes(mimeType) ? 'image' : 'other';
};

/** One venue and its menus, for display. */
export interface HalVenueMenus {
  pathRef: string;
  /** The last segment of the venue's path, which a route param carries. */
  key: string;
  name: string;
  menus: HalMenu[];
}

/**
 * The last segment of a venue's path (`MAIN`, `Pinnacle-Grill`), which identifies it in a route.
 */
export const getVenueKey = (pathRef: string): string => pathRef.split('/').pop() || pathRef;

/**
 * Groups menus by the venue they belong to. A venue's name comes from the hydrated reference, falling back to the
 * last segment of its path. Venues and the menus within a venue sort by name.
 */
export const groupMenusByVenue = (menus: HalMenu[]): HalVenueMenus[] => {
  const venues = new Map<string, HalVenueMenus>();
  for (const menu of menus) {
    const pathRef = menu.data.restaurant.pathRef;
    let venue = venues.get(pathRef);
    if (!venue) {
      const reference = menu.references?.[pathRef];
      venue = {
        pathRef,
        key: getVenueKey(pathRef),
        name: reference?.name ?? getVenueKey(pathRef),
        menus: [],
      };
      venues.set(pathRef, venue);
    }
    venue.menus.push(menu);
  }
  return [...venues.values()]
    .map(venue => ({...venue, menus: [...venue.menus].sort((a, b) => a.name.localeCompare(b.name))}))
    .sort((a, b) => a.name.localeCompare(b.name));
};
