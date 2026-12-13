import React, {useCallback} from 'react';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {MainAccountMenu} from '#src/Components/Menus/MainAccountMenu';
import {NotificationsMenu} from '#src/Components/Menus/NotificationsMenu';
import {NavigationRailRow} from '#src/Components/Navigation/NavigationRailRow';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import type {RailPinnedItem} from '#src/Libraries/Drawer/RailEntries';
import {RAIL_ICON_SIZE} from '#src/Libraries/Layout/NavRail';

interface NavigationRailFooterProps {
  /** Whether the rail is docked open, which shows the labels. */
  expanded: boolean;
  /** The drawer items pinned in the footer (RAIL_PINNED_ITEMS, such as Settings), top to bottom. */
  pinned: RailPinnedItem[];
  /** Press handler for a pinned item (the drawer's). */
  onPinnedPress: (item: DrawerItem) => void;
}

/**
 * The rail's fixed footer: Settings, Account and other persistent icons that stay in reach while the list scrolls. The
 * menus open the same as from the Today header on phones, anchored to a rail row.
 */
export const NavigationRailFooter = ({expanded, pinned, onPinnedPress}: NavigationRailFooterProps) => {
  const {isLoggedIn} = useSession();

  const renderNotificationsAnchor = useCallback(
    ({openMenu, anyNew}: {openMenu: () => void; anyNew: boolean}) => (
      <NavigationRailRow
        label={'Notifications'}
        expanded={expanded}
        // The plain bell in every state: the row's dot (in the error color) is the "something new" signal, the
        // same way the collapsed hamburger shows privileged alerts. bell-badge would draw a second dot under it.
        dot={anyNew}
        renderIcon={color => <AppIcon icon={AppIcons.notificationNone} color={color} size={RAIL_ICON_SIZE} />}
        onPress={openMenu}
        testID={'navigationRailNotifications-button'}
      />
    ),
    [expanded],
  );

  const renderAccountAnchor = useCallback(
    ({
      openMenu,
      openSwitcher,
      avatar,
      username,
    }: {
      openMenu: () => void;
      openSwitcher: () => void;
      avatar: React.ReactElement;
      username?: string;
    }) => (
      <NavigationRailRow
        label={username ?? 'Account'}
        expanded={expanded}
        renderIcon={() => avatar}
        onPress={openMenu}
        onLongPress={openSwitcher}
        testID={'navigationRailAccount-button'}
      />
    ),
    [expanded],
  );

  // The bell is for a signed-in user only, as in the header. Long-pressing the account row opens the account switcher.
  return (
    <>
      {pinned.map(({item, testID}) => (
        <NavigationRailRow
          key={item.key}
          label={item.label}
          active={item.active}
          expanded={expanded}
          renderIcon={color => <AppIcon icon={item.icon} color={color} size={RAIL_ICON_SIZE} />}
          onPress={() => onPinnedPress(item)}
          testID={testID}
        />
      ))}
      {isLoggedIn && <NotificationsMenu renderAnchor={renderNotificationsAnchor} />}
      <MainAccountMenu renderAnchor={renderAccountAnchor} />
    </>
  );
};
