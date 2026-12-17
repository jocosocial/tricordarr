import React from 'react';
import {StyleSheet, View} from 'react-native';

import {HEADER_ICON_SIZE} from '#src/Components/Buttons/MaterialHeaderButton';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import type {HalNetworkLocation} from '#src/Libraries/Dining/HalMenus';

interface HalNetworkIconProps {
  location: HalNetworkLocation;
}

/**
 * Header icon showing whether the Holland America menus are loading from the ship's network or the internet. It is
 * not a button; its label is there for screen readers. Green on the ship network, yellow on the internet.
 */
export const HalNetworkIcon = ({location}: HalNetworkIconProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const styles = StyleSheet.create({
    container: {...commonStyles.paddingHorizontalSmall},
  });
  const isShip = location === 'ship';

  return (
    <View
      style={styles.container}
      accessible={true}
      accessibilityLabel={isShip ? 'Loading from the ship network' : 'Loading from the internet'}>
      <AppIcon
        icon={isShip ? AppIcons.networkShip : AppIcons.networkInternet}
        size={HEADER_ICON_SIZE}
        color={isShip ? theme.colors.twitarrPositiveButton : theme.colors.twitarrYellow}
      />
    </View>
  );
};
