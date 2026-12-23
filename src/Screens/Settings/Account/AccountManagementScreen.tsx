import type {StackScreenProps} from '@react-navigation/stack';
import React, {useState} from 'react';

import {MinorActionListItem} from '#src/Components/Lists/Items/MinorActionListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {NotLoggedInView} from '#src/Components/Views/Static/NotLoggedInView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSignOut} from '#src/Context/Contexts/SignOutContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {
  SettingsStackParamList,
  SettingsStackScreenComponents,
} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
type Props = StackScreenProps<SettingsStackParamList, typeof SettingsStackScreenComponents.accountManagementScreen>;

/**
 * Account settings and logout. Do not wrap in LoggedInScreen: that checkpoint
 * would swap to NotLoggedInView the moment the session clears, which is the
 * flash we freeze past.
 *
 * `isLoggingOut` is set in onLogoutStart (before performSignOut) and never
 * cleared — this screen unmounts on onLoggedOut goBack. Until then we keep
 * rendering the account list even after `isLoggedIn` / `currentUserID` go
 * false. goBack must wait until after teardown so Today (under this Settings
 * stack when opened from MainAccountMenu) is already logged-out when revealed.
 */
export const AccountManagementScreen = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {isLoggedIn, currentUserID} = useSession();
  const {confirmLogout} = useSignOut();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logoutOptions = {
    onLogoutStart: () => setIsLoggingOut(true),
    onLoggedOut: () => navigation.goBack(),
  };

  if (!isLoggedIn && !isLoggingOut) {
    return <NotLoggedInView />;
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        {(currentUserID != null || isLoggingOut) && (
          <>
            <RowGroup title={'Manage Your Account'}>
              <MinorActionListItem
                title={'Change Username'}
                icon={AppIcons.edituser}
                onPress={() => openPath(AppPaths.changeUsername())}
              />
              <MinorActionListItem
                title={'Change Password'}
                icon={AppIcons.password}
                onPress={() => openPath(AppPaths.changePassword())}
              />
              <MinorActionListItem
                title={'Create Alt Account'}
                icon={AppIcons.altAccount}
                onPress={() => openPath(AppPaths.createAltAccount())}
              />
            </RowGroup>
            <RowGroup title={'User Information'}>
              <MinorActionListItem
                title={'Account Info'}
                icon={AppIcons.info}
                onPress={() => openPath(AppPaths.userInfoSettings())}
              />
            </RowGroup>
          </>
        )}
        <RowGroup title={'Log Out'}>
          <MinorActionListItem
            title={'Logout this device'}
            icon={AppIcons.logout}
            onPress={() => confirmLogout(logoutOptions)}
          />
          {(currentUserID != null || isLoggingOut) && (
            <MinorActionListItem
              title={'Logout all devices'}
              icon={AppIcons.error}
              onPress={() => confirmLogout({...logoutOptions, allDevices: true})}
            />
          )}
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
