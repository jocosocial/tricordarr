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
 */
export const TwitarrProvider = ({children}: PropsWithChildren) => {
  return (
    <PrivilegeProvider>
      <RoleProvider>
        <SocketProvider>
          <LinkingProvider>
            <FeatureProvider>
              <ClientSettingsProvider>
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
              </ClientSettingsProvider>
            </FeatureProvider>
          </LinkingProvider>
        </SocketProvider>
      </RoleProvider>
    </PrivilegeProvider>
  );
};
