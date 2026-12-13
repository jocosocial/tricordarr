import React, {useState} from 'react';
import {StyleSheet, TouchableOpacity} from 'react-native';
import {Divider, Menu} from 'react-native-paper';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {AccountSwitcherSheet} from '#src/Components/Sheets/AccountSwitcherSheet';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {useCanAddAccount} from '#src/Hooks/Account/useCanAddAccount';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenMoreTarget} from '#src/Hooks/UI/useOpenMoreTarget';
import {AppConstants} from '#src/Libraries/AppConstants';
import {DRAWER_TARGETS} from '#src/Libraries/Drawer/DrawerTargets';
import {navChromeUsesMoreTab} from '#src/Libraries/Layout/ShellLayout';
import {navigate, push} from '#src/Libraries/NavigationRef';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';

// The avatar is small, so its touchable area is grown to the minimum touch target, centered on the avatar like the
// header buttons beside it.
const styles = StyleSheet.create({
  anchor: {
    minWidth: AppConstants.minTouchTarget,
    minHeight: AppConstants.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/**
 * Opens a Settings screen on Today's stack. Goes through the global navigation ref rather than a stack hook so it works
 * from the tablet rail, which sits outside every stack.
 */
const openSettings = (screen: string) => {
  navigate(BottomTabComponents.homeTab, {screen: MainStackComponents.mainSettingsScreen, params: {screen}});
};

interface MainAccountMenuProps {
  /**
   * Draws the control that opens the menu (its long press opens the account switcher), given the avatar and the
   * handlers. Defaults to the Today header's avatar button. The tablet rail passes its own footer row.
   */
  renderAnchor?: (anchor: {
    openMenu: () => void;
    openSwitcher: () => void;
    avatar: React.ReactElement;
    username?: string;
  }) => React.ReactElement;
}

/**
 * The account menu (long press on its anchor opens the account switcher), anchored to the avatar in the Today header
 * or to whatever `renderAnchor` draws (the rail footer). Your Profile and Settings are drawer destinations, so on a
 * tablet chrome they open in the More tab like the drawer rows do (and highlight them); every other item keeps its
 * behavior.
 */
export const MainAccountMenu = ({renderAnchor}: MainAccountMenuProps) => {
  const {data: profilePublicData} = useUserProfileQuery();
  const {visible, openMenu, closeMenu} = useMenu();
  const {isLoggedIn, accounts} = useSession();
  const canAddAccount = useCanAddAccount();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const usesMoreTab = navChromeUsesMoreTab(useNavChrome());
  const openMoreTarget = useOpenMoreTarget();

  const handleManage = () => openSettings(SettingsStackScreenComponents.accountManagement);

  const handleProfile = () => {
    if (usesMoreTab) {
      openMoreTarget(DRAWER_TARGETS.profile);
    } else {
      push(CommonStackComponents.userSelfProfileScreen);
    }
  };

  const handleSettings = () => {
    if (usesMoreTab) {
      openMoreTarget(DRAWER_TARGETS.settings);
    } else {
      openSettings(SettingsStackScreenComponents.settings);
    }
  };

  const handleLogin = () => openSettings(SettingsStackScreenComponents.login);

  const handleRegister = () => openSettings(SettingsStackScreenComponents.registerConductScreen);

  const handleSwitchAccount = () => {
    closeMenu();
    setSwitcherOpen(true);
  };

  const handleHelp = () => {
    push(CommonStackComponents.todayHelpScreen);
  };

  const openSwitcher = () => setSwitcherOpen(true);

  const getAvatarImage = React.useCallback(
    () => <AvatarImage userHeader={profilePublicData?.header} small={true} />,
    [profilePublicData?.header],
  );

  return (
    <>
      <AccountSwitcherSheet isPresented={switcherOpen} onDismiss={() => setSwitcherOpen(false)} />
      <AppMenu
        visible={visible}
        anchor={
          renderAnchor ? (
            renderAnchor({
              openMenu,
              openSwitcher,
              avatar: getAvatarImage(),
              username: profilePublicData?.header.username,
            })
          ) : (
            <TouchableOpacity style={styles.anchor} onPress={openMenu} onLongPress={openSwitcher}>
              {getAvatarImage()}
            </TouchableOpacity>
          )
        }
        onDismiss={closeMenu}>
        {isLoggedIn ? (
          <>
            <Menu.Item
              leadingIcon={getAvatarImage}
              title={`Current User: ${profilePublicData?.header.username}`}
              titleNumberOfLines={0}
            />
            <Divider bold={true} />
            <Menu.Item leadingIcon={AppIcons.profile} title={'Your Profile'} onPress={handleProfile} />
            <Menu.Item leadingIcon={AppIcons.user} title={'Manage Account'} onPress={handleManage} />
          </>
        ) : (
          <>
            <Menu.Item leadingIcon={AppIcons.user} title={'Login'} onPress={handleLogin} disabled={!canAddAccount} />
            <Menu.Item
              leadingIcon={AppIcons.registrationCode}
              title={'Register'}
              onPress={handleRegister}
              disabled={!canAddAccount}
            />
          </>
        )}
        {accounts.length > 0 && (
          <Menu.Item leadingIcon={AppIcons.altAccount} title={'Switch Account'} onPress={handleSwitchAccount} />
        )}
        <Divider bold={true} />
        <Menu.Item leadingIcon={AppIcons.settings} title={'Settings'} onPress={handleSettings} />
        <Divider bold={true} />
        <Menu.Item leadingIcon={AppIcons.help} title={'Help'} onPress={handleHelp} />
      </AppMenu>
    </>
  );
};
