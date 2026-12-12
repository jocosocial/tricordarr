import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useRailAlertDot} from '#src/Hooks/UI/useRailAlertDot';

const BUTTON_SIZE = 48;
const DOT_SIZE = 10;

interface NavigationRailHamburgerProps {
  onPress: () => void;
  /** Whether the overlay rail is open, for the accessibility label. */
  expanded: boolean;
}

/**
 * The rail's hamburger. It sits at the top of the collapsed rail and of the overlay rail, so the same spot opens and
 * closes it. Shows an empty alert dot (no number) while any privileged badge (Community Support, Moderator Actions,
 * Server Admin) is non-zero; those rows keep their counts in the overlay.
 */
export const NavigationRailHamburger = ({onPress, expanded}: NavigationRailHamburgerProps) => {
  const {theme} = useAppTheme();
  const showDot = useRailAlertDot();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          width: BUTTON_SIZE,
          height: BUTTON_SIZE,
          borderRadius: BUTTON_SIZE / 2,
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
          borderColor: theme.colors.surface,
        },
      }),
    [theme.colors.error, theme.colors.surface],
  );

  return (
    <TouchableRipple
      onPress={onPress}
      borderless={true}
      style={styles.button}
      testID={'navigationRailHamburger-button'}
      accessibilityRole={'button'}
      accessibilityLabel={expanded ? 'Close navigation menu' : 'Open navigation menu'}>
      <View>
        <AppIcon icon={AppIcons.drawer} />
        {showDot && <View style={styles.dot} testID={'navigationRailHamburgerDot-indicator'} />}
      </View>
    </TouchableRipple>
  );
};
