import moment from 'moment-timezone';
import React, {type PropsWithChildren, useCallback, useEffect, useMemo, useRef} from 'react';

import {
  ClientSettingsContext,
  DEFAULT_MAX_FORUM_POST_IMAGES,
  DEFAULT_MAX_IMAGE_SIZE,
  DEFAULT_PHOTOSTREAM_MAX_CAPTURE_AGE,
  DEFAULT_PHOTOSTREAM_UPLOAD_RATE_LIMIT,
  SHUTTERNAUT_MAX_FORUM_POST_IMAGES,
} from '#src/Context/Contexts/ClientSettingsContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {ShipCodeHelpers} from '#src/Helpers/Enums/ShipCodeHelpers';
import {useClientConfig} from '#src/Hooks/Server/useClientConfig';
import {createLogger} from '#src/Libraries/Logger';
import {getMinAccessLevel, isServerRestricted} from '#src/Libraries/Network/ServerAccess';
import {useClientSettingsQuery} from '#src/Queries/Client/ClientQueries';
import type {ClientSettingsData, SwiftarrClientConfig} from '#src/Structs/ControllerStructs';

const logger = createLogger('ClientSettingsProvider.tsx');

/**
 * Extract a timezone-invariant date-only string from the server's cruiseStartDate.
 *
 * The server returns an ISO-8601 timestamp (e.g. "2025-03-02T05:00:00.000Z")
 * representing midnight in the port timezone. We extract the UTC calendar date
 * as a "YYYY-MM-DD" string so it survives JSON round-trips and timezone changes.
 */
