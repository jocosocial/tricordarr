import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {usePrivilegedBadgeCounts} from '#src/Hooks/UI/usePrivilegedBadgeCounts';
import {shouldShowRailAlertDot} from '#src/Libraries/Drawer/DrawerBadges';
import {RAIL_ICON_SIZE, RAIL_ICON_SLOT_WIDTH, RAIL_ROW_HEIGHT, withAlpha} from '#src/Libraries/Layout/NavRail';

const DOT_SIZE = 10;

interface NavigationRailHamburgerProps {
  onPress: () => void;
  /** Whether the rail is docked open, for the accessibility label. */
  expanded: boolean;
}

/**
 * The rail's hamburger, in the top-left corner of its header block. It docks the rail open and closed. Shows an empty
 * alert dot (no number) while any privileged badge (Community Support, Moderator Actions, Server Admin) is non-zero;
 * those rows keep their counts in the rail.
 */
export const NavigationRailHamburger = ({onPress, expanded}: NavigationRailHamburgerProps) => {
  const {theme} = useAppTheme();
  const showDot = shouldShowRailAlertDot(usePrivilegedBadgeCounts());
  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          width: RAIL_ICON_SLOT_WIDTH,
          height: RAIL_ROW_HEIGHT,
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
        },
        dot: {
          position: 'absolute',
          top: -2,
          right: -2,
          width: DOT_SIZE,
          height: DOT_SIZE,
          borderRadius: DOT_SIZE / 2,
          backgroundColor: theme.colors.error,
          borderWidth: 1.5,
          borderColor: theme.colors.elevation.level2,
        },
      }),
    [theme.colors.elevation.level2, theme.colors.error],
  );

  return (
    <TouchableRipple
      onPress={onPress}
      borderless={true}
      style={styles.button}
      testID={'navigationRailHamburger-button'}
      accessibilityRole={'button'}
      accessibilityLabel={expanded ? 'Collapse navigation rail' : 'Expand navigation rail'}>
      <View>
        <AppIcon icon={AppIcons.drawer} size={RAIL_ICON_SIZE} color={withAlpha(theme.colors.onSurface, 0.6)} />
        {showDot && !expanded && <View style={styles.dot} testID={'navigationRailHamburgerDot-indicator'} />}
      </View>
    </TouchableRipple>
  );
};
