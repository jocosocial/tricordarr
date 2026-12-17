/** Query key of the probe that says whether the device is on the ship's network. */
export const HAL_NETWORK_LOCATION_KEY = 'hal-network-location';

/** Query key of a ship's Holland America menus. */
export const HAL_MENUS_KEY = 'hal-menus';

/** Query key of a menu's PDF downloaded to the device. */
export const HAL_MENU_PDF_KEY = 'hal-menu-pdf';

/**
 * Key of the network location probe.
 */
export const getHalNetworkLocationQueryKey = () => [HAL_NETWORK_LOCATION_KEY];

/**
 * Key of one ship's menus. The API base is left out: the menus are the same from the ship and from the cloud, so
 * switching networks should not throw away what is cached.
 */
export const getHalMenusQueryKey = (navigatorShipCode: string | undefined) => [HAL_MENUS_KEY, {navigatorShipCode}];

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