export const parseCruiseStartDate = (dateString: string): string => {
  const parsed = new Date(dateString);
  if (isNaN(parsed.getTime())) {
    logger.warn('Unexpected date format for cruiseStartDate:', dateString);
    return dateString;
  }
  const y = parsed.getUTCFullYear();
  const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const d = String(parsed.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Build a Date representing midnight in the port timezone for a date-only string.
 *
 * This produces a consistent absolute time regardless of the device's local timezone,
 * preventing day-shift bugs when the device timezone differs from the port timezone.
 */
export const buildCruiseStartDate = (dateStr: string, portTimeZoneID: string): Date => {
  return moment.tz(dateStr, 'YYYY-MM-DD', portTimeZoneID).toDate();
};

/**
 * Mirrors the server's /client/settings, and the ship from its client config, into the active ServerProfile and
 * exposes the server-driven limits. Mounted under SessionBoundaryProvider, so there is one instance per session.
 */
export const ClientSettingsProvider = ({children}: PropsWithChildren) => {
  const {data: clientSettings, refetch} = useClientSettingsQuery();
  const {data: clientConfig, refetch: refetchClientConfig} = useClientConfig();
  const {hasShutternaut} = useRoles();
  const {currentSession, serverProfile, updateServerProfile, freshServerSessionID, clearFreshServerSession} =
    useSession();
  const {setServerSwitchInProgress} = useSwiftarrQueryClient();
  // The clientSettings reference last mirrored into the ServerProfile. See the mirror effect below.
  const mirroredClientSettings = useRef<ClientSettingsData | undefined>(undefined);
  // The same, for the client config.
  const mirroredClientConfig = useRef<SwiftarrClientConfig | undefined>(undefined);

  const maxForumPostImages = hasShutternaut
    ? SHUTTERNAUT_MAX_FORUM_POST_IMAGES
    : (clientSettings?.maxForumPostImages ?? DEFAULT_MAX_FORUM_POST_IMAGES);
  const maxImageSize = clientSettings?.maxImageSize ?? DEFAULT_MAX_IMAGE_SIZE;
  const photostreamUploadRateLimit =
    clientSettings?.photostreamUploadRateLimit ?? DEFAULT_PHOTOSTREAM_UPLOAD_RATE_LIMIT;
  const photostreamMaxCaptureAge = clientSettings?.photostreamMaxCaptureAge ?? DEFAULT_PHOTOSTREAM_MAX_CAPTURE_AGE;
  const minAccessLevel = getMinAccessLevel(clientSettings);
  const isAccessRestricted = isServerRestricted(clientSettings);

  /**
   * Saves the ship the client config names. A missing or unknown one leaves the profile as it is.
   */
  const updateShipCode = useCallback(
    async (config?: SwiftarrClientConfig) => {
      const shipCode = ShipCodeHelpers.parse(config?.spec.shipCode);
      if (shipCode && currentSession) {
        await updateServerProfile(currentSession.serverUrl, {shipCode}, currentSession.sessionID);
      }
    },
    [currentSession, updateServerProfile],
  );

  /**
   * Saves the given settings to the ServerProfile. With none given this is a reload: everything the server says about
   * itself is fetched again, the ship included.
   */
  const updateClientSettings = useCallback(
    async (data?: ClientSettingsData) => {
      if (!data) {
        await updateShipCode((await refetchClientConfig()).data);
      }
      const settings = data ?? (await refetch()).data;
      if (settings && currentSession) {
        if (serverProfile?.installationID && serverProfile.installationID !== settings.installationID) {
          logger.warn('Server installationID changed; the server may have been reset.', currentSession.serverUrl);
        }
        // sourceSessionID drops this write if the session was left (or its server retired at boarding) meanwhile.
        await updateServerProfile(
          currentSession.serverUrl,
          {
            installationID: settings.installationID,
            cruiseLength: settings.cruiseLengthInDays,
            cruiseStartDateStr: parseCruiseStartDate(settings.cruiseStartDate),
            portTimeZoneID: settings.portTimeZoneID,
            dayBoundaryHour: settings.dayBoundaryHour,
            schedBaseUrl: settings.schedBaseUrl,
            canonicalHostnames: settings.canonicalHostnames,
            preRegistrationMode: settings.enablePreregistration,
            // Seeded once. After that the list belongs to the user (Background Connection settings).
            ...(serverProfile?.wifiNetworkNames?.length || !settings.shipWifiSSID
              ? {}
              : {wifiNetworkNames: [settings.shipWifiSSID]}),
          },
          currentSession.sessionID,
        );
      }
    },
    [currentSession, serverProfile, refetch, refetchClientConfig, updateShipCode, updateServerProfile],
  );

  // Mirrors the server's cruise fields and pre-registration mode into the ServerProfile whenever the query's data changes: a
  // fetch returning different content, or a re-key (sign-in/out). Keyed on the data reference only,
  // not on updateClientSettings, which changes with every profile update; otherwise any write
  // (including a Developer > Cruise Settings save) would immediately re-mirror over it.
  useEffect(() => {
    if (!clientSettings || clientSettings === mirroredClientSettings.current) {
      return;
    }
    mirroredClientSettings.current = clientSettings;
    updateClientSettings(clientSettings).catch(error => logger.error('Failed to mirror client settings:', error));
  }, [clientSettings, updateClientSettings]);

  // The ship is mirrored the same way, so a Developer > Cruise Settings save lasts as long as it does for the other
  // fields.
  useEffect(() => {
    if (!clientConfig || clientConfig === mirroredClientConfig.current) {
      return;
    }
    mirroredClientConfig.current = clientConfig;
    updateShipCode(clientConfig).catch(error => logger.error('Failed to mirror the ship code:', error));
  }, [clientConfig, updateShipCode]);

  // A session that a server switch (or a first sign-in to a new server) just created has only an
  // assumed pre-registration mode until the server's settings arrive. Fetch them fresh, and
  // suppress the generic error Snackbar meanwhile: other mounted queries 401 with "maintenance
  // mode" before this check has resolved. Only a successful fetch ends the suppression early;
  // otherwise SwiftarrQueryClientProvider's grace timer ends it. The ref keeps a re-render from
  // fetching twice.
  const handledFreshSession = useRef<string | null>(null);
  const isFreshSession = !!currentSession && freshServerSessionID === currentSession.sessionID;
  useEffect(() => {
    if (!isFreshSession || !currentSession || handledFreshSession.current === currentSession.sessionID) {
      return;
    }
    handledFreshSession.current = currentSession.sessionID;
    setServerSwitchInProgress(true);
    clearFreshServerSession();
    refetch({cancelRefetch: false})
      .then(async ({data}) => {
        if (!data) {
          logger.warn('No client settings loaded for', currentSession.serverUrl);
          return;
        }
        await updateClientSettings(data);
        setServerSwitchInProgress(false);
      })
      .catch(error => logger.error('Failed to apply client settings after server switch:', error));
  }, [
    isFreshSession,
    currentSession,
    refetch,
    updateClientSettings,
    setServerSwitchInProgress,
    clearFreshServerSession,
  ]);

  const value = useMemo(
    () => ({
      updateClientSettings,
      maxForumPostImages,
      maxImageSize,
      photostreamUploadRateLimit,
      photostreamMaxCaptureAge,
      isAccessRestricted,
      minAccessLevel,
    }),
    [
      updateClientSettings,
      maxForumPostImages,
      maxImageSize,
      photostreamUploadRateLimit,
      photostreamMaxCaptureAge,
      isAccessRestricted,
      minAccessLevel,
    ],
  );

  return <ClientSettingsContext.Provider value={value}>{children}</ClientSettingsContext.Provider>;
};
