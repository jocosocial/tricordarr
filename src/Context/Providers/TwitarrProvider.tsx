import type {PropsWithChildren} from 'react';

import {CallProvider} from '#src/Context/Providers/CallProvider';
import {ClientSettingsProvider} from '#src/Context/Providers/ClientSettingsProvider';
import {CruiseProvider} from '#src/Context/Providers/CruiseProvider';
import {EmojiCatalogProvider} from '#src/Context/Providers/EmojiCatalogProvider';
import {FeatureProvider} from '#src/Context/Providers/FeatureProvider';
import {LinkingProvider} from '#src/Context/Providers/LinkingProvider';
import {PrivilegeProvider} from '#src/Context/Providers/PrivilegeProvider';
import {RoleProvider} from '#src/Context/Providers/RoleProvider';
import {ScheduleCruiseDayProvider} from '#src/Context/Providers/ScheduleCruiseDayProvider';
import {SocketProvider} from '#src/Context/Providers/SocketProvider';
import {TimeProvider} from '#src/Context/Providers/TimeProvider';
import {TimeZoneChangesProvider} from '#src/Context/Providers/TimeZoneChangesProvider';

/**
 * Groups Twitarr/app-feature providers (privileges, roles, socket, linking,
 * features, client settings, cruise, timezone, schedule cruise day, custom emoji) in one place.
 * The client settings come before everything that queries the API, because maintenance mode holds those queries back.
 */
export const TwitarrProvider = ({children}: PropsWithChildren) => {
  return (
    <PrivilegeProvider>
      <RoleProvider>
        <ClientSettingsProvider>
          <SocketProvider>
            <LinkingProvider>
              <FeatureProvider>
                <CallProvider>
                  <TimeProvider>
                    <CruiseProvider>
                      <TimeZoneChangesProvider>
                        <ScheduleCruiseDayProvider>
                          <EmojiCatalogProvider>{children}</EmojiCatalogProvider>
                        </ScheduleCruiseDayProvider>
                      </TimeZoneChangesProvider>
                    </CruiseProvider>
                  </TimeProvider>
                </CallProvider>
              </FeatureProvider>
            </LinkingProvider>
          </SocketProvider>
        </ClientSettingsProvider>
      </RoleProvider>
    </PrivilegeProvider>
  );
};
