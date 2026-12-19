import {useQuery} from '@tanstack/react-query';
import axios from 'axios';
import {Directory, File, Paths} from 'expo-file-system';
import {useCallback} from 'react';
import DeviceInfo from 'react-native-device-info';

import {ShipCodeHelpers} from '#src/Helpers/Enums/ShipCodeHelpers';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {AppConstants} from '#src/Libraries/AppConstants';
import {
  getHalMenuSearchUrl,
  getHalNavigatorBase,
  getMenuPdfFileName,
  getMenuPdfUrl,
  HalNavigator,
  type HalNetworkLocation,
  isShipProbeBody,
} from '#src/Libraries/Dining/HalMenus';
import {createLogger} from '#src/Libraries/Logger';
import {validateResponse} from '#src/Libraries/Network/Validation';
import {STALE} from '#src/Libraries/Time/Time';
import {
  getHalMenuImageQueryKey,
  getHalMenuPdfQueryKey,
  getHalMenusQueryKey,
  getHalNetworkLocationQueryKey,
} from '#src/Queries/Dining/DiningCacheKeys';
import {type HalMenu, type HalMenuSearchResponse, HalMenuSearchResponseSchema} from '#src/Structs/HalNavigatorStructs';

const logger = createLogger('DiningQueries.ts');

/** Where downloaded menu PDFs are kept. The system may clear it, which only costs another download. */
const MENU_PDF_DIRECTORY = new Directory(Paths.cache, 'dining-menus');

/**
 * Meta for queries to Holland America rather than Swiftarr: a failure there says nothing about the session's server,
 * so the QueryCache handlers leave the disruption error count alone for them.
 */
const THIRD_PARTY_META = {explicitServer: true};

/**
 * Headers for a request to Holland America. Identifies the app (the API asks clients to) and nothing of the session:
 * no Swiftarr token, user or server.
 */
const getNavigatorHeaders = () => ({
  'User-Agent': `${DeviceInfo.getApplicationName()}/${DeviceInfo.getVersion()}`,
  'Cache-Control': 'no-store',
});

/**
 * Whether the device is on the ship's network, found the way the Holland America Navigator app does: the ship
 * intercepts a request to a cloud host and answers `ship`. Never errors: a failed or foreign answer is `cloud`. Never
 * persisted, since where the device was last is no use after a restart.
 */
export const useHalNetworkLocationQuery = (enabled = true) =>
  useQuery<HalNetworkLocation>({
    queryKey: getHalNetworkLocationQueryKey(),
    queryFn: async () => {
      try {
        const response = await axios.get<string>(HalNavigator.probeUrl, {
          headers: getNavigatorHeaders(),
          timeout: HalNavigator.probeTimeout,
          responseType: 'text',
          withCredentials: false,
        });
        return isShipProbeBody(response.data) ? 'ship' : 'cloud';
      } catch {
        return 'cloud';
      }
    },
    enabled,
    staleTime: STALE.MINUTES.ONE,
    gcTime: 0,
    retry: false,
    meta: {...THIRD_PARTY_META, noDehydrate: true},
  });

/**
 * The Holland America menus for the server profile's ship, from the Navigator API: the ship's own network copy when
 * the probe says the device is aboard, the cloud otherwise. Waits for the probe so the first request goes to the right
 * place. Disabled when `enabled` is false or the ship has no Navigator code. No Swiftarr token or headers are sent.
 * `refresh` re-probes the network, then refetches the menus.
 */
export const useHalMenusQuery = (enabled = true) => {
  const serverProfile = useServerProfile();
  const navigatorShipCode = ShipCodeHelpers.getHalNavigatorCode(serverProfile.shipCode);
  const {data: location, isSuccess: locationKnown, refetch: refetchLocation} = useHalNetworkLocationQuery(enabled);
  const base = getHalNavigatorBase(location ?? 'cloud');

  const query = useQuery<HalMenuSearchResponse>({
    queryKey: getHalMenusQueryKey(navigatorShipCode),
    queryFn: async () => {
      const url = getHalMenuSearchUrl(base, navigatorShipCode as string);
      const response = await axios.get<unknown>(url, {
        headers: {Accept: 'application/json', ...getNavigatorHeaders()},
        timeout: AppConstants.requestTimeout,
        withCredentials: false,
      });
      return validateResponse(url, response.data, HalMenuSearchResponseSchema);
    },
    enabled: enabled && !!navigatorShipCode && locationKnown,
    staleTime: STALE.HOURS.ONE,
    meta: THIRD_PARTY_META,
  });

  const {refetch: refetchMenus} = query;
  const refresh = useCallback(async () => {
    await refetchLocation();
    await refetchMenus();
  }, [refetchLocation, refetchMenus]);

  // While waiting on the probe the query is disabled and pending, which react-query reports as not loading. Report
  // loading so screens show the loading state instead of falling through to the error view.
  const isLoading = query.isLoading || (enabled && !!navigatorShipCode && query.isPending && !query.isError);

  return {...query, isLoading, base, location, navigatorShipCode, refresh};
};

/**
 * Downloads a menu's PDF into the cache and returns its local `file://` URI, which the PDF viewer needs because it only
 * reads files. The file is kept under its hashed name, so an unchanged menu is never downloaded twice and a changed
 * one is a new file. Downloads go to a temporary name first so an interrupted one is never mistaken for a PDF.
 */
export const useHalMenuPdfQuery = (menu: HalMenu | undefined, base: string) => {
  const fileName = menu ? getMenuPdfFileName(menu) : undefined;
  const url = menu ? getMenuPdfUrl(base, menu) : undefined;

  return useQuery<string>({
    queryKey: getHalMenuPdfQueryKey(fileName),
    queryFn: async () => {
      if (!fileName || !url) {
        throw new Error('The menu has no PDF.');
      }
      MENU_PDF_DIRECTORY.create({intermediates: true, idempotent: true});
      const file = new File(MENU_PDF_DIRECTORY, fileName);
      if (file.exists) {
        return file.uri;
      }
      const partial = new File(MENU_PDF_DIRECTORY, `${fileName}.part`);
      try {
        await File.downloadFileAsync(url, partial, {headers: getNavigatorHeaders(), idempotent: true});
        await partial.move(file);
      } catch (error) {
        logger.error('Failed to download menu PDF', url, error);
        if (partial.exists) {
          partial.delete();
        }
        throw error;
      }
      return file.uri;
    },
    enabled: !!fileName && !!url,
    staleTime: STALE.INFINITY,
    gcTime: STALE.MINUTES.THIRTY,
    meta: {...THIRD_PARTY_META, noDehydrate: true},
  });
};

/**
 * The base64 contents of a downloaded menu image, which the app's image viewer takes as a data URI. Not persisted:
 * the file is already in the cache, and these can be large.
 */
export const useHalMenuImageDataQuery = (uri: string | undefined) =>
  useQuery<string>({
    queryKey: getHalMenuImageQueryKey(uri),
    queryFn: () => new File(uri as string).base64(),
    enabled: !!uri,
    staleTime: STALE.INFINITY,
    gcTime: STALE.MINUTES.FIVE,
    meta: {...THIRD_PARTY_META, noDehydrate: true},
  });
