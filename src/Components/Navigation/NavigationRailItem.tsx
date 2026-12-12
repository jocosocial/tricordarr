import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Badge, Text, TouchableRipple} from 'react-native-paper';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface NavigationRailItemProps {
  /** Receives whether the item is active and the color the icon should take. */
  renderIcon: (active: boolean, color: string) => ReactNode;
  label: string;
  active: boolean;
  onPress: () => void;
  /** Unread count. Zero or undefined shows no badge. */
  badge?: number | string;
  testID: string;
}

const ITEM_HEIGHT = 64;
const INDICATOR_WIDTH = 56;
const INDICATOR_HEIGHT = 32;

/**
 * One destination in the collapsed 80pt rail: an icon in a Material 3 active-indicator pill with its short label
 * beneath and an unread badge on the icon.
 */
export const NavigationRailItem = ({renderIcon, label, active, onPress, badge, testID}: NavigationRailItemProps) => {
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          height: ITEM_HEIGHT,
          alignItems: 'center',
          justifyContent: 'center',
        },
        indicator: {
          width: INDICATOR_WIDTH,
          height: INDICATOR_HEIGHT,
          borderRadius: INDICATOR_HEIGHT / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? theme.colors.secondaryContainer : 'transparent',
        },
        badge: {
          position: 'absolute',
          top: -2,
          right: 2,
        },
        label: {
          marginTop: 4,
          color: active ? theme.colors.onSurface : theme.colors.onSurfaceVariant,
          fontWeight: active ? '700' : '400',
        },
      }),
    [active, theme.colors.onSurface, theme.colors.onSurfaceVariant, theme.colors.secondaryContainer],
  );
  const iconColor = active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant;

  return (
    <TouchableRipple
      onPress={onPress}
      testID={testID}
      accessibilityRole={'button'}
      accessibilityLabel={label}
      accessibilityState={{selected: active}}>
      <View style={styles.item}>
        <View style={styles.indicator}>
          {renderIcon(active, iconColor)}
          {!!badge && (
            <Badge size={16} style={styles.badge}>
              {badge}
            </Badge>
          )}
        </View>
        <Text variant={'labelMedium'} style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </TouchableRipple>
  );
};
