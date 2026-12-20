/** Query key of a ship's Holland America menus. */
export const HAL_MENUS_KEY = 'hal-menus';

/** Query key of a menu's PDF downloaded to the device. */
export const HAL_MENU_PDF_KEY = 'hal-menu-pdf';

/**
 * Key of one ship's menus on one API base, so a server that changes its menu content URL is not served the old cache.
 */
export const getHalMenusQueryKey = (navigatorShipCode: string | undefined, base: string | undefined) => [
  HAL_MENUS_KEY,
  {navigatorShipCode, base},
];

/**
 * Key of one menu's downloaded PDF, by the hashed file name so a changed menu is a different entry.
 */
export const getHalMenuPdfQueryKey = (fileName: string | undefined) => [HAL_MENU_PDF_KEY, {fileName}];

/** Query key of a downloaded menu image's contents, by the file's URI. */
export const HAL_MENU_IMAGE_KEY = 'hal-menu-image';

/**
 * Key of the base64 contents of one downloaded menu image.
 */
export const getHalMenuImageQueryKey = (uri: string | undefined) => [HAL_MENU_IMAGE_KEY, {uri}];
